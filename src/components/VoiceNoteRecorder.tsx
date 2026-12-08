import React, { useState, useRef, useEffect, useCallback } from "react";
import { Mic, Square, Trash2, Send, Loader2 } from "lucide-react";
import { useLanguage } from "@/context/LanguageContext";
import { notify } from "@/lib/toast";

// Mendukung perekaman lebih dari 2 jam (maksimal 4 jam = 14.400 detik)
const MAX_RECORDING_SECONDS = 4 * 60 * 60;

const vnTranslations = {
  en: {
    recordTitle: "Record Voice Note (up to 4 hours)",
    recording: "Recording audio...",
    done: "Done",
    cancel: "Discard recording",
    sendVn: "Send VN",
    sending: "Sending...",
    micError: "Microphone access denied or unavailable.",
    maxReached: "Maximum 4-hour recording limit reached. Ready to send.",
  },
  id: {
    recordTitle: "Rekam Pesan Suara (hingga 4 jam)",
    recording: "Merekam suara...",
    done: "Selesai",
    cancel: "Hapus rekaman",
    sendVn: "Kirim VN",
    sending: "Mengirim...",
    micError: "Akses mikrofon ditolak atau tidak tersedia.",
    maxReached: "Batas maksimal rekaman 4 jam tercapai. Siap dikirim.",
  },
  ja: {
    recordTitle: "ボイスメッセージを録音（最大4時間）",
    recording: "音声を録音中...",
    done: "完了",
    cancel: "録音を破棄",
    sendVn: "送信",
    sending: "送信中...",
    micError: "マイクへのアクセスが拒否されたか、利用できません。",
    maxReached: "最大録音時間（4時間）に達しました。送信できます。",
  },
};

interface VoiceNoteRecorderProps {
  onSendVoiceNote: (audioFile: File) => Promise<void> | void;
  onRecordingStateChange?: (isActive: boolean) => void;
  disabled?: boolean;
}

function formatDuration(totalSeconds: number): string {
  const hrs = Math.floor(totalSeconds / 3600);
  const mins = Math.floor((totalSeconds % 3600) / 60);
  const secs = totalSeconds % 60;
  const pad = (n: number) => String(n).padStart(2, "0");

  if (hrs > 0) {
    return `${pad(hrs)}:${pad(mins)}:${pad(secs)}`;
  }
  return `${pad(mins)}:${pad(secs)}`;
}

function getSupportedAudioMimeType(): string {
  if (typeof MediaRecorder === "undefined") return "";
  const candidates = [
    "audio/webm;codecs=opus",
    "audio/webm",
    "audio/ogg;codecs=opus",
    "audio/mp4",
  ];
  for (const type of candidates) {
    if (MediaRecorder.isTypeSupported(type)) {
      return type;
    }
  }
  return "";
}

export const VoiceNoteRecorder: React.FC<VoiceNoteRecorderProps> = ({
  onSendVoiceNote,
  onRecordingStateChange,
  disabled = false,
}) => {
  const { language } = useLanguage();
  const savedLang =
    typeof window !== "undefined"
      ? localStorage.getItem("dms-qa-language")
      : null;
  const activeLang = (language || savedLang || "en") as "en" | "id" | "ja";
  const lang = vnTranslations[activeLang] || vnTranslations.en;

  const [isRecording, setIsRecording] = useState(false);
  const [elapsedSeconds, setElapsedSeconds] = useState(0);
  const [audioBlob, setAudioBlob] = useState<Blob | null>(null);
  const [audioUrl, setAudioUrl] = useState<string>("");
  const [isSending, setIsSending] = useState(false);

  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const mediaStreamRef = useRef<MediaStream | null>(null);
  const chunksRef = useRef<BlobPart[]>([]);
  const timerRef = useRef<number | null>(null);
  const wakeLockRef = useRef<any>(null);
  const isCancelledRef = useRef(false);

  const releaseWakeLock = useCallback(async () => {
    try {
      if (wakeLockRef.current) {
        await wakeLockRef.current.release();
        wakeLockRef.current = null;
      }
    } catch {
      // Abaikan jika browser tidak mendukung WakeLock
    }
  }, []);

  const requestWakeLock = useCallback(async () => {
    try {
      if ("wakeLock" in navigator) {
        wakeLockRef.current = await (navigator as any).wakeLock.request(
          "screen"
        );
      }
    } catch {
      // Abaikan jika gagal meminta WakeLock
    }
  }, []);

  const cleanupMedia = useCallback(() => {
    if (timerRef.current !== null) {
      window.clearInterval(timerRef.current);
      timerRef.current = null;
    }
    if (mediaStreamRef.current) {
      mediaStreamRef.current.getTracks().forEach((track) => track.stop());
      mediaStreamRef.current = null;
    }
    releaseWakeLock();
  }, [releaseWakeLock]);

  useEffect(() => {
    return () => {
      cleanupMedia();
      if (audioUrl) {
        URL.revokeObjectURL(audioUrl);
      }
    };
  }, [cleanupMedia, audioUrl]);

  const stopRecording = useCallback(() => {
    if (
      mediaRecorderRef.current &&
      mediaRecorderRef.current.state !== "inactive"
    ) {
      mediaRecorderRef.current.stop();
    }
    setIsRecording(false);
    cleanupMedia();
  }, [cleanupMedia]);

  const startRecording = async () => {
    if (disabled || isRecording) return;

    try {
      if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
        notify.error(lang.micError);
        return;
      }

      const stream = await navigator.mediaDevices.getUserMedia({
        audio: {
          echoCancellation: true,
          noiseSuppression: true,
          autoGainControl: true,
        },
      });

      mediaStreamRef.current = stream;
      chunksRef.current = [];
      isCancelledRef.current = false;

      const mimeType = getSupportedAudioMimeType();
      const recorderOptions: MediaRecorderOptions = {
        // 32 kbps Opus: jernih untuk suara manusia & hemat memori untuk durasi 2+ jam (~35MB per 2,5 jam)
        audioBitsPerSecond: 32000,
        ...(mimeType ? { mimeType } : {}),
      };

      const recorder = new MediaRecorder(stream, recorderOptions);
      mediaRecorderRef.current = recorder;

      recorder.ondataavailable = (event: BlobEvent) => {
        if (event.data && event.data.size > 0) {
          chunksRef.current.push(event.data);
        }
      };

      recorder.onstop = () => {
        if (isCancelledRef.current) {
          chunksRef.current = [];
          onRecordingStateChange?.(false);
          return;
        }

        const finalType = recorder.mimeType || mimeType || "audio/webm";
        const blob = new Blob(chunksRef.current, { type: finalType });
        chunksRef.current = [];

        if (blob.size > 0) {
          const url = URL.createObjectURL(blob);
          setAudioBlob(blob);
          setAudioUrl(url);
          onRecordingStateChange?.(true);
        } else {
          onRecordingStateChange?.(false);
        }
      };

      // Rekam dalam potongan 5 detik agar stabil untuk sesi rekaman panjang (> 2 jam)
      recorder.start(5000);
      setIsRecording(true);
      setElapsedSeconds(0);
      onRecordingStateChange?.(true);
      await requestWakeLock();

      timerRef.current = window.setInterval(() => {
        setElapsedSeconds((prev) => {
          const next = prev + 1;
          if (next >= MAX_RECORDING_SECONDS) {
            notify.info(lang.maxReached);
            stopRecording();
          }
          return next;
        });
      }, 1000);
    } catch {
      cleanupMedia();
      setIsRecording(false);
      onRecordingStateChange?.(false);
      notify.error(lang.micError);
    }
  };

  const discardRecording = () => {
    isCancelledRef.current = true;
    if (isRecording) {
      stopRecording();
    }
    if (audioUrl) {
      URL.revokeObjectURL(audioUrl);
    }
    setAudioBlob(null);
    setAudioUrl("");
    setElapsedSeconds(0);
    onRecordingStateChange?.(false);
  };

  const handleSend = async () => {
    if (!audioBlob || isSending) return;
    setIsSending(true);
    try {
      const ext = audioBlob.type.includes("ogg")
        ? "ogg"
        : audioBlob.type.includes("mp4")
        ? "m4a"
        : "webm";
      const fileName = `voice-note-${Date.now()}.${ext}`;
      const audioFile = new File([audioBlob], fileName, {
        type: audioBlob.type || "audio/webm",
      });

      await onSendVoiceNote(audioFile);

      if (audioUrl) {
        URL.revokeObjectURL(audioUrl);
      }
      setAudioBlob(null);
      setAudioUrl("");
      setElapsedSeconds(0);
      onRecordingStateChange?.(false);
    } finally {
      setIsSending(false);
    }
  };

  // 1. TAMPILAN SAAT SEDANG MEREKAM (MENDUKUNG DURASI 2+ JAM)
  if (isRecording) {
    return (
      <div className="w-full flex items-center justify-between gap-2 px-3 py-2 rounded-xl border border-rose-200 dark:border-rose-900/70 bg-rose-50/75 dark:bg-rose-950/30 animate-in fade-in duration-150">
        <div className="flex items-center gap-2 min-w-0">
          <span className="w-2.5 h-2.5 rounded-full bg-rose-600 animate-ping shrink-0" />
          <span className="text-xs sm:text-sm font-semibold text-rose-600 dark:text-rose-400 truncate">
            {lang.recording}
          </span>
          <span className="font-mono text-xs sm:text-sm font-bold text-rose-700 dark:text-rose-300 tabular-nums shrink-0">
            {formatDuration(elapsedSeconds)}
          </span>
        </div>

        <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
          <button
            type="button"
            onClick={discardRecording}
            title={lang.cancel}
            className="p-2 rounded-xl text-slate-500 hover:text-rose-600 hover:bg-rose-100/80 dark:hover:bg-rose-950/60 transition-colors cursor-pointer"
          >
            <Trash2 className="w-4 h-4" />
          </button>

          <button
            type="button"
            onClick={stopRecording}
            style={{ color: "#ffffff" }}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-rose-600 hover:bg-rose-700 active:bg-rose-800 text-xs font-bold shadow-sm transition-colors cursor-pointer"
          >
            <Square className="w-3.5 h-3.5 fill-white" />
            <span>{lang.done}</span>
          </button>
        </div>
      </div>
    );
  }

  // 2. TAMPILAN PRATINJAU SETELAH TOMBOL SELESAI / DONE DITEKAN
  if (audioBlob && audioUrl) {
    return (
      <div className="w-full flex flex-wrap sm:flex-nowrap items-center justify-between gap-2 px-2.5 py-1.5 rounded-xl border border-blue-200 dark:border-blue-900/60 bg-blue-50/60 dark:bg-slate-800/70">
        <div className="flex items-center gap-2 flex-1 min-w-0">
          <audio
            src={audioUrl}
            controls
            preload="metadata"
            className="h-8 sm:h-9 w-full min-w-[140px] max-w-full rounded-lg"
          />
          <span className="hidden xs:inline-block font-mono text-[11px] font-semibold text-slate-500 dark:text-slate-400 shrink-0">
            {formatDuration(elapsedSeconds)}
          </span>
        </div>

        <div className="flex items-center gap-1.5 shrink-0 ml-auto">
          <button
            type="button"
            disabled={isSending}
            onClick={discardRecording}
            title={lang.cancel}
            className="p-2 rounded-xl text-slate-500 hover:text-rose-600 hover:bg-rose-50 dark:hover:bg-slate-700 transition-colors cursor-pointer disabled:opacity-50"
          >
            <Trash2 className="w-4 h-4" />
          </button>

          <button
            type="button"
            disabled={isSending}
            onClick={handleSend}
            style={{ color: "#ffffff" }}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-xs font-bold shadow-sm transition-colors cursor-pointer disabled:opacity-60"
          >
            {isSending ? (
              <Loader2 className="w-3.5 h-3.5 animate-spin" />
            ) : (
              <Send className="w-3.5 h-3.5" />
            )}
            <span>{isSending ? lang.sending : lang.sendVn}</span>
          </button>
        </div>
      </div>
    );
  }

  // 3. TOMBOL MIKROFON AWAL
  return (
    <button
      type="button"
      disabled={disabled}
      onClick={startRecording}
      title={lang.recordTitle}
      className="h-9 w-9 sm:h-10 sm:w-10 rounded-xl bg-slate-100 hover:bg-slate-200/80 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-600 dark:text-slate-300 flex items-center justify-center transition-colors cursor-pointer disabled:opacity-50 shrink-0"
    >
      <Mic className="w-4 h-4" />
    </button>
  );
};