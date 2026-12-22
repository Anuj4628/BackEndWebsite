import { AlertTriangle, Loader2, Trash2, X } from "lucide-react";

interface DeleteConfirmModalProps {
  open: boolean;
  recordTitle: string;
  recordType?: string | undefined;
  safetyNote?: string | undefined;
  errorMessage?: string | null | undefined;
  busy?: boolean | undefined;
  onCancel: () => void;
  onConfirm: () => void;
}

export function DeleteConfirmModal({
  open,
  recordTitle,
  recordType,
  safetyNote,
  errorMessage,
  busy = false,
  onCancel,
  onConfirm,
}: DeleteConfirmModalProps) {
  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-[70] flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-labelledby="delete-confirm-heading"
    >
      <div className="w-full max-w-md rounded-md border border-border bg-card p-5 shadow-2xl">
        <div className="flex items-start justify-between gap-3 border-b border-border pb-3">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-red-500/30 bg-red-500/10 text-red-500">
              <AlertTriangle className="h-4 w-4" />
            </div>
            <div>
              <h3 id="delete-confirm-heading" className="text-sm font-bold text-foreground">
                Are you sure you want to delete this record?
              </h3>
              {recordType ? (
                <p className="text-[11px] font-medium uppercase tracking-wider text-muted-foreground">
                  {recordType}
                </p>
              ) : null}
            </div>
          </div>
          <button
            type="button"
            disabled={busy}
            onClick={onCancel}
            className="rounded-sm p-1 text-muted-foreground hover:bg-muted hover:text-foreground disabled:opacity-50"
            aria-label="Close confirmation dialog"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="mt-4 space-y-3 text-xs">
          <div className="rounded-sm border border-border bg-background/70 p-3">
            <span className="block text-[10px] font-mono uppercase tracking-wider text-muted-foreground">
              Record to Delete
            </span>
            <p className="mt-1 break-words font-semibold text-foreground">{recordTitle}</p>
          </div>

          {safetyNote ? (
            <p className="text-[11px] leading-relaxed text-muted-foreground">{safetyNote}</p>
          ) : null}

          {errorMessage ? (
            <div className="rounded-sm border border-destructive/40 bg-destructive/10 p-2.5 text-xs text-destructive">
              {errorMessage}
            </div>
          ) : null}
        </div>

        <div className="mt-5 flex flex-wrap items-center justify-end gap-2 border-t border-border pt-4">
          <button
            type="button"
            disabled={busy}
            onClick={onCancel}
            className="rounded-sm border border-border bg-background px-4 py-2 text-xs font-semibold text-foreground hover:bg-muted disabled:opacity-50"
          >
            Cancel
          </button>
          <button
            type="button"
            disabled={busy}
            onClick={onConfirm}
            className="inline-flex items-center gap-1.5 rounded-sm bg-destructive px-4 py-2 text-xs font-semibold text-destructive-foreground hover:bg-destructive/90 disabled:opacity-60"
          >
            {busy ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Trash2 className="h-3.5 w-3.5" />}
            {busy ? "Deleting..." : "Confirm Delete"}
          </button>
        </div>
      </div>
    </div>
  );
}
