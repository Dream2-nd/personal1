import { diskSpeed, frameBlackHole, revolution, seededRandom, type BlackHoleFrame } from "./black-hole-lensing";
import type { BlackHoleRenderer } from "./black-hole-webgl";

function place(ctx: CanvasRenderingContext2D, frame: BlackHoleFrame) {
  ctx.translate(frame.x, frame.y);
  ctx.rotate(-frame.roll);
  ctx.scale(frame.radius, frame.radius);
}

function glow(ctx: CanvasRenderingContext2D, x: number, y: number, rx: number, ry: number, tint: string, strength: number) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(rx, ry);
  const gradient = ctx.createRadialGradient(0, 0, 0, 0, 0, 1);
  gradient.addColorStop(0, `rgba(${tint},${strength})`);
  gradient.addColorStop(0.42, `rgba(${tint},${strength * 0.34})`);
  gradient.addColorStop(1, `rgba(${tint},0)`);
  ctx.fillStyle = gradient;
  ctx.fillRect(-1, -1, 2, 2);
  ctx.restore();
}

function drawBackdrop(ctx: CanvasRenderingContext2D, width: number, height: number, frame: BlackHoleFrame) {
  const random = seededRandom(1647);
  ctx.fillStyle = "#05060a";
  ctx.fillRect(0, 0, width, height);

  const stars = Math.min(235, Math.round(80 + width * height / 9500));
  for (let i = 0; i < stars; i++) {
    let x = random() * width;
    let y = random() * height;
    const spread = Math.hypot(x - frame.x, y - frame.y) / frame.radius;
    if (spread < 1) continue;
    if (spread < 2.4) {
      x += (x - frame.x) * 0.19 / (spread * spread);
      y += (y - frame.y) * 0.19 / (spread * spread);
    }
    const bright = random();
    ctx.fillStyle = bright > 0.83 ? "#dfc6a4" : "#a0aac6";
    ctx.globalAlpha = 0.07 + 0.53 * bright ** 3;
    ctx.beginPath();
    ctx.arc(x, y, 0.36 + 0.74 * bright ** 5, 0, revolution);
    ctx.fill();
  }
  ctx.globalAlpha = 1;

  ctx.save();
  place(ctx, frame);
  glow(ctx, 0.28, 0.12, 5.8, 0.85, "187,79,24", 0.18);
  glow(ctx, 1.28, 0.28, 2.75, 0.52, "232,115,43", 0.23);
  glow(ctx, 0.19, -0.4, 1.95, 1.17, "173,79,32", 0.15);

  const lit = ctx.createLinearGradient(-3.2, 0, 2.7, 0);
  lit.addColorStop(0, "rgba(169,58,20,.20)");
  lit.addColorStop(0.30, "rgba(199,100,47,.40)");
  lit.addColorStop(0.59, "rgba(246,161,85,.74)");
  lit.addColorStop(0.82, "#ffddac");
  lit.addColorStop(1, "rgba(231,124,57,.70)");
  ctx.lineCap = "round";
  ctx.strokeStyle = lit;

  // Cache the far disk and its bent image behind the black shadow, then cross
  // the shadow with the front half. Only little gas streaks animate on top.
  for (let i = 0; i < 122; i++) {
    const r = 1.19 + 2.87 * random() ** 1.77;
    const a = Math.PI + random() * Math.PI;
    const b = Math.min(revolution, a + 0.12 + random() * 1.80);
    ctx.globalAlpha = (0.05 + 0.34 * random()) * Math.exp(-(r - 1.18) * 0.74);
    ctx.lineWidth = 0.002 + 0.015 * random() ** 2;
    ctx.beginPath();
    ctx.ellipse(0, 0, r, r * frame.tilt, 0, a, b);
    ctx.stroke();
  }

  for (let i = 0; i < 116; i++) {
    const r = 1.015 + 0.38 * random() ** 2.35;
    const a = Math.PI + Math.PI * random();
    const b = Math.min(revolution, a + 0.09 + random() * 1.28);
    ctx.globalAlpha = (0.04 + 0.3 * random()) * Math.exp(-(r - 1) * 5.2);
    ctx.lineWidth = 0.0025 + 0.012 * random() ** 2.25;
    ctx.beginPath();
    ctx.ellipse(0.03, 0.01, r * 1.09, r * (0.986 + 0.036 * random()), 0.03, a, b);
    ctx.stroke();
  }

  ctx.globalAlpha = 1;
  ctx.fillStyle = "#010102";
  ctx.beginPath();
  ctx.arc(0, 0, 0.995, 0, revolution);
  ctx.fill();
  ctx.strokeStyle = lit;
  ctx.globalAlpha = 0.48;
  ctx.lineWidth = 0.006;
  ctx.beginPath();
  ctx.ellipse(0.011, 0.008, 1.008, 1.007, 0, 0, revolution);
  ctx.stroke();

  ctx.globalAlpha = 0.56;
  glow(ctx, 0.19, 0.31, 3.6, 0.29, "212,94,25", 0.54);
  for (let i = 0; i < 198; i++) {
    const r = 1.14 + 2.9 * random() ** 2.0;
    const a = Math.PI * random();
    const b = Math.min(Math.PI, a + 0.18 + random() * 2.08);
    ctx.globalAlpha = (0.04 + 0.48 * random()) * Math.exp(-(r - 1.14) * 1.13);
    ctx.lineWidth = 0.003 + 0.017 * random() ** 2;
    ctx.beginPath();
    ctx.ellipse(0.025, 0.042, r, r * (frame.tilt * 1.07 + (random() - 0.5) * 0.033), 0, a, b);
    ctx.stroke();
  }
  ctx.restore();
}

export function createFallbackBlackHole(canvas: HTMLCanvasElement): BlackHoleRenderer | null {
  const ctx = canvas.getContext("2d", { alpha: false });
  const cache = document.createElement("canvas");
  const cached = cache.getContext("2d", { alpha: false });
  if (!ctx || !cached) return null;

  const random = seededRandom(153916);
  const dust = Array.from({ length: 144 }, (_, i) => ({
    lensed: i % 4 === 0,
    phase: random() * revolution,
    radius: i % 4 === 0 ? 1.03 + random() ** 2 * 0.26 : 1.16 + random() ** 1.7 * 3.2,
    brightness: 0.1 + random() * 0.55,
    wobble: (random() - 0.5) * 0.08,
    streak: 0.003 + random() ** 2 * 0.038,
  }));
  const specks = dust.map((grain) => ({ ...grain, speed: diskSpeed(grain.radius * 5.28) }));
  const wisps = Array.from({ length: 32 }, (_, i) => {
    const lensed = i % 3 === 0;
    const radius = lensed ? 1.026 + random() * 0.29 : 1.16 + random() ** 1.8 * 2.62;
    return {
      lensed, radius, speed: diskSpeed(radius * 5.28), phase: random() * revolution,
      span: 0.16 + random() * 0.69, shine: 0.06 + random() * 0.19,
    };
  });
  let frame = frameBlackHole(1, 1);
  let painted = false;

  return {
    resize(width, height, resolution) {
      const w = Math.max(1, Math.round(width * resolution));
      const h = Math.max(1, Math.round(height * resolution));
      if (painted && cache.width === w && cache.height === h) return;
      canvas.width = cache.width = w;
      canvas.height = cache.height = h;
      frame = frameBlackHole(w, h);
      drawBackdrop(cached, w, h, frame);
      painted = true;
    },
    draw(seconds) {
      ctx.drawImage(cache, 0, 0);
      ctx.save();
      place(ctx, frame);
      ctx.globalCompositeOperation = "lighter";
      ctx.lineCap = "round";

      ctx.strokeStyle = "#ffb879";
      ctx.lineWidth = 0.008;
      for (const wisp of wisps) {
        const a = (wisp.phase + seconds * wisp.speed) % revolution;
        if (wisp.lensed !== (a > Math.PI)) continue;
        const b = Math.min(wisp.lensed ? revolution : Math.PI, a + wisp.span);
        const squash = wisp.lensed ? (0.99 + 0.018 * wisp.radius) : frame.tilt;
        const light = (0.62 + 0.38 * Math.cos(a)) * Math.abs(Math.sin(a));
        ctx.globalAlpha = wisp.shine * light;
        ctx.beginPath();
        ctx.ellipse(0.018, wisp.lensed ? 0.008 : 0.041, wisp.radius, wisp.radius * squash, 0, a, b);
        ctx.stroke();
      }

      ctx.strokeStyle = "#ffd4a1";
      for (const grain of specks) {
        const angle = grain.phase + seconds * grain.speed;
        const cos = Math.cos(angle);
        const sin = Math.sin(angle);
        if (grain.lensed ? sin > -0.04 : sin < 0 && Math.abs(cos * grain.radius) < 1.04) continue;
        const squash = grain.lensed ? 0.99 : frame.tilt;
        const dy = grain.lensed ? 0 : 0.041 + grain.wobble * sin;
        const x = grain.radius * cos;
        const y = grain.radius * sin * squash + dy;
        const ahead = angle + grain.streak;
        const phase = (0.65 + 0.35 * Math.sin(angle * 3 + grain.phase));
        ctx.globalAlpha = grain.brightness * (0.52 + 0.36 * cos) * phase;
        ctx.lineWidth = 0.003 + 0.007 * grain.brightness;
        ctx.beginPath();
        ctx.moveTo(x, y);
        ctx.lineTo(grain.radius * Math.cos(ahead), grain.radius * Math.sin(ahead) * squash + dy);
        ctx.stroke();
      }

      ctx.restore();
    },
    dispose() {
      cache.width = cache.height = 1;
    },
  };
}