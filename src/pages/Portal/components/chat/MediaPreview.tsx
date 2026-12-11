import React, { useState } from "react";
import { X, Download, FileText } from "lucide-react";
import { useLanguage } from "@/context/LanguageContext";

const previewTranslations = {
  en: {
    download: "Download File",
    close: "Close",
    unavailable: "Preview is not available for this file format.",
    openDownload: "Open / Download File",
  },
  id: {
    download: "Unduh File",
    close: "Tutup",
    unavailable: "Pratinjau tidak tersedia untuk format file ini.",
    openDownload: "Buka / Unduh File",
  },
  ja: {
    download: "ファイルをダウンロード",
    close: "閉じる",
    unavailable: "このファイル形式のプレビューは利用できません。",
    openDownload: "ファイルを開く / ダウンロード",
  },
};

interface MediaPreviewProps {
  fileUrl: string;
  fileName?: string;
  fileType?: string;
  onClose: () => void;
}

export const MediaPreview: React.FC<MediaPreviewProps> = ({
  fileUrl,
  fileName = "File Preview",
  fileType = "",
  onClose,
}) => {
  const { language } = useLanguage();
  const activeLang = (language || "en") as "en" | "id" | "ja";
  const lang = previewTranslations[activeLang] || previewTranslations.en;

  const [imgError, setImgError] = useState(false);

  const rawUrl = fileUrl || "";
  const lowerName = (fileName || "").toLowerCase();
  const lowerType = (fileType || "").toLowerCase();

  const isImage =
    !imgError &&
    (rawUrl.startsWith("data:image/") ||
      lowerType.startsWith("image/") ||
      /\.(jpg|jpeg|png|gif|webp|bmp|svg)$/i.test(lowerName) ||
      /\.(jpg|jpeg|png|gif|webp|bmp|svg)$/i.test(rawUrl));

  const isVideo =
    lowerType.startsWith("video/") ||
    /\.(mp4|webm|ogg|mov)$/i.test(rawUrl) ||
    /\.(mp4|webm|ogg|mov)$/i.test(lowerName);

  const isPdf =
    lowerType === "application/pdf" ||
    /\.pdf$/i.test(lowerName) ||
    /\.pdf$/i.test(rawUrl);

  const handleDownload = async (e: React.MouseEvent) => {
    e.preventDefault();
    if (!rawUrl) return;
    try {
      const res = await fetch(rawUrl);
      const blob = await res.blob();
      const blobUrl = window.URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = blobUrl;
      a.download = fileName || "download";
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      window.URL.revokeObjectURL(blobUrl);
    } catch {
      window.open(rawUrl, "_blank", "noopener,noreferrer");
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/80 flex items-center justify-center p-4 animate-fadeIn">
      <div className="relative max-w-4xl w-full bg-white dark:bg-slate-900 rounded-2xl shadow-2xl overflow-hidden flex flex-col max-h-[90vh]">
        {/* HEADER MODAL */}
        <div className="flex items-center justify-between p-4 border-b border-slate-100 dark:border-slate-800 bg-slate-50 dark:bg-slate-950">
          <h3 className="font-bold text-slate-800 dark:text-slate-200 truncate pr-4 text-sm">
            {fileName}
          </h3>
          <div className="flex items-center gap-2">
            <a
              href={rawUrl}
              download={fileName}
              onClick={handleDownload}
              className="p-2 hover:bg-slate-200 dark:hover:bg-slate-800 rounded-full text-slate-600 dark:text-slate-300 transition-colors"
              title={lang.download}
            >
              <Download className="w-5 h-5" />
            </a>
            <button
              onClick={onClose}
              className="p-2 hover:bg-slate-200 dark:hover:bg-slate-800 rounded-full text-slate-600 dark:text-slate-300 transition-colors cursor-pointer"
              title={lang.close}
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* AREA PREVIEW MEDIA / PDF */}
        <div className="p-4 flex-1 flex items-center justify-center overflow-auto bg-slate-100 dark:bg-slate-950 min-h-[320px]">
          {isImage ? (
            <img
              src={rawUrl}
              alt={fileName}
              className="max-w-full max-h-[72vh] object-contain rounded-lg shadow-md"
              onError={() => setImgError(true)}
            />
          ) : isVideo ? (
            <video controls className="max-w-full max-h-[72vh] rounded-lg">
              <source src={rawUrl} type={fileType || "video/mp4"} />
              {lang.unavailable}
            </video>
          ) : isPdf ? (
            <iframe
              src={rawUrl}
              title={fileName}
              className="w-full h-[72vh] rounded-lg border border-slate-200 dark:border-slate-800 bg-white"
            />
          ) : (
            <div className="text-center py-10">
              <FileText className="w-16 h-16 text-slate-400 mx-auto mb-3" />
              <p className="text-sm text-slate-600 dark:text-slate-400 mb-4">
                {lang.unavailable}
              </p>
              <a
                href={rawUrl}
                download={fileName}
                onClick={handleDownload}
                className="px-4 py-2 bg-blue-600 text-white text-sm font-semibold rounded-xl hover:bg-blue-700 transition-colors inline-block"
              >
                {lang.openDownload}
              </a>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};