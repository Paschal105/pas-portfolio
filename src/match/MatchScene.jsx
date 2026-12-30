import { useEffect, useRef } from 'react';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { MathUtils } from 'three';
import Ball from './Ball';
import Effects from './Effects';
import Footballer from './Footballer';
import Stadium from './Stadium';
import { advance, match } from './state';

const NIGHT = '#06140f';

const PASCHAL = { shirt: '#fb8c0a', shorts: '#11261d', socks: '#fb8c0a', boots: '#f4f7ee', print: '#ffffff', skin: '#8d5a3c', hair: '#0d0907' };
const DEFENDER = { shirt: '#0fa9c0', shorts: '#f4f7ee', socks: '#0fa9c0', boots: '#1a1a1a', print: '#ffffff', skin: '#c98f6b', hair: '#3a2114' };
const KEEPER = { shirt: '#7c4ddb', sleeves: '#7c4ddb', shorts: '#2a1a52', socks: '#7c4ddb', boots: '#f4f7ee', gloves: '#e8ff5a', print: '#ffffff', skin: '#d9a883', hair: '#1b120d' };

// Plays the match forward and points the camera.
const Director = ({ still }) => {
  const { camera, size } = useThree();
  const aside = useRef(1);
  const sun = useRef();
  const sunSide = useRef(-6);

  useEffect(() => {
    match.ready = true;
    return () => { match.ready = false; };
  }, []);

  useFrame((_, delta) => {
    const dt = Math.min(delta, 0.05);
    advance(dt, still);
    const [x, y, f, lx, ly, lf, angle] = match.now.camera;
    const wide = size.width >= 1024;
    camera.position.set(x, y, -f);
    camera.lookAt(lx, ly, -lf);
    camera.fov = wide ? angle : angle + 14;

    // On a page the player stands beside the text; during a move he gets the whole screen.
    aside.current = still ? 1 : MathUtils.damp(aside.current, match.move ? 0 : 1, 5, dt);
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
    <Director still={still} />
    <Stadium still={still} />
    <Footballer role="player" kit={PASCHAL} name="PASCHAL" number="10" />
    <Footballer role="defender" kit={DEFENDER} name="BUG" number="404" />
    <Footballer role="keeper" kit={KEEPER} name="DEADLINE" number="1" />
    <Ball />
    <Effects />
  </Canvas>
);

export default MatchScene;
