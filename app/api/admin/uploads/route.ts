import { NextResponse } from "next/server";
import { put } from "@vercel/blob";
import { denyIfNotAdmin } from "@/lib/admin-auth";
import { uploadToCloudinary } from "@/lib/cloudinary";

export const runtime = "nodejs";

// SVG is excluded on purpose: it can carry scripts.
const IMAGES = new Map([
  ["image/png", "png"],
  ["image/jpeg", "jpg"],
  ["image/webp", "webp"],
]);

/**
 * What each upload kind accepts. "logo"/"signature" are invoice assets,
 * "catalog" is a downloadable PDF, "content" an image for articles,
 * catalogue covers, projects and shipping documents.
 * Serverless request bodies are capped around 4.5 MB, hence the PDF limit;
 * bigger files can be linked by URL instead.
 */
const KINDS = {
  logo: { types: IMAGES, max: 2 * 1024 * 1024, folder: "invoice" },
  signature: { types: IMAGES, max: 2 * 1024 * 1024, folder: "invoice" },
  content: { types: IMAGES, max: 4 * 1024 * 1024, folder: "content" },
  catalog: { types: new Map([["application/pdf", "pdf"]]), max: 4 * 1024 * 1024, folder: "catalog" },
  document: {
    types: new Map([...IMAGES, ["application/pdf", "pdf"]]),
    max: 4 * 1024 * 1024,
    folder: "documents",
  },
} as const;
type Kind = keyof typeof KINDS;

/**
 * Uses Vercel Blob when BLOB_READ_WRITE_TOKEN is configured, otherwise the
 * existing Cloudinary account.
 */
export async function POST(request: Request) {
  const denied = await denyIfNotAdmin();
  if (denied) return denied;

  const form = await request.formData().catch(() => null);
  const file = form?.get("file");
  const rawKind = String(form?.get("kind") ?? "logo");
  const kind: Kind = rawKind in KINDS ? (rawKind as Kind) : "logo";
  const rule = KINDS[kind];
  if (!(file instanceof File)) return NextResponse.json({ error: "File tidak ditemukan" }, { status: 400 });

  const ext = (rule.types as Map<string, string>).get(file.type);
  if (!ext) {
    const allowed = [...rule.types.values()].map((e) => e.toUpperCase()).join(", ");
    return NextResponse.json({ error: `Gunakan ${allowed}` }, { status: 400 });
  }
  if (file.size > rule.max) {
    return NextResponse.json({ error: `Ukuran maksimal ${rule.max / 1024 / 1024} MB` }, { status: 400 });
  }

  try {
    if (process.env.BLOB_READ_WRITE_TOKEN) {
      const base = kind === "logo" || kind === "signature" ? kind : "file";
      const blob = await put(`${rule.folder}/${base}.${ext}`, file, {
        access: "public",
        addRandomSuffix: true,
        contentType: file.type,
      });
      return NextResponse.json({ url: blob.url, provider: "vercel-blob" });
    }
    const result = await uploadToCloudinary(
      Buffer.from(await file.arrayBuffer()),
      `ilavioo/${rule.folder}`,
      ext === "pdf" ? "raw" : "image"
    );
    return NextResponse.json({ url: result.secure_url, provider: "cloudinary" });
  } catch (error: unknown) {
    console.error("Admin upload failed:", error);
    return NextResponse.json({ error: "Upload gagal" }, { status: 500 });
  }
}
