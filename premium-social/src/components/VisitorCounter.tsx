import React, { useEffect, useState } from "react";
import { Eye } from "lucide-react";

const LOCAL_COUNT_KEY = "jack_personal_site_visits_v1";
const SESSION_COUNTED_KEY = "jack_personal_site_session_counted_v1";
const COUNTER_NAMESPACE = "jack344-personal-link-space";
const COUNTER_NAME = "visits";

export const VisitorCounter: React.FC = () => {
  const [targetCount, setTargetCount] = useState<number | null>(null);
  const [displayedCount, setDisplayedCount] = useState<number>(0);

  useEffect(() => {
    let isMounted = true;
    const controller = new AbortController();
    const timeoutId = window.setTimeout(() => controller.abort(), 2200);

    const resolveVisits = async () => {
      let alreadyCountedInSession = false;
      let cachedLocal = 128;

      try {
        alreadyCountedInSession =
          sessionStorage.getItem(SESSION_COUNTED_KEY) === "1";
        const rawStored = localStorage.getItem(LOCAL_COUNT_KEY);
        if (rawStored) {
          const parsed = parseInt(rawStored, 10);
          if (!Number.isNaN(parsed) && parsed > 0) {
            cachedLocal = parsed;
          }
        }
      } catch {
        // Ignore storage restrictions
      }

      // Attempt free keyless global counter first (counts once per browser session)
      try {
        const endpoint = alreadyCountedInSession
          ? `https://abacus.jasoncameron.dev/get/${COUNTER_NAMESPACE}/${COUNTER_NAME}`
          : `https://abacus.jasoncameron.dev/hit/${COUNTER_NAMESPACE}/${COUNTER_NAME}`;

        const res = await fetch(endpoint, {
          method: "GET",
          signal: controller.signal,
        });

        if (res.ok) {
          const data = (await res.json()) as { value?: number };
          if (typeof data.value === "number" && data.value > 0) {
            const resolved = Math.max(data.value, 1);
            try {
              sessionStorage.setItem(SESSION_COUNTED_KEY, "1");
              localStorage.setItem(LOCAL_COUNT_KEY, String(resolved));
            } catch {
              // Ignore storage errors
            }
            if (isMounted) {
              setTargetCount(resolved);
            }
            return;
          }
        }
      } catch {
        // Fallback seamlessly to local storage counter if offline or blocked
      } finally {
        window.clearTimeout(timeoutId);
      }

      // Clean zero-dependency fallback counter
      const nextLocal = alreadyCountedInSession ? cachedLocal : cachedLocal + 1;
      try {
        sessionStorage.setItem(SESSION_COUNTED_KEY, "1");
        localStorage.setItem(LOCAL_COUNT_KEY, String(nextLocal));
      } catch {
        // Ignore storage errors
      }
      if (isMounted) {
        setTargetCount(nextLocal);
      }
    };

    resolveVisits();

    return () => {
      isMounted = false;
      window.clearTimeout(timeoutId);
      controller.abort();
    };
  }, []);

  // Smoothly animate count-up once targetCount arrives
  useEffect(() => {
    if (targetCount === null) return;

    let frameId = 0;
    const duration = 650;
    const startValue = Math.max(0, targetCount - Math.min(targetCount, 28));
    const startTime = performance.now();

    const tick = (now: number) => {
      const elapsed = now - startTime;
      const progress = Math.min(elapsed / duration, 1);
      const eased = 1 - Math.pow(1 - progress, 3);
      setDisplayedCount(
        Math.round(startValue + (targetCount - startValue) * eased)
      );
      if (progress < 1) {
        frameId = requestAnimationFrame(tick);
      }
    };

    frameId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frameId);
  }, [targetCount]);

  return (
    <div
      aria-live="polite"
      className="inline-flex items-center gap-2 rounded-full border border-white/[0.08] bg-white/[0.03] px-3.5 py-1.5 backdrop-blur-md shadow-[inset_0_1px_0_rgba(255,255,255,0.08)]"
    >
      <span className="relative flex h-2 w-2" aria-hidden="true">
        <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-violet-400 opacity-65" />
        <span className="relative inline-flex h-2 w-2 rounded-full bg-gradient-to-r from-violet-400 to-blue-400" />
      </span>
      <Eye className="h-3.5 w-3.5 text-slate-400" aria-hidden="true" />
      <span className="font-mono text-[11.5px] font-medium tabular-nums text-slate-300">
        {targetCount === null
          ? "•••"
          : `${displayedCount.toLocaleString()} ${
              displayedCount === 1 ? "visit" : "visits"
            }`}
      </span>
    </div>
  );
};
