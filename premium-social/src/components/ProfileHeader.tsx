import React, { useEffect, useRef, useState } from "react";
import { Camera, Check, Pencil, RotateCcw } from "lucide-react";
import { PROFILE_CONFIG } from "../config/profile";

const STORAGE_AVATAR_KEY = "jack_profile_custom_avatar_v1";
const STORAGE_NAME_KEY = "jack_profile_custom_name_v1";

interface ProfileHeaderProps {
  ready: boolean;
}

/**
 * Downscales and center-crops an uploaded image to a crisp 380x380 square JPEG
 * so local customization stays fast and lightweight in browser storage.
 */
function processAvatarFile(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error("Failed to read image"));
    reader.onload = () => {
      const img = new Image();
      img.onerror = () => reject(new Error("Invalid image file"));
      img.onload = () => {
        const size = 380;
        const canvas = document.createElement("canvas");
        canvas.width = size;
        canvas.height = size;
        const ctx = canvas.getContext("2d");
        if (!ctx) {
          resolve(String(reader.result));
          return;
        }
        const minSide = Math.min(img.width, img.height);
        const sx = (img.width - minSide) / 2;
        const sy = (img.height - minSide) / 2;
        ctx.drawImage(img, sx, sy, minSide, minSide, 0, 0, size, size);
        resolve(canvas.toDataURL("image/jpeg", 0.88));
      };
      img.src = String(reader.result);
    };
    reader.readAsDataURL(file);
  });
}

export const ProfileHeader: React.FC<ProfileHeaderProps> = ({ ready }) => {
  const [avatarSrc, setAvatarSrc] = useState<string>(() => {
    try {
      return localStorage.getItem(STORAGE_AVATAR_KEY) || PROFILE_CONFIG.avatarUrl;
    } catch {
      return PROFILE_CONFIG.avatarUrl;
    }
  });

  const [displayName, setDisplayName] = useState<string>(() => {
    try {
      return localStorage.getItem(STORAGE_NAME_KEY) || PROFILE_CONFIG.displayName;
    } catch {
      return PROFILE_CONFIG.displayName;
    }
  });

  const [isEditingName, setIsEditingName] = useState(false);
  const [draftName, setDraftName] = useState(displayName);

  const fileInputRef = useRef<HTMLInputElement>(null);
  const nameInputRef = useRef<HTMLInputElement>(null);

  const hasCustomizations =
    avatarSrc !== PROFILE_CONFIG.avatarUrl ||
    displayName !== PROFILE_CONFIG.displayName;

  useEffect(() => {
    if (isEditingName && nameInputRef.current) {
      nameInputRef.current.focus();
      nameInputRef.current.select();
    }
  }, [isEditingName]);

  const handleAvatarChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const optimizedDataUrl = await processAvatarFile(file);
      setAvatarSrc(optimizedDataUrl);
      try {
        localStorage.setItem(STORAGE_AVATAR_KEY, optimizedDataUrl);
      } catch {
        // Ignore storage quota issues while keeping in-memory state updated
      }
    } catch {
      // Ignore invalid file selection
    } finally {
      e.target.value = "";
    }
  };

  const startEditingName = () => {
    setDraftName(displayName);
    setIsEditingName(true);
  };

  const saveDisplayName = () => {
    const trimmed = draftName.trim() || PROFILE_CONFIG.displayName;
    setDisplayName(trimmed);
    setIsEditingName(false);
    try {
      if (trimmed === PROFILE_CONFIG.displayName) {
        localStorage.removeItem(STORAGE_NAME_KEY);
      } else {
        localStorage.setItem(STORAGE_NAME_KEY, trimmed);
      }
    } catch {
      // Ignore storage access errors
    }
  };

  const handleNameKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "Enter") {
      e.preventDefault();
      saveDisplayName();
    } else if (e.key === "Escape") {
      setDraftName(displayName);
      setIsEditingName(false);
    }
  };

  const handleResetProfile = () => {
    setAvatarSrc(PROFILE_CONFIG.avatarUrl);
    setDisplayName(PROFILE_CONFIG.displayName);
    setIsEditingName(false);
    try {
      localStorage.removeItem(STORAGE_AVATAR_KEY);
      localStorage.removeItem(STORAGE_NAME_KEY);
    } catch {
      // Ignore storage errors
    }
  };

  return (
    <header
      style={{ animationDelay: "60ms" }}
      className={`flex flex-col items-center text-center ${
        ready ? "animate-reveal-up" : "opacity-0"
      }`}
    >
      {/* Replaceable Profile Avatar with Rotating Purple-Blue Halo */}
      <div className="profile-avatar relative mb-4 group/avatar">
        {/* Ambient outer purple/blue aura */}
        <div
          className="absolute -inset-2.5 rounded-full bg-gradient-to-tr from-violet-600/45 via-fuchsia-500/25 to-blue-500/45 blur-xl opacity-80 transition-opacity duration-500 group-hover/avatar:opacity-100"
          aria-hidden="true"
        />

        {/* Rotating conic gradient ring */}
        <div className="profile-avatar-frame relative h-28 w-28 sm:h-[116px] sm:w-[116px] rounded-full p-[2.5px] bg-gradient-to-tr from-violet-500 via-indigo-400 to-blue-500 shadow-[0_0_32px_rgba(139,92,246,0.35)]">
          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            title="Click to replace profile picture"
            aria-label="Replace profile picture"
            className="relative h-full w-full overflow-hidden rounded-full bg-[#090A10] ring-2 ring-[#050508] focus:outline-none focus-visible:ring-2 focus-visible:ring-violet-400 cursor-pointer"
          >
            <img
              src={avatarSrc}
              alt={`${displayName} profile avatar`}
              className="h-full w-full object-cover object-top transition-transform duration-500 group-hover/avatar:scale-105"
            />

            {/* Subtle hover overlay to replace photo */}
            <span className="absolute inset-0 flex flex-col items-center justify-center gap-1 bg-black/60 opacity-0 backdrop-blur-[2px] transition-opacity duration-200 group-hover/avatar:opacity-100 group-focus-visible/avatar:opacity-100">
              <Camera className="h-5 w-5 text-white" />
              <span className="text-[10px] font-semibold uppercase tracking-wider text-white/90">
                Photo
              </span>
            </span>
          </button>

          <input
            ref={fileInputRef}
            type="file"
            accept="image/*"
            onChange={handleAvatarChange}
            className="hidden"
            aria-hidden="true"
          />

          {/* Subtle online status indicator */}
          <span
            className="pointer-events-none absolute bottom-1.5 right-1.5 flex h-4 w-4 items-center justify-center rounded-full bg-[#080910] ring-2 ring-[#080910]"
            aria-hidden="true"
          >
            <span className="h-2.5 w-2.5 rounded-full bg-emerald-400 shadow-[0_0_10px_#34d399]" />
          </span>
        </div>
      </div>

      {/* Editable Display Name */}
      <div className="relative flex items-center justify-center min-h-[40px] w-full">
        {isEditingName ? (
          <div className="inline-flex items-center gap-1.5 rounded-xl border border-violet-500/50 bg-white/[0.06] px-3 py-1 backdrop-blur-md shadow-[0_0_20px_rgba(139,92,246,0.25)]">
            <input
              ref={nameInputRef}
              type="text"
              value={draftName}
              maxLength={28}
              onChange={(e) => setDraftName(e.target.value)}
              onBlur={saveDisplayName}
              onKeyDown={handleNameKeyDown}
              aria-label="Edit display name"
              className="w-36 sm:w-44 bg-transparent text-center text-2xl font-extrabold tracking-tight text-white focus:outline-none"
            />
            <button
              type="button"
              onMouseDown={(e) => {
                e.preventDefault();
                saveDisplayName();
              }}
              aria-label="Save display name"
              className="flex h-7 w-7 items-center justify-center rounded-lg bg-violet-500/25 text-violet-200 hover:bg-violet-500/40 transition-colors cursor-pointer"
            >
              <Check className="h-4 w-4" />
            </button>
          </div>
        ) : (
          <div className="group/name relative inline-flex items-center justify-center">
            <h1
              onClick={startEditingName}
              title="Click to edit display name"
              className="text-[28px] sm:text-[31px] font-extrabold tracking-[-0.025em] bg-gradient-to-b from-white via-white to-slate-300 bg-clip-text text-transparent cursor-pointer select-none"
            >
              {displayName}
            </h1>
            <button
              type="button"
              onClick={startEditingName}
              title="Edit display name"
              aria-label="Edit display name"
              className="absolute left-full ml-2 top-1/2 -translate-y-1/2 inline-flex h-6 w-6 items-center justify-center rounded-full text-slate-400 opacity-0 group-hover/name:opacity-85 focus:opacity-100 hover:text-white hover:bg-white/10 transition-all duration-200 cursor-pointer"
            >
              <Pencil className="h-3.5 w-3.5" />
            </button>
          </div>
        )}
      </div>

      {/* Username Pill */}
      <div className="mt-1.5 inline-flex items-center gap-2">
        <span className="inline-flex items-center rounded-full border border-violet-400/20 bg-gradient-to-r from-violet-500/12 to-blue-500/12 px-3.5 py-1 font-mono text-[13px] font-medium tracking-wide text-violet-200/95 shadow-[inset_0_1px_0_rgba(255,255,255,0.1)]">
          {PROFILE_CONFIG.username}
        </span>

        {hasCustomizations && (
          <button
            type="button"
            onClick={handleResetProfile}
            title="Restore default photo and name"
            className="inline-flex items-center gap-1 rounded-full border border-white/10 bg-white/[0.04] px-2.5 py-1 text-[11px] font-medium text-slate-400 hover:border-white/20 hover:text-white transition-colors cursor-pointer"
          >
            <RotateCcw className="h-3 w-3" />
            <span>Reset</span>
          </button>
        )}
      </div>

      {/* Bio Description */}
      <p className="profile-bio mt-4 max-w-[330px] text-[14.5px] sm:text-[15px] leading-relaxed text-slate-300/85 font-normal">
        {PROFILE_CONFIG.description}
      </p>
    </header>
  );
};
