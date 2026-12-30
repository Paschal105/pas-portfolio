import { Suspense, useEffect, useMemo, useRef } from 'react';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { MathUtils, Vector3 } from 'three';
import Ball from './Ball';
import Stations from './Stations';
import Track from './Track';
import { journey, LAST, readScroll, sideOf, stopCurve } from './path';
import { COLORS } from './textures';

const { damp, lerp, clamp } = MathUtils;

// Flies the camera along the path as the page scrolls.
const CameraRig = ({ still }) => {
  const { camera, size } = useThree();
  const pointer = useRef({ x: 0, y: 0, sx: 0, sy: 0 });
  const sections = useMemo(() => [...document.querySelectorAll('[data-stop]')], []);
  const tmp = useMemo(() => ({ look: new Vector3(), a: new Vector3(), b: new Vector3() }), []);

  useEffect(() => {
    journey.u = still ? Math.round(readScroll(sections)) : readScroll(sections);
    if (still) return undefined;
    const move = (e) => {
      if (e.pointerType !== 'mouse') return;
      pointer.current.x = e.clientX / window.innerWidth - 0.5;
      pointer.current.y = e.clientY / window.innerHeight - 0.5;
    };
    window.addEventListener('pointermove', move);
    return () => window.removeEventListener('pointermove', move);
  }, [sections, still]);

  useFrame((_, delta) => {
    const dt = Math.min(delta, 0.1);
    const target = readScroll(sections);
    // With reduced motion the view cuts between stops instead of flying.
    journey.u = still ? Math.round(target) : damp(journey.u, target, 4.5, dt);
    if (Math.abs(journey.u - target) < 0.0005) journey.u = target;

    const { u } = journey;
    const i = Math.min(Math.floor(u), LAST - 1);
    const f = u - i;
    const flight = Math.sin(clamp(f, 0, 1) * Math.PI);
    const wide = size.width >= 1024;
    // Narrow screens need more distance for the object to fit.
    const distance = wide ? 11 : clamp(8.6 / (size.width / size.height), 11, 19);

    const p = pointer.current;
    p.sx = damp(p.sx, p.x, 3, dt);
    p.sy = damp(p.sy, p.y, 3, dt);

    stopCurve.at(u, camera.position);
    camera.position.x += p.sx * 1.6;
    camera.position.y += 0.6 - p.sy;
    camera.position.z += distance;

    stopCurve.at(Math.min(u + 0.22 * flight, LAST), tmp.look);
    camera.lookAt(tmp.look);

    // Lean into the turns and widen the lens at speed.
    stopCurve.at(u - 0.05, tmp.a);
    stopCurve.at(u + 0.05, tmp.b);
    camera.rotateZ(clamp((tmp.a.x - tmp.b.x) * 0.1, -0.25, 0.25) * flight);
    camera.fov = 45 + 20 * flight;

    // Slide the picture aside to leave room for the text.
    const side = lerp(sideOf(i), sideOf(i + 1), f * f * (3 - 2 * f));
    camera.setViewOffset(
      size.width,
      size.height,
      wide ? -side * size.width * 0.23 : 0,
      wide ? 0 : size.height * 0.21,
      size.width,
      size.height,
    );
  });
  return null;
};

const Scene = ({ still }) => (
  <Canvas flat dpr={[1, 1.75]} camera={{ fov: 45, near: 0.1, far: 90 }}>
    <color attach="background" args={[COLORS.darkBrown]} />
    <fog attach="fog" args={[COLORS.darkBrown, 18, 58]} />
    <ambientLight intensity={1.5} />
    <directionalLight position={[5, 8, 10]} intensity={2.2} />
    <directionalLight position={[-8, 2, 4]} intensity={0.8} color={COLORS.cyan} />
    <CameraRig still={still} />
    <Track still={still} />
    <Ball still={still} />
    <Suspense fallback={null}>
      <Stations still={still} />
    </Suspense>
  </Canvas>
);

export default Scene;
