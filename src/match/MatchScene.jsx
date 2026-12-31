import { Suspense, useEffect, useRef } from 'react';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { MathUtils } from 'three';
import Ball from './Ball';
import Effects from './Effects';
import Footballer from './Footballer';
import { AWAY, AWAY_KEEPER, HOME } from './kit';
import { advanceSquad } from './team';
import Squad from './Squad';
import Crowd from './Crowd';
import Stadium from './Stadium';
import { preloadSound } from './sound';
import { advance, match } from './state';

const NIGHT = '#06140f';

// On a slow device, draw fewer pixels rather than fewer frames.
const SHARPNESS = [1.75, 1.3, 1, 0.75];
const KeepUp = () => {
  const setDpr = useThree((state) => state.setDpr);
  const seen = useRef({ frames: 0, time: 0, level: 0 });
  useFrame((_, delta) => {
    const s = seen.current;
    if (delta > 0.25) return; // loading, or the tab was hidden
    s.frames += 1;
    s.time += delta;
    if (s.frames < 90) return;
    if (s.time / s.frames > 1 / 40 && s.level < SHARPNESS.length - 1) {
      s.level += 1;
      setDpr(Math.min(window.devicePixelRatio, SHARPNESS[s.level]));
    }
    s.frames = s.time = 0;
  });
  return null;
};

// Plays the match forward and points the camera.
const Director = ({ still }) => {
  const { camera, size } = useThree();
  const aside = useRef(1);
  const sun = useRef();
  const sunSide = useRef(-6);

  useEffect(() => {
    match.ready = true;
    if (!still) preloadSound();
    return () => { match.ready = false; };
  }, [still]);

  useFrame((_, delta) => {
    const dt = Math.min(delta, 0.05);
    advance(dt, still);
    advanceSquad(dt, still);
    const [x, y, f, lx, ly, lf, angle] = match.now.camera;
    const wide = size.width >= 1024;
    camera.position.set(x, y, -f);
    camera.lookAt(lx, ly, -lf);
    camera.fov = wide ? angle : angle + 14;

    // On a page the player stands beside the text; during a move he gets the whole screen.
    aside.current = still ? 1 : MathUtils.damp(aside.current, match.move && !match.idle ? 0 : 1, 5, dt);
    const w = aside.current;
    camera.setViewOffset(size.width, size.height, wide ? -0.24 * size.width * w : 0, wide ? 0 : 0.2 * size.height * w, size.width, size.height);

    const { player } = match.now;
    // Keep the main light on the camera's side, so faces are lit.
    sunSide.current = MathUtils.damp(sunSide.current, f > player.f ? -6 : 6, 3, dt);
    sun.current.position.set(player.x + 7, 14, -player.f + sunSide.current);
    sun.current.target.position.set(player.x, 0, -player.f - 2);
    sun.current.target.updateMatrixWorld();
  });

  return (
    <directionalLight ref={sun} castShadow intensity={3.4} color="#f3fff6" shadow-mapSize={[2048, 2048]} shadow-bias={-0.0004} shadow-normalBias={0.02}>
      <orthographicCamera attach="shadow-camera" args={[-13, 13, 13, -13, 1, 40]} />
    </directionalLight>
  );
};

const MatchScene = ({ still }) => (
  <Canvas shadows dpr={[1, 1.75]} camera={{ near: 0.08, far: 220 }}>
    <color attach="background" args={[NIGHT]} />
    <fog attach="fog" args={[NIGHT, 45, 170]} />
    <hemisphereLight args={['#dff5ff', '#1d5a33', 1.5]} />
    <directionalLight position={[-20, 16, 25]} intensity={1.4} color="#cfeaff" />
    <directionalLight position={[10, 10, -40]} intensity={1.1} color="#ffe2b8" />
    {!still && <KeepUp />}
    <Suspense fallback={null}>
      <Footballer role="player" model="player" kit={HOME} name="PASCHAL" number="10" />
      <Director still={still} />
      <Stadium still={still} />
      <Ball />
      <Effects />
    </Suspense>
    <Suspense fallback={null}>
      <Footballer role="defender" model="b" kit={AWAY} name="EMEKA" number="5" />
      <Footballer role="mate" model="a" kit={HOME} name="TUNDE" number="7" />
      <Footballer role="second" model="c" kit={AWAY} name="DAYO" number="4" />
      <Footballer role="third" model="a" kit={AWAY} name="KENE" number="8" />
      <Footballer role="keeper" model="keeper" kit={AWAY_KEEPER} name="LANRE" number="1" />
    </Suspense>
    <Suspense fallback={null}>
      <Squad />
    </Suspense>
    <Suspense fallback={null}>
      <Crowd still={still} />
    </Suspense>
  </Canvas>
);

export default MatchScene;
