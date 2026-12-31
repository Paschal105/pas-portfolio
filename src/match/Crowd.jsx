import { useMemo } from 'react';
import { useFrame, useLoader } from '@react-three/fiber';
import { AdditiveBlending, BufferAttribute, BufferGeometry, DoubleSide, InstancedBufferAttribute, InstancedBufferGeometry, LinearMipmapLinearFilter, PlaneGeometry, ShaderMaterial, SRGBColorSpace, TextureLoader } from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { advanceCrowd, mood } from './mood';
import { canvasTexture, STANDS } from './ground';

const ROWS = 24;
const SEAT = 0.62;
const PEOPLE = 10; // rows of public/images/fans.webp
const POSES = 8; // and its columns: still, clap, clap, arms up twice, fist, hands on head, arms down

// Everything the shaders share: where on the pitch something is, and the mood.
const shared = `
  uniform float time, clap, cheer, gasp, siu, wave;
  attribute vec3 seat; attribute vec2 who; attribute float turn;
  float rand(float n) { return fract(sin(n * 91.17) * 4375.85); }
  // 1 while the wave passes this seat
  float waving(vec3 at) {
    if (wave < 0.0) return 0.0;
    float gap = wave - (atan(at.x, at.z) / 6.2832 + 0.5) - 0.06;
    return smoothstep(-0.03, 0.0, gap) * (1.0 - smoothstep(0.012, 0.045, gap));
  }`;

const people = {
  vertexShader: `${shared}
    varying vec2 vUv; varying float vLight; varying float vFar;
    void main() {
      float seed = who.y;
      float r = rand(seed * 7.1 + 1.0);
      float t = time * (0.85 + 0.3 * r) + seed * 17.0;
      vec3 at = seat;
      float up = 0.0;
      float pose = 0.0;
      // Some of them clap at any time, and take turns.
      if (rand(seed + floor(time * 0.21 + seed * 9.0) * 0.37) < clap) pose = fract(t * 2.3) < 0.5 ? 1.0 : 2.0;
      if (r < cheer) {
        float kind = rand(seed * 3.3 + floor(time * 0.35 + seed * 5.0));
        pose = kind < 0.3 ? 5.0 : fract(t * 1.3) < 0.5 ? 3.0 : 4.0;
        up = abs(sin(t * 5.2)) * 0.3 * (0.4 + cheer);
      }
      if (r < gasp) pose = 6.0;
      float ripple = waving(at) * step(rand(seed * 5.7), 0.9);
      if (ripple > 0.4) pose = 3.0;
      up = max(up, ripple * 0.28);
      if (siu >= 0.0 && rand(seed * 2.9) < 0.85) {
        float s = siu - 0.12 * r;
        float air = clamp(s / 0.64, 0.0, 1.0);
        up = air * (1.0 - air) * 1.5;
        pose = s > 0.5 ? 7.0 : 3.0;
      }
      at.y += up;
      vec3 side = normalize(cross(vec3(0.0, 1.0, 0.0), cameraPosition - at));
      float size = 0.94 + 0.12 * rand(seed * 11.0);
      float sway = sin(t * 1.1) * (0.02 + 0.05 * cheer);
      at += side * (position.x * 1.55 * size + sway * (position.y + 0.5));
      at.y += 0.42 + (position.y + 0.5) * 1.94 * size;
      vec4 view = viewMatrix * vec4(at, 1.0);
      gl_Position = projectionMatrix * view;
      vUv = vec2((pose + uv.x) / ${POSES}.0, 1.0 - (who.x + 1.0 - uv.y) / ${PEOPLE}.0);
      vLight = turn * (0.8 + 0.35 * rand(seed * 4.4)) * (1.0 + 0.25 * cheer) * mix(0.72, 1.0, uv.y);
      vFar = smoothstep(55.0, 175.0, -view.z);
    }`,
  fragmentShader: `uniform sampler2D map; varying vec2 vUv; varying float vLight; varying float vFar;
    void main() {
      vec4 c = texture2D(map, vUv, -0.6);
      if (c.a < 0.45) discard;
      gl_FragColor = vec4(mix(c.rgb * vLight, vec3(0.002, 0.007, 0.005), vFar), 1.0);
      #include <colorspace_fragment>
    }`,
};

// Green, white, green on a pole.
const flags = {
  vertexShader: `${shared}
    varying vec2 vUv; varying float vShade;
    void main() {
      float seed = who.y;
      float busy = 0.35 + 0.65 * max(cheer, waving(seat));
      float t = time * (1.6 + 2.6 * busy) + seed * 40.0;
      // Flags stay down until there is something to wave them for, apart from a few.
      float raised = max(step(seed, 0.3), smoothstep(seed * 0.5, seed * 0.5 + 0.2, max(cheer, waving(seat))));
      float lean = sin(t * 0.9) * (0.15 + 0.5 * busy);
      vec2 p = vec2(position.x, position.y);
      float loose = clamp(position.x / 1.7, 0.0, 1.0);
      p.y += sin(position.x * 3.4 - t * 3.0) * 0.13 * loose - loose * loose * 0.14;
      p = vec2(p.x * cos(lean) + p.y * sin(lean), p.y * cos(lean) - p.x * sin(lean));
      vec3 side = normalize(cross(vec3(0.0, 1.0, 0.0), cameraPosition - seat));
      vec3 at = seat + side * p.x * who.x;
      at.y += p.y * who.x + mix(-3.6, 1.1, raised);
      gl_Position = projectionMatrix * viewMatrix * vec4(at, 1.0);
      vUv = uv;
      vShade = 0.62 + 0.3 * loose * cos(position.x * 3.4 - t * 3.0);
    }`,
  fragmentShader: `varying vec2 vUv; varying float vShade;
    void main() {
      vec3 c = vUv.x < 0.0 ? vec3(0.25) : vUv.x > 0.333 && vUv.x < 0.667 ? vec3(0.85) : vec3(0.0, 0.3, 0.1);
      gl_FragColor = vec4(c * vShade, 1.0);
      #include <colorspace_fragment>
    }`,
};

// Phone cameras going off, far more of them after a goal.
const flashes = {
  vertexShader: `uniform float time, cheer, scale; attribute vec2 who; varying float vOn;
    void main() {
      float beat = floor(time * 9.0 + who.y * 7.0);
      vOn = step(1.0 - 0.0035 - 0.05 * cheer, fract(sin(who.y * 2827.0 + beat * 15.77) * 4375.85));
      vec4 view = viewMatrix * vec4(position + vec3(0.0, 1.6, 0.0), 1.0);
      gl_Position = projectionMatrix * view;
      gl_PointSize = vOn * 0.9 * scale / -view.z;
    }`,
  fragmentShader: `varying float vOn;
    void main() {
      float d = length(gl_PointCoord - 0.5) * 2.0;
      if (vOn < 0.5 || d > 1.0) discard;
      gl_FragColor = vec4(vec3(1.0), pow(1.0 - d, 2.5));
    }`,
};

// Where every seat is, in the world.
function seats(rows, each) {
  const out = [];
  for (const { position: [px, , pz], turn, length } of STANDS) {
    const c = Math.cos(turn);
    const s = Math.sin(turn);
    for (let row = 0; row < rows; row++) {
      for (let i = 0; i < length / SEAT; i++) {
        const x = i * SEAT - length / 2 + (row % 2) * SEAT * 0.5 + (Math.random() - 0.5) * 0.16;
        const z = -row * 0.95 + (Math.random() - 0.5) * 0.12;
        if (!each(i, row)) continue;
        out.push([px + x * c + z * s, 2.2 + row * 0.68, pz - x * s + z * c, row]);
      }
    }
  }
  return out;
}

function instanced(base, list, who, light = () => 1) {
  const geometry = new InstancedBufferGeometry();
  geometry.index = base.index;
  Object.assign(geometry.attributes, base.attributes);
  geometry.instanceCount = list.length;
  geometry.setAttribute('seat', new InstancedBufferAttribute(new Float32Array(list.flatMap(([x, y, z]) => [x, y, z])), 3));
  geometry.setAttribute('who', new InstancedBufferAttribute(new Float32Array(list.flatMap(who)), 2));
  geometry.setAttribute('turn', new InstancedBufferAttribute(new Float32Array(list.map(light)), 1));
  return geometry;
}

function points(list) {
  const geometry = new BufferGeometry();
  geometry.setAttribute('position', new BufferAttribute(new Float32Array(list.flatMap(([x, y, z]) => [x, y, z])), 3));
  geometry.setAttribute('who', new BufferAttribute(new Float32Array(list.flatMap(() => [0, Math.random()])), 2));
  return geometry;
}

const Banners = () => {
  const texture = useMemo(() => canvasTexture(4096, 128, (ctx) => {
    const signs = [
      ['UP NIGERIA!', '#00944c', '#ffffff', 760], ['PASCHAL 10', '#f4f7ee', '#00753d', 700], ['SIUUUU!', '#fb9718', '#10231b', 560],
      ['NAIJA NO DEY CARRY LAST', '#f4f7ee', '#00753d', 1180], ['10', '#00944c', '#ffffff', 240],
    ];
    const gap = (4096 - signs.reduce((sum, sign) => sum + sign[3], 0)) / signs.length;
    let x = gap / 2;
    ctx.font = '700 104px "Barlow Condensed", sans-serif';
    ctx.textAlign = 'center';
    for (const [text, back, front, width] of signs) {
      ctx.fillStyle = back;
      ctx.fillRect(x, 8, width, 112);
      ctx.fillStyle = front;
      ctx.fillText(text, x + width / 2, 101, width - 40);
      x += width + gap;
    }
  }), []);
  return STANDS.map(({ position, turn, length }) => (
    <group key={position.join()} position={position} rotation-y={turn}>
      <mesh position={[0, 2.12, 0.87]}>
        <planeGeometry args={[length * 0.94, (length * 0.94) / 32 / (length > 100 ? 2 : 1.45)]} />
        <meshBasicMaterial map={texture} transparent alphaTest={0.3} color="#b9c4bd" />
      </mesh>
    </group>
  ));
};

const Crowd = ({ still }) => {
  const map = useLoader(TextureLoader, '/images/fans.webp');
  const uniforms = useMemo(() => {
    map.colorSpace = SRGBColorSpace;
    map.minFilter = LinearMipmapLinearFilter;
    map.anisotropy = 4;
    return Object.fromEntries([...Object.keys(mood).map((key) => [key, { value: mood[key] }]), ['map', { value: map }], ['scale', { value: 800 }]]);
  }, [map]);
  const [person, cloth, flash] = useMemo(() => [
    new ShaderMaterial({ uniforms, ...people, side: DoubleSide }),
    new ShaderMaterial({ uniforms, ...flags, side: DoubleSide }),
    new ShaderMaterial({ uniforms, ...flashes, transparent: true, depthWrite: false, blending: AdditiveBlending }),
  ], [uniforms]);
  const [fans, banners, lights] = useMemo(() => {
    const all = seats(ROWS, (i) => i % 26 > 1 && Math.random() > 0.05); // gaps are the stairs
    const some = (n) => Array.from({ length: n }, () => all[Math.floor(Math.random() * all.length)]);
    const cloth = new PlaneGeometry(1.6, 1, 12, 2).translate(0.8, 1.35, 0);
    const pole = new PlaneGeometry(0.05, 1.9).translate(-0.02, 0.9, 0);
    pole.attributes.uv.array.fill(-1);
    return [
      instanced(new PlaneGeometry(1, 1), all, () => [Math.floor(Math.random() * PEOPLE), Math.random()], ([, , , row]) => 0.62 * (1 - row * 0.014)),
      instanced(mergeGeometries([cloth, pole]), some(110), () => [0.9 + Math.random() * 0.7, Math.random()]),
      points(some(900)),
    ];
  }, []);
  useFrame(({ size, viewport, camera }, dt) => {
    if (!still) advanceCrowd(Math.min(dt, 0.1));
    for (const key in mood) uniforms[key].value = mood[key];
    uniforms.scale.value = (size.height * viewport.dpr) / (2 * Math.tan((camera.fov * Math.PI) / 360));
  });

  return (
    <>
      <Banners />
      <mesh geometry={fans} material={person} frustumCulled={false} />
      <mesh geometry={banners} material={cloth} frustumCulled={false} />
      <points geometry={lights} material={flash} frustumCulled={false} />
    </>
  );
};

export default Crowd;
