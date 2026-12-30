import { useEffect, useLayoutEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import { AdditiveBlending, BufferAttribute, CanvasTexture, Color, RepeatWrapping, SRGBColorSpace } from 'three';
import { GOAL } from './moves';
import { clamp } from './pose';
import { match } from './state';

const HALF_WIDTH = 34;
const HALF_LENGTH = GOAL.f;

function canvasTexture(width, height, draw) {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  draw(canvas.getContext('2d'), width, height);
  const texture = new CanvasTexture(canvas);
  texture.colorSpace = SRGBColorSpace;
  texture.anisotropy = 8;
  return texture;
}

const Grass = () => {
  const blades = useMemo(() => {
    const texture = canvasTexture(256, 256, (ctx) => {
      ctx.fillStyle = '#d9d9d9';
      ctx.fillRect(0, 0, 256, 256);
      for (let i = 0; i < 9000; i++) {
        const v = 150 + Math.random() * 105;
        ctx.fillStyle = `rgba(${v},${v},${v},0.5)`;
        ctx.fillRect(Math.random() * 256, Math.random() * 256, 1.5, 2 + Math.random() * 5);
      }
    });
    texture.wrapS = texture.wrapT = RepeatWrapping;
    texture.repeat.set(60, 4);
    return texture;
  }, []);
  const stripes = 24;
  const depth = 132 / stripes;
  return Array.from({ length: stripes }, (_, i) => (
    <mesh key={i} rotation-x={-Math.PI / 2} position={[0, 0, (i - (stripes - 1) / 2) * depth]} receiveShadow>
      <planeGeometry args={[100, depth]} />
      <meshStandardMaterial map={blades} color={i % 2 ? '#1f7f38' : '#176a2d'} roughness={1} />
    </mesh>
  ));
};

const Chalk = ({ children, ...props }) => (
  <mesh rotation-x={-Math.PI / 2} position-y={0.006} renderOrder={1} receiveShadow {...props}>
    {children}
    <meshStandardMaterial color="#f4f7ee" roughness={1} polygonOffset polygonOffsetFactor={-4} polygonOffsetUnits={-4} depthWrite={false} />
  </mesh>
);
const Line = ({ x = 0, z = 0, w, l }) => (
  <Chalk position={[x, 0.006, z]}><planeGeometry args={[w, l]} /></Chalk>
);
const Box = ({ width, depth, end }) => (
  <>
    <Line z={end * (HALF_LENGTH - depth)} w={width} l={0.12} />
    {[-1, 1].map((s) => <Line key={s} x={(s * width) / 2} z={end * (HALF_LENGTH - depth / 2)} w={0.12} l={depth} />)}
  </>
);
const Markings = () => (
  <>
    <Line w={HALF_WIDTH * 2} l={0.12} />
    <Chalk><ringGeometry args={[9.09, 9.21, 96]} /></Chalk>
    <Chalk><circleGeometry args={[0.16, 24]} /></Chalk>
    {[-1, 1].map((s) => (
      <group key={s}>
        <Line x={s * HALF_WIDTH} w={0.12} l={HALF_LENGTH * 2} />
        <Line z={s * HALF_LENGTH} w={HALF_WIDTH * 2} l={0.12} />
        <Box end={s} width={40.3} depth={16.5} />
        <Box end={s} width={18.3} depth={5.5} />
        <Chalk position={[0, 0.006, s * (HALF_LENGTH - 11)]}><circleGeometry args={[0.13, 20]} /></Chalk>
      </group>
    ))}
  </>
);

// One stand is a flat slope filled with people, drawn as points of light.
const crowdShader = {
  vertexShader: `attribute float seed; attribute vec3 tint; uniform float time; uniform float scale; varying vec3 vTint; varying float vFlash;
    void main() {
      vec3 p = position;
      p.y += 0.22 * abs(sin(time * (1.5 + seed) + seed * 40.0));
      vec4 view = modelViewMatrix * vec4(p, 1.0);
      gl_Position = projectionMatrix * view;
      vFlash = step(0.9992, fract(seed * 91.7 + floor(time * 5.0 + seed * 7.0) * 0.1373));
      vTint = tint;
      gl_PointSize = (0.44 + vFlash * 0.35) * scale / -view.z;
    }`,
  fragmentShader: `varying vec3 vTint; varying float vFlash;
    void main() {
      float d = length(gl_PointCoord - 0.5);
      if (d > 0.5) discard;
      gl_FragColor = vec4(mix(vTint, vec3(1.0), vFlash), 1.0);
      #include <colorspace_fragment>
    }`,
};
const STANDS = [
  { position: [-41, 0, 0], turn: Math.PI / 2, length: 118 },
  { position: [41, 0, 0], turn: -Math.PI / 2, length: 118 },
  { position: [0, 0, -61], turn: 0, length: 84 },
  { position: [0, 0, 61], turn: Math.PI, length: 84 },
];
const Stand = ({ position, turn, length, uniforms }) => {
  const { positions, seeds, tints } = useMemo(() => {
    const seats = [];
    const colors = ['#fb9718', '#fb9718', '#c9d6cf', '#5f7d72', '#30473f', '#30473f', '#15a9bd', '#8b5a3c'].map((c) => new Color(c));
    const tint = [];
    for (let row = 0; row < 24; row++) {
      for (let i = 0; i < length / 0.62; i++) {
        if (Math.random() < 0.12) continue;
        seats.push((i * 0.62 - length / 2) + Math.random() * 0.2, 2.2 + row * 0.68, -row * 0.95);
        const c = colors[Math.floor(Math.random() * colors.length)];
        const shade = (0.16 + Math.random() * 0.3) * (1 - row * 0.02);
        tint.push(c.r * shade, c.g * shade, c.b * shade);
      }
    }
    return {
      positions: new Float32Array(seats),
      tints: new Float32Array(tint),
      seeds: Float32Array.from({ length: seats.length / 3 }, Math.random),
    };
  }, [length]);
  return (
    <group position={position} rotation-y={turn}>
      <mesh position={[0, 9.3, -11.2]} rotation-x={-Math.PI / 2 + Math.atan2(0.68, 0.95)}>
        <planeGeometry args={[length + 4, 30]} />
        <meshBasicMaterial color="#071410" />
      </mesh>
      <mesh position={[0, 21, -19]}>
        <boxGeometry args={[length + 6, 0.5, 14]} />
        <meshBasicMaterial color="#0b1f19" />
      </mesh>
      <mesh position={[0, 20.8, -12]}>
        <boxGeometry args={[length + 6, 0.16, 0.2]} />
        <meshBasicMaterial color="#e9fff1" toneMapped={false} />
      </mesh>
      <points frustumCulled={false}>
        <bufferGeometry>
          <bufferAttribute attach="attributes-position" args={[positions, 3]} />
          <bufferAttribute attach="attributes-tint" args={[tints, 3]} />
          <bufferAttribute attach="attributes-seed" args={[seeds, 1]} />
        </bufferGeometry>
        <shaderMaterial uniforms={uniforms} {...crowdShader} />
      </points>
    </group>
  );
};

const BOARD = ['PASCHAL', 'REACT', 'NEXT.JS', 'PYTHON', 'POSTGRESQL', 'FASTAPI', 'AWS', 'DOCKER'];
const Boards = ({ still }) => {
  const texture = useMemo(() => {
    const t = canvasTexture(4096, 64, (ctx, w) => {
      ctx.fillStyle = '#04100c';
      ctx.fillRect(0, 0, w, 64);
      ctx.font = '700 54px "Barlow Condensed", sans-serif';
      ctx.textAlign = 'center';
      BOARD.forEach((word, i) => {
        ctx.fillStyle = i % 2 ? '#f4f7ee' : '#fb9718';
        ctx.fillText(word, ((i + 0.5) * w) / BOARD.length, 51);
      });
    });
    t.wrapS = RepeatWrapping;
    t.repeat.set(1.6, 1);
    return t;
  }, []);
  useFrame((_, dt) => {
    if (!still) texture.offset.x += Math.min(dt, 0.1) * 0.02;
  });
  return STANDS.map(({ position: [x, , z], turn, length }) => (
    <mesh key={`${x}${z}`} position={[x * 0.92, 0.5, z * 0.94]} rotation-y={turn}>
      <planeGeometry args={[length - 6, 1]} />
      <meshBasicMaterial map={texture} />
    </mesh>
  ));
};

const Floodlights = () => {
  const glow = useMemo(
    () => canvasTexture(128, 128, (ctx) => {
      const g = ctx.createRadialGradient(64, 64, 0, 64, 64, 64);
      g.addColorStop(0, 'rgba(255,255,255,1)');
      g.addColorStop(0.15, 'rgba(235,255,240,0.65)');
      g.addColorStop(0.5, 'rgba(190,240,210,0.14)');
      g.addColorStop(1, 'rgba(190,240,210,0)');
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, 128, 128);
    }),
    [],
  );
  useEffect(() => () => glow.dispose(), [glow]);
  return [[-1, -1], [1, -1], [-1, 1], [1, 1]].map(([sx, sz]) => (
    <group key={`${sx}${sz}`} position={[sx * 47, 0, sz * 66]}>
      <mesh position-y={17}>
        <cylinderGeometry args={[0.35, 0.6, 34, 8]} />
        <meshBasicMaterial color="#12291f" />
      </mesh>
      <group position-y={34} rotation-y={Math.atan2(-sx, -sz)}>
        {Array.from({ length: 12 }, (_, i) => (
          <mesh key={i} position={[((i % 4) - 1.5) * 1.7, (Math.floor(i / 4) - 1) * 1.5, 0]}>
            <circleGeometry args={[0.62, 16]} />
            <meshBasicMaterial color="#ffffff" toneMapped={false} fog={false} />
          </mesh>
        ))}
      </group>
      <sprite position={[0, 34, 0]} scale={44}>
        <spriteMaterial map={glow} blending={AdditiveBlending} depthWrite={false} fog={false} />
      </sprite>
    </group>
  ));
};

function netLines() {
  const { width, height, depth } = GOAL;
  const lines = [];
  const cell = 0.2;
  const add = (a, b, parts) => {
    for (let i = 0; i < parts; i++) {
      for (const s of [i / parts, (i + 1) / parts]) lines.push(...a.map((v, k) => v + (b[k] - v) * s));
    }
  };
  const half = width / 2;
  for (let x = -half; x <= half + 0.01; x += cell) {
    add([x, 0, -depth], [x, height, -depth], 12);
    add([x, height, 0], [x, height, -depth], 1);
  }
  for (let y = 0; y <= height + 0.01; y += cell) {
    add([-half, y, -depth], [half, y, -depth], 36);
    for (const x of [-half, half]) add([x, y, 0], [x, y, -depth], 1);
  }
  for (let z = 0; z <= depth + 0.01; z += cell) {
    add([-half, height, -z], [half, height, -z], 1);
    for (const x of [-half, half]) add([x, 0, -z], [x, height, -z], 1);
  }
  return new Float32Array(lines);
}

const Goal = ({ end = 1 }) => {
  const { width, height, depth } = GOAL;
  const geometry = useRef();
  const flat = useMemo(netLines, []);
  const pushed = useRef(0);
  const hit = useRef([0, 0]);
  useLayoutEffect(() => {
    geometry.current.setAttribute('position', new BufferAttribute(flat.slice(), 3));
  }, [flat]);
  useFrame(() => {
    if (end < 0) return;
    // The net gives when the ball arrives, then springs back.
    const shot = match.move?.shot;
    const s = shot ? match.t - shot.goal + 0.08 : -1;
    const push = s > 0 ? clamp(s / 0.12) * Math.exp(-s * 1.4) * (0.75 + 0.35 * Math.cos(s * 9)) : 0;
    if (push < 0.002 && pushed.current < 0.002) return;
    pushed.current = push;
    const { array } = geometry.current.attributes.position;
    if (shot) hit.current = shot.target;
    const [bx, by] = hit.current;
    for (let i = 0; i < flat.length; i += 3) {
      if (flat[i + 2] > -depth + 0.01) continue;
      const d = (flat[i] - bx) ** 2 + (flat[i + 1] - by) ** 2;
      array[i + 2] = flat[i + 2] - push * Math.exp(-d * 0.9);
    }
    geometry.current.attributes.position.needsUpdate = true;
  });
  const paint = <meshStandardMaterial color="#ffffff" roughness={0.35} emissive="#ffffff" emissiveIntensity={0.15} />;
  return (
    <group position-z={-end * HALF_LENGTH} rotation-y={end > 0 ? 0 : Math.PI}>
      {[-1, 1].map((s) => (
        <mesh key={s} position={[(s * width) / 2, height / 2, 0]} castShadow>
          <cylinderGeometry args={[0.06, 0.06, height, 14]} />
          {paint}
        </mesh>
      ))}
      <mesh position-y={height} rotation-z={Math.PI / 2} castShadow>
        <cylinderGeometry args={[0.06, 0.06, width + 0.12, 14]} />
        {paint}
      </mesh>
      <lineSegments frustumCulled={false}>
        <bufferGeometry ref={geometry} />
        <lineBasicMaterial color="#ffffff" transparent opacity={0.4} />
      </lineSegments>
    </group>
  );
};

const Stadium = ({ still }) => {
  const uniforms = useMemo(() => ({ time: { value: 0 }, scale: { value: 800 } }), []);
  useFrame(({ size, viewport, camera }, dt) => {
    if (!still) uniforms.time.value += Math.min(dt, 0.1);
    uniforms.scale.value = (size.height * viewport.dpr) / (2 * Math.tan((camera.fov * Math.PI) / 360));
  });
  return (
    <group>
      <Grass />
      <Markings />
      {STANDS.map((stand) => <Stand key={stand.position.join()} {...stand} uniforms={uniforms} />)}
      <Boards still={still} />
      <Floodlights />
      <Goal />
      <Goal end={-1} />
    </group>
  );
};

export default Stadium;
