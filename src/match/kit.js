// Draws the shirts and socks.
import { CanvasTexture, Color, DataTexture, SRGBColorSpace } from 'three';

export function drawn(size, draw) {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = size;
  draw(canvas.getContext('2d'));
  const texture = new CanvasTexture(canvas);
  texture.flipY = false;
  texture.colorSpace = SRGBColorSpace;
  texture.anisotropy = 8;
  return texture;
}

// The shirt is laid out flat: back panel on the left, front panel in the
// middle, sleeves on the right.
export const shirtTexture = (name, number, { shirt, pattern, sleeve, trim, front = 'NIGERIA' }, size = 1024) => drawn(size, (ctx) => {
  ctx.scale(size / 1024, size / 1024);
  ctx.fillStyle = shirt;
  ctx.fillRect(0, 0, 1024, 1024);
  const zigzag = (left, right, step, width, color) => {
    ctx.strokeStyle = color;
    ctx.lineWidth = width;
    ctx.save();
    ctx.beginPath();
    ctx.rect(left, 0, right - left, 1024);
    ctx.clip();
    for (let top = -step; top < 1024; top += step) {
      ctx.beginPath();
      for (let i = 0, at = left; at <= right + step; i++, at += step * 0.55) ctx.lineTo(at, top + (i % 2) * step * 0.6);
      ctx.stroke();
    }
    ctx.restore();
  };
  zigzag(0, 740, 34, 9, pattern);
  zigzag(740, 1024, 40, 17, sleeve);
  ctx.fillStyle = trim;
  ctx.textAlign = 'center';
  ctx.font = '700 46px "Barlow Condensed", sans-serif';
  ctx.fillText(name, 183, 118, 170);
  ctx.font = '700 200px "Barlow Condensed", sans-serif';
  ctx.fillText(number, 183, 285, 165);
  ctx.font = '700 38px "Barlow Condensed", sans-serif';
  ctx.fillText(front, 573, 158, 130);
  ctx.font = '700 84px "Barlow Condensed", sans-serif';
  ctx.fillText(number, 573, 240, 95);
});

export const sockTexture = ({ socks, trim }) => drawn(16, (ctx) => {
  ctx.fillStyle = socks;
  ctx.fillRect(0, 0, 16, 16);
  ctx.fillStyle = trim;
  ctx.fillRect(8, 0, 8, 16);
});

// Shorts, socks, sock tops and boots of the players further away: one pixel each.
export function paletteTexture({ shorts, socks, trim, boots }) {
  const pixels = [shorts, socks, trim, boots].flatMap((c) => [...new Color(c).convertLinearToSRGB().toArray().map((v) => Math.round(v * 255)), 255]);
  const texture = new DataTexture(new Uint8Array(pixels), 4, 1);
  texture.colorSpace = SRGBColorSpace;
  texture.needsUpdate = true;
  return texture;
}

// Nigeria's colours: green at home, white away.
export const HOME = { shirt: '#00a859', pattern: '#00944c', sleeve: '#ffffff', trim: '#ffffff', shorts: '#ffffff', socks: '#00a859', boots: '#ffffff' };
export const AWAY = { shirt: '#f6f8f4', pattern: '#e3ebe3', sleeve: '#00944c', trim: '#00753d', shorts: '#f6f8f4', socks: '#f6f8f4', boots: '#3a3a3a' };
export const AWAY_KEEPER = { ...AWAY, gloves: '#00a859' };
export const HOME_KEEPER = { shirt: '#fb9718', pattern: '#ea850a', sleeve: '#fb9718', trim: '#1c1c1c', shorts: '#1c1c1c', socks: '#fb9718', boots: '#ffffff' };
export const REFEREE = { shirt: '#f3dc2f', pattern: '#e8cf1e', sleeve: '#1c1c1c', trim: '#1c1c1c', shorts: '#1c1c1c', socks: '#1c1c1c', boots: '#1c1c1c', front: '' };
