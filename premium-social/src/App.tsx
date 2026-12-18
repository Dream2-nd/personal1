import { useCallback, useEffect, useMemo, useState } from "react";
import { Check, Link2, QrCode } from "lucide-react";
import { PROFILE_CONFIG } from "./config/profile";
import { BlackHoleBackground } from "./components/BlackHoleBackground";
import { IntroLoader } from "./components/IntroLoader";
import { ProfileHeader } from "./components/ProfileHeader";
import { SocialButton } from "./components/SocialButton";
import { QrModal } from "./components/QrModal";
import { VisitorCounter } from "./components/VisitorCounter";

export function App() {
  const [loaderPhase, setLoaderPhase] = useState<"loading" | "exiting" | "done">(
    "loading"
  );
  const [linkCopied, setLinkCopied] = useState(false);
  const [isQrOpen, setIsQrOpen] = useState(false);

  // Shareable URL dynamically reflects wherever the site is hosted (e.g., GitHub Pages or custom domain)
  const shareUrl = useMemo(() => {
    if (typeof window === "undefined") return PROFILE_CONFIG.fallbackShareUrl;
    const href = window.location.href;
    if (href.startsWith("http://") || href.startsWith("https://")) {
      return href;
    }
    if (document.referrer && document.referrer.startsWith("http")) {
      return document.referrer;
    }
    return PROFILE_CONFIG.fallbackShareUrl;
  }, []);

  useEffect(() => {
    const prefersReducedMotion = window.matchMedia(
      "(prefers-reduced-motion: reduce)"
    ).matches;

    if (prefersReducedMotion) {
      setLoaderPhase("done");
      return;
    }

    const exitTimer = window.setTimeout(() => {
      setLoaderPhase("exiting");
    }, 450);

    const unmountTimer = window.setTimeout(() => {
      setLoaderPhase("done");
    }, 900);

    return () => {
      window.clearTimeout(exitTimer);
      window.clearTimeout(unmountTimer);
    };
  }, []);

  const copyWebsiteUrl = useCallback(async (): Promise<boolean> => {
    const urlToCopy = shareUrl;
    try {
      if (navigator.clipboard && window.isSecureContext) {
        await navigator.clipboard.writeText(urlToCopy);
        return true;
      }
    } catch {
      // Fall through to textarea fallback
    }

    try {
      const textarea = document.createElement("textarea");
      textarea.value = urlToCopy;
      textarea.setAttribute("readonly", "");
      textarea.style.position = "fixed";
      textarea.style.opacity = "0";
      document.body.appendChild(textarea);
      textarea.select();
      const succeeded = document.execCommand("copy");
      document.body.removeChild(textarea);
      return succeeded;
    } catch {
      return false;
    }
  }, [shareUrl]);

  const handleCopyButtonClick = async () => {
    const ok = await copyWebsiteUrl();
    if (ok) {
      setLinkCopied(true);
      window.setTimeout(() => setLinkCopied(false), 2400);
    }
  };

  const contentReady = loaderPhase !== "loading";

  return (
    <div className="relative min-h-dvh w-full bg-black text-[#F8FAFC]">
      {/* Opening Loader Animation */}
      {loaderPhase !== "done" && (
        <IntroLoader exiting={loaderPhase === "exiting"} />
      )}

      <BlackHoleBackground />

      {/* Subtle Readability Veil (never intercepts pointer events) */}
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 z-[1]"
        style={{
          background:
            "radial-gradient(ellipse 48% 58% at 50% 50%, rgba(0,0,0,0.34) 0%, rgba(0,0,0,0.12) 60%, rgba(0,0,0,0) 100%)",
        }}
      />

      {/* Foreground Layer: Centered Personal Profile & Social Media Links */}
      <div className="profile-content relative z-10 flex min-h-dvh w-full flex-col items-center justify-between">
        {/* Top Spacer for Vertical Optical Centering */}
        <div className="hidden sm:block h-2" aria-hidden="true" />

        {/* Main Centered Glassmorphic Personal Link Card */}
        <main className="pointer-events-auto relative w-full max-w-[440px] my-auto">
          <div className="profile-panel relative rounded-[28px] glass-monolith px-5 py-8 sm:px-8 sm:py-9">
            {/* Top Luminous Gradient Edge Highlight */}
            <div
              className="pointer-events-none absolute inset-x-10 top-0 h-[1.5px] bg-gradient-to-r from-transparent via-[#f2f0ea]/50 to-transparent"
              aria-hidden="true"
            />
            <div
              className="pointer-events-none absolute inset-x-20 -top-px h-[6px] bg-gradient-to-r from-transparent via-white/20 to-transparent blur-sm"
              aria-hidden="true"
            />

            {/* 1. Profile Section */}
            <ProfileHeader ready={contentReady} />

            {/* 2. Primary Social Media Links */}
            <section
              aria-label="Social Media Platforms"
              className="profile-socials mt-7 flex flex-col gap-3.5"
            >
              {PROFILE_CONFIG.socialLinks.map((link, index) => (
                <SocialButton
                  key={link.id}
                  item={link}
                  index={index}
                  ready={contentReady}
                />
              ))}
            </section>

            {/* Subtle Divider */}
            <div
              className="profile-divider my-6 h-px w-full bg-gradient-to-r from-transparent via-white/[0.14] to-transparent"
              aria-hidden="true"
            />

            {/* 3. Share Utilities: Copy Website Link + Personal QR Code */}
            <section
              aria-label="Share Personal Website"
              style={{ animationDelay: "440ms" }}
              className={`profile-share grid grid-cols-2 gap-3 ${
                contentReady ? "animate-reveal-up" : "opacity-0"
              }`}
            >
              <button
                type="button"
                onClick={handleCopyButtonClick}
                className={`group flex min-h-[46px] items-center justify-center gap-2 rounded-xl border px-3.5 py-2.5 text-[13.5px] font-semibold transition-all duration-200 active:scale-[0.98] cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-violet-400 ${
                  linkCopied
                    ? "border-emerald-400/45 bg-emerald-500/15 text-emerald-200 shadow-[0_0_20px_rgba(16,185,129,0.2)]"
                    : "border-white/[0.12] bg-white/[0.05] text-slate-100 hover:border-white/30 hover:bg-white/[0.1] hover:text-white"
                }`}
              >
                {linkCopied ? (
                  <>
                    <Check className="h-4 w-4 text-emerald-400 shrink-0" />
                    <span>Link Copied!</span>
                  </>
                ) : (
                  <>
                    <Link2 className="h-4 w-4 text-violet-300 transition-transform duration-200 group-hover:-rotate-12 shrink-0" />
                    <span>Copy Link</span>
                  </>
                )}
              </button>

              <button
                type="button"
                onClick={() => setIsQrOpen(true)}
                className="group flex min-h-[46px] items-center justify-center gap-2 rounded-xl border border-white/[0.12] bg-white/[0.05] px-3.5 py-2.5 text-[13.5px] font-semibold text-slate-100 transition-all duration-200 hover:border-white/30 hover:bg-white/[0.1] hover:text-white active:scale-[0.98] cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-400"
              >
                <QrCode className="h-4 w-4 text-blue-300 transition-transform duration-200 group-hover:scale-110 shrink-0" />
                <span>QR Code</span>
              </button>
            </section>
          </div>
        </main>

        {/* 4. Footer with Visitor Counter & Copyright */}
        <footer
          style={{ animationDelay: "520ms" }}
          className={`profile-footer pointer-events-auto relative mt-8 flex flex-col items-center gap-3 text-center ${
            contentReady ? "animate-reveal-up" : "opacity-0"
          }`}
        >
          <VisitorCounter />
          <p className="text-xs font-medium tracking-wide text-slate-200/85 [text-shadow:0_1px_12px_rgba(0,0,0,0.95)]">
            {PROFILE_CONFIG.footerText}
          </p>
        </footer>
      </div>

      {/* Subtle Floating Confirmation Toast when Link is Copied */}
      <div
        role="status"
        aria-live="polite"
        className={`pointer-events-none fixed bottom-6 left-1/2 z-40 -translate-x-1/2 transition-all duration-300 ${
          linkCopied
            ? "translate-y-0 opacity-100"
            : "translate-y-3 opacity-0"
        }`}
      >
        <div className="inline-flex items-center gap-2 rounded-full border border-emerald-400/35 bg-[#0B0E17]/95 px-4 py-2 text-xs font-semibold text-emerald-200 shadow-[0_12px_32px_rgba(0,0,0,0.65)] backdrop-blur-md">
          <Check className="h-3.5 w-3.5 text-emerald-400" />
          <span>Personal website link copied to clipboard</span>
        </div>
      </div>

      {/* Personal Website QR Code Modal */}
      <QrModal
        isOpen={isQrOpen}
        onClose={() => setIsQrOpen(false)}
        shareUrl={shareUrl}
        onCopyUrl={copyWebsiteUrl}
      />
    </div>
  );
}

export default App;
