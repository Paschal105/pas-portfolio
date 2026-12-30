import { useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import { CanvasTexture, SRGBColorSpace, Vector3 } from 'three';
import { match } from './state';

const THIGH = 0.44;
const SHIN = 0.43;
const DOWN = new Vector3(0, -1, 0);

// Bends a leg so the ankle lands on the target, knee pointing forward.
const hip = new Vector3();
const ankle = new Vector3();
const along = new Vector3();
const knee = new Vector3();
const bend = new Vector3();
function placeLeg(leg, side, hipHeight, [x, y, f], toe) {
  hip.set(side * 0.1, hipHeight, 0);
  ankle.set(x, y, -f);
  along.subVectors(ankle, hip);
  const length = Math.min(along.length(), THIGH + SHIN - 0.004);
  along.normalize();
  ankle.copy(hip).addScaledVector(along, length);
  const reach = (THIGH ** 2 - SHIN ** 2 + length ** 2) / (2 * length);
  bend.set(side * 0.12, 0, -1).addScaledVector(along, -bend.dot(along)).normalize();
  knee.copy(hip).addScaledVector(along, reach).addScaledVector(bend, Math.sqrt(Math.max(THIGH ** 2 - reach ** 2, 0)));

  const [thigh, shin, boot] = leg.children;
  thigh.position.copy(hip);
  thigh.quaternion.setFromUnitVectors(DOWN, bend.subVectors(knee, hip).normalize());
  shin.position.copy(knee);
  shin.quaternion.setFromUnitVectors(DOWN, bend.subVectors(ankle, knee).normalize());
  boot.position.copy(ankle);
  boot.rotation.x = -toe;
}

function shirtTexture(name, number, color) {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = 512;
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = color;
  ctx.textAlign = 'center';
  ctx.font = '700 92px "Barlow Condensed", sans-serif';
  ctx.fillText(name, 256, 110);
  ctx.font = '700 340px "Barlow Condensed", sans-serif';
  ctx.fillText(number, 256, 400);
  const texture = new CanvasTexture(canvas);
  texture.colorSpace = SRGBColorSpace;
  texture.anisotropy = 4;
  return texture;
}

const Part = ({ color, rough = 0.75, children, ...props }) => (
  <mesh castShadow {...props}>
    {children}
    <meshStandardMaterial color={color} roughness={rough} />
  </mesh>
);

const Leg = ({ kit, refer }) => (
  <group ref={refer}>
    <group>
      <Part color={kit.skin} position-y={-0.25}><capsuleGeometry args={[0.075, 0.34, 6, 14]} /></Part>
      <Part color={kit.shorts} position-y={-0.13}><cylinderGeometry args={[0.105, 0.125, 0.3, 18]} /></Part>
    </group>
    <group>
      <Part color={kit.skin} position-y={-0.02}><sphereGeometry args={[0.073, 14, 12]} /></Part>
      <Part color={kit.socks} position-y={-0.23} scale={[1, 1, 1.08]}><cylinderGeometry args={[0.075, 0.052, 0.38, 16]} /></Part>
      <Part color={kit.shirt} position-y={-0.075}><cylinderGeometry args={[0.078, 0.077, 0.04, 16]} /></Part>
    </group>
    <group>
      <Part color={kit.boots} rough={0.35} position={[0, -0.03, -0.075]} rotation-x={Math.PI / 2} scale={[1, 1, 0.8]}>
        <capsuleGeometry args={[0.052, 0.17, 6, 14]} />
      </Part>
      <Part color="#f4f7ee" position={[0, -0.068, -0.075]}><boxGeometry args={[0.085, 0.014, 0.24]} /></Part>
    </group>
  </group>
);

const Arm = ({ kit, side, refer }) => (
  <group ref={refer} position={[side * 0.215, 0.47, 0]}>
    <Part color={kit.shirt} position-y={-0.07}><capsuleGeometry args={[0.072, 0.13, 6, 14]} /></Part>
    <Part color={kit.sleeves ?? kit.skin} position-y={-0.2}><capsuleGeometry args={[0.046, 0.14, 6, 12]} /></Part>
    <group position-y={-0.29}>
      <Part color={kit.sleeves ?? kit.skin} position-y={-0.11}><capsuleGeometry args={[0.041, 0.18, 6, 12]} /></Part>
      <Part color={kit.gloves ?? kit.skin} position-y={-0.27} scale={kit.gloves ? [1.25, 1.5, 0.9] : [0.9, 1.2, 0.7]}>
        <sphereGeometry args={[0.052, 14, 12]} />
      </Part>
    </group>
  </group>
);

const Head = ({ kit, refer }) => (
  <group ref={refer} position-y={0.6}>
    <Part color={kit.skin} position-y={-0.03}><cylinderGeometry args={[0.052, 0.062, 0.12, 14]} /></Part>
    <group position-y={0.13}>
      <Part color={kit.skin} scale={[0.92, 1.12, 1]}><sphereGeometry args={[0.13, 28, 22]} /></Part>
      <Part color={kit.skin} position={[0, -0.07, -0.028]} scale={[0.92, 0.85, 1]}><sphereGeometry args={[0.092, 20, 16]} /></Part>
      <Part color={kit.hair} rough={1} position={[0, 0.022, 0.012]} rotation-x={0.28} scale={[0.97, 1.1, 1.04]}>
        <sphereGeometry args={[0.134, 28, 14, 0, Math.PI * 2, 0, Math.PI * 0.46]} />
      </Part>
      {[-1, 1].map((s) => (
        <group key={s}>
          <Part color={kit.skin} position={[s * 0.121, -0.012, 0.005]} scale={[0.5, 1, 0.8]}><sphereGeometry args={[0.032, 10, 10]} /></Part>
          <mesh position={[s * 0.045, 0.012, -0.119]} scale={[1.15, 0.85, 0.5]}>
            <sphereGeometry args={[0.019, 12, 10]} />
            <meshStandardMaterial color="#ffffff" roughness={0.3} />
          </mesh>
          <mesh position={[s * 0.044, 0.012, -0.128]}>
            <sphereGeometry args={[0.0095, 10, 8]} />
            <meshStandardMaterial color="#140c08" roughness={0.2} />
          </mesh>
          <mesh position={[s * 0.047, 0.042, -0.12]} rotation-z={s * -0.1}>
            <boxGeometry args={[0.046, 0.009, 0.012]} />
            <meshStandardMaterial color={kit.hair} />
          </mesh>
        </group>
      ))}
      <Part color={kit.skin} position={[0, -0.022, -0.132]} scale={[1, 1.05, 0.9]}><sphereGeometry args={[0.02, 12, 10]} /></Part>
      <mesh position={[0, -0.074, -0.12]} rotation={[0.15, 0, Math.PI]}>
        <torusGeometry args={[0.028, 0.0055, 8, 16, Math.PI]} />
        <meshStandardMaterial color="#5c2219" />
      </mesh>
    </group>
  </group>
);

const Footballer = ({ role, kit, name, number }) => {
  const root = useRef();
  const turn = useRef();
  const body = useRef();
  const head = useRef();
  const armL = useRef();
  const armR = useRef();
  const legL = useRef();
  const legR = useRef();
  const pelvis = useRef();
  const print = useMemo(() => shirtTexture(name, number, kit.print), [name, number, kit.print]);

  useFrame(() => {
    const pose = match.now?.[role];
    root.current.visible = Boolean(pose);
    if (!pose) return;
    root.current.position.set(pose.x, pose.y, -pose.f);
    root.current.rotation.z = -pose.tilt;
    turn.current.rotation.y = pose.yaw;
    body.current.position.y = pose.hip;
    body.current.rotation.set(-pose.lean, pose.twist, pose.roll);
    pelvis.current.position.y = pose.hip;
    head.current.rotation.set(pose.lean * 0.7 + pose.headPitch, pose.headYaw - pose.twist * 0.8, -pose.roll * 0.6);
    [[armL, pose.armL, -1], [armR, pose.armR, 1]].forEach(([arm, [swing, out, elbow], side]) => {
      arm.current.rotation.set(swing, 0, side * out);
      arm.current.children[2].rotation.x = elbow;
    });
    placeLeg(legL.current, -1, pose.hip, pose.footL, pose.toeL);
    placeLeg(legR.current, 1, pose.hip, pose.footR, pose.toeR);
  });

  return (
    <group ref={root} visible={false}>
      <group ref={turn}>
        <group ref={pelvis}>
          <Part color={kit.shorts} scale={[1, 0.8, 0.72]}><sphereGeometry args={[0.18, 22, 16]} /></Part>
        </group>
        <Leg kit={kit} refer={legL} />
        <Leg kit={kit} refer={legR} />
        <group ref={body} rotation-order="YXZ">
          <Part color={kit.shirt} position-y={0.26} scale={[1, 1, 0.64]}>
            <cylinderGeometry args={[0.205, 0.172, 0.46, 28]} />
          </Part>
          <Part color={kit.shirt} position-y={0.48} scale={[1.02, 0.42, 0.66]}><sphereGeometry args={[0.205, 28, 16]} /></Part>
          <mesh position-y={0.28} scale={[1, 1, 0.66]}>
            <cylinderGeometry args={[0.209, 0.182, 0.36, 24, 1, true, -0.85, 1.7]} />
            <meshStandardMaterial map={print} transparent roughness={0.7} polygonOffset polygonOffsetFactor={-2} />
          </mesh>
          <Arm kit={kit} side={-1} refer={armL} />
          <Arm kit={kit} side={1} refer={armR} />
          <Head kit={kit} refer={head} />
        </group>
      </group>
    </group>
  );
};

export default Footballer;
