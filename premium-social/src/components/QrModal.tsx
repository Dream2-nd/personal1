import React, { useEffect, useRef, useState } from "react";
import { QRCodeCanvas, QRCodeSVG } from "qrcode.react";
import { Check, Copy, Download, QrCode, X } from "lucide-react";
import { PROFILE_CONFIG } from "../config/profile";

interface QrModalProps {
  isOpen: boolean;
  onClose: () => void;
  shareUrl: string;
  onCopyUrl: () => Promise<boolean>;
}

export const QrModal: React.FC<QrModalProps> = ({
  isOpen,
  onClose,
  shareUrl,
  onCopyUrl,
}) => {
  const [copied, setCopied] = useState(false);
  const qrCanvasWrapperRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const handleCopy = async () => {
    const ok = await onCopyUrl();
    if (ok) {
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    }
  };

  const handleDownloadQr = () => {
    const sourceCanvas = qrCanvasWrapperRef.current?.querySelector("canvas");
    if (!sourceCanvas) return;

    const exportCanvas = document.createElement("canvas");
    const width = 640;
    const height = 740;
    exportCanvas.width = width;
    exportCanvas.height = height;
    const ctx = exportCanvas.getContext("2d");
    if (!ctx) return;

    // Futuristic dark card background
    const bgGrad = ctx.createLinearGradient(0, 0, width, height);
    bgGrad.addColorStop(0, "#0D0E1A");
    bgGrad.addColorStop(1, "#06070D");
    ctx.fillStyle = bgGrad;
    ctx.fillRect(0, 0, width, height);

    // Subtle purple/blue border accent
    const borderGrad = ctx.createLinearGradient(0, 0, width, height);
    borderGrad.addColorStop(0, "#8B5CF6");
    borderGrad.addColorStop(1, "#3B82F6");
    ctx.strokeStyle = borderGrad;
    ctx.lineWidth = 6;
    ctx.strokeRect(16, 16, width - 32, height - 32);

    // White QR scan pad
    const padSize = 440;
    const padX = (width - padSize) / 2;
    const padY = 90;
    ctx.fillStyle = "#FFFFFF";
    ctx.beginPath();
    ctx.roundRect(padX, padY, padSize, padSize, 32);
    ctx.fill();

    // Draw high-res QR canvas inside scan pad
    const qrDrawSize = 376;
    const qrX = (width - qrDrawSize) / 2;
    const qrY = padY + (padSize - qrDrawSize) / 2;
    ctx.drawImage(sourceCanvas, qrX, qrY, qrDrawSize, qrDrawSize);

    // Label below QR
    ctx.fillStyle = "#F8FAFC";
    ctx.font = "bold 32px sans-serif";
    ctx.textAlign = "center";
    ctx.fillText(PROFILE_CONFIG.username, width / 2, 600);

    ctx.fillStyle = "#94A3B8";
    ctx.font = "500 20px monospace";
    ctx.fillText("Scan to connect on all platforms", width / 2, 642);

    const link = document.createElement("a");
    link.download = "jack-344-qr-code.png";
    link.href = exportCanvas.toDataURL("image/png");
    link.click();
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="qr-modal-title"
      onClick={onClose}
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 px-4 py-6 backdrop-blur-md animate-reveal-up"
      style={{ animationDuration: "240ms" }}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="relative max-h-full w-full max-w-[360px] overflow-y-auto overscroll-contain rounded-3xl glass-monolith p-6 text-center shadow-[0_24px_80px_rgba(0,0,0,0.9)]"
      >
        {/* Close Button */}
        <button
          type="button"
          onClick={onClose}
          aria-label="Close QR Code modal"
          className="absolute right-4 top-4 flex h-9 w-9 items-center justify-center rounded-full border border-white/10 bg-white/[0.05] text-slate-300 hover:border-white/25 hover:bg-white/10 hover:text-white transition-colors cursor-pointer"
        >
          <X className="h-4 w-4" />
        </button>

        {/* Modal Header */}
        <div className="mx-auto mb-3 flex h-10 w-10 items-center justify-center rounded-2xl border border-violet-400/25 bg-gradient-to-br from-violet-500/20 to-blue-500/20 text-violet-300">
          <QrCode className="h-5 w-5" />
        </div>

        <h2
          id="qr-modal-title"
          className="text-lg font-bold tracking-tight text-white"
        >
          Scan Personal Link
        </h2>
        <p className="mt-1 text-xs font-mono text-violet-300/90">
          {PROFILE_CONFIG.username}
        </p>

        {/* High-Contrast Scannable QR Pad */}
        <div className="relative mx-auto mt-5 flex w-fit items-center justify-center rounded-2xl bg-white p-4 shadow-[0_0_40px_rgba(139,92,246,0.28)]">
          <QRCodeSVG
            value={shareUrl}
            size={196}
            bgColor="#FFFFFF"
            fgColor="#07080F"
            level="H"
            includeMargin={false}
          />
        </div>

        {/* Offscreen High-DPI Canvas for Crisp PNG Download */}
        <div ref={qrCanvasWrapperRef} className="hidden" aria-hidden="true">
          <QRCodeCanvas
            value={shareUrl}
            size={512}
            bgColor="#FFFFFF"
            fgColor="#07080F"
            level="H"
            includeMargin={false}
          />
        </div>

        {/* Shareable URL Readout */}
        <div className="mt-4 rounded-xl border border-white/10 bg-black/40 px-3 py-2">
          <p className="truncate font-mono text-[11.5px] text-slate-300">
            {shareUrl}
          </p>
        </div>

        {/* Modal Actions */}
        <div className="mt-4 grid grid-cols-2 gap-2.5">
          <button
            type="button"
            onClick={handleCopy}
            className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-white/12 bg-white/[0.06] px-3.5 py-2.5 text-xs font-semibold text-white hover:border-violet-400/40 hover:bg-white/[0.11] active:scale-[0.98] transition-all cursor-pointer"
          >
            {copied ? (
              <>
                <Check className="h-3.5 w-3.5 text-emerald-400" />
                <span className="text-emerald-300">Copied!</span>
              </>
            ) : (
              <>
                <Copy className="h-3.5 w-3.5 text-violet-300" />
                <span>Copy URL</span>
              </>
            )}
          </button>

          <button
            type="button"
            onClick={handleDownloadQr}
            className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-gradient-to-r from-violet-600 to-blue-600 px-3.5 py-2.5 text-xs font-semibold text-white shadow-[0_6px_20px_-4px_rgba(139,92,246,0.55)] hover:from-violet-500 hover:to-blue-500 active:scale-[0.98] transition-all cursor-pointer"
          >
            <Download className="h-3.5 w-3.5" />
            <span>Save PNG</span>
          </button>
        </div>
      </div>
    </div>
  );
};
