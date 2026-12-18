import React from "react";
import { ArrowUpRight } from "lucide-react";
import type { SocialLinkItem } from "../config/profile";
import { PlatformIcon } from "./SocialIcons";

interface SocialButtonProps {
  item: SocialLinkItem;
  index: number;
  ready: boolean;
}

export const SocialButton: React.FC<SocialButtonProps> = ({
  item,
  index,
  ready,
}) => {
  const isTikTok = item.platform === "tiktok";
  const variantClass = isTikTok ? "social-btn-tiktok" : "social-btn-telegram";
  const labelClass = item.id === "telegram-group"
    ? "text-balance text-[14px] min-[380px]:text-[15px] sm:text-[16px]"
    : "text-[17px] sm:text-[18px]";

  const iconContainerClass =
    isTikTok
      ? "bg-white/[0.06] border border-white/15 shadow-[inset_0_1px_0_rgba(255,255,255,0.16)]"
      : "bg-white/[0.16] border border-white/25 shadow-[inset_0_1px_0_rgba(255,255,255,0.3)]";

  const subtitleClass =
    isTikTok
      ? "text-[#A7B0C0] group-hover:text-white/90"
      : "text-white/85 group-hover:text-white";

  const arrowChipClass =
    isTikTok
      ? "bg-white/[0.07] border-white/15 group-hover:border-[#25F4EE]/60 group-hover:bg-white/[0.13]"
      : "bg-black/15 border-white/20 group-hover:bg-white/20 group-hover:border-white/40";

  return (
    <a
      href={item.url}
      target="_blank"
      rel="noopener noreferrer"
      aria-label={`${item.label}${item.subtitle ? ` (${item.subtitle})` : ""}, opens in a new tab`}
      style={{
        animationDelay: `${180 + index * 85}ms`,
      }}
      className={`group btn-sheen flex w-full items-center justify-between gap-4 rounded-2xl px-4 py-3.5 sm:px-5 sm:py-4 min-h-[72px] text-white transition-all duration-300 ease-out hover:-translate-y-[2px] hover:scale-[1.012] active:translate-y-0 active:scale-[0.985] focus:outline-none focus-visible:ring-2 focus-visible:ring-violet-400 focus-visible:ring-offset-2 focus-visible:ring-offset-black ${variantClass} ${
        ready ? "animate-reveal-up" : "opacity-0"
      }`}
    >
      <div className="social-link-label flex items-center gap-3.5 sm:gap-4 min-w-0">
        {/* Brand Icon Frame */}
        <div
          className={`social-icon-frame flex h-12 w-12 shrink-0 items-center justify-center rounded-xl transition-transform duration-300 group-hover:scale-105 ${iconContainerClass}`}
        >
          <PlatformIcon platform={item.platform} className="h-6 w-6 text-white" />
        </div>

        {/* Platform Name & Handle */}
        <div className="flex flex-col min-w-0 text-left">
          <span className={`${labelClass} font-bold tracking-[-0.01em] text-white leading-snug`}>
            {item.label}
          </span>
          {item.subtitle && (
            <span className={`truncate text-xs sm:text-[13px] font-mono font-medium transition-colors duration-200 ${subtitleClass}`}>
              {item.subtitle}
            </span>
          )}
        </div>
      </div>

      {/* Tactile External Link Indicator */}
      <div
        className={`social-link-arrow flex h-9 w-9 shrink-0 items-center justify-center rounded-full border transition-all duration-300 ${arrowChipClass}`}
      >
        <ArrowUpRight className="h-4 w-4 text-white transition-transform duration-300 group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
      </div>
    </a>
  );
};
