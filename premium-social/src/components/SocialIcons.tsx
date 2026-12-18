import React from "react";
import type { SocialPlatformId } from "../config/profile";

export const TelegramIcon: React.FC<{ className?: string }> = ({
  className = "w-6 h-6",
}) => (
  <svg
    viewBox="0 0 24 24"
    fill="none"
    xmlns="http://www.w3.org/2000/svg"
    className={className}
    aria-hidden="true"
  >
    <path
      d="M20.665 3.717l-17.73 6.837c-1.21.486-1.203 1.161-.222 1.462l4.552 1.42 10.532-6.645c.498-.303.953-.14.579.192l-8.533 7.701h-.002l.002.001-.314 4.692c.46 0 .663-.211.921-.46l2.211-2.15 4.599 3.397c.848.467 1.457.227 1.668-.785l3.019-14.228c.309-1.239-.473-1.8-1.282-1.434z"
      fill="currentColor"
    />
  </svg>
);

export const TikTokIcon: React.FC<{ className?: string }> = ({
  className = "w-6 h-6",
}) => {
  const notePath =
    "M16.6 5.82A4.278 4.278 0 0 1 15.54 3h-3.09v12.4a2.592 2.592 0 0 1-2.59 2.5c-1.42 0-2.6-1.16-2.6-2.6 0-1.72 1.66-3.01 3.37-2.48V9.66c-3.45-.46-6.47 2.22-6.47 5.64 0 3.33 2.76 5.7 5.69 5.7 3.14 0 5.69-2.55 5.69-5.7V9.01a7.35 7.35 0 0 0 4.3 1.38V7.3s-1.88.09-3.24-1.48z";

  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-hidden="true"
    >
      {/* Cyan neon layer */}
      <path
        d={notePath}
        fill="#25F4EE"
        transform="translate(-1.1, -0.85)"
        opacity="0.92"
      />
      {/* Magenta neon layer */}
      <path
        d={notePath}
        fill="#FE2C55"
        transform="translate(1.1, 0.85)"
        opacity="0.92"
      />
      {/* Crisp white foreground */}
      <path d={notePath} fill="#FFFFFF" />
    </svg>
  );
};

export const PlatformIcon: React.FC<{
  platform: SocialPlatformId;
  className?: string;
}> = ({ platform, className }) => {
  switch (platform) {
    case "telegram":
      return <TelegramIcon className={className} />;
    case "tiktok":
      return <TikTokIcon className={className} />;
  }
};
