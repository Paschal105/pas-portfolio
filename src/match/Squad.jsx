import { useLayoutEffect, useMemo, useRef } from 'react';
import { useFrame, useLoader } from '@react-three/fiber';
import { Color, Object3D } from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { clone } from 'three/examples/jsm/utils/SkeletonUtils.js';
import { paletteTexture, shirtTexture } from './kit';
import { measure, placeRig } from './rig';
import { SQUAD } from './team';
import { canvasTexture } from './ground';
import { match } from './state';

const SKINS = ['#ffffff', '#e2d6d0', '#fff0e4', '#cfc0b8'];
const SIZES = [1, 1.03, 0.97, 1.015, 0.985];

// Lighter bodies than the main players: they are never close to the camera.
const Extra = ({ who }) => {
  const file = useLoader(GLTFLoader, `/models/${who.model}-far.glb`);
  const { scene, rig, meshes } = useMemo(() => {
    const scene = clone(file.scene);
    const meshes = {};
    scene.traverse((node) => {
      if (!node.isSkinnedMesh) return;
      node.material = node.material.clone();
      node.frustumCulled = false;
      node.receiveShadow = true;
      meshes[node.name] = node;
    });
    return { scene, meshes, rig: measure(meshes.shirt.skeleton) };
  }, [file]);

  useLayoutEffect(() => {
    const textures = [shirtTexture(who.name, who.number, who.kit, 512), paletteTexture(who.kit)];
    [meshes.shirt.material.map, meshes.kit.material.map] = textures;
    meshes.shirt.material.needsUpdate = meshes.kit.material.needsUpdate = true;
    meshes.skin.material.color = new Color(SKINS[who.i % SKINS.length]);
    scene.scale.setScalar(SIZES[who.i % SIZES.length]);
    return () => textures.forEach((texture) => texture.dispose());
  }, [meshes, scene, who]);

  useFrame(() => {
    const { pose } = who;
    const [cx, , cf, lx, , lf] = match.now?.camera ?? [];
    // Skip anyone behind the camera, or right in front of the lens.
    scene.visible = Boolean(pose) && Math.hypot(pose.x - cx, pose.f - cf) > 1.7 && (pose.x - cx) * (lx - cx) + (pose.f - cf) * (lf - cf) > -2;
    if (!scene.visible) return;
    const shaded = Math.hypot(pose.x - match.now.player.x, pose.f - match.now.player.f) < 16;
    for (const name in meshes) meshes[name].castShadow = shaded;
    scene.position.set(pose.x, pose.y, -pose.f);
    scene.rotation.set(0, pose.yaw, -pose.tilt, 'ZYX');
    placeRig(rig, pose);
  });

  return <primitive object={scene} />;
};

// A soft patch under each man, so he stands on the grass wherever he is.
const Patches = () => {
  const mesh = useRef();
  const dummy = useMemo(() => new Object3D(), []);
  const soft = useMemo(() => canvasTexture(64, 64, (ctx) => {
    const g = ctx.createRadialGradient(32, 32, 0, 32, 32, 32);
    g.addColorStop(0, 'rgba(0,0,0,0.6)');
    g.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 64, 64);
  }), []);
  useFrame(() => {
    SQUAD.forEach(({ pose }, i) => {
      if (!pose) return;
      dummy.position.set(pose.x, 0.02, -pose.f);
      dummy.rotation.x = -Math.PI / 2;
      dummy.updateMatrix();
      mesh.current.setMatrixAt(i, dummy.matrix);
    });
    mesh.current.instanceMatrix.needsUpdate = true;
  });
  return (
    <instancedMesh ref={mesh} args={[undefined, undefined, SQUAD.length]} frustumCulled={false} renderOrder={2}>
      <planeGeometry args={[1.2, 1.2]} />
      <meshBasicMaterial map={soft} transparent depthWrite={false} polygonOffset polygonOffsetFactor={-6} polygonOffsetUnits={-6} />
    </instancedMesh>
  );
};

const Squad = () => (
  <>
    {SQUAD.map((who) => <Extra key={who.id} who={who} />)}
    <Patches />
  </>
);

export default Squad;
