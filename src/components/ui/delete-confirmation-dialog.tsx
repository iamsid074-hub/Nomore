"use client";

import React, { useEffect } from "react";
import { AnimatePresence, motion } from "framer-motion";

interface DeleteConfirmationDialogProps {
  open: boolean;
  onClose: () => void;
  onConfirm: () => void | Promise<void>;
  title: string;
  description: string;
  confirmLabel?: string;
  isLoading?: boolean;
}

export function DeleteConfirmationDialog({
  open,
  onClose,
  onConfirm,
  title,
  description,
  confirmLabel = "Delete",
  isLoading = false,
}: DeleteConfirmationDialogProps) {
  useEffect(() => {
    if (!open) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", handleKey);
    return () => window.removeEventListener("keydown", handleKey);
  }, [open, onClose]);

  return (
    <AnimatePresence>
      {open && (
        <div
          role="alertdialog"
          aria-modal="true"
          className="fixed inset-0 z-50 flex items-center justify-center p-4"
        >
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.15 }}
            onClick={onClose}
            className="fixed inset-0 bg-black/30 backdrop-blur-[3px]"
          />

          <motion.div
            initial={{ opacity: 0, scale: 0.94 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 0.94 }}
            transition={{ duration: 0.16, ease: "easeOut" }}
            className="relative z-10 w-full max-w-[310px] rounded-[28px] border border-white/60 bg-white/95 p-5 text-center backdrop-blur-2xl"
            style={{
              boxShadow:
                "0 20px 50px rgba(23, 25, 30, 0.18), 0 1px 3px rgba(23, 25, 30, 0.06)",
            }}
          >
            <h2 className="text-[17px] font-semibold tracking-tight text-text-primary">
              {title}
            </h2>
            <p className="mt-1.5 text-[13px] leading-snug text-text-secondary">
              {description}
            </p>

            <div className="mt-5 flex flex-col gap-2">
              <button
                type="button"
                onClick={onConfirm}
                disabled={isLoading}
                className="flex h-11 w-full cursor-pointer items-center justify-center gap-2 rounded-full bg-[#F2F2F7] text-[15px] font-semibold text-[#FF3B30] transition-colors hover:bg-[#E5E5EA] active:scale-[0.98] disabled:opacity-50"
              >
                {isLoading && (
                  <span
                    aria-hidden="true"
                    className="h-4 w-4 animate-spin rounded-full border-2 border-current border-t-transparent"
                  />
                )}
                {confirmLabel}
              </button>

              <button
                type="button"
                onClick={onClose}
                disabled={isLoading}
                className="flex h-11 w-full cursor-pointer items-center justify-center rounded-full bg-[#F2F2F7] text-[15px] font-medium text-text-primary transition-colors hover:bg-[#E5E5EA] active:scale-[0.98] disabled:opacity-50"
              >
                Cancel
              </button>
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}
