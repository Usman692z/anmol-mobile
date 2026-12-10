"use client";
import { useState } from "react";
import { Camera, X } from "lucide-react";
import { uploadPhoto } from "@/app/admin/actions";
import { inputClass } from "./ui";

const MAX_SIDE = 1600; // px; phone photos are ~4000px, the store never shows them that big
const MAX_BYTES = 900 * 1024; // server actions accept ~1 MB per request

// Shrink to a JPEG under MAX_BYTES so a 5 MB phone photo uploads fast on mobile data
async function shrink(file: File): Promise<Blob> {
  const img = await createImageBitmap(file);
  const scale = Math.min(1, MAX_SIDE / Math.max(img.width, img.height));
  const canvas = document.createElement("canvas");
  canvas.width = Math.round(img.width * scale);
  canvas.height = Math.round(img.height * scale);
  canvas.getContext("2d")!.drawImage(img, 0, 0, canvas.width, canvas.height);
  for (const q of [0.85, 0.75, 0.6, 0.45]) {
    const blob = await new Promise<Blob | null>((r) => canvas.toBlob(r, "image/jpeg", q));
    if (blob && blob.size <= MAX_BYTES) return blob;
  }
  throw new Error("too big");
}

// The URL list stays a plain textarea named "images", so Save product works as before
export function PhotoField({ defaultValue }: { defaultValue: string }) {
  const [text, setText] = useState(defaultValue);
  const [status, setStatus] = useState("");
  const urls = text.split("\n").map((s) => s.trim()).filter((s) => /^https:\/\//.test(s));

  async function onFiles(files: FileList | null) {
    if (!files?.length) return;
    const added: string[] = [];
    let failed = 0;
    for (const [i, file] of [...files].entries()) {
      setStatus(`Uploading ${i + 1} of ${files.length}…`);
      try {
        const fd = new FormData();
        fd.append("file", new File([await shrink(file)], "photo.jpg", { type: "image/jpeg" }));
        const r = await uploadPhoto(fd);
        if (r.url) added.push(r.url); else failed++;
      } catch {
        failed++;
      }
    }
    if (added.length) setText((t) => [...t.split("\n").map((s) => s.trim()).filter(Boolean), ...added].join("\n"));
    setStatus(failed ? `${failed} photo(s) failed. Use JPG or PNG and try again.` : added.length ? "Uploaded. Press Save product to keep them." : "");
  }

  const remove = (url: string) => setText(urls.filter((u) => u !== url).join("\n"));

  return (
    <div className="space-y-3">
      {urls.length > 0 && (
        <ul className="grid grid-cols-3 gap-2">
          {urls.map((u, i) => (
            <li key={u} className="relative aspect-square overflow-hidden rounded-lg border border-line bg-surface">
              {/* eslint-disable-next-line @next/next/no-img-element -- admin thumbnail of any https URL */}
              <img src={u} alt="" className="h-full w-full object-contain" />
              {i === 0 && <span className="absolute left-1 top-1 rounded bg-ink px-1 text-[10px] font-semibold text-white">Main</span>}
              <button type="button" onClick={() => remove(u)} aria-label="Remove photo"
                className="absolute right-1 top-1 grid h-6 w-6 place-items-center rounded-full bg-white/90 text-ink shadow hover:bg-white">
                <X size={14} />
              </button>
            </li>
          ))}
        </ul>
      )}
      <label className="flex h-10 cursor-pointer items-center justify-center gap-2 rounded-full border border-line text-sm font-semibold hover:bg-surface">
        <Camera size={16} aria-hidden /> Add photos
        <input type="file" accept="image/*" multiple className="sr-only" onChange={(e) => { onFiles(e.target.files); e.target.value = ""; }} />
      </label>
      {status && <p className="text-xs text-muted" role="status">{status}</p>}
      <details className="text-xs text-muted">
        <summary className="cursor-pointer">Image links</summary>
        <textarea name="images" rows={4} value={text} onChange={(e) => setText(e.target.value)} className={`${inputClass} mt-2 h-auto py-2 font-mono text-xs`} />
      </details>
    </div>
  );
}

// One image (banners): upload button + preview, still a plain URL input named `name`
export function ImageField({ name, label, defaultValue }: { name: string; label: string; defaultValue: string }) {
  const [url, setUrl] = useState(defaultValue);
  const [status, setStatus] = useState("");

  async function onFile(file: File | undefined) {
    if (!file) return;
    setStatus("Uploading…");
    try {
      const fd = new FormData();
      fd.append("file", new File([await shrink(file)], "photo.jpg", { type: "image/jpeg" }));
      const r = await uploadPhoto(fd);
      if (r.url) { setUrl(r.url); setStatus("Uploaded. Press Save to keep it."); } else setStatus(r.error ?? "Upload failed.");
    } catch {
      setStatus("Upload failed. Use JPG or PNG and try again.");
    }
  }

  return (
    <div className="space-y-2">
      <span className="text-sm font-medium">{label}</span>
      {/^https:\/\//.test(url) && (
        <div className="relative overflow-hidden rounded-lg border border-line bg-surface">
          {/* eslint-disable-next-line @next/next/no-img-element -- admin preview of any https URL */}
          <img src={url} alt="" className="max-h-40 w-full object-contain" />
          <button type="button" onClick={() => setUrl("")} aria-label="Remove image"
            className="absolute right-1 top-1 grid h-6 w-6 place-items-center rounded-full bg-white/90 text-ink shadow hover:bg-white">
            <X size={14} />
          </button>
        </div>
      )}
      <label className="flex h-10 cursor-pointer items-center justify-center gap-2 rounded-full border border-line text-sm font-semibold hover:bg-surface">
        <Camera size={16} aria-hidden /> {url ? "Change photo" : "Upload photo"}
        <input type="file" accept="image/*" className="sr-only" onChange={(e) => { onFile(e.target.files?.[0]); e.target.value = ""; }} />
      </label>
      {status && <p className="text-xs text-muted" role="status">{status}</p>}
      <input name={name} value={url} onChange={(e) => setUrl(e.target.value)} placeholder="or paste an https:// link" aria-label={`${label} link`} className={`${inputClass} text-xs`} />
    </div>
  );
}
