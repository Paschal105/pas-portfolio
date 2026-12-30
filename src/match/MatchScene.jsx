import { Suspense, useEffect, useRef } from 'react';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { MathUtils } from 'three';
import Ball from './Ball';
import Effects from './Effects';
import Footballer from './Footballer';
import Stadium from './Stadium';
import { preloadSound } from './sound';
import { advance, match } from './state';

const NIGHT = '#06140f';

// Paschal against himself, in Nigeria's colours: green at home, white away.
const HOME = { shirt: '#00a859', pattern: '#00944c', sleeve: '#ffffff', trim: '#ffffff', shorts: '#ffffff', socks: '#00a859', boots: '#ffffff' };
const AWAY = { shirt: '#f6f8f4', pattern: '#e3ebe3', sleeve: '#00944c', trim: '#00753d', shorts: '#f6f8f4', socks: '#f6f8f4', boots: '#3a3a3a' };
const AWAY_KEEPER = { ...AWAY, gloves: '#00a859' };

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
    <Suspense fallback={null}>
      <Footballer role="player" model="player" kit={HOME} name="PASCHAL" number="10" />
      <Director still={still} />
      <Stadium still={still} />
      <Ball />
      <Effects />
    </Suspense>
    <Suspense fallback={null}>
      <Footballer role="defender" model="player" kit={AWAY} name="PASCHAL" number="10" />
      <Footballer role="mate" model="player" kit={HOME} name="PASCHAL" number="7" />
      <Footballer role="second" model="player" kit={AWAY} name="PASCHAL" number="4" />
      <Footballer role="third" model="player" kit={AWAY} name="PASCHAL" number="8" />
      <Footballer role="keeper" model="keeper" kit={AWAY_KEEPER} name="PASCHAL" number="1" />
    </Suspense>
  </Canvas>
);

export default MatchScene;
