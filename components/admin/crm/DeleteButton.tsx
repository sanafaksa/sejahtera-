"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Trash2 } from "lucide-react";

/** DELETE `url` after confirming, then go to `redirectTo` or refresh. */
export default function DeleteButton({
  url,
  confirmText,
  redirectTo,
  label,
}: {
  url: string;
  confirmText: string;
  redirectTo?: string;
  label?: string;
}) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  return (
    <button
      type="button"
      disabled={busy}
      title="Hapus"
      onClick={async () => {
        if (!confirm(confirmText)) return;
        setBusy(true);
        try {
          const res = await fetch(url, { method: "DELETE" });
          if (!res.ok) {
            const d = await res.json().catch(() => ({}));
            alert(d.error || "Gagal menghapus");
            return;
          }
          if (redirectTo) router.push(redirectTo);
          router.refresh();
        } finally {
          setBusy(false);
        }
      }}
      className={
        label
          ? "inline-flex items-center gap-2 rounded-xl px-4 py-2 text-sm text-red-600 hover:bg-red-50 disabled:opacity-50"
          : "p-2 rounded-xl text-stone-500 hover:text-red-600 hover:bg-white transition disabled:opacity-50"
      }
    >
      <Trash2 className="w-4 h-4" />
      {label}
    </button>
  );
}
