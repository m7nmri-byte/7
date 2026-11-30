"use client";

import { useEffect } from "react";

export function Modal({
  open,
  onClose,
  title,
  wide,
  children,
  footer,
}: {
  open: boolean;
  onClose: () => void;
  title: string;
  wide?: boolean;
  children: React.ReactNode;
  footer?: React.ReactNode;
}) {
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    document.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = prev;
      document.removeEventListener("keydown", onKey);
    };
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <button aria-label="إغلاق" onClick={onClose} className="absolute inset-0 bg-black/40" />
      <div
        className={
          "relative flex max-h-[88dvh] w-full flex-col overflow-hidden rounded-2xl border border-t-line bg-t-surface shadow-t-md " +
          (wide ? "max-w-3xl" : "max-w-lg")
        }
      >
        <div className="flex shrink-0 items-center justify-between gap-3 border-b border-t-line px-5 py-3.5">
          <h2 className="truncate text-sm font-semibold">{title}</h2>
          <button onClick={onClose} aria-label="إغلاق" className="p-1 text-t-faint hover:text-t-text">
            ✕
          </button>
        </div>

        <div className="flex flex-1 flex-col gap-4 overflow-y-auto p-5">{children}</div>

        {footer && <div className="shrink-0 border-t border-t-line p-4">{footer}</div>}
      </div>
    </div>
  );
}
