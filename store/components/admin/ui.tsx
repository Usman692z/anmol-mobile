import { STATUS_LABEL, STATUS_STYLE } from "@/lib/admin-shared";

export function PageHead({ title, sub, children }: { title: string; sub?: string; children?: React.ReactNode }) {
  return (
    <div className="mb-6 flex flex-wrap items-end justify-between gap-3">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">{title}</h1>
        {sub && <p className="mt-1 text-sm text-muted">{sub}</p>}
      </div>
      {children && <div className="flex flex-wrap gap-2">{children}</div>}
    </div>
  );
}

export const Card = ({ children, className = "" }: { children: React.ReactNode; className?: string }) => (
  <section className={`rounded-2xl border border-line bg-white p-4 md:p-5 ${className}`}>{children}</section>
);

export const StatusPill = ({ status }: { status: string }) => (
  <span className={`inline-flex rounded-full px-2.5 py-0.5 text-xs font-semibold ${STATUS_STYLE[status] ?? ""}`}>{STATUS_LABEL[status] ?? status}</span>
);

export const inputClass = "h-10 w-full rounded-xl border border-line bg-white px-3 text-sm outline-none transition focus:border-brand focus:ring-2 focus:ring-brand/15";

export function Field({ label, hint, className = "", ...props }: { label: string; hint?: string } & React.ComponentProps<"input">) {
  return (
    <label className={`block ${className}`}>
      <span className="mb-1 block text-xs font-semibold text-muted">{label}</span>
      <input {...props} className={inputClass} />
      {hint && <span className="mt-1 block text-[11px] text-muted">{hint}</span>}
    </label>
  );
}

export function Select({ label, children, className = "", ...props }: { label: string } & React.ComponentProps<"select">) {
  return (
    <label className={`block ${className}`}>
      <span className="mb-1 block text-xs font-semibold text-muted">{label}</span>
      <select {...props} className={inputClass}>{children}</select>
    </label>
  );
}

export function Toggle({ label, ...props }: { label: string } & React.ComponentProps<"input">) {
  return (
    <label className="inline-flex cursor-pointer items-center gap-2 text-sm">
      <input type="checkbox" {...props} className="h-4 w-4 accent-[#6d1028]" /> {label}
    </label>
  );
}

export const Empty = ({ children }: { children: React.ReactNode }) => (
  <p className="rounded-2xl border border-dashed border-line px-4 py-10 text-center text-sm text-muted">{children}</p>
);

export const Saved = ({ show, children = "Saved." }: { show: boolean; children?: React.ReactNode }) =>
  show ? <p role="status" className="mb-4 rounded-xl print:hidden bg-success/10 px-4 py-2.5 text-sm font-medium text-success">{children}</p> : null;

export const Th = ({ children, className = "" }: { children?: React.ReactNode; className?: string }) => (
  <th className={`px-3 py-2.5 text-left text-xs font-semibold uppercase tracking-wide text-muted ${className}`}>{children}</th>
);

// ?saved=1 / ?error=… set by admin actions after a redirect
export async function Notices({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const sp = await searchParams;
  const error = typeof sp.error === "string" ? sp.error : null;
  if (error) return <p role="alert" className="mb-4 rounded-xl print:hidden bg-sale/10 px-4 py-2.5 text-sm font-medium text-sale">{error}</p>;
  if (sp.saved || sp.deleted) return <Saved show>{sp.deleted ? "Deleted." : "Saved."}</Saved>;
  return null;
}

// Prev / date picker / next for pages that show one Pakistan day (?date=YYYY-MM-DD)
export function DayNav({ day, base, today }: { day: string; base: string; today: string }) {
  const shift = (n: number) => new Date(Date.parse(`${day}T00:00:00Z`) + n * 864e5).toISOString().slice(0, 10);
  const link = "inline-flex h-10 items-center rounded-full border border-line bg-white px-4 text-sm font-semibold hover:border-ink";
  return (
    <div className="flex flex-wrap items-center gap-2 print:hidden">
      <a href={`${base}?date=${shift(-1)}`} className={link}>← Previous</a>
      <form action={base} className="flex gap-2">
        <input type="date" name="date" defaultValue={day} max={today} aria-label="Day" className={`${inputClass} w-40`} />
        <button className={link}>Show</button>
      </form>
      {day < today && <a href={`${base}?date=${shift(1)}`} className={link}>Next →</a>}
      {day !== today && <a href={base} className={link}>Today</a>}
    </div>
  );
}
