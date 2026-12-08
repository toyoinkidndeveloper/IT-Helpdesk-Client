import React, { useState, useRef, useEffect } from "react";
import { Mic, Square, Trash2, Send } from "lucide-react";
import { Button } from "@/components/ui/button";
import { notify } from "@/lib/toast";

interface VoiceNoteRecorderProps {
  onSendVoiceNote: (audioFile: File) => Promise<void> | void;
  disabled?: boolean;
  onRecordingStateChange?: (isRecordingOrPreview: boolean) => void;
}

export function VoiceNoteRecorder({
  onSendVoiceNote,
  disabled = false,
  onRecordingStateChange,
}: VoiceNoteRecorderProps) {
  const [isRecording, setIsRecording] = useState(false);
  const [durationSec, setDurationSec] = useState(0);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [recordedFile, setRecordedFile] = useState<File | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const chunksRef = useRef<Blob[]>([]);
  const timerRef = useRef<number | null>(null);

  const cleanupStream = () => {
    if (timerRef.current) {
      window.clearInterval(timerRef.current);
      timerRef.current = null;
    }
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((track) => track.stop());
      streamRef.current = null;
    }
  };

  useEffect(() => {
    onRecordingStateChange?.(isRecording || Boolean(previewUrl));
  }, [isRecording, previewUrl, onRecordingStateChange]);

  useEffect(() => {
    return () => {
      cleanupStream();
      if (previewUrl) URL.revokeObjectURL(previewUrl);
    };
  }, [previewUrl]);

  const formatTimer = (sec: number) => {
    const mins = Math.floor(sec / 60)
      .toString()
      .padStart(2, "0");
    const secs = (sec % 60).toString().padStart(2, "0");
    return `${mins}:${secs}`;
  };

  const startRecording = async () => {
    if (disabled || isRecording) return;

    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
      notify.error("Browser Anda tidak mendukung perekaman mikrofon.");
      return;
    }

    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      streamRef.current = stream;
      chunksRef.current = [];

      const preferredTypes = [
        "audio/webm;codecs=opus",
        "audio/webm",
        "audio/ogg;codecs=opus",
        "audio/mp4",
      ];
      const supportedMime =
        preferredTypes.find((type) => MediaRecorder.isTypeSupported(type)) ||
        "";

      const recorder = supportedMime
        ? new MediaRecorder(stream, { mimeType: supportedMime })
        : new MediaRecorder(stream);

      mediaRecorderRef.current = recorder;

      recorder.ondataavailable = (event) => {
        if (event.data && event.data.size > 0) {
          chunksRef.current.push(event.data);
        }
      };

      recorder.onstop = () => {
        const finalMime = recorder.mimeType || supportedMime || "audio/webm";
        const ext = finalMime.includes("mp4")
          ? "m4a"
          : finalMime.includes("ogg")
          ? "ogg"
          : "webm";

        const blob = new Blob(chunksRef.current, { type: finalMime });
        if (blob.size > 0) {
          const fileName = `voice-note-${Date.now()}.${ext}`;
          const file = new File([blob], fileName, { type: finalMime });
          const url = URL.createObjectURL(blob);
          setRecordedFile(file);
          setPreviewUrl(url);
        }
        cleanupStream();
        setIsRecording(false);
      };

      recorder.start(250);
      setDurationSec(0);
      setIsRecording(true);

      timerRef.current = window.setInterval(() => {
        setDurationSec((prev) => prev + 1);
      }, 1000);
    } catch {
      cleanupStream();
      setIsRecording(false);
      notify.error(
        "Akses mikrofon ditolak atau tidak tersedia. Periksa izin mikrofon di browser Anda."
      );
    }
  };

  const stopRecording = () => {
    if (
      mediaRecorderRef.current &&
      mediaRecorderRef.current.state !== "inactive"
    ) {
      mediaRecorderRef.current.stop();
    } else {
      cleanupStream();
      setIsRecording(false);
    }
  };

  const discardRecording = () => {
    if (
      mediaRecorderRef.current &&
      mediaRecorderRef.current.state !== "inactive"
    ) {
      mediaRecorderRef.current.onstop = null;
      mediaRecorderRef.current.stop();
    }
    cleanupStream();
    if (previewUrl) URL.revokeObjectURL(previewUrl);
    setPreviewUrl(null);
    setRecordedFile(null);
    setIsRecording(false);
    setDurationSec(0);
  };

  const handleConfirmSend = async () => {
    if (!recordedFile || submitting) return;
    setSubmitting(true);
    try {
      await onSendVoiceNote(recordedFile);
      discardRecording();
    } finally {
      setSubmitting(false);
    }
  };

  if (isRecording) {
    return (
      <div className="flex-1 flex items-center justify-between gap-3 rounded-xl border border-rose-300 dark:border-rose-800 bg-rose-50/80 dark:bg-rose-950/30 px-3.5 py-2">
        <div className="flex items-center gap-2.5">
          <span className="h-2.5 w-2.5 rounded-full bg-rose-600 animate-ping" />
          <span className="text-xs font-bold text-rose-700 dark:text-rose-300">
            Merekam suara...
          </span>
          <span className="font-mono text-xs font-bold text-rose-600 dark:text-rose-400">
            {formatTimer(durationSec)}
          </span>
        </div>

        <div className="flex items-center gap-1.5">
          <Button
            type="button"
            variant="ghost"
            size="icon"
            onClick={discardRecording}
            title="Batalkan rekaman"
            className="h-8 w-8 rounded-lg text-slate-500 hover:text-rose-600 cursor-pointer"
          >
            <Trash2 className="h-4 w-4" />
          </Button>
          <Button
            type="button"
            size="sm"
            onClick={stopRecording}
            className="h-8 rounded-lg bg-rose-600 hover:bg-rose-700 text-white text-xs font-semibold gap-1.5 cursor-pointer"
          >
            <Square className="h-3.5 w-3.5 fill-current" />
            Selesai
          </Button>
        </div>
      </div>
    );
  }

  if (previewUrl && recordedFile) {
    return (
      <div className="flex-1 flex items-center justify-between gap-2 rounded-xl border border-blue-200 dark:border-blue-800 bg-blue-50/70 dark:bg-blue-950/30 px-3 py-1.5">
        <audio
          controls
          src={previewUrl}
          className="h-8 max-w-[230px] sm:max-w-[300px]"
        />
        <div className="flex items-center gap-1.5 shrink-0">
          <Button
            type="button"
            variant="ghost"
            size="icon"
            onClick={discardRecording}
            disabled={submitting}
            title="Hapus voice note"
            className="h-8 w-8 rounded-lg text-slate-500 hover:text-rose-600 cursor-pointer"
          >
            <Trash2 className="h-4 w-4" />
          </Button>
          <Button
            type="button"
            size="sm"
            onClick={handleConfirmSend}
            disabled={submitting}
            className="h-8 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold gap-1.5 cursor-pointer"
          >
            <Send className="h-3.5 w-3.5" />
            Kirim VN
          </Button>
        </div>
      </div>
    );
  }

  return (
    <Button
      type="button"
      variant="outline"
      size="icon"
      onClick={startRecording}
      disabled={disabled}
      title="Rekam Voice Note (Pesan Suara)"
      className="rounded-xl shrink-0 border-slate-200 dark:border-slate-800 text-slate-600 hover:text-blue-600 hover:bg-blue-50 dark:hover:bg-blue-950/30 cursor-pointer"
    >
      <Mic className="h-4 w-4" />
    </Button>
  );
}