import { useLayoutEffect, useMemo } from 'react';
import { useFrame, useLoader } from '@react-three/fiber';
import { Color } from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { clone } from 'three/examples/jsm/utils/SkeletonUtils.js';
import { shirtTexture, sockTexture } from './kit';
import { measure, placeRig } from './rig';
import { match } from './state';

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
