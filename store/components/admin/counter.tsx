"use client";
import { useActionState, useEffect, useRef, useState, useTransition } from "react";
import { Camera, Loader2, ScanLine, Trash2, X } from "lucide-react";
import { type CustomerHit, type FormResult, type Hit, findCustomer, findItems, posSale, stockIn } from "@/app/admin/actions";
import { PAY_METHODS as METHODS, normalizePhone } from "@/lib/admin-shared";
import { formatPKR } from "@/lib/format";
import { inputClass } from "./ui";

const num = (s: string) => Number(s.replace(/[^\d]/g, "")) || 0;
const label = (h: { name: string; label: string | null }) => (h.label ? `${h.name} · ${h.label}` : h.name);

/* ---------- scanner: USB/Bluetooth scanners type the code and press Enter; camera is the backup ---------- */

export function ScanBox({ onScan, placeholder, autoFocus, busy }: { onScan: (code: string) => void; placeholder: string; autoFocus?: boolean; busy?: boolean }) {
  const [value, setValue] = useState("");
  const [cam, setCam] = useState(false);
  return (
    <div>
      <div className="flex gap-2">
        <label className="relative flex-1">
          <span className="sr-only">{placeholder}</span>
          {busy ? <Loader2 size={18} className="absolute left-3 top-1/2 -translate-y-1/2 animate-spin text-muted" aria-hidden />
                : <ScanLine size={18} className="absolute left-3 top-1/2 -translate-y-1/2 text-muted" aria-hidden />}
          <input value={value} onChange={(e) => setValue(e.target.value)} autoFocus={autoFocus} placeholder={placeholder}
            onKeyDown={(e) => {
              if (e.key !== "Enter") return;
              e.preventDefault();
              if (value.trim()) onScan(value.trim());
              setValue("");
            }}
            className={`${inputClass} h-12 pl-10 text-base`} />
        </label>
        <button type="button" onClick={() => setCam((c) => !c)} aria-pressed={cam} aria-label="Scan with camera"
          className="inline-flex h-12 items-center gap-2 rounded-xl border border-line bg-white px-3 text-sm font-semibold hover:border-ink">
          <Camera size={18} aria-hidden /> <span className="hidden sm:inline">Camera</span>
        </button>
      </div>
      {cam && <CameraScan onCode={(c) => { setCam(false); onScan(c); }} onClose={() => setCam(false)} />}
    </div>
  );
}

type Detector = { detect: (v: HTMLVideoElement) => Promise<{ rawValue: string }[]> };
type DetectorClass = { new (o: { formats: string[] }): Detector; getSupportedFormats: () => Promise<string[]> };

function CameraScan({ onCode, onClose }: { onCode: (c: string) => void; onClose: () => void }) {
  const video = useRef<HTMLVideoElement>(null);
  const cb = useRef(onCode);
  const [error, setError] = useState<string | null>(null);
  useEffect(() => { cb.current = onCode; });

  useEffect(() => {
    const BD = (window as unknown as { BarcodeDetector?: DetectorClass }).BarcodeDetector;
    let stream: MediaStream | undefined, raf = 0, stopped = false;
    (async () => {
      if (!BD || !navigator.mediaDevices) {
        setError("This browser can't scan with the camera. Use Chrome on an Android phone, or a USB scanner.");
        return;
      }
      try {
        const want = ["code_128", "code_39", "ean_13", "ean_8", "upc_a", "itf", "qr_code", "data_matrix"];
        const formats = (await BD.getSupportedFormats()).filter((f) => want.includes(f));
        const detector = new BD({ formats });
        stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: "environment" } });
        if (stopped || !video.current) return;
        video.current.srcObject = stream;
        await video.current.play();
        const tick = async () => {
          if (stopped || !video.current) return;
          const code = (await detector.detect(video.current).catch(() => []))[0]?.rawValue?.trim();
          if (code) return cb.current(code);
          raf = requestAnimationFrame(tick);
        };
        tick();
      } catch {
        setError("Camera is blocked. Allow camera access for this site and try again.");
      }
    })();
    return () => { stopped = true; cancelAnimationFrame(raf); stream?.getTracks().forEach((t) => t.stop()); };
  }, []);

  return (
    <div className="relative mt-3 overflow-hidden rounded-2xl border border-line bg-ink">
      <button type="button" onClick={onClose} aria-label="Close camera" className="absolute right-2 top-2 z-10 rounded-full bg-white/90 p-1.5"><X size={16} /></button>
      {error ? <p className="p-6 text-sm text-white">{error}</p> : (
        <>
          <video ref={video} muted playsInline className="aspect-video w-full object-cover" />
          <p className="absolute inset-x-0 bottom-0 bg-black/50 p-2 text-center text-xs text-white">Point at the barcode on the box or the IMEI sticker</p>
        </>
      )}
    </div>
  );
}

function ErrorNote({ text }: { text?: string }) {
  return text ? <p role="alert" className="rounded-xl bg-sale/10 px-4 py-2.5 text-sm font-medium text-sale">{text}</p> : null;
}

function HitList({ hits, onPick }: { hits: Hit[]; onPick: (h: Hit) => void }) {
  if (!hits.length) return null;
  return (
    <ul className="mt-3 max-h-80 divide-y divide-line overflow-y-auto rounded-xl border border-line">
      {hits.map((h) => (
        <li key={h.variant_id}>
          <button type="button" onClick={() => onPick(h)} className="flex w-full items-center justify-between gap-3 px-3 py-2.5 text-left text-sm hover:bg-surface">
            <span><b className="font-medium">{h.name}</b>{h.label && <span className="text-muted"> · {h.label}</span>}</span>
            <span className="shrink-0 text-right text-xs text-muted">
              {h.price ? formatPKR(h.price) : "no price"}<br />
              {h.units.length ? `${h.units.length} IMEI in stock` : h.stock === null ? "stock not counted" : `${h.stock} in stock`}
            </span>
          </button>
        </li>
      ))}
    </ul>
  );
}

/* ---------- counter sale ---------- */

type Line = { key: string; variant_id: number; unit_id?: number; imei?: string; name: string; label: string | null; price: string; qty: number };

export function Pos() {
  const [lines, setLines] = useState<Line[]>([]);
  const [hits, setHits] = useState<Hit[]>([]);
  const [pick, setPick] = useState<Hit | null>(null);
  const [note, setNote] = useState<string>();
  const [searching, startSearch] = useTransition();
  const [customer, setCustomer] = useState({ name: "", phone: "" });
  const [lookup, setLookup] = useState<{ phone: string; hit: CustomerHit | null } | null>(null);
  const [discount, setDiscount] = useState("");
  const [paid, setPaid] = useState("");
  const [method, setMethod] = useState("cash");
  const [memo, setMemo] = useState("");
  const [state, action, pending] = useActionState<FormResult, FormData>(posSale, {});

  // Customers are saved by phone number: a known number fills in the name and shows their udhaar
  const phone = normalizePhone(customer.phone);
  useEffect(() => {
    if (!phone) return;
    let live = true;
    findCustomer(phone).then((hit) => {
      if (!live) return;
      setLookup({ phone, hit });
      if (hit) setCustomer((cur) => (cur.name.trim() ? cur : { ...cur, name: hit.name }));
    });
    return () => { live = false; };
  }, [phone]);
  const known = lookup && lookup.phone === phone ? lookup : null;

  const add = (h: Hit, unit?: { id: number; imei: string }) => {
    if (!unit && h.units.length) { setPick(h); setHits([]); return; } // phone tracked by IMEI: choose which one
    setLines((ls) => {
      if (unit) {
        if (ls.some((l) => l.unit_id === unit.id)) return ls;
        return [...ls, { key: `u${unit.id}`, variant_id: h.variant_id, unit_id: unit.id, imei: unit.imei, name: h.name, label: h.label, price: String(h.price ?? ""), qty: 1 }];
      }
      const i = ls.findIndex((l) => !l.unit_id && l.variant_id === h.variant_id);
      if (i >= 0) return ls.map((l, k) => (k === i ? { ...l, qty: l.qty + 1 } : l));
      return [...ls, { key: `v${h.variant_id}`, variant_id: h.variant_id, name: h.name, label: h.label, price: String(h.price ?? ""), qty: 1 }];
    });
    setHits([]); setPick(null); setNote(undefined);
  };

  const scan = (q: string) => startSearch(async () => {
    const r = await findItems(q);
    setNote(r.note); setPick(null);
    if (r.exact && r.hits.length === 1) add(r.hits[0], r.hits[0].unit);
    else setHits(r.hits);
  });

  const update = (key: string, patch: Partial<Line>) => setLines((ls) => ls.map((l) => (l.key === key ? { ...l, ...patch } : l)));
  const subtotal = lines.reduce((s, l) => s + num(l.price) * l.qty, 0);
  const total = Math.max(0, subtotal - num(discount));
  const paidNow = paid === "" ? total : num(paid);
  const due = total - paidNow;

  const body = {
    name: customer.name, phone: customer.phone, discount: num(discount), paid: paidNow, method, note: memo,
    items: lines.map((l) => ({ variant_id: l.variant_id, unit_id: l.unit_id ?? null, price: num(l.price), qty: l.qty })),
  };

  return (
    <form action={action} className="grid gap-6 lg:grid-cols-5">
      <input type="hidden" name="payload" value={JSON.stringify(body)} />
      <div className="space-y-4 lg:col-span-3">
        <section className="rounded-2xl border border-line bg-white p-4">
          <ScanBox onScan={scan} busy={searching} autoFocus placeholder="Scan IMEI or barcode, or type a product name and press Enter" />
          {note && <p className="mt-2 text-sm text-sale">{note}</p>}
          <HitList hits={hits} onPick={(h) => add(h)} />
          {pick && (
            <div className="mt-3 rounded-xl border border-brand/30 bg-brand-soft/40 p-3">
              <p className="text-sm font-medium">{label(pick)}: which phone? <span className="font-normal text-muted">Scan its IMEI or tap one.</span></p>
              <div className="mt-2 flex flex-wrap gap-2">
                {pick.units.map((u) => (
                  <button key={u.id} type="button" onClick={() => add(pick, u)} className="rounded-full border border-line bg-white px-3 py-1.5 font-mono text-xs hover:border-brand">{u.imei}</button>
                ))}
              </div>
            </div>
          )}
        </section>

        <section className="rounded-2xl border border-line bg-white">
          <h2 className="border-b border-line px-4 py-3 font-semibold">Bill {lines.length > 0 && <span className="text-sm font-normal text-muted">({lines.length} {lines.length === 1 ? "item" : "items"})</span>}</h2>
          {lines.length === 0 ? <p className="px-4 py-10 text-center text-sm text-muted">Scan a phone or accessory to start the bill.</p> : (
            <ul className="divide-y divide-line">
              {lines.map((l) => (
                <li key={l.key} className="flex flex-wrap items-center gap-3 px-4 py-3">
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-medium">{l.name}</p>
                    <p className="text-xs text-muted">{[l.label, l.imei && `IMEI ${l.imei}`].filter(Boolean).join(" · ")}</p>
                  </div>
                  {!l.unit_id && (
                    <input aria-label={`${l.name} quantity`} inputMode="numeric" value={l.qty} onChange={(e) => update(l.key, { qty: Math.max(1, num(e.target.value)) })} className={`${inputClass} w-16 text-center`} />
                  )}
                  <input aria-label={`${l.name} price`} inputMode="numeric" value={l.price} onChange={(e) => update(l.key, { price: e.target.value })} className={`${inputClass} w-32 text-right`} placeholder="Price" />
                  <button type="button" onClick={() => setLines((ls) => ls.filter((x) => x.key !== l.key))} aria-label={`Remove ${l.name}`} className="rounded-full p-2 text-muted hover:bg-sale/10 hover:text-sale"><Trash2 size={16} /></button>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>

      <div className="space-y-4 lg:col-span-2">
        <section className="space-y-3 rounded-2xl border border-line bg-white p-4">
          <h2 className="font-semibold">Customer</h2>
          <input aria-label="Customer name" placeholder="Name (optional)" value={customer.name} onChange={(e) => setCustomer({ ...customer, name: e.target.value })} className={inputClass} />
          <input aria-label="Customer phone" placeholder="Mobile 03XXXXXXXXX (needed for udhaar)" inputMode="tel" value={customer.phone} onChange={(e) => setCustomer({ ...customer, phone: e.target.value })} className={inputClass} />
          {known?.hit ? (
            <p className="rounded-xl bg-surface px-3 py-2 text-sm">
              Existing customer: <b>{known.hit.name}</b>{known.hit.city && ` · ${known.hit.city}`}
              {known.hit.balance > 0 && <span className="block font-semibold text-[#7a5a1f]">Already owes {formatPKR(known.hit.balance)}</span>}
              {known.hit.balance < 0 && <span className="block text-success">Has {formatPKR(-known.hit.balance)} credit with the shop</span>}
              <a href={`/admin/khata/customer/${known.hit.id}`} target="_blank" className="mt-0.5 block text-xs font-semibold text-brand">Open khata ↗</a>
            </p>
          ) : known ? <p className="text-xs text-muted">New customer: saved with this number when the sale is completed.</p>
            : customer.phone.trim() && !phone ? <p className="text-xs text-sale">Enter an 11-digit mobile number (03XXXXXXXXX).</p> : null}
        </section>

        <section className="space-y-3 rounded-2xl border border-line bg-white p-4">
          <div className="flex justify-between text-sm"><span className="text-muted">Subtotal</span><span>{formatPKR(subtotal)}</span></div>
          <label className="flex items-center justify-between gap-3 text-sm"><span className="text-muted">Discount</span>
            <input inputMode="numeric" value={discount} onChange={(e) => setDiscount(e.target.value)} placeholder="0" className={`${inputClass} w-32 text-right`} /></label>
          <div className="flex justify-between border-t border-line pt-3 text-lg font-bold"><span>Total</span><span>{formatPKR(total)}</span></div>
          <label className="flex items-center justify-between gap-3 text-sm"><span className="text-muted">Payment</span>
            <select value={method} onChange={(e) => setMethod(e.target.value)} className={`${inputClass} w-40`}>
              {Object.entries(METHODS).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
            </select></label>
          <label className="flex items-center justify-between gap-3 text-sm"><span className="text-muted">Paid now</span>
            <input inputMode="numeric" value={paid} onChange={(e) => setPaid(e.target.value)} placeholder={String(total)} className={`${inputClass} w-32 text-right`} /></label>
          {due > 0 && <p className="rounded-xl bg-gold-soft px-3 py-2 text-sm text-[#7a5a1f]">Udhaar: <b>{formatPKR(due)}</b> goes on the customer&apos;s khata.</p>}
          {due < 0 && <p className="rounded-xl bg-sale/10 px-3 py-2 text-sm text-sale">Paid is more than the total.</p>}
          <input aria-label="Note" placeholder="Note (optional)" value={memo} onChange={(e) => setMemo(e.target.value)} className={inputClass} />
          <ErrorNote text={state.error} />
          <button type="submit" disabled={pending || !lines.length || due < 0}
            className="inline-flex h-12 w-full items-center justify-center rounded-full bg-brand text-base font-semibold text-white transition hover:bg-brand-dark active:scale-[0.98] disabled:opacity-50">
            {pending ? "Saving…" : "Complete sale & print invoice"}
          </button>
        </section>
      </div>
    </form>
  );
}

/* ---------- stock in (purchase from a supplier) ---------- */

type InLine = { key: string; variant_id: number; name: string; label: string | null; cost: string; qty: string; imeis: string[] };

export function StockIn({ suppliers }: { suppliers: { id: number; name: string }[] }) {
  const [lines, setLines] = useState<InLine[]>([]);
  const [hits, setHits] = useState<Hit[]>([]);
  const [note, setNote] = useState<string>();
  const [searching, startSearch] = useTransition();
  const [supplier, setSupplier] = useState("");
  const [newSupplier, setNewSupplier] = useState({ name: "", phone: "" });
  const [paid, setPaid] = useState("");
  const [method, setMethod] = useState("cash");
  const [memo, setMemo] = useState("");
  const [imeiError, setImeiError] = useState<string>();
  const [state, action, pending] = useActionState<FormResult, FormData>(stockIn, {});

  const search = (q: string) => startSearch(async () => {
    const r = await findItems(q);
    setHits(r.hits); setNote(r.hits.length ? undefined : r.note);
  });
  const addLine = (h: Hit) => {
    setLines((ls) => [...ls, { key: `${h.variant_id}-${Date.now()}`, variant_id: h.variant_id, name: h.name, label: h.label, cost: String(h.cost ?? ""), qty: "", imeis: [] }]);
    setHits([]);
  };
  const update = (key: string, patch: Partial<InLine>) => setLines((ls) => ls.map((l) => (l.key === key ? { ...l, ...patch } : l)));
  const addImei = (key: string, code: string) => {
    const imei = code.toUpperCase();
    if (lines.some((l) => l.imeis.includes(imei))) return setImeiError(`${imei} is already on this bill.`);
    setImeiError(undefined);
    setLines((ls) => ls.map((l) => (l.key === key ? { ...l, imeis: [...l.imeis, imei] } : l)));
  };

  const qtyOf = (l: InLine) => (l.imeis.length || num(l.qty));
  const total = lines.reduce((s, l) => s + num(l.cost) * qtyOf(l), 0);
  const paidNow = paid === "" ? total : num(paid);
  const body = {
    supplier_id: supplier && supplier !== "new" ? Number(supplier) : null,
    new_supplier: supplier === "new" ? newSupplier.name : "", new_supplier_phone: newSupplier.phone,
    paid: paidNow, method, note: memo,
    items: lines.map((l) => ({ variant_id: l.variant_id, cost: l.cost === "" ? null : num(l.cost), qty: num(l.qty), imeis: l.imeis })),
  };

  return (
    <form action={action} className="grid gap-6 lg:grid-cols-5">
      <input type="hidden" name="payload" value={JSON.stringify(body)} />
      <div className="space-y-4 lg:col-span-3">
        <section className="rounded-2xl border border-line bg-white p-4">
          <ScanBox onScan={search} busy={searching} autoFocus placeholder="Find the product: type its name (or scan its barcode) and press Enter" />
          {note && <p className="mt-2 text-sm text-muted">{note} Add new models from Products first.</p>}
          <HitList hits={hits} onPick={addLine} />
        </section>
        {imeiError && <ErrorNote text={imeiError} />}
        {lines.map((l) => (
          <section key={l.key} className="space-y-3 rounded-2xl border border-line bg-white p-4">
            <div className="flex items-start justify-between gap-3">
              <p className="font-medium">{label(l)}</p>
              <button type="button" onClick={() => setLines((ls) => ls.filter((x) => x.key !== l.key))} aria-label={`Remove ${l.name}`} className="rounded-full p-1.5 text-muted hover:bg-sale/10 hover:text-sale"><Trash2 size={16} /></button>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <label className="block text-xs font-semibold text-muted">Cost price (each)
                <input inputMode="numeric" value={l.cost} onChange={(e) => update(l.key, { cost: e.target.value })} className={`${inputClass} mt-1`} /></label>
              <label className="block text-xs font-semibold text-muted">Quantity
                <input inputMode="numeric" value={l.imeis.length ? String(l.imeis.length) : l.qty} disabled={l.imeis.length > 0}
                  onChange={(e) => update(l.key, { qty: e.target.value })} placeholder="Or scan IMEIs below" className={`${inputClass} mt-1 disabled:bg-surface`} /></label>
            </div>
            <ScanBox onScan={(c) => addImei(l.key, c)} placeholder="Scan each phone's IMEI (Enter after each)" />
            {l.imeis.length > 0 && (
              <div className="flex flex-wrap gap-2">
                {l.imeis.map((m) => (
                  <span key={m} className="inline-flex items-center gap-1 rounded-full bg-surface py-1 pl-3 pr-1 font-mono text-xs">
                    {m}
                    <button type="button" onClick={() => update(l.key, { imeis: l.imeis.filter((x) => x !== m) })} aria-label={`Remove IMEI ${m}`} className="rounded-full p-0.5 hover:bg-white"><X size={12} /></button>
                  </span>
                ))}
              </div>
            )}
          </section>
        ))}
        {!lines.length && <p className="rounded-2xl border border-dashed border-line px-4 py-10 text-center text-sm text-muted">Find a product above to add it to this purchase.</p>}
      </div>

      <div className="space-y-4 lg:col-span-2">
        <section className="space-y-3 rounded-2xl border border-line bg-white p-4">
          <h2 className="font-semibold">Supplier</h2>
          <select aria-label="Supplier" value={supplier} onChange={(e) => setSupplier(e.target.value)} className={inputClass}>
            <option value="">No supplier (paid in full)</option>
            {suppliers.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
            <option value="new">+ New supplier…</option>
          </select>
          {supplier === "new" && (
            <div className="grid grid-cols-2 gap-2">
              <input aria-label="New supplier name" placeholder="Name" value={newSupplier.name} onChange={(e) => setNewSupplier({ ...newSupplier, name: e.target.value })} className={inputClass} />
              <input aria-label="New supplier phone" placeholder="Phone" value={newSupplier.phone} onChange={(e) => setNewSupplier({ ...newSupplier, phone: e.target.value })} className={inputClass} />
            </div>
          )}
        </section>
        <section className="space-y-3 rounded-2xl border border-line bg-white p-4">
          <div className="flex justify-between text-lg font-bold"><span>Bill total</span><span>{formatPKR(total)}</span></div>
          <label className="flex items-center justify-between gap-3 text-sm"><span className="text-muted">Paid now</span>
            <input inputMode="numeric" value={paid} onChange={(e) => setPaid(e.target.value)} placeholder={String(total)} className={`${inputClass} w-32 text-right`} /></label>
          <label className="flex items-center justify-between gap-3 text-sm"><span className="text-muted">Paid by</span>
            <select value={method} onChange={(e) => setMethod(e.target.value)} className={`${inputClass} w-40`}>
              {Object.entries(METHODS).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
            </select></label>
          {total - paidNow > 0 && <p className="rounded-xl bg-gold-soft px-3 py-2 text-sm text-[#7a5a1f]">{formatPKR(total - paidNow)} goes on the supplier&apos;s khata.</p>}
          <input aria-label="Note" placeholder="Bill no. / note (optional)" value={memo} onChange={(e) => setMemo(e.target.value)} className={inputClass} />
          <ErrorNote text={state.error} />
          <button type="submit" disabled={pending || !lines.length}
            className="inline-flex h-12 w-full items-center justify-center rounded-full bg-brand text-base font-semibold text-white transition hover:bg-brand-dark disabled:opacity-50">
            {pending ? "Saving…" : "Add to stock"}
          </button>
        </section>
      </div>
    </form>
  );
}

// Invoice printing: A4 page or 80mm thermal receipt. The last choice is remembered for the auto-print after a sale.
type PrintFormat = "a4" | "receipt";
function printAs(format: PrintFormat) {
  localStorage.setItem("invoice-format", format);
  const root = document.documentElement;
  root.dataset.print = format;
  let style: HTMLStyleElement | undefined;
  if (format === "receipt") {
    // Chrome has no "auto" page height: measure the receipt and size the roll to fit (+ margins)
    const px = document.querySelector(".invoice")?.getBoundingClientRect().height ?? 600;
    style = document.createElement("style");
    style.textContent = `@page receipt { size: 80mm ${Math.ceil(px * 25.4 / 96) + 12}mm; margin: 3mm 3mm 6mm; }`;
    document.head.append(style);
  }
  window.addEventListener("afterprint", () => { delete root.dataset.print; style?.remove(); }, { once: true });
  window.print();
}

export function InvoicePrintButtons() {
  const btn = "inline-flex h-10 items-center rounded-full border border-line bg-white px-4 text-sm font-semibold hover:border-ink";
  return (
    <>
      <button type="button" onClick={() => printAs("receipt")} className={btn}>Print receipt (80mm)</button>
      <button type="button" onClick={() => printAs("a4")} className={btn}>Print A4</button>
    </>
  );
}

// Opens the print dialog once after a sale, then drops ?print from the URL so a refresh doesn't print again
export function AutoPrint() {
  useEffect(() => {
    printAs(localStorage.getItem("invoice-format") === "a4" ? "a4" : "receipt");
    history.replaceState(null, "", location.pathname);
  }, []);
  return null;
}
