"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

/**
 * POST (new) or PUT (existing) JSON to an admin endpoint, then navigate.
 * `afterCreate` gets the new id and returns where to go.
 */
export function useSave(endpoint: string, id: number | undefined, afterCreate: (id: number) => string) {
  const router = useRouter();
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [saved, setSaved] = useState(false);

  const save = async (payload: unknown) => {
    setSaving(true);
    setError(null);
    setSaved(false);
    try {
      const res = await fetch(id ? `${endpoint}/${id}` : endpoint, {
        method: id ? "PUT" : "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify(payload),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error || "Gagal menyimpan");
      if (!id && data.id) {
        router.push(afterCreate(data.id));
      } else {
        setSaved(true);
        setTimeout(() => setSaved(false), 2500);
      }
      router.refresh();
      return data;
    } catch (e) {
      setError(e instanceof Error ? e.message : "Gagal menyimpan");
      return null;
    } finally {
      setSaving(false);
    }
  };

  return { save, saving, error, saved };
}
