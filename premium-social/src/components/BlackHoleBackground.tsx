import { useEffect, useRef } from "react";
import { createFallbackBlackHole } from "../lib/black-hole-fallback";
import { createWebGLBlackHole, type BlackHoleRenderer } from "../lib/black-hole-webgl";

type RendererMode = "webgl" | "canvas";

export function BlackHoleBackground() {
  const containerRef = useRef<HTMLDivElement>(null);
  const webglRef = useRef<HTMLCanvasElement>(null);
  const fallbackRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const stage = containerRef.current;
    const webgl = webglRef.current;
    const canvas = fallbackRef.current;
    if (!stage || !webgl || !canvas) return;

    const motion = window.matchMedia("(prefers-reduced-motion: reduce)");
    const touch = window.matchMedia("(pointer: coarse)");
    const device = navigator as Navigator & {
      deviceMemory?: number;
      connection?: { saveData?: boolean };
    };
    let renderer: BlackHoleRenderer | null = null;
    let mode: RendererMode = "canvas";
    let onScreen = true;
    let compact = touch.matches || stage.clientWidth < 760;
    let quality = 1;
    let raf = 0;
    let resizeTimer = 0;
    let last = 0;
    let due = 0;
    let time = 6.4;
    let sampleStart = 0;
    let samples = 0;
    let slowWindows = 0;

    const visible = () => onScreen && !document.hidden;

    const resize = () => {
      if (!renderer) return;
      const width = Math.max(1, stage.clientWidth);
      const height = Math.max(1, stage.clientHeight);
      compact = touch.matches || width < 760;
      const area = width * height;
      const cap = mode === "canvas" ? 400_000 : compact ? 360_000 : 1_280_000;
      const pixelBudget = renderer.software ? Math.min(cap, 365_000) : cap;
      const ratio = Math.min(mode === "canvas" ? 0.84 : compact ? 1 : 1.22, Math.sqrt(pixelBudget / area));
      renderer.resize(width, height, ratio * quality);
    };

    const select = (next: RendererMode) => {
      renderer?.dispose();
      renderer = null;
      mode = next;
      quality = 1;
      slowWindows = 0;
      try {
        renderer = next === "webgl" ? createWebGLBlackHole(webgl) : createFallbackBlackHole(canvas);
      } catch {
        // Some restricted browsers throw instead of returning a null context.
      }
      if (!renderer && next === "webgl") {
        select("canvas");
        return;
      }
      if (!renderer) {
        delete stage.dataset.renderer;
        return;
      }
      resize();
      renderer.draw(time);
      stage.dataset.renderer = next;
    };

    const start = () => {
      if (!visible() || raf) return;
      if (renderer && motion.matches) {
        renderer.draw(time);
        return;
      }
      raf = requestAnimationFrame(frame);
    };

    function frame(now: number) {
      raf = 0;
      if (!visible()) return;
      if (!renderer) {
        const constrained = device.connection?.saveData || (compact && (device.deviceMemory ?? 8) <= 1);
        select(constrained ? "canvas" : "webgl");
        if (!renderer || motion.matches) return;
        raf = requestAnimationFrame(frame);
        return;
      }

      const budget = mode === "canvas" || renderer.software ? 24 : compact ? 30 : 60;
      const interval = 1000 / budget;
      if (now + 1.5 >= due) {
        time += last ? Math.min(0.12, (now - last) / 1000) : 0;
        last = now;
        due = Math.max(due + interval, now - interval * 0.35);
        renderer.draw(time);

        if (mode === "webgl") {
          if (!sampleStart) sampleStart = now;
          samples++;
          const span = now - sampleStart;
          if (span >= 1800) {
            const fps = (samples - 1) * 1000 / span;
            if (fps < budget * 0.68) {
              if (quality > 0.58) {
                quality *= 0.76;
                resize();
                renderer.draw(time);
              } else if (++slowWindows >= 2 && (compact || fps < 13)) {
                select("canvas");
              }
            } else {
              slowWindows = 0;
            }
            samples = 0;
            sampleStart = now;
          }
        }
      }
      if (renderer && !motion.matches) raf = requestAnimationFrame(frame);
    }

    const sync = () => {
      cancelAnimationFrame(raf);
      raf = last = due = sampleStart = samples = slowWindows = 0;
      start();
    };

    const onResize = () => {
      window.clearTimeout(resizeTimer);
      resizeTimer = window.setTimeout(() => {
        resize();
        if (renderer && visible()) renderer.draw(time);
      }, 96);
    };

    const contextLost = (event: Event) => {
      event.preventDefault();
      if (mode === "webgl") {
        select("canvas");
        sync();
      }
    };

    const intersection = typeof IntersectionObserver === "undefined" ? null : new IntersectionObserver(([entry]) => {
      if (entry.isIntersecting === onScreen) return;
      onScreen = entry.isIntersecting;
      sync();
    });
    intersection?.observe(stage);
    webgl.addEventListener("webglcontextlost", contextLost);
    window.addEventListener("resize", onResize, { passive: true });
    document.addEventListener("visibilitychange", sync);
    if (motion.addEventListener) motion.addEventListener("change", sync);
    else motion.addListener(sync);
    start();

    return () => {
      cancelAnimationFrame(raf);
      window.clearTimeout(resizeTimer);
      intersection?.disconnect();
      webgl.removeEventListener("webglcontextlost", contextLost);
      window.removeEventListener("resize", onResize);
      document.removeEventListener("visibilitychange", sync);
      if (motion.removeEventListener) motion.removeEventListener("change", sync);
      else motion.removeListener(sync);
      renderer?.dispose();
    };
  }, []);

  return (
    <div ref={containerRef} className="black-hole-stage pointer-events-none fixed inset-0 z-0 overflow-hidden bg-black" aria-hidden="true">
      <canvas ref={webglRef} className="black-hole-webgl absolute inset-0 h-full w-full" />
      <canvas ref={fallbackRef} className="black-hole-fallback absolute inset-0 h-full w-full" />
    </div>
  );
}