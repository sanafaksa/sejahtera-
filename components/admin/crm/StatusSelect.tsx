"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

/** Inline status dropdown that PATCHes `{ status }` to `url`. */
export default function StatusSelect({
  url,
  value,
  options,
}: {
  url: string;
  value: string;
  options: Array<{ value: string; label: string }>;
}) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  return (
    <select
      aria-label="Ubah status"
      disabled={busy}
      value={value}
      onChange={async (e) => {
        setBusy(true);
        await fetch(url, {
          method: "PATCH",
          headers: { "content-type": "application/json" },
          body: JSON.stringify({ status: e.target.value }),
        }).catch(() => undefined);
        setBusy(false);
        router.refresh();
      }}
      className="rounded-lg border border-stone-200 bg-white/80 px-2 py-1 text-xs text-stone-700 disabled:opacity-50"
    >
      {options.map((o) => (
        <option key={o.value} value={o.value}>
          {o.label}
        </option>
      ))}
    </select>
  );
}
