export const SHADOW_RADIUS = Math.sqrt(27);
const TAU = 2 * Math.PI;

export const LENS = {
  width: 512,
  height: 384,
  angle: 3 * Math.PI,
  curve: 0.17,
  min: Math.log1p((SHADOW_RADIUS - 0.32) / 0.17),
  max: Math.log1p((35 - SHADOW_RADIUS) / 0.17),
};

export type BlackHoleFrame = ReturnType<typeof frameBlackHole>;

export function frameBlackHole(width: number, height: number) {
  const wide = Math.max(0, Math.min(1, (width / height - 0.62) / 0.72));
  return {
    x: width * (0.754 - 0.011 * wide),
    y: Math.min(155, height * 0.148) * (1 - wide) + height * 0.455 * wide,
    radius: Math.min(width, height) * (0.244 - 0.059 * wide),
    roll: 0.32 - 0.06 * wide,
    tilt: 0.168 + 0.032 * wide,
  };
}

export function seededRandom(seed: number) {
  let state = seed >>> 0;
  return () => {
    state = (Math.imul(1664525, state) + 1013904223) >>> 0;
    return state / 4294967296;
  };
}

let lensPixels: Uint8Array<ArrayBuffer> | undefined;

export function getLensPixels() {
  if (lensPixels) return lensPixels;
  const { width, height, angle, curve, min, max } = LENS;
  const pixels = new Uint8Array(width * height * 4);
  const step = angle / (height - 2);
  const h = step / 2;
  const acceleration = (u: number) => u * (3 * u - 1);

  function encode(offset: number, value: number) {
    const packed = Math.round(65535 * Math.min(1, Math.max(0, value)));
    pixels[offset] = packed >> 8;
    pixels[offset + 1] = packed & 255;
    pixels[offset + 3] = 255;
  }

  // Schwarzschild null rays have u'' + u = 3u^2 (u = 1/r, mass = 1).
  // Integrate once in the ray's own plane. Row zero stores the escape angle;
  // the remaining rows let the shader find 3D disk crossings without ray marching.
  for (let i = 0; i < width; i++) {
    const x = (i / (width - 1)) * (min + max) - min;
    const impact = SHADOW_RADIUS + Math.sign(x) * curve * Math.expm1(Math.abs(x));
    let u = 0;
    let du = 1 / impact;
    let end = false;
    let escape = Math.PI;

    for (let row = 1; row < height; row++) {
      encode((row * width + i) * 4, u * 2);
      if (row === height - 1 || end) continue;

      for (let sub = 0; sub < 2; sub++) {
        const before = u;
        const k1 = acceleration(u);
        const v2 = du + k1 * h * 0.5;
        const k2 = acceleration(u + du * h * 0.5);
        const v3 = du + k2 * h * 0.5;
        const k3 = acceleration(u + v2 * h * 0.5);
        const v4 = du + k3 * h;
        const k4 = acceleration(u + v3 * h);
        u += (du + 2 * v2 + 2 * v3 + v4) * h / 6;
        du += (k1 + 2 * k2 + 2 * k3 + k4) * h / 6;
        if (u >= 0.5) {
          end = true;
          u = 0.5;
          break;
        }
        if (u < 0) {
          end = true;
          escape = (row - 1) * step + (sub + before / (before - u)) * h;
          u = 0;
          break;
        }
      }
    }
    // Extremely near-critical rays can take more than three half-orbits to leave.
    if (impact > SHADOW_RADIUS && !end) escape = angle;
    encode(i * 4, escape / angle);
  }
  lensPixels = pixels;
  return pixels;
}

export const GAS_SIZE = 256;
export const STAR_SIZE = 512;

let gasPixels: Uint8Array<ArrayBuffer> | undefined;

export function getGasPixels() {
  if (gasPixels) return gasPixels;
  const size = GAS_SIZE;
  const pixels = new Uint8Array(size * size * 4);
  const random = seededRandom(914);
  const bands = [[9, 27], [21, 69], [89, 119]];

  // A tileable noise atlas with increasingly fine, azimuthally stretched detail.
  for (const [channel, [cols, rows]] of bands.entries()) {
    const grid = Float32Array.from({ length: cols * rows }, random);
    for (let y = 0; y < size; y++) {
      const v = y * rows / size;
      const iy = Math.floor(v);
      const fy = v - iy;
      const sy = fy * fy * (3 - 2 * fy);
      const upper = iy * cols;
      const lower = ((iy + 1) % rows) * cols;
      for (let x = 0; x < size; x++) {
        const u = x * cols / size;
        const ix = Math.floor(u);
        const fx = u - ix;
        const sx = fx * fx * (3 - 2 * fx);
        const next = (ix + 1) % cols;
        const a = grid[upper + ix] + (grid[upper + next] - grid[upper + ix]) * sx;
        const b = grid[lower + ix] + (grid[lower + next] - grid[lower + ix]) * sx;
        const offset = (y * size + x) * 4;
        pixels[offset + channel] = Math.round((a + (b - a) * sy) * 255);
        pixels[offset + 3] = 255;
      }
    }
  }
  gasPixels = pixels;
  return pixels;
}

export function makeStarPixels() {
  const size = STAR_SIZE;
  const pixels = new Uint8Array(size * size * 4);
  const random = seededRandom(6859);
  for (let i = 3; i < pixels.length; i += 4) pixels[i] = 255;
  for (let i = 0; i < 460; i++) {
    const x = random() * size;
    const y = random() * size;
    const warm = random();
    const brightness = 0.011 + 0.37 * random() ** 5.6;
    const spread = 0.42 + 0.43 * random() ** 3;
    const reach = brightness > 0.22 ? 3 : 2;
    for (let dy = -reach; dy <= reach; dy++) {
      for (let dx = -reach; dx <= reach; dx++) {
        const px = Math.floor(x) + dx;
        const py = Math.floor(y) + dy;
        const d = ((px + 0.5 - x) ** 2 + (py + 0.5 - y) ** 2) / (spread * spread);
        const light = 255 * brightness * (Math.exp(-d) + 0.025 * Math.exp(-d * 0.14));
        const index = ((py & (size - 1)) * size + (px & (size - 1))) * 4;
        pixels[index] = Math.min(255, pixels[index] + light * (0.55 + 0.42 * warm));
        pixels[index + 1] = Math.min(255, pixels[index + 1] + light * (0.68 + 0.12 * warm));
        pixels[index + 2] = Math.min(255, pixels[index + 2] + light * (0.93 - 0.28 * warm));
      }
    }
  }
  return pixels;
}

export function diskSpeed(radius: number) {
  return 0.49 * Math.pow(7 / radius, 1.5);
}

export const revolution = TAU;