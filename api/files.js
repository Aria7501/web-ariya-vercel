import { put, list, del } from "@vercel/blob";
import { createHash, randomBytes, timingSafeEqual } from "node:crypto";

const MAX = 4 * 1024 * 1024; // batas body fungsi Vercel 4,5 MB
const PREFIX = "uploads/";
const DEFAULT_HASH = "365d62a2d0e4a6a545a8aff924d8466332e49e54279dd1ed979b24a4ee3ff24f"; // SHA-256 dari kode admin, bukan kodenya
const json = (data, status = 200) => Response.json(data, { status, headers: { "cache-control": "no-store" } });
const hash = (s) => createHash("sha256").update(s).digest();

async function denied(request) {
  // Kalau ADMIN_PASSWORD diisi di Vercel, itu yang dipakai. Kalau tidak, dipakai kode bawaan.
  const secret = process.env.ADMIN_PASSWORD || "";
  const expected = secret.length >= 8 ? hash(secret) : Buffer.from(DEFAULT_HASH, "hex");
  let given = "";
  try { given = decodeURIComponent(request.headers.get("x-admin-password") || ""); } catch {}
  if (timingSafeEqual(hash(given), expected)) return null;
  await new Promise((r) => setTimeout(r, 1500));
  return json({ error: "Password salah." }, 401);
}

// Jenis file ditentukan dari isinya, bukan dari nama file
function detect(b) {
  if (b.subarray(0, 3).equals(Buffer.from([0xff, 0xd8, 0xff]))) return ["jpg", "image/jpeg"];
  if (b.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]))) return ["png", "image/png"];
  if (b.toString("ascii", 0, 4) === "RIFF" && b.toString("ascii", 8, 12) === "WEBP") return ["webp", "image/webp"];
  if (b.toString("ascii", 0, 5) === "%PDF-") return ["pdf", "application/pdf"];
  return null;
}

const failed = (e) => {
  console.error(e);
  return json({ error: "Penyimpanan gagal. Pastikan Blob store (Public) sudah terhubung, lalu Redeploy." }, 500);
};

export async function GET() {
  try {
    const { blobs } = await list({ prefix: PREFIX });
    const items = blobs
      .sort((a, b) => new Date(b.uploadedAt) - new Date(a.uploadedAt))
      .map((b) => {
        const name = b.pathname.slice(PREFIX.length);
        const title = Buffer.from(name.split(".")[1] || "", "base64url").toString() || "Tanpa judul";
        return { url: b.url, download: b.downloadUrl, title, pdf: name.endsWith(".pdf") };
      });
    return json(items);
  } catch (e) {
    return failed(e);
  }
}

export async function POST(request) {
  const no = await denied(request);
  if (no) return no;
  const params = new URL(request.url).searchParams;
  if (params.has("check")) return json({ ok: true });
  const data = Buffer.from(await request.arrayBuffer());
  if (!data.length || data.length > MAX) return json({ error: "Ukuran file maksimal 4 MB." }, 413);
  const type = detect(data);
  if (!type) return json({ error: "Hanya JPG, PNG, WEBP, atau PDF." }, 415);
  const title = (params.get("title") || "Tanpa judul").trim().slice(0, 80);
  const name = `${randomBytes(8).toString("hex")}.${Buffer.from(title).toString("base64url")}.${type[0]}`;
  try {
    await put(PREFIX + name, data, { access: "public", contentType: type[1] });
    return json({ ok: true });
  } catch (e) {
    return failed(e);
  }
}

export async function DELETE(request) {
  const no = await denied(request);
  if (no) return no;
  try {
    await del(new URL(request.url).searchParams.get("url"));
    return json({ ok: true });
  } catch (e) {
    return failed(e);
  }
}
