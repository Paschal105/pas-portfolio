import { CanvasTexture, RepeatWrapping, SRGBColorSpace } from 'three';

export const COLORS = {
  brown: '#53423e',
  lightBrown: '#645550',
  darkBrown: '#2c2523',
  black: '#1e1917',
  white: '#f1e1d9',
  cyan: '#15d1e9',
  orange: '#fb9718',
};

const FONT = '"Josefin Sans", sans-serif';

export function canvasTexture(width, height, draw) {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  draw(ctx, width, height);
  const texture = new CanvasTexture(canvas);
  texture.colorSpace = SRGBColorSpace;
  texture.anisotropy = 4;
  return texture;
}

export const glowTexture = () =>
  canvasTexture(128, 128, (ctx) => {
    const g = ctx.createRadialGradient(64, 64, 0, 64, 64, 64);
    g.addColorStop(0, 'rgba(255,255,255,1)');
    g.addColorStop(0.4, 'rgba(255,255,255,0.35)');
    g.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 128, 128);
  });

export function bannerTexture(words) {
  const texture = canvasTexture(2048, 128, (ctx, w, h) => {
    ctx.font = `700 76px ${FONT}`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    words.forEach((word, i) => {
      ctx.fillStyle = [COLORS.cyan, COLORS.orange, COLORS.white][i % 3];
      ctx.fillText(word, ((i + 0.5) * w) / words.length, h / 2 + 6);
    });
  });
  texture.wrapS = RepeatWrapping;
  return texture;
}

export const tileTexture = (letter, points) =>
  canvasTexture(256, 256, (ctx) => {
    ctx.fillStyle = COLORS.white;
    ctx.fillRect(0, 0, 256, 256);
    ctx.fillStyle = COLORS.black;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.font = `700 170px ${FONT}`;
    ctx.fillText(letter, 122, 142);
    ctx.font = `700 46px ${FONT}`;
    ctx.fillText(points, 218, 220);
  });

export const stepTexture = (year, label, background) =>
  canvasTexture(512, 256, (ctx) => {
    ctx.fillStyle = background;
    ctx.fillRect(0, 0, 512, 256);
    ctx.fillStyle = COLORS.black;
    ctx.textAlign = 'center';
    ctx.font = `700 120px ${FONT}`;
    ctx.fillText(year, 256, 130);
    ctx.font = `600 62px ${FONT}`;
    ctx.fillText(label, 256, 210);
  });

const CODE = [
  ['const paschal = {', COLORS.cyan],
  ['  role: "Full-Stack Developer",', COLORS.white],
  ['  stack: ["React", "Next.js",', COLORS.white],
  ['          "Python", "AI"],', COLORS.white],
  ['  building: "Pulse",', COLORS.orange],
  ['  offHours: "soccer",', COLORS.white],
  ['};', COLORS.cyan],
  ['paschal.ship();', COLORS.orange],
];
export const CODE_LENGTH = CODE.reduce((n, [line]) => n + line.length, 0);

export function drawCode(ctx, w, h, typed) {
  ctx.fillStyle = COLORS.black;
  ctx.fillRect(0, 0, w, h);
  ctx.font = '600 44px ui-monospace, Menlo, Consolas, monospace';
  let left = typed;
  for (let i = 0; i < CODE.length && left > 0; i++) {
    const [line, color] = CODE[i];
    const text = line.slice(0, left);
    const y = 90 + i * 68;
    ctx.fillStyle = color;
    ctx.fillText(text, 50, y);
    if (left <= line.length) {
      ctx.fillStyle = COLORS.cyan;
      ctx.fillRect(56 + ctx.measureText(text).width, y - 36, 22, 44);
    }
    left -= line.length;
  }
}

// Paints one of the page's own SVG icons onto a texture.
export function iconTexture(svg) {
  const texture = canvasTexture(256, 256, () => {});
  const copy = svg.cloneNode(true);
  copy.setAttribute('width', '256');
  copy.setAttribute('height', '256');
  copy.setAttribute('xmlns', 'http://www.w3.org/2000/svg');
  copy.setAttribute('style', `color:${COLORS.orange}`);
  const image = new Image();
  image.onload = () => {
    texture.image.getContext('2d').drawImage(image, 0, 0, 256, 256);
    texture.needsUpdate = true;
  };
  image.src = `data:image/svg+xml,${encodeURIComponent(new XMLSerializer().serializeToString(copy))}`;
  return texture;
}
