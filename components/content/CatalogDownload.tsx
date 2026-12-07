"use client";

import { useState } from "react";
import { Download, FileText, Loader2 } from "lucide-react";

export interface PublicCatalog {
  id: number;
  title: string;
  description: string | null;
  coverUrl: string | null;
  gated: boolean;
  /** Only sent for ungated files. */
  fileUrl: string | null;
}

const input =
  "w-full rounded-xl border border-stone-200 bg-white px-3.5 py-2.5 text-sm text-stone-900 focus:outline-none focus:ring-2 focus:ring-[#A8602A]/40";

export default function CatalogDownload({ catalog }: { catalog: PublicCatalog }) {
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [url, setUrl] = useState<string | null>(null);

  return (
    <div className="rounded-2xl bg-white shadow-sm hover:shadow-lg transition-shadow overflow-hidden flex flex-col">
      <div className="aspect-[4/3] bg-[#efe4d6] flex items-center justify-center overflow-hidden">
        {catalog.coverUrl ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={catalog.coverUrl} alt="" className="w-full h-full object-cover" loading="lazy" />
        ) : (
          <FileText className="w-14 h-14 text-[#c08552]" />
        )}
      </div>
      <div className="p-6 flex-1 flex flex-col">
        <h2 className="text-lg font-semibold text-[#3E2723]">{catalog.title}</h2>
        {catalog.description && <p className="text-stone-600 text-sm mt-1.5">{catalog.description}</p>}
        <div className="mt-auto pt-5">
          {url || !catalog.gated ? (
            <a
              href={url ?? catalog.fileUrl ?? "#"}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-2 rounded-full bg-[#A8602A] hover:bg-[#8f4f21] text-white px-5 py-2.5 text-sm font-semibold"
            >
              <Download className="w-4 h-4" /> Download PDF
            </a>
          ) : !open ? (
            <button
              onClick={() => setOpen(true)}
              className="inline-flex items-center gap-2 rounded-full bg-[#A8602A] hover:bg-[#8f4f21] text-white px-5 py-2.5 text-sm font-semibold"
            >
              <Download className="w-4 h-4" /> Get the catalogue
            </button>
          ) : (
            <form
              className="space-y-2.5"
              onSubmit={async (e) => {
                e.preventDefault();
                const f = new FormData(e.currentTarget);
                setBusy(true);
                setError(null);
                try {
                  const res = await fetch("/api/catalog", {
                    method: "POST",
                    headers: { "content-type": "application/json" },
                    body: JSON.stringify({
                      catalogId: catalog.id,
                      name: f.get("name"),
                      email: f.get("email"),
                      phone: f.get("phone"),
                      website: f.get("website"),
                    }),
                  });
                  const data = await res.json().catch(() => ({}));
                  if (!res.ok || !data.url) throw new Error(data.error || "Something went wrong");
                  setUrl(data.url);
                  window.open(data.url, "_blank", "noopener");
                } catch (err) {
                  setError(err instanceof Error ? err.message : "Something went wrong");
                } finally {
                  setBusy(false);
                }
              }}
            >
              <input name="name" required placeholder="Your name" className={input} autoComplete="name" />
              <input name="email" type="email" placeholder="Email" className={input} autoComplete="email" />
              <input name="phone" placeholder="WhatsApp (optional if email given)" className={input} autoComplete="tel" />
              <input name="website" tabIndex={-1} autoComplete="off" className="hidden" aria-hidden="true" />
              {error && <p className="text-sm text-red-600">{error}</p>}
              <button
                disabled={busy}
                className="w-full inline-flex items-center justify-center gap-2 rounded-full bg-[#A8602A] hover:bg-[#8f4f21] text-white px-5 py-2.5 text-sm font-semibold disabled:opacity-60"
              >
                {busy ? <Loader2 className="w-4 h-4 animate-spin" /> : <Download className="w-4 h-4" />} Download
              </button>
              <p className="text-[11px] text-stone-500">We may contact you about your project. No spam.</p>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}
