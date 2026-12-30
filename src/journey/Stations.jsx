import { useEffect, useMemo, useRef } from 'react';
import { useFrame, useLoader } from '@react-three/fiber';
import { AdditiveBlending, DoubleSide, SRGBColorSpace, TextureLoader } from 'three';
import { ballCurve, journey, LAST, STOPS } from './path';
import {
  bannerTexture,
  canvasTexture,
  CODE_LENGTH,
  COLORS,
  drawCode,
  glowTexture,
  iconTexture,
  stepTexture,
  tileTexture,
} from './textures';

// Runs an animation only while its stop is close enough to be seen.
const useStopFrame = (stop, still, animate) => {
  const drawn = useRef(false);
  useFrame(({ clock }, dt) => {
    if (Math.abs(journey.u - stop) > 1.5) return;
    if (still && drawn.current) return;
    drawn.current = true;
    animate(still ? 1000 : clock.elapsedTime, still ? 0 : dt);
  });
};

const Portrait = ({ still }) => {
  const photo = useLoader(TextureLoader, '/images/paschal-portrait.webp');
  const banner = useMemo(
    () => bannerTexture(['DEVELOPER', 'FAST LEARNER', 'ADAPTABLE']),
    [],
  );
  const hexagons = useRef();
  const text = useRef();
  photo.colorSpace = SRGBColorSpace;
  useStopFrame(0, still, (time) => {
    hexagons.current.children[0].rotation.z = time * 0.2;
    hexagons.current.children[1].rotation.z = -time * 0.14;
    text.current.rotation.y = -time * 0.25;
  });
  return (
    <group scale={0.92}>
      <mesh>
        <circleGeometry args={[2.15, 64]} />
        <meshBasicMaterial map={photo} transparent />
      </mesh>
      <group ref={hexagons} position-z={-0.3}>
        <mesh>
          <torusGeometry args={[2.75, 0.06, 8, 6]} />
          <meshBasicMaterial color={COLORS.cyan} />
        </mesh>
        <mesh position-z={-0.6}>
          <torusGeometry args={[3.1, 0.04, 8, 6]} />
          <meshBasicMaterial color={COLORS.orange} />
        </mesh>
      </group>
      <group rotation={[0.16, 0, -0.12]} position-y={-1.45}>
        <mesh ref={text}>
          <cylinderGeometry args={[3.1, 3.1, 0.95, 64, 1, true]} />
          <meshBasicMaterial map={banner} transparent depthWrite={false} />
        </mesh>
      </group>
    </group>
  );
};

const Laptop = ({ still }) => {
  const group = useRef();
  const lastTyped = useRef(-1);
  const screen = useMemo(() => canvasTexture(1024, 640, (ctx, w, h) => drawCode(ctx, w, h, 0)), []);
  useStopFrame(1, still, (time) => {
    group.current.rotation.y = 0.35 + (still ? 0 : Math.sin(time * 0.5) * 0.15);
    group.current.position.y = still ? 0 : Math.sin(time * 0.9) * 0.12;
    // Type the program out, hold it, start again.
    const typed = still ? CODE_LENGTH : Math.min(Math.floor((time * 16) % (CODE_LENGTH + 90)), CODE_LENGTH);
    if (typed === lastTyped.current) return;
    lastTyped.current = typed;
    drawCode(screen.image.getContext('2d'), 1024, 640, typed);
    screen.needsUpdate = true;
  });
  return (
    <group ref={group}>
      <group position={[0, -1.3, 0]} rotation-x={0.12}>
        <mesh>
          <boxGeometry args={[4.6, 0.16, 3]} />
          <meshStandardMaterial color={COLORS.white} roughness={0.4} metalness={0.3} />
        </mesh>
        {[0, 1, 2, 3].map((row) =>
          Array.from({ length: 11 }, (_, key) => (
            <mesh key={`${row}-${key}`} position={[(key - 5) * 0.37, 0.1, -1.05 + row * 0.36]}>
              <boxGeometry args={[0.3, 0.06, 0.28]} />
              <meshStandardMaterial color={COLORS.brown} />
            </mesh>
          )),
        )}
        <mesh position={[0, 0.09, 0.95]}>
          <boxGeometry args={[1.4, 0.02, 0.75]} />
          <meshStandardMaterial color="#cbb9b0" />
        </mesh>
        <group position={[0, 0.08, -1.5]} rotation-x={-0.22}>
          <mesh position-y={1.5}>
            <boxGeometry args={[4.6, 3, 0.12]} />
            <meshStandardMaterial color={COLORS.white} roughness={0.4} metalness={0.3} />
          </mesh>
          <mesh position={[0, 1.5, 0.07]}>
            <planeGeometry args={[4.35, 2.72]} />
            <meshBasicMaterial map={screen} />
          </mesh>
        </group>
      </group>
    </group>
  );
};

const Skills = ({ still }) => {
  const icons = useMemo(
    () => [...document.querySelectorAll('[data-skill-icon] svg')].map(iconTexture),
    [],
  );
  const tokens = useRef();
  const core = useRef();
  useStopFrame(2, still, (time) => {
    core.current.rotation.set(time * 0.2, time * 0.3, 0);
    tokens.current.children.forEach((token, i) => {
      const angle = (i / icons.length) * Math.PI * 2 + time * 0.3;
      token.position.set(Math.cos(angle) * 2.9, Math.sin(angle) * 2.3, Math.sin(angle * 2) * 0.8);
      token.rotation.set(0, Math.sin(time * 0.8 + i) * 0.45, 0);
    });
  });
  return (
    <group>
      <group ref={core}>
        <mesh>
          <icosahedronGeometry args={[1.15, 1]} />
          <meshBasicMaterial color={COLORS.cyan} wireframe />
        </mesh>
        <mesh>
          <icosahedronGeometry args={[0.7, 0]} />
          <meshStandardMaterial color={COLORS.orange} flatShading />
        </mesh>
      </group>
      <group ref={tokens}>
        {icons.map((icon, i) => (
          <group key={i}>
            <mesh rotation-x={Math.PI / 2}>
              <cylinderGeometry args={[0.78, 0.78, 0.22, 6]} />
              <meshStandardMaterial color={COLORS.brown} flatShading />
            </mesh>
            <mesh position-z={0.13}>
              <planeGeometry args={[0.85, 0.85]} />
              <meshBasicMaterial map={icon} transparent />
            </mesh>
          </group>
        ))}
      </group>
    </group>
  );
};

const STEPS = [
  { year: '2021', label: 'Intern Hack', color: COLORS.white, height: 1.2 },
  { year: '2024', label: 'Freelance', color: COLORS.orange, height: 2.3 },
  { year: '2025', label: 'Apple', color: COLORS.cyan, height: 3.4 },
];

const Steps = ({ still }) => {
  const labels = useMemo(() => STEPS.map((s) => stepTexture(s.year, s.label, s.color)), []);
  const group = useRef();
  useStopFrame(3, still, (time) => {
    group.current.rotation.y = 0.3 + (still ? 0 : Math.sin(time * 0.4) * 0.12);
    group.current.children.forEach((step, i) => {
      step.position.y = still ? 0 : Math.sin(time * 1.1 - i * 0.7) * 0.1;
    });
  });
  return (
    <group ref={group}>
      {STEPS.map((step, i) => (
        <group key={step.year}>
          <mesh position={[(i - 1) * 2, -2 + step.height / 2, 0]}>
            <boxGeometry args={[1.9, step.height, 1.9]} />
            <meshStandardMaterial color={step.color} roughness={0.6} />
          </mesh>
          <mesh position={[(i - 1) * 2, -2 + step.height - 0.58, 0.96]}>
            <planeGeometry args={[1.8, 0.9]} />
            <meshBasicMaterial map={labels[i]} />
          </mesh>
        </group>
      ))}
    </group>
  );
};

const Bar = ({ from, to, color }) => {
  const dx = to[0] - from[0];
  const dy = to[1] - from[1];
  return (
    <mesh
      position={[(from[0] + to[0]) / 2, (from[1] + to[1]) / 2, 0]}
      rotation-z={Math.atan2(dy, dx)}
    >
      <boxGeometry args={[Math.hypot(dx, dy) + 0.4, 0.5, 0.7]} />
      <meshStandardMaterial color={color} roughness={0.5} />
    </mesh>
  );
};

const CodeBrackets = ({ still }) => {
  const parts = useRef();
  useStopFrame(4, still, (time) => {
    parts.current.children.forEach((part, i) => {
      part.rotation.y = still ? 0.3 : Math.sin(time * 0.8 + i * 0.6) * 0.55;
      part.position.y = still ? 0 : Math.sin(time * 1.2 + i) * 0.15;
    });
  });
  return (
    <group ref={parts}>
      <group position-x={-2}>
        <Bar from={[0.6, 1.4]} to={[-0.7, 0]} color={COLORS.cyan} />
        <Bar from={[-0.7, 0]} to={[0.6, -1.4]} color={COLORS.cyan} />
      </group>
      <group>
        <Bar from={[-0.5, -1.7]} to={[0.5, 1.7]} color={COLORS.white} />
      </group>
      <group position-x={2}>
        <Bar from={[-0.6, 1.4]} to={[0.7, 0]} color={COLORS.orange} />
        <Bar from={[0.7, 0]} to={[-0.6, -1.4]} color={COLORS.orange} />
      </group>
    </group>
  );
};

const DONE = new Set([0, 1, 2, 5, 6, 8, 11, 13]);

const Calendar = ({ still }) => {
  const group = useRef();
  const days = useRef();
  useStopFrame(5, still, (time) => {
    group.current.rotation.y = 0.35 + (still ? 0 : Math.sin(time * 0.5) * 0.18);
    days.current.children.forEach((day, i) => {
      const wave = still ? 0 : Math.max(0, Math.sin(time * 1.8 - (i % 5) * 0.5 - Math.floor(i / 5) * 0.4));
      day.position.z = 0.2 + wave * 0.35;
    });
  });
  return (
    <group ref={group}>
      <mesh>
        <boxGeometry args={[4.8, 4.4, 0.25]} />
        <meshStandardMaterial color={COLORS.white} roughness={0.7} />
      </mesh>
      <mesh position={[0, 1.75, 0.03]}>
        <boxGeometry args={[4.8, 0.9, 0.27]} />
        <meshStandardMaterial color={COLORS.orange} roughness={0.7} />
      </mesh>
      {[-1.4, 0, 1.4].map((x) => (
        <mesh key={x} position={[x, 2.2, 0]} rotation-y={Math.PI / 2}>
          <torusGeometry args={[0.3, 0.06, 8, 24]} />
          <meshStandardMaterial color={COLORS.brown} />
        </mesh>
      ))}
      <group ref={days}>
        {Array.from({ length: 20 }, (_, i) => (
          <mesh key={i} position={[((i % 5) - 2) * 0.88, 0.85 - Math.floor(i / 5) * 0.82, 0.2]}>
            <boxGeometry args={[0.72, 0.66, 0.18]} />
            <meshStandardMaterial color={DONE.has(i) ? COLORS.cyan : COLORS.lightBrown} />
          </mesh>
        ))}
      </group>
    </group>
  );
};

const PLANETS = [
  { orbit: 1.35, size: 0.16, color: COLORS.white, speed: 1.5 },
  { orbit: 1.95, size: 0.26, color: COLORS.cyan, speed: 1 },
  { orbit: 2.6, size: 0.2, color: '#c8553d', speed: 0.75 },
  { orbit: 3.4, size: 0.42, color: '#d8a878', speed: 0.45, ring: true },
];

const Planets = ({ still }) => {
  const planets = useRef();
  useStopFrame(6, still, (time) => {
    planets.current.children.forEach((planet, i) => {
      const { orbit, speed } = PLANETS[i];
      const angle = time * speed + i * 1.9;
      planet.position.set(Math.cos(angle) * orbit, 0, Math.sin(angle) * orbit);
    });
  });
  return (
    <group rotation={[0.6, 0, 0.2]}>
      <mesh>
        <sphereGeometry args={[0.8, 32, 24]} />
        <meshBasicMaterial color={COLORS.orange} />
      </mesh>
      <pointLight color={COLORS.orange} intensity={25} distance={9} />
      {PLANETS.map(({ orbit }) => (
        <mesh key={orbit} rotation-x={Math.PI / 2}>
          <torusGeometry args={[orbit, 0.012, 6, 90]} />
          <meshBasicMaterial color={COLORS.white} transparent opacity={0.5} />
        </mesh>
      ))}
      <group ref={planets}>
        {PLANETS.map(({ orbit, size, color, ring }) => (
          <group key={orbit}>
            <mesh>
              <sphereGeometry args={[size, 24, 18]} />
              <meshStandardMaterial color={color} />
            </mesh>
            {ring && (
              <mesh rotation-x={1.2}>
                <ringGeometry args={[size * 1.35, size * 1.9, 40]} />
                <meshBasicMaterial color={COLORS.white} side={DoubleSide} transparent opacity={0.7} />
              </mesh>
            )}
          </group>
        ))}
      </group>
    </group>
  );
};

// PASCHAL across, CODE down, sharing the C.
const TILES = [
  ...[...'PASCHAL'].map((letter, i) => ({ letter, x: i - 3, y: 1 })),
  ...[...'ODE'].map((letter, i) => ({ letter, x: 0, y: -i })),
];
const POINTS = { P: 3, A: 1, S: 1, C: 3, H: 4, L: 1, O: 1, D: 2, E: 1 };

const Tiles = ({ still }) => {
  const faces = useMemo(() => TILES.map(({ letter }) => tileTexture(letter, POINTS[letter])), []);
  const tiles = useRef();
  useStopFrame(7, still, (time) => {
    tiles.current.children.forEach((tile, i) => {
      if (still) return;
      // Each tile takes its turn to flip over.
      const turn = Math.min(Math.max(((time * 0.9 - i * 0.18) % 6) - 4.8, 0), 1);
      tile.rotation.y = turn * turn * (3 - 2 * turn) * Math.PI * 2;
      tile.position.z = Math.sin(time * 1.4 + i * 0.5) * 0.12;
    });
  });
  return (
    <group rotation={[-0.12, 0.28, 0]} scale={0.95}>
      <group ref={tiles}>
        {TILES.map(({ x, y }, i) => (
          <group key={i} position={[x * 0.98, y * 0.98, 0]}>
            <mesh>
              <boxGeometry args={[0.9, 0.9, 0.26]} />
              <meshStandardMaterial color={COLORS.orange} roughness={0.6} />
            </mesh>
            <mesh position-z={0.135}>
              <planeGeometry args={[0.84, 0.84]} />
              <meshBasicMaterial map={faces[i]} />
            </mesh>
          </group>
        ))}
      </group>
    </group>
  );
};

const GOAL = { width: 6, height: 3.4, depth: 1.8 };

// Net as a list of line segments, with extra points so it can bulge.
function netPositions() {
  const { width, height, depth } = GOAL;
  const lines = [];
  const cell = 0.3;
  const add = (a, b, parts) => {
    for (let i = 0; i < parts; i++) {
      for (const t of [i / parts, (i + 1) / parts]) lines.push(...a.map((v, k) => v + (b[k] - v) * t));
    }
  };
  for (let x = 0; x <= width + 0.01; x += cell) {
    add([x - width / 2, 0, -depth], [x - width / 2, height, -depth], 12);
    add([x - width / 2, height, 0], [x - width / 2, height, -depth], 1);
  }
  for (let y = 0; y <= height + 0.01; y += cell) {
    add([-width / 2, y, -depth], [width / 2, y, -depth], 20);
    for (const x of [-width / 2, width / 2]) add([x, y, 0], [x, y, -depth], 1);
  }
  for (let z = 0; z <= depth + 0.01; z += cell) {
    add([-width / 2, height, -z], [width / 2, height, -z], 1);
    for (const x of [-width / 2, width / 2]) add([x, 0, -z], [x, height, -z], 1);
  }
  return new Float32Array(lines);
}

const Goal = ({ still }) => {
  const { width, height, depth } = GOAL;
  const flat = useMemo(netPositions, []);
  const moving = useMemo(() => flat.slice(), [flat]);
  const net = useRef();
  const hit = useMemo(() => ballCurve.at(LAST).sub(STOPS[LAST]), []);
  useStopFrame(LAST, false, (time) => {
    const arrived = Math.min(Math.max((journey.u - LAST + 0.12) / 0.12, 0), 1);
    const push = arrived * 0.75;
    for (let i = 0; i < flat.length; i += 3) {
      if (flat[i + 2] > -depth + 0.01) continue;
      const d = (flat[i] - hit.x) ** 2 + (flat[i + 1] - height / 2 - hit.y) ** 2;
      const ripple = still ? 0 : Math.sin(time * 1.6 + flat[i] * 1.5) * 0.03;
      moving[i + 2] = flat[i + 2] - push * Math.exp(-d * 1.1) + ripple;
    }
    net.current.attributes.position.needsUpdate = true;
  });
  const post = <meshStandardMaterial color={COLORS.white} emissive={COLORS.white} emissiveIntensity={0.25} />;
  return (
    <group position-y={-height / 2} >
      {[-1, 1].map((s) => (
        <mesh key={s} position={[(s * width) / 2, height / 2, 0]}>
          <cylinderGeometry args={[0.09, 0.09, height, 16]} />
          {post}
        </mesh>
      ))}
      <mesh position-y={height} rotation-z={Math.PI / 2}>
        <cylinderGeometry args={[0.09, 0.09, width + 0.18, 16]} />
        {post}
      </mesh>
      <lineSegments frustumCulled={false}>
        <bufferGeometry ref={net}>
          <bufferAttribute attach="attributes-position" args={[moving, 3]} />
        </bufferGeometry>
        <lineBasicMaterial color={COLORS.white} transparent opacity={0.45} />
      </lineSegments>
    </group>
  );
};

const STATIONS = [Portrait, Laptop, Skills, Steps, CodeBrackets, Calendar, Planets, Tiles, Goal];

const Stations = ({ still }) => {
  const groups = useRef([]);
  const glow = useMemo(glowTexture, []);
  useEffect(() => () => glow.dispose(), [glow]);
  useFrame(() => {
    groups.current.forEach((group, i) => {
      if (group) group.visible = Math.abs(journey.u - i) < 1.7;
    });
  });
  return STATIONS.map((Station, i) => (
    <group key={i} position={STOPS[i]} ref={(group) => { groups.current[i] = group; }}>
      <sprite position={[-3.5, 1.5, -6]} scale={15}>
        <spriteMaterial map={glow} color={COLORS.cyan} opacity={0.3} blending={AdditiveBlending} depthWrite={false} />
      </sprite>
      <sprite position={[4, -1.5, -6]} scale={14}>
        <spriteMaterial map={glow} color={COLORS.orange} opacity={0.28} blending={AdditiveBlending} depthWrite={false} />
      </sprite>
      <Station still={still} />
    </group>
  ));
};

export default Stations;
