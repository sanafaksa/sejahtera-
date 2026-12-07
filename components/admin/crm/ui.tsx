import Link from "next/link";
import type { LucideIcon } from "lucide-react";
import type { ReactNode } from "react";

export const btnPrimary =
  "inline-flex items-center justify-center gap-2 rounded-xl bg-[#A8602A] hover:bg-[#8f4f21] text-white px-4 py-2 text-sm font-semibold transition-colors disabled:opacity-60";
export const btnGhost =
  "inline-flex items-center justify-center gap-2 rounded-xl border border-white/80 bg-white/70 hover:bg-white px-4 py-2 text-sm text-stone-700 transition-colors disabled:opacity-60";

export function PageHeader({
  title,
  description,
  actions,
  back,
}: {
  title: string;
  description?: ReactNode;
  actions?: ReactNode;
  back?: { href: string; label: string };
}) {
  return (
    <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-4">
      <div>
        {back && (
          <Link href={back.href} className="text-sm text-stone-500 hover:text-[#9e5b24]">
            ← {back.label}
          </Link>
        )}
        <h1 className="text-3xl font-semibold tracking-tight text-stone-900">{title}</h1>
        {description && <p className="text-stone-600 mt-1">{description}</p>}
      </div>
      {actions && <div className="flex flex-wrap gap-2">{actions}</div>}
    </div>
  );
}

export function Card({ children, className = "", title, action }: { children: ReactNode; className?: string; title?: string; action?: ReactNode }) {
  return (
    <section className={`glass rounded-[1.5rem] p-4 sm:p-5 ${className}`}>
      {(title || action) && (
        <div className="flex items-center justify-between gap-3 mb-4">
          {title && <h2 className="font-semibold text-stone-900">{title}</h2>}
          {action}
        </div>
      )}
      {children}
    </section>
  );
}

export function Pill({ className, children }: { className: string; children: ReactNode }) {
  return <span className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium whitespace-nowrap ${className}`}>{children}</span>;
}

export function StatTile({
  label,
  value,
  hint,
  icon: Icon,
  tone = "default",
  href,
}: {
  label: string;
  value: ReactNode;
  hint?: ReactNode;
  icon: LucideIcon;
  tone?: "default" | "warn" | "good";
  href?: string;
}) {
  const hintTone = tone === "warn" ? "text-[#B42318]" : tone === "good" ? "text-[#1F6B45]" : "text-stone-500";
  const body = (
    <div className="glass admin-tile rounded-[1.5rem] p-4 sm:p-5 h-full flex items-center gap-3.5">
      <span className="admin-chip w-11 h-11 rounded-2xl flex items-center justify-center shrink-0">
        <Icon className="w-5 h-5" />
      </span>
      <div className="min-w-0">
        <p className="text-sm text-stone-500 truncate">{label}</p>
        <p className="text-2xl font-semibold tracking-tight text-stone-900 tabular-nums leading-tight">{value}</p>
        {hint && <p className={`text-xs mt-0.5 truncate ${hintTone}`}>{hint}</p>}
      </div>
    </div>
  );
  return href ? (
    <Link href={href} className="block">
      {body}
    </Link>
  ) : (
    body
  );
}

export function EmptyState({ icon: Icon, text, action }: { icon: LucideIcon; text: string; action?: ReactNode }) {
  return (
    <div className="py-14 text-center">
      <Icon className="w-10 h-10 text-stone-300 mx-auto mb-3" />
      <p className="text-stone-600">{text}</p>
      {action && <div className="mt-4">{action}</div>}
    </div>
  );
}

/** Table wrapper matching the glass cards. */
export function TableCard({ children }: { children: ReactNode }) {
  return (
    <div className="glass rounded-[1.5rem] overflow-hidden">
      <div className="overflow-x-auto">{children}</div>
    </div>
  );
}
export const th = "px-4 py-3 text-xs font-medium text-stone-500 text-left whitespace-nowrap";
export const td = "px-4 py-3 align-top";
export const trCls = "border-t border-stone-900/5 hover:bg-white/50";

export function FilterLinks({
  base,
  current,
  options,
  param,
  extra = {},
}: {
  base: string;
  current: string;
  param: string;
  options: Array<{ value: string; label: string; count?: number }>;
  extra?: Record<string, string>;
}) {
  return (
    <div className="flex flex-wrap gap-1.5">
      {options.map((o) => {
        const qs = new URLSearchParams({ ...extra, ...(o.value ? { [param]: o.value } : {}) });
        for (const [k, v] of [...qs.entries()]) if (!v) qs.delete(k);
        const active = current === o.value;
        return (
          <Link
            key={o.value || "all"}
            href={`${base}${qs.size ? `?${qs}` : ""}`}
            className={`rounded-full px-3 py-1.5 text-sm transition-colors ${
              active ? "admin-chip text-white font-medium" : "bg-white/60 text-stone-600 hover:bg-white"
            }`}
          >
            {o.label}
            {o.count !== undefined && <span className={`ml-1.5 tabular-nums ${active ? "text-white/80" : "text-stone-400"}`}>{o.count}</span>}
          </Link>
        );
      })}
    </div>
  );
}
