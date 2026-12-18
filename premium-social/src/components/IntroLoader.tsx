import React from "react";
import { PROFILE_CONFIG } from "../config/profile";

interface IntroLoaderProps {
  exiting: boolean;
}

export const IntroLoader: React.FC<IntroLoaderProps> = ({ exiting }) => {
  return (
    <div
      aria-hidden={exiting}
      className={`fixed inset-0 z-50 flex flex-col items-center justify-center bg-black transition-all duration-500 ease-out ${
        exiting
          ? "pointer-events-none opacity-0 scale-[1.03] blur-sm"
          : "opacity-100 scale-100"
      }`}
    >
      {/* Ambient background glow */}
      <div
        className="pointer-events-none absolute h-56 w-56 rounded-full bg-gradient-to-tr from-violet-600/30 to-blue-500/30 blur-3xl"
        aria-hidden="true"
      />

      {/* Orbital Emblem */}
      <div className="relative flex h-20 w-20 items-center justify-center">
        <div
          className="absolute inset-0 rounded-full border-2 border-transparent border-t-violet-500 border-r-blue-500 animate-spin"
          style={{ animationDuration: "0.9s" }}
        />
        <div
          className="absolute inset-2 rounded-full border border-white/10 bg-white/[0.03] backdrop-blur-md"
          aria-hidden="true"
        />
        <span className="relative text-2xl font-extrabold tracking-tight bg-gradient-to-br from-white via-violet-200 to-blue-300 bg-clip-text text-transparent">
          J
        </span>
      </div>

      {/* Handle & Progress Sweep */}
      <p className="mt-5 font-mono text-xs font-medium tracking-widest text-slate-300/90">
        {PROFILE_CONFIG.username}
      </p>

      <div className="mt-3 h-[2px] w-32 overflow-hidden rounded-full bg-white/10">
        <div className="h-full w-1/2 rounded-full bg-gradient-to-r from-violet-500 via-fuchsia-400 to-blue-500 animate-loader-sweep" />
      </div>
    </div>
  );
};
