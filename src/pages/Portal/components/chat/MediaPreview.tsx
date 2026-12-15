import React, { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import {
  X,
  Download,
  ZoomIn,
  ZoomOut,
  RotateCw,
  FileText,
  Film,
  Music,
  Image as ImageIcon,
  File,
  ExternalLink,
} from "lucide-react";
import { useLanguage } from "@/context/LanguageContext";
import { BASE_URL } from "@/services/api/client";

export interface MediaPreviewProps {
  isOpen?: boolean;
  open?: boolean;
  onClose: () => void;
  url?: string;
  src?: string;
  fileUrl?: string;
  fileName?: string;
  name?: string;
  title?: string;
  mimeType?: string;
  fileType?: string;
  type?: string;
  media?: {
    url?: string;
    src?: string;
    fileUrl?: string;
    fileName?: string;
    name?: string;
    title?: string;
    mimeType?: string;
    fileType?: string;
    type?: string;
  } | null;
}

const previewTranslations = {
  en: {
    download: "Download",
    downloading: "Downloading...",
    openNewTab: "Open in New Tab",
    close: "Close (Esc)",
    zoomIn: "Zoom In",
    zoomOut: "Zoom Out",
    rotate: "Rotate",
    unsupportedTitle: "Direct preview is not available for this file format",
    unsupportedDesc:
      "Please download the document or open it in a new tab to view its full contents.",
  },
  id: {
    download: "Unduh",
    downloading: "Mengunduh...",
    openNewTab: "Buka di Tab Baru",
    close: "Tutup (Esc)",
    zoomIn: "Perbesar",
    zoomOut: "Perkecil",
    rotate: "Putar",
    unsupportedTitle: "Pratinjau langsung tidak tersedia untuk format file ini",
    unsupportedDesc:
      "Silakan unduh dokumen atau buka di tab baru untuk melihat seluruh isinya.",
  },
  ja: {
    download: "ダウンロード",
    downloading: "ダウンロード中...",
    openNewTab: "新しいタブで開く",
    close: "閉じる (Esc)",
    zoomIn: "拡大",
    zoomOut: "縮小",
    rotate: "回転",
    unsupportedTitle: "このファイル形式は直接プレビューに対応していません",
    unsupportedDesc:
      "ファイルをダウンロードするか、新しいタブで開いて内容をご確認ください。",
  },
};

function resolveAssetUrl(rawUrl: string): string {
  if (!rawUrl) return "";
  if (
    rawUrl.startsWith("http://") ||
    rawUrl.startsWith("https://") ||
    rawUrl.startsWith("blob:") ||
    rawUrl.startsWith("data:")
  ) {
    return rawUrl;
  }
  const serverOrigin = String(BASE_URL || "").replace(/\/api\/?$/, "");
  const cleanPath = rawUrl.startsWith("/") ? rawUrl : `/${rawUrl}`;
  return serverOrigin ? `${serverOrigin}${cleanPath}` : cleanPath;
}

export function MediaPreview(props: MediaPreviewProps) {
  const { language } = useLanguage();
  const savedLang =
    typeof window !== "undefined"
      ? localStorage.getItem("dms-qa-language")
      : null;
  const activeLang = (language || savedLang || "id") as "en" | "id" | "ja";
  const t = previewTranslations[activeLang] || previewTranslations.en;

  const target = props.media || props;
  const rawUrl = target?.url || target?.src || target?.fileUrl || "";
  const resolvedUrl = resolveAssetUrl(rawUrl);
  const resolvedName =
    target?.fileName ||
    target?.name ||
    target?.title ||
    rawUrl.split("/").pop()?.split("?")[0] ||
    "Document";
  const rawMime = String(
    target?.mimeType || target?.fileType || target?.type || ""
  ).toLowerCase();

  const isVisible =
    props.isOpen !== undefined
      ? props.isOpen
      : props.open !== undefined
      ? props.open
      : Boolean(resolvedUrl);

  const [zoom, setZoom] = useState<number>(1);
  const [rotation, setRotation] = useState<number>(0);
  const [downloading, setDownloading] = useState<boolean>(false);

  useEffect(() => {
    setZoom(1);
    setRotation(0);
  }, [resolvedUrl, isVisible]);

  useEffect(() => {
    if (!isVisible) return;

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        props.onClose();
      }
    };

    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    window.addEventListener("keydown", handleKeyDown);

    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [isVisible, props]);

  if (!isVisible || !resolvedUrl) return null;

  const ext = resolvedName.split(".").pop()?.toLowerCase() || "";

  const isImage =
    rawMime.startsWith("image/") ||
    ["jpg", "jpeg", "png", "gif", "webp", "jfif", "svg", "bmp", "ico"].includes(
      ext
    );

  const isVideo =
    rawMime.startsWith("video/") ||
    ["mp4", "webm", "ogg", "mov", "mkv", "avi"].includes(ext);

  const isAudio =
    rawMime.startsWith("audio/") ||
    ["mp3", "wav", "m4a", "aac", "ogg"].includes(ext);

  const isPdf = rawMime === "application/pdf" || ext === "pdf";

  const handleDownload = async () => {
    if (!resolvedUrl || downloading) return;
    setDownloading(true);
    try {
      const response = await fetch(resolvedUrl);
      const blob = await response.blob();
      const blobUrl = URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = blobUrl;
      link.download = resolvedName;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      URL.revokeObjectURL(blobUrl);
    } catch {
      const link = document.createElement("a");
      link.href = resolvedUrl;
      link.download = resolvedName;
      link.target = "_blank";
      link.rel = "noopener noreferrer";
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
    } finally {
      setDownloading(false);
    }
  };

  const renderFileIcon = () => {
    if (isImage) return <ImageIcon className="h-4 w-4 text-sky-400 shrink-0" />;
    if (isVideo) return <Film className="h-4 w-4 text-purple-400 shrink-0" />;
    if (isAudio) return <Music className="h-4 w-4 text-amber-400 shrink-0" />;
    if (isPdf) return <FileText className="h-4 w-4 text-rose-400 shrink-0" />;
    return <File className="h-4 w-4 text-blue-400 shrink-0" />;
  };

  const modalContent = (
    <div
      className="fixed inset-0 z-[9999] w-screen h-screen bg-slate-950/95 backdrop-blur-md flex flex-col overflow-hidden select-none"
      role="dialog"
      aria-modal="true"
      aria-label={resolvedName}
    >
      {/* TOP TOOLBAR FULL SCREEN */}
      <div className="h-14 shrink-0 px-3 sm:px-6 bg-slate-900/95 border-b border-slate-800 flex items-center justify-between gap-3 text-white z-10">
        <div className="flex items-center gap-2.5 min-w-0">
          {renderFileIcon()}
          <span
            className="text-xs sm:text-sm font-semibold truncate text-slate-100"
            title={resolvedName}
          >
            {resolvedName}
          </span>
        </div>

        <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
          {isImage && (
            <div className="hidden sm:flex items-center gap-1 bg-slate-800/90 border border-slate-700 rounded-lg px-1.5 py-1 mr-1">
              <button
                type="button"
                onClick={() => setZoom((z) => Math.max(0.5, Number((z - 0.25).toFixed(2))))}
                title={t.zoomOut}
                className="p-1.5 rounded-md hover:bg-slate-700 text-slate-200 transition cursor-pointer"
              >
                <ZoomOut className="h-4 w-4" />
              </button>
              <span className="text-[11px] font-mono font-semibold px-1.5 text-slate-300 min-w-[44px] text-center">
                {Math.round(zoom * 100)}%
              </span>
              <button
                type="button"
                onClick={() => setZoom((z) => Math.min(4, Number((z + 0.25).toFixed(2))))}
                title={t.zoomIn}
                className="p-1.5 rounded-md hover:bg-slate-700 text-slate-200 transition cursor-pointer"
              >
                <ZoomIn className="h-4 w-4" />
              </button>
              <button
                type="button"
                onClick={() => setRotation((r) => (r + 90) % 360)}
                title={t.rotate}
                className="p-1.5 rounded-md hover:bg-slate-700 text-slate-200 transition cursor-pointer"
              >
                <RotateCw className="h-4 w-4" />
              </button>
            </div>
          )}

          <a
            href={resolvedUrl}
            target="_blank"
            rel="noopener noreferrer"
            title={t.openNewTab}
            className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-medium transition"
          >
            <ExternalLink className="h-3.5 w-3.5" />
            <span className="hidden md:inline">{t.openNewTab}</span>
          </a>

          <button
            type="button"
            onClick={handleDownload}
            disabled={downloading}
            title={t.download}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-blue-600 hover:bg-blue-500 text-white text-xs font-semibold transition cursor-pointer disabled:opacity-60"
          >
            <Download className="h-3.5 w-3.5" />
            <span>{downloading ? t.downloading : t.download}</span>
          </button>

          <button
            type="button"
            onClick={props.onClose}
            title={t.close}
            aria-label={t.close}
            className="p-2 rounded-lg bg-slate-800 hover:bg-rose-600 text-slate-200 hover:text-white transition cursor-pointer ml-1"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
      </div>

      {/* FULL-SCREEN VIEWPORT */}
      <div
        className="flex-1 w-full h-[calc(100vh-3.5rem)] relative flex items-center justify-center overflow-auto"
        onClick={(e) => {
          if (e.target === e.currentTarget && isImage) {
            props.onClose();
          }
        }}
      >
        {isImage ? (
          <div className="w-full h-full flex items-center justify-center p-2 sm:p-4 overflow-auto">
            <img
              src={resolvedUrl}
              alt={resolvedName}
              style={{
                transform: `scale(${zoom}) rotate(${rotation}deg)`,
              }}
              className="w-full h-full object-contain transition-transform duration-200 origin-center"
            />
          </div>
        ) : isVideo ? (
          <video
            src={resolvedUrl}
            controls
            autoPlay
            playsInline
            className="w-full h-full object-contain bg-black"
          />
        ) : isPdf ? (
          <iframe
            src={`${resolvedUrl}#toolbar=1&navpanes=0&view=FitH`}
            title={resolvedName}
            className="w-full h-full border-0 bg-white"
          />
        ) : isAudio ? (
          <div className="w-full max-w-md mx-4 p-6 rounded-2xl bg-slate-900 border border-slate-800 flex flex-col items-center gap-4 text-center shadow-2xl">
            <div className="w-16 h-16 rounded-2xl bg-amber-500/15 border border-amber-500/30 flex items-center justify-center">
              <Music className="h-8 w-8 text-amber-400" />
            </div>
            <p className="text-sm font-semibold text-white break-all">
              {resolvedName}
            </p>
            <audio
              src={resolvedUrl}
              controls
              autoPlay
              className="w-full"
            />
          </div>
        ) : (
          <div className="w-full max-w-lg mx-4 p-6 sm:p-8 rounded-2xl bg-slate-900 border border-slate-800 flex flex-col items-center gap-4 text-center shadow-2xl">
            <div className="w-16 h-16 rounded-2xl bg-blue-500/15 border border-blue-500/30 flex items-center justify-center">
              <FileText className="h-8 w-8 text-blue-400" />
            </div>
            <div className="space-y-1.5">
              <h3 className="text-base font-bold text-white break-all">
                {resolvedName}
              </h3>
              <p className="text-xs font-semibold text-slate-300">
                {t.unsupportedTitle}
              </p>
              <p className="text-xs text-slate-400 leading-relaxed">
                {t.unsupportedDesc}
              </p>
            </div>
            <div className="flex flex-wrap items-center justify-center gap-2.5 pt-2">
              <a
                href={resolvedUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-semibold transition"
              >
                <ExternalLink className="h-4 w-4" />
                {t.openNewTab}
              </a>
              <button
                type="button"
                onClick={handleDownload}
                disabled={downloading}
                className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-blue-600 hover:bg-blue-500 text-white text-xs font-semibold transition cursor-pointer"
              >
                <Download className="h-4 w-4" />
                {downloading ? t.downloading : t.download}
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );

  if (typeof document === "undefined") return null;
  return createPortal(modalContent, document.body);
}

export default MediaPreview;