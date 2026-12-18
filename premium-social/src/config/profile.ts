import defaultAvatar from "../assets/avatar.jpg";

export type SocialPlatformId = "telegram" | "tiktok";

export interface SocialLinkItem {
  id: SocialPlatformId | "telegram-group";
  platform: SocialPlatformId;
  label: string;
  subtitle?: string;
  url: string;
}

export interface ProfileConfig {
  /**
   * Default profile picture.
   * Replace `src/assets/avatar.jpg` with your own photo or set any image URL string here,
   * or click directly on the profile picture on the website to upload a new photo.
   */
  avatarUrl: string;
  displayName: string;
  username: string;
  description: string;
  /**
   * Optional custom canonical URL. Leave empty ("") to automatically use the live browser URL
   * (e.g., your GitHub Pages link). Used as a fallback in non-HTTP preview environments.
   */
  fallbackShareUrl: string;
  footerText: string;
  socialLinks: SocialLinkItem[];
}

export const PROFILE_CONFIG: ProfileConfig = {
  avatarUrl: defaultAvatar,
  displayName: "Jack",
  username: "@jack__344",
  description:
    "Welcome to my personal space. Connect with me on my social platforms.",
  fallbackShareUrl: "https://jack344.github.io",
  footerText: "© 2026 Jack. All rights reserved.",
  socialLinks: [
    {
      id: "telegram",
      platform: "telegram",
      label: "Telegram",
      subtitle: "@fightdream99",
      url: "https://t.me/fightdream99",
    },
    {
      id: "tiktok",
      platform: "tiktok",
      label: "TikTok",
      subtitle: "@jack__344",
      url: "https://www.tiktok.com/@jack__344?_r=1&_t=ZS-9CGeU1AEW81",
    },
    {
      id: "telegram-group",
      platform: "telegram",
      label: "JOIN MY TELEGRAM GROUP",
      url: "https://t.me/predictfootballbydream",
    },
  ],
};
