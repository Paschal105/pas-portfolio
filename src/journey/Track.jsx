import { useLayoutEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import { AdditiveBlending, Color, Object3D, TubeGeometry, Vector3 } from 'three';
import { ballCurve, journey, LAST, stopCurve } from './path';
import { COLORS } from './textures';

const RINGS_AT = [0.5, 0.6, 0.7, 0.8, 0.9];

// The glowing line the ball follows. It lights up behind the ball.
const Line = () => {
  const geometry = useMemo(() => new TubeGeometry(ballCurve, 500, 0.045, 6), []);
  const uniforms = useMemo(
    () => ({
      progress: { value: 0 },
      from: { value: new Color(COLORS.orange) },
      to: { value: new Color(COLORS.cyan) },
    }),
    [],
  );
  const material = useRef();
  useFrame(() => {
    material.current.uniforms.progress.value = journey.u / LAST;
  });
  return (
    <mesh geometry={geometry} position-y={-0.66} frustumCulled={false}>
      <shaderMaterial
        ref={material}
        transparent
        depthWrite={false}
        blending={AdditiveBlending}
        uniforms={uniforms}
        vertexShader={`varying float t; varying float depth;
          void main() { t = uv.x; vec4 p = modelViewMatrix * vec4(position, 1.0);
          depth = -p.z; gl_Position = projectionMatrix * p; }`}
        fragmentShader={`uniform float progress; uniform vec3 from; uniform vec3 to;
          varying float t; varying float depth;
          void main() {
            vec3 c = mix(from, to, 0.5 + 0.5 * sin(t * 50.0));
            float lit = mix(0.95, 0.3, smoothstep(progress - 0.002, progress + 0.004, t));
            gl_FragColor = vec4(c, lit * (1.0 - smoothstep(22.0, 60.0, depth)));
            #include <colorspace_fragment>
          }`}
      />
    </mesh>
  );
};

// Hexagon gates around the flight path between stops.
const Rings = ({ still }) => {
  const mesh = useRef();
  const rings = useMemo(() => {
    const list = [];
    for (let i = 0; i < LAST; i++) {
      RINGS_AT.forEach((f, k) => {
        const position = stopCurve.at(i + f).add(new Vector3(0, 0.6, 11));
        const ahead = stopCurve.at(i + f + 0.05).add(new Vector3(0, 0.6, 11));
        list.push({ position, ahead, k, color: (i + k) % 2 ? COLORS.cyan : COLORS.orange });
      });
    }
    return list;
  }, []);
  const dummy = useMemo(() => new Object3D(), []);

  const place = (time) => {
    rings.forEach((ring, i) => {
      dummy.position.copy(ring.position);
      dummy.lookAt(ring.ahead);
      dummy.rotateZ(time * 0.25 + ring.k * 0.18);
      dummy.updateMatrix();
      mesh.current.setMatrixAt(i, dummy.matrix);
    });
    mesh.current.instanceMatrix.needsUpdate = true;
  };

  useLayoutEffect(() => {
    rings.forEach((ring, i) => mesh.current.setColorAt(i, new Color(ring.color)));
    mesh.current.instanceColor.needsUpdate = true;
    place(0);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useFrame(({ clock }) => {
    if (!still) place(clock.elapsedTime);
  });

  return (
    <instancedMesh ref={mesh} args={[undefined, undefined, rings.length]} frustumCulled={false}>
      <torusGeometry args={[4.6, 0.045, 6, 6]} />
      <meshBasicMaterial transparent opacity={0.75} />
    </instancedMesh>
  );
};

const Dust = () => {
  const positions = useMemo(() => {
    const count = 1400;
    const array = new Float32Array(count * 3);
    const p = new Vector3();
    for (let i = 0; i < count; i++) {
      stopCurve.at((i / count) * LAST, p);
      array[i * 3] = p.x + (Math.random() - 0.5) * 44;
      array[i * 3 + 1] = p.y + (Math.random() - 0.5) * 28;
      array[i * 3 + 2] = p.z + (Math.random() - 0.5) * 30;
    }
    return array;
  }, []);
  return (
    <points frustumCulled={false}>
      <bufferGeometry>
        <bufferAttribute attach="attributes-position" args={[positions, 3]} />
      </bufferGeometry>
      <pointsMaterial size={0.07} color={COLORS.white} transparent opacity={0.6} />
    </points>
  );
};

const Track = ({ still }) => (
  <>
    <Line />
    <Rings still={still} />
    <Dust />
  </>
);

export default Track;
