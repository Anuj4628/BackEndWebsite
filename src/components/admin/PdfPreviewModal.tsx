import { useEffect, useState } from "react";
import { Download, ExternalLink, FileText, X } from "lucide-react";

interface PdfPreviewModalProps {
  blob: Blob | null;
  fileName: string;
  title?: string | undefined;
  onClose: () => void;
}

export function triggerBlobDownload(blob: Blob, fileName: string) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = fileName.endsWith(".pdf") || fileName.includes(".") ? fileName : `${fileName}.pdf`;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 4000);
}

export function PdfPreviewModal({ blob, fileName, title = "PDF Document Preview", onClose }: PdfPreviewModalProps) {
  const [objectUrl, setObjectUrl] = useState<string | null>(null);

  useEffect(() => {
    if (!blob) {
      setObjectUrl(null);
      return;
    }
    const url = URL.createObjectURL(blob);
    setObjectUrl(url);
    return () => {
      URL.revokeObjectURL(url);
    };
  }, [blob]);

  if (!blob) return null;

  return (
    <div className="fixed inset-0 z-[70] flex items-center justify-center bg-black/85 p-3 sm:p-6 backdrop-blur-sm">
      <div className="flex h-[90vh] w-full max-w-5xl flex-col overflow-hidden rounded-md border border-border bg-card shadow-2xl">
        {/* Header */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border bg-card px-4 py-3">
          <div className="flex items-center gap-2.5 min-w-0">
            <FileText className="h-4 w-4 shrink-0 text-primary" />
            <div className="min-w-0">
              <h3 className="truncate text-sm font-bold text-foreground">{title}</h3>
              <p className="truncate font-mono text-[11px] text-muted-foreground">
                {fileName} · {Math.max(1, Math.round(blob.size / 1024))} KB
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            {objectUrl ? (
              <a
                href={objectUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 rounded-sm border border-border bg-background px-3 py-1.5 text-xs font-medium text-foreground hover:border-primary hover:text-primary"
              >
                <ExternalLink className="h-3.5 w-3.5" />
                Open Tab
              </a>
            ) : null}
            <button
              type="button"
              onClick={() => triggerBlobDownload(blob, fileName)}
              className="inline-flex items-center gap-1.5 rounded-sm bg-primary px-3 py-1.5 text-xs font-semibold text-primary-foreground hover:opacity-90"
            >
              <Download className="h-3.5 w-3.5" />
              Download PDF
            </button>
            <button
              type="button"
              onClick={onClose}
              className="rounded-sm border border-border p-1.5 text-muted-foreground hover:bg-muted hover:text-foreground"
              aria-label="Close PDF preview"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>

        {/* Viewer */}
        <div className="flex-1 bg-zinc-900">
          {objectUrl ? (
            <iframe
              src={objectUrl}
              title={title}
              className="h-full w-full border-0"
            />
          ) : (
            <div className="flex h-full items-center justify-center text-xs text-muted-foreground">
              Preparing PDF preview...
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
