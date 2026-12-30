import { useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import { AdditiveBlending, Color, Object3D, Vector3 } from 'three';
import { SHOT, STOPS } from './moves';
import { match } from './state';

const TRAIL = 60;

// Streak of light behind a fast ball.
const Trail = () => {
  const points = useRef();
  const data = useMemo(
    () => ({ positions: new Float32Array(TRAIL * 3), colors: new Float32Array(TRAIL * 3), heat: new Float32Array(TRAIL), last: new Vector3(), next: new Vector3(), head: 0 }),
    [],
  );
  const color = useMemo(() => new Color('#ffb648'), []);
  useFrame((_, dt) => {
    if (!match.now) return;
    const { positions, colors, heat, last, next } = data;
    const [x, y, f] = match.now.ball;
    next.set(x, y, -f);
    const gap = next.distanceTo(last);
    const speed = gap / Math.max(dt, 0.001);
    if (gap < 3 && speed > 2) {
      const steps = Math.min(Math.ceil(gap / 0.07), 14);
      for (let i = 1; i <= steps; i++) {
        const n = data.head++ % TRAIL;
        for (let k = 0; k < 3; k++) positions[n * 3 + k] = last.getComponent(k) + (next.getComponent(k) - last.getComponent(k)) * (i / steps);
        heat[n] = Math.min((speed - 2) / 8, 1);
      }
    }
    last.copy(next);
    for (let n = 0; n < TRAIL; n++) {
      heat[n] *= Math.exp(-dt * 5);
      colors[n * 3] = color.r * heat[n];
      colors[n * 3 + 1] = color.g * heat[n];
      colors[n * 3 + 2] = color.b * heat[n];
    }
    points.current.geometry.attributes.position.needsUpdate = true;
    points.current.geometry.attributes.color.needsUpdate = true;
  });
  return (
    <points ref={points} frustumCulled={false}>
      <bufferGeometry>
        <bufferAttribute attach="attributes-position" args={[data.positions, 3]} />
        <bufferAttribute attach="attributes-color" args={[data.colors, 3]} />
      </bufferGeometry>
      <pointsMaterial size={0.17} vertexColors transparent blending={AdditiveBlending} depthWrite={false} />
    </points>
  );
};

const PIECES = 420;
const KINDS = { grass: ['#2f9a4a', '#46b85f', '#1f6b34'], confetti: ['#fb9718', '#f4f7ee', '#15d1e9', '#ffd23f'] };

// Grass kicked up by the boots, and confetti for the goal.
const Pieces = () => {
  const mesh = useRef();
  const dummy = useMemo(() => new Object3D(), []);
  const pool = useMemo(
    () => Array.from({ length: PIECES }, () => ({ life: 0, p: new Vector3(), v: new Vector3(), spin: 0, size: 0, drag: 0 })),
    [],
  );
  const state = useRef({ next: 0, move: null, t: 0 });

  const burst = (kind, count, [x, y, f], spread, up) => {
    for (let i = 0; i < count; i++) {
      const index = state.current.next++ % PIECES;
      const piece = pool[index];
      const angle = Math.random() * Math.PI * 2;
      const r = Math.random() * spread;
      piece.p.set(x, y, -f);
      piece.v.set(Math.cos(angle) * r, up * (0.4 + Math.random() * 0.8), Math.sin(angle) * r);
      piece.life = kind === 'grass' ? 0.6 + Math.random() * 0.3 : 3 + Math.random() * 2;
      piece.size = kind === 'grass' ? 0.018 + Math.random() * 0.02 : 0.07 + Math.random() * 0.05;
      piece.drag = kind === 'grass' ? 0.5 : 2.2;
      piece.spin = Math.random() * 12;
      const palette = KINDS[kind];
      mesh.current.setColorAt(index, new Color(palette[Math.floor(Math.random() * palette.length)]));
    }
    mesh.current.instanceColor.needsUpdate = true;
  };

  useFrame((_, delta) => {
    const dt = Math.min(delta, 0.05);
    const s = state.current;
    if (match.move && match.now) {
      if (s.move !== match.move || match.t < s.t) {
        s.move = match.move;
        s.t = 0;
      }
      const passed = (time) => s.t < time && match.t >= time;
      const [x, , f] = match.now.ball;
      match.move.touches.forEach((time) => passed(time) && burst('grass', 22, [x, 0.04, f], 1.2, 2.2));
      if (match.index === STOPS.length - 2 && passed(SHOT.goal)) {
        for (const side of [-1, 1]) burst('confetti', 130, [side * 4.6, 0.3, 51], 3.6, 8);
      }
      s.t = match.t;
    } else {
      s.move = null;
    }
    pool.forEach((piece, i) => {
      if (piece.life > 0) {
        piece.life -= dt;
        piece.v.y -= (piece.drag > 1 ? 4.5 : 9.8) * dt;
        piece.v.multiplyScalar(Math.exp(-piece.drag * dt * 0.5));
        piece.p.addScaledVector(piece.v, dt);
        if (piece.p.y < 0.01) piece.p.y = 0.01;
      }
      const size = piece.life > 0 ? piece.size * Math.min(piece.life * 4, 1) : 0;
      dummy.position.copy(piece.p);
      dummy.scale.set(size, size * 1.6, size);
      dummy.rotation.set(piece.spin + piece.life * 5, piece.spin * 2 + piece.life * 3, 0);
      dummy.updateMatrix();
      mesh.current.setMatrixAt(i, dummy.matrix);
    });
    mesh.current.instanceMatrix.needsUpdate = true;
  });

  return (
    <instancedMesh ref={mesh} args={[undefined, undefined, PIECES]} frustumCulled={false}>
      <boxGeometry args={[1, 1, 0.12]} />
      <meshStandardMaterial roughness={0.8} />
    </instancedMesh>
  );
};

const Effects = () => (
  <>
    <Trail />
    <Pieces />
  </>
);

export default Effects;
