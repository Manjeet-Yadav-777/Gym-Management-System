import { useState, type ReactElement } from "react";
import { AlertTriangle, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { getApiErrorMessage } from "@/lib/apiClient";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";

type ConfirmDialogProps = {
  trigger?: ReactElement;
  open?: boolean;
  onOpenChange?: (open: boolean) => void;
  title: string;
  description: string;
  confirmLabel?: string;
  cancelLabel?: string;
  variant?: "danger" | "warning" | "default";
  isLoading?: boolean;
  onConfirm: () => Promise<unknown> | void;
};

export function ConfirmDialog({
  trigger,
  open: controlledOpen,
  onOpenChange: controlledOnOpenChange,
  title,
  description,
  confirmLabel = "Confirm",
  cancelLabel = "Cancel",
  variant = "danger",
  isLoading = false,
  onConfirm,
}: ConfirmDialogProps) {
  const [internalOpen, setInternalOpen] = useState(false);
  const open = controlledOpen ?? internalOpen;
  const setOpen = controlledOnOpenChange ?? setInternalOpen;
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const handleOpenChange = (next: boolean) => {
    if (!next) setErrorMsg(null);
    setOpen(next);
  };

  const handleConfirm = async () => {
    setErrorMsg(null);
    try {
      await onConfirm();
      setOpen(false);
    } catch (err) {
      setErrorMsg(getApiErrorMessage(err));
    }
  };

  const iconBg =
    variant === "danger"
      ? "bg-rose-500/10 text-rose-500"
      : variant === "warning"
        ? "bg-amber-500/10 text-amber-500"
        : "bg-primary/10 text-primary";

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      {trigger && <DialogTrigger render={trigger} />}
      <DialogContent
        className="top-5 translate-y-0 sm:max-w-[420px] data-open:slide-in-from-top-4 data-closed:slide-out-to-top-4"
        showCloseButton={false}
      >
        <DialogHeader className="flex-row items-start gap-3.5 text-left">
          <div
            className={`mt-0.5 flex size-9 shrink-0 items-center justify-center rounded-lg ${iconBg}`}
          >
            {variant === "danger" ? (
              <Trash2 className="size-4" />
            ) : (
              <AlertTriangle className="size-4" />
            )}
          </div>
          <div className="space-y-1">
            <DialogTitle className="text-base">{title}</DialogTitle>
            <DialogDescription className="text-xs leading-relaxed">
              {description}
            </DialogDescription>
          </div>
        </DialogHeader>

        {errorMsg && (
          <div className="rounded-md border border-rose-500/30 bg-rose-500/10 px-3 py-2 text-xs text-rose-500">
            {errorMsg}
          </div>
        )}

        <DialogFooter className="gap-2 pt-2 sm:justify-end">
          <Button
            type="button"
            variant="outline"
            size="sm"
            disabled={isLoading}
            onClick={() => setOpen(false)}
          >
            {cancelLabel}
          </Button>
          <Button
            type="button"
            variant={variant === "danger" ? "destructive" : "default"}
            size="sm"
            disabled={isLoading}
            onClick={handleConfirm}
          >
            {isLoading ? "Processing..." : confirmLabel}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
