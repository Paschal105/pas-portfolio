import { useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import { IcosahedronGeometry, Quaternion, Vector3 } from 'three';
import { ballCurve, journey, LAST } from './path';
import { COLORS } from './textures';

const RADIUS = 0.6;
const UP = new Vector3(0, 1, 0);

// Directions of the 12 pentagons and 20 hexagons of a football.
function panelDirections() {
  const p = new IcosahedronGeometry(1, 0).attributes.position;
  const pentagons = [];
  const hexagons = [];
  for (let i = 0; i < p.count; i += 3) {
    const corners = [0, 1, 2].map((k) => new Vector3().fromBufferAttribute(p, i + k));
    corners.forEach((c) => {
      if (!pentagons.some((v) => v.distanceTo(c) < 0.01)) pentagons.push(c);
    });
    hexagons.push(corners[0].clone().add(corners[1]).add(corners[2]).normalize());
  }
  return { pentagons, hexagons };
}

// Works out the panel per pixel, so the seams stay sharp at any size.
function paintPanels(shader) {
  const { pentagons, hexagons } = panelDirections();
  shader.uniforms.pentagons = { value: pentagons };
  shader.uniforms.hexagons = { value: hexagons };
  shader.vertexShader = shader.vertexShader
    .replace('#include <common>', '#include <common>\nvarying vec3 vBall;')
    .replace('#include <begin_vertex>', '#include <begin_vertex>\nvBall = position;');
  shader.fragmentShader = shader.fragmentShader
    .replace(
      '#include <common>',
      '#include <common>\nvarying vec3 vBall;\nuniform vec3 pentagons[12];\nuniform vec3 hexagons[20];',
    )
    .replace(
      '#include <color_fragment>',
      `#include <color_fragment>
      vec3 n = normalize(vBall);
      float best = 0.0; float second = 0.0; float pent = 0.0;
      for (int i = 0; i < 12; i++) {
        float d = dot(n, pentagons[i]) / 0.9393;
        if (d > best) { second = best; best = d; pent = 1.0; } else if (d > second) second = d;
      }
      for (int i = 0; i < 20; i++) {
        float d = dot(n, hexagons[i]) / 0.9149;
        if (d > best) { second = best; best = d; pent = 0.0; } else if (d > second) second = d;
      }
      float seam = smoothstep(0.008, 0.02, best - second);
      vec3 panel = mix(vec3(0.88, 0.76, 0.69), vec3(0.012, 0.01, 0.009), pent);
      diffuseColor.rgb = mix(vec3(0.02, 0.016, 0.014), panel, seam);`,
    );
}

const Ball = ({ still }) => {
  const mesh = useRef();
  const tmp = useMemo(
    () => ({ next: new Vector3(), move: new Vector3(), axis: new Vector3(), spin: new Quaternion() }),
    [],
  );

  useFrame((_, dt) => {
    const { next, move, axis, spin } = tmp;
    // In flight the ball pulls slightly ahead of the camera.
    const flight = Math.sin((journey.u % 1) * Math.PI);
    ballCurve.at(Math.min(journey.u + 0.05 * flight, LAST), next);
    next.y += flight * 0.8;

    move.subVectors(next, mesh.current.position);
    mesh.current.position.copy(next);
    if (still) return;
    const distance = move.length();
    if (distance > 0.001) {
      axis.crossVectors(UP, move).normalize();
      spin.setFromAxisAngle(axis, Math.min(distance / RADIUS, 0.5));
    } else {
      spin.setFromAxisAngle(UP, dt * 0.5);
    }
    mesh.current.quaternion.premultiply(spin);
  });

  return (
    <mesh ref={mesh}>
      <sphereGeometry args={[RADIUS, 48, 32]} />
      <meshStandardMaterial
        roughness={0.45}
        emissive={COLORS.brown}
        emissiveIntensity={0.15}
        onBeforeCompile={paintPanels}
      />
    </mesh>
  );
};

export default Ball;
