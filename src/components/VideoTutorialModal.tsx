import { useEffect } from "react";
import { X, BookOpen } from "lucide-react";
import tutorialVideo from "@/assets/videos/qap-report-tutorial.mp4.asset.json";

/** Vídeo demonstrativo narrado; substitui o tour como tutorial principal. */
export function VideoTutorialModal({
  onClose,
  onStartTour,
}: {
  onClose: () => void;
  onStartTour: () => void;
}) {
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Vídeo tutorial do QAP Report"
      className="fixed inset-0 z-[100] flex items-center justify-center bg-black/85 p-3 backdrop-blur-sm"
    >
      <div className="relative flex max-h-full w-full max-w-sm flex-col gap-3">
        <div className="flex items-center justify-between gap-2 text-white">
          <h2 className="min-w-0 truncate text-sm font-semibold">Tutorial do QAP Report</h2>
          <button
            onClick={onClose}
            aria-label="Fechar vídeo"
            className="shrink-0 rounded-full bg-white/10 p-2 hover:bg-white/20"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
        <video
          src={tutorialVideo.url}
          controls
          autoPlay
          playsInline
          preload="metadata"
          className="aspect-[9/16] max-h-[calc(100dvh-9rem)] w-full rounded-xl bg-black object-contain"
        />
        <div className="grid grid-cols-2 gap-2">
          <button
            onClick={onStartTour}
            className="inline-flex items-center justify-center gap-2 rounded-lg border border-white/20 px-3 py-2 text-sm text-white hover:bg-white/10"
          >
            <BookOpen className="h-4 w-4" /> Passo a passo
          </button>
          <button
            onClick={onClose}
            className="rounded-lg bg-primary px-3 py-2 text-sm font-medium text-primary-foreground"
          >
            Concluir
          </button>
        </div>
      </div>
    </div>
  );
}
