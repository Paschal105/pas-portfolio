import { useLayoutEffect, useMemo } from 'react';
import { useFrame, useLoader } from '@react-three/fiber';
import { CanvasTexture, Color, Euler, Matrix4, Quaternion, SRGBColorSpace, Vector3 } from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { clone } from 'three/examples/jsm/utils/SkeletonUtils.js';
import { match } from './state';

// The bodies in public/models are built from MakeHuman data (public domain).
// Their bones are a flat list that starts unrotated, so every frame places and
// turns each one directly from the pose.

const SIDES = [['L', -1], ['R', 1]];
const TALLER = 1.055; // poses were written for slightly shorter legs
const ANKLE = 0.014;
const FORWARD = new Vector3(0, 0, -1);
const DOWN = new Vector3(0, -1, 0);

const x = new Vector3();
const y = new Vector3();
const z = new Vector3();
const basis = new Matrix4();
// The rotation of something that points along dir with its front toward front.
function facing(dir, front, out) {
  y.copy(dir).normalize().negate();
  z.copy(front).negate();
  z.addScaledVector(y, -z.dot(y)).normalize();
  x.crossVectors(y, z);
  return out.setFromRotationMatrix(basis.makeBasis(x, y, z));
}

function measure(skeleton) {
  const bones = Object.fromEntries(skeleton.bones.map((bone) => [bone.name, bone]));
  const rest = Object.fromEntries(skeleton.bones.map((bone) => [bone.name, bone.position.clone()]));
  const undo = {};
  const length = {};
  for (const [s] of SIDES) {
    for (const [name, next] of [['upperarm', 'forearm'], ['forearm', 'hand'], ['thigh', 'shin'], ['shin', 'foot']]) {
      const dir = rest[next + s].clone().sub(rest[name + s]);
      length[name + s] = dir.length();
      undo[name + s] = facing(dir, FORWARD, new Quaternion()).invert();
    }
  }
  return { bones, rest, undo, length };
}

const still = new Quaternion();
const body = new Quaternion();
const nod = new Quaternion();
const arm = new Quaternion();
const lower = new Quaternion();
const euler = new Euler();
const dir = new Vector3();
const front = new Vector3();
const ankle = new Vector3();
const elbowTo = new Vector3();
const grip = new Quaternion();

// Turns the arm so the wrist lands on a point, elbow out and back.
function reachFor({ bones, undo, length }, s, side, [hx, hy, hf, w]) {
  const [upper, fore] = [length[`upperarm${s}`], length[`forearm${s}`]];
  const shoulder = bones[`upperarm${s}`].position;
  ankle.set(hx / w, hy / w, -hf / w).sub(shoulder);
  const span = Math.min(Math.max(ankle.length(), 0.12), upper + fore - 0.004);
  ankle.normalize();
  const along = (upper ** 2 - fore ** 2 + span ** 2) / (2 * span);
  front.set(side * 0.65, -0.25, 0.75).applyQuaternion(body).addScaledVector(ankle, -front.dot(ankle)).normalize();
  elbowTo.copy(ankle).multiplyScalar(along).addScaledVector(front, Math.sqrt(Math.max(upper ** 2 - along ** 2, 0)));
  const wrist = ankle.multiplyScalar(span).sub(elbowTo);
  front.negate();
  bones[`upperarm${s}`].quaternion.slerp(facing(elbowTo, front, grip).multiply(undo[`upperarm${s}`]), w);
  return facing(wrist, front, grip).multiply(undo[`forearm${s}`]);
}

function placeRig(rig, pose) {
  const { bones, rest, undo, length } = rig;
  // Hangs a bone off the one before it.
  const attach = (name, from) =>
    bones[name].position.copy(rest[name]).sub(rest[from]).applyQuaternion(bones[from].quaternion).add(bones[from].position);

  body.setFromEuler(euler.set(-pose.lean, pose.twist, pose.roll, 'YXZ'));
  bones.pelvis.position.set(pose.hipX, pose.hip * TALLER, -pose.hipF);
  const [pitch, turn, drop] = pose.pelvis;
  bones.pelvis.quaternion.slerpQuaternions(still, body, 0.35).multiply(nod.setFromEuler(euler.set(-pitch, turn, drop, 'YXZ')));
  attach('spine', 'pelvis');
  bones.spine.quaternion.slerpQuaternions(bones.pelvis.quaternion, body, 0.54);
  attach('chest', 'spine');
  bones.chest.quaternion.copy(body);

  // The eyes stay level while the body works underneath.
  nod.setFromEuler(euler.set(pose.lean * 0.75 + pose.headPitch, pose.headYaw - pose.twist * 0.95, -pose.roll * 0.9, 'XYZ'));
  attach('neck', 'chest');
  bones.neck.quaternion.slerpQuaternions(still, nod, 0.45).premultiply(body);
  attach('head', 'neck');
  bones.head.quaternion.copy(nod).premultiply(body);

  for (const [s, side] of SIDES) {
    const [swing, out, elbow, twist = 0] = pose[`arm${s}`];
    attach(`clavicle${s}`, 'chest');
    // The shoulder lifts as the arm goes up.
    bones[`clavicle${s}`].quaternion.setFromEuler(euler.set(0, 0, side * Math.max(out - 0.5, 0) * 0.28, 'XYZ')).premultiply(body);
    attach(`upperarm${s}`, `clavicle${s}`);
    arm.setFromEuler(euler.set(swing, 0, side * out, 'XYZ')).premultiply(body);
    facing(dir.copy(DOWN).applyQuaternion(arm), front.copy(FORWARD).applyQuaternion(arm), bones[`upperarm${s}`].quaternion).multiply(undo[`upperarm${s}`]);
    const target = pose[`hand${s}`];
    const holding = target[3] > 0.001 ? reachFor(rig, s, side, target) : null;
    attach(`forearm${s}`, `upperarm${s}`);
    arm.multiply(lower.setFromEuler(euler.set(elbow, twist, 0, 'YXZ')));
    facing(dir.copy(DOWN).applyQuaternion(arm), front.copy(FORWARD).applyQuaternion(arm), bones[`forearm${s}`].quaternion).multiply(undo[`forearm${s}`]);
    if (holding) bones[`forearm${s}`].quaternion.slerp(holding, target[3]);
    attach(`hand${s}`, `forearm${s}`);
    bones[`hand${s}`].quaternion.copy(bones[`forearm${s}`].quaternion);

    // Bend the leg so the ankle lands on its target, knee pointing forward.
    const thigh = length[`thigh${s}`];
    const shin = length[`shin${s}`];
    const [fx, fy, ff] = pose[`foot${s}`];
    attach(`thigh${s}`, 'pelvis');
    const hip = bones[`thigh${s}`].position;
    ankle.set(fx, fy + ANKLE, -ff).sub(hip);
    const span = Math.min(ankle.length(), thigh + shin - 0.004);
    ankle.normalize();
    const along = (thigh ** 2 - shin ** 2 + span ** 2) / (2 * span);
    const open = pose[`knee${s}`];
    front.set(side * Math.sin(open), 0, -Math.cos(open)).addScaledVector(ankle, -front.dot(ankle)).normalize();
    const knee = bones[`shin${s}`].position;
    knee.copy(hip).addScaledVector(ankle, along).addScaledVector(front, Math.sqrt(Math.max(thigh ** 2 - along ** 2, 0)));
    const foot = bones[`foot${s}`].position;
    foot.copy(hip).addScaledVector(ankle, span);
    facing(dir.subVectors(knee, hip), front, bones[`thigh${s}`].quaternion).multiply(undo[`thigh${s}`]);
    facing(dir.subVectors(foot, knee), front, bones[`shin${s}`].quaternion).multiply(undo[`shin${s}`]);
    bones[`foot${s}`].quaternion.setFromEuler(euler.set(-pose[`toe${s}`], 0, 0, 'XYZ'));
  }
}

function drawn(size, draw) {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = size;
  draw(canvas.getContext('2d'));
  const texture = new CanvasTexture(canvas);
  texture.flipY = false;
  texture.colorSpace = SRGBColorSpace;
  texture.anisotropy = 8;
  return texture;
}

// The shirt is laid out flat: back panel on the left, front panel in the
// middle, sleeves on the right.
const shirtTexture = (name, number, { shirt, pattern, sleeve, trim }) => drawn(1024, (ctx) => {
  ctx.fillStyle = shirt;
  ctx.fillRect(0, 0, 1024, 1024);
  const zigzag = (left, right, step, width, color) => {
    ctx.strokeStyle = color;
    ctx.lineWidth = width;
    ctx.save();
    ctx.beginPath();
    ctx.rect(left, 0, right - left, 1024);
    ctx.clip();
    for (let top = -step; top < 1024; top += step) {
      ctx.beginPath();
      for (let i = 0, at = left; at <= right + step; i++, at += step * 0.55) ctx.lineTo(at, top + (i % 2) * step * 0.6);
      ctx.stroke();
    }
    ctx.restore();
  };
  zigzag(0, 740, 34, 9, pattern);
  zigzag(740, 1024, 40, 17, sleeve);
  ctx.fillStyle = trim;
  ctx.textAlign = 'center';
  ctx.font = '700 46px "Barlow Condensed", sans-serif';
  ctx.fillText(name, 183, 118, 170);
  ctx.font = '700 200px "Barlow Condensed", sans-serif';
  ctx.fillText(number, 183, 285, 165);
  ctx.font = '700 38px "Barlow Condensed", sans-serif';
  ctx.fillText('NIGERIA', 573, 158, 130);
  ctx.font = '700 84px "Barlow Condensed", sans-serif';
  ctx.fillText(number, 573, 240, 95);
});

const sockTexture = ({ socks, trim }) => drawn(16, (ctx) => {
  ctx.fillStyle = socks;
  ctx.fillRect(0, 0, 16, 16);
  ctx.fillStyle = trim;
  ctx.fillRect(8, 0, 8, 16);
});

const Footballer = ({ role, model, kit, name, number }) => {
  const file = useLoader(GLTFLoader, `/models/${model}.glb`);
  const { scene, rig, meshes } = useMemo(() => {
    const scene = clone(file.scene); // two players can share one model
    const found = {};
    scene.traverse((node) => {
      if (!node.isSkinnedMesh) return;
      node.material = node.material.clone();
      found[node.name] = node;
    });
    return { scene, meshes: found, rig: measure(found.shirt.skeleton) };
  }, [file]);

  useLayoutEffect(() => {
    const textures = [shirtTexture(name, number, kit), sockTexture(kit)];
    for (const mesh of Object.values(meshes)) {
      mesh.castShadow = mesh.receiveShadow = !['eyes', 'brows', 'lashes'].includes(mesh.name);
      mesh.frustumCulled = false; // it moves far from where it was modelled
    }
    [meshes.shirt.material.map, meshes.socks.material.map] = textures;
    meshes.shirt.material.needsUpdate = meshes.socks.material.needsUpdate = true;
    for (const name of ['shirt', 'shorts']) meshes[name].material.normalScale.set(1.8, 1.8);
    meshes.shorts.material.color = new Color(kit.shorts);
    meshes.boots.material.color = new Color(kit.boots);
    if (meshes.gloves) meshes.gloves.material.color = new Color(kit.gloves);
    return () => textures.forEach((texture) => texture.dispose());
  }, [meshes, kit, name, number]);

  useFrame(() => {
    const pose = match.now?.[role];
    scene.visible = Boolean(pose);
    if (!pose) return;
    scene.parent.position.set(pose.x, pose.y, -pose.f);
    scene.parent.rotation.z = -pose.tilt;
    scene.rotation.y = pose.yaw;
    placeRig(rig, pose);
  });

  return <group><primitive object={scene} /></group>;
};

export default Footballer;
