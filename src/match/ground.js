import { CanvasTexture, SRGBColorSpace } from 'three';

export function canvasTexture(width, height, draw) {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  draw(canvas.getContext('2d'), width, height);
  const texture = new CanvasTexture(canvas);
  texture.colorSpace = SRGBColorSpace;
  texture.anisotropy = 8;
  return texture;
}

// The four stands: where they are, which way they face and how long they are.
export const STANDS = [
  { position: [-41, 0, 0], turn: Math.PI / 2, length: 118 },
  { position: [41, 0, 0], turn: -Math.PI / 2, length: 118 },
  { position: [0, 0, -61], turn: 0, length: 84 },
  { position: [0, 0, 61], turn: Math.PI, length: 84 },
];
