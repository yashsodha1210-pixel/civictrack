"use client";

import { useEffect, useRef } from "react";
import { Icon, type IconName } from "./Icons";
import type { ComplaintStatus } from "./types";

export const statusMeta: Record<ComplaintStatus, { tone: string; icon: IconName }> = {
  Draft: { tone: "tone-draft", icon: "draft" },
  Submitted: { tone: "tone-submitted", icon: "send" },
  "In Progress": { tone: "tone-progress", icon: "clock" },
  Resolved: { tone: "tone-resolved", icon: "check" },
};

export const statuses = Object.keys(statusMeta) as ComplaintStatus[];

export function Status({ status }: { status: ComplaintStatus }) {
  const meta = statusMeta[status] ?? statusMeta.Draft;
  return (
    <span className={`badge ${meta.tone}`}>
      <Icon name={meta.icon} size={12} />
      {status}
    </span>
  );
}

export function FormField({ label, children, className }: { label: string; children: React.ReactNode; className?: string }) {
  return (
    <label className={`block ${className ?? ""}`}>
      <span className="field-label">{label}</span>
      {children}
    </label>
  );
}

export function EmptyState({ icon, title, hint, children }: { icon: IconName; title: string; hint: string; children?: React.ReactNode }) {
  return (
    <div className="flex flex-col items-center px-5 py-10 text-center">
      <span className="icon-tile"><Icon name={icon} size={20} /></span>
      <p className="mt-3 text-sm font-semibold">{title}</p>
      <p className="meta mt-1 max-w-sm">{hint}</p>
      {children && <div className="mt-4">{children}</div>}
    </div>
  );
}

export function Skeleton({ rows = 3, height = 72 }: { rows?: number; height?: number }) {
  return (
    <div className="space-y-3 p-1" role="status">
      <span className="sr-only">Loading</span>
      {Array.from({ length: rows }, (_, index) => <div key={index} className="skeleton" style={{ height }} />)}
    </div>
  );
}

// Dialog with focus trap, Escape to close and focus restore. The last opened dialog is on top.
const stack: symbol[] = [];

export function Modal({ label, onClose, full, children }: { label: string; onClose: () => void; full?: boolean; children: React.ReactNode }) {
  const ref = useRef<HTMLDivElement>(null);
  const closeRef = useRef(onClose);

  useEffect(() => {
    closeRef.current = onClose;
  });

  useEffect(() => {
    const id = Symbol();
    stack.push(id);
    const previous = document.activeElement as HTMLElement | null;
    const node = ref.current;
    node?.focus();
    document.body.style.overflow = "hidden";

    const onKey = (event: KeyboardEvent) => {
      if (stack[stack.length - 1] !== id || !node) return;
      if (event.key === "Escape") {
        event.preventDefault();
        closeRef.current();
        return;
      }
      if (event.key !== "Tab") return;
      const items = Array.from(node.querySelectorAll<HTMLElement>("a[href], button:not(:disabled), input:not(:disabled), select:not(:disabled), textarea:not(:disabled)"));
      if (!items.length) return;
      const first = items[0];
      const last = items[items.length - 1];
      const active = document.activeElement;
      if (event.shiftKey && (active === first || active === node)) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && active === last) {
        event.preventDefault();
        first.focus();
      }
    };

    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("keydown", onKey);
      stack.splice(stack.indexOf(id), 1);
      if (!stack.length) document.body.style.overflow = "";
      previous?.focus();
    };
  }, []);

  return (
    <div className={`overlay ${full ? "overlay-full" : ""}`}>
      <div ref={ref} role="dialog" aria-modal="true" aria-label={label} tabIndex={-1} className="glass modal outline-none">
        {children}
      </div>
    </div>
  );
}
