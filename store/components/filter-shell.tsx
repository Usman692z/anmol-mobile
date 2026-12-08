"use client";
import Form from "next/form";
import Link from "next/link";
import { useState } from "react";
import { SlidersHorizontal, X } from "lucide-react";
import type { Filters } from "@/lib/catalog";

export type FilterOptions = {
  brands: [string, string][];
  ram: string[];
  storage: string[];
  conditions: string[];
  pta: boolean;
  warranty: string[];
};

const PRICE_BANDS: [string, string, string][] = [
  ["", "30000", "Under Rs. 30,000"], ["30000", "60000", "Rs. 30,000 – 60,000"], ["60000", "100000", "Rs. 60,000 – 100,000"],
  ["100000", "200000", "Rs. 100,000 – 200,000"], ["200000", "", "Above Rs. 200,000"],
];
const CONDITION: Record<string, string> = { new: "New", used: "Used", open_box: "Open box" };
const WARRANTY: Record<string, string> = { official: "Official warranty", shop: "Shop warranty" };
const SORTS = [["", "Recommended"], ["newest", "Newest"], ["price-asc", "Price: low to high"], ["price-desc", "Price: high to low"]];
const LABELS: Record<string, (v: string, o: FilterOptions) => string> = {
  brand: (v, o) => o.brands.find(([s]) => s === v)?.[1] ?? v, condition: (v) => CONDITION[v] ?? v,
  ram: (v) => `${v} RAM`, storage: (v) => v, pta: (v) => (v === "pta" ? "PTA Approved" : "Non-PTA"),
  warranty: (v) => WARRANTY[v] ?? v, stock: () => "In stock", min: (v) => `From Rs. ${Number(v).toLocaleString("en-PK")}`,
  max: (v) => `Up to Rs. ${Number(v).toLocaleString("en-PK")}`,
};

function Group({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <fieldset className="border-b border-line py-4">
      <legend className="float-left mb-2 w-full text-sm font-bold">{title}</legend>
      <div className="clear-both flex flex-wrap gap-2">{children}</div>
    </fieldset>
  );
}

// radio styled as a chip; "" value = any
function Chip({ name, value, current, children }: { name: string; value: string; current?: string; children: React.ReactNode }) {
  return (
    <label className="cursor-pointer">
      <input type="radio" name={name} value={value} defaultChecked={(current ?? "") === value} className="peer sr-only" />
      <span className="block rounded-full border border-line px-3 py-1.5 text-sm transition-colors peer-checked:border-brand peer-checked:bg-brand peer-checked:text-white peer-focus-visible:ring-2 peer-focus-visible:ring-gold hover:border-brand">{children}</span>
    </label>
  );
}

export function FilterShell({ basePath, filters, options, count, children }: {
  basePath: string; filters: Filters; options: FilterOptions; count: number; children: React.ReactNode;
}) {
  const [open, setOpen] = useState(false);
  const f = filters;
  const band = PRICE_BANDS.find(([a, b]) => a === (f.min ?? "") && b === (f.max ?? ""));
  const active = (Object.entries(f) as [keyof Filters, string | undefined][]).filter(([k, v]) => v && k in LABELS);
  const without = (key: string) => {
    const qs = new URLSearchParams(Object.entries(f).filter(([k, v]) => v && k !== key) as [string, string][]);
    return `${basePath}${qs.size ? `?${qs}` : ""}`;
  };
  // re-render the form when the URL filters change so defaultChecked stays in sync
  const formKey = JSON.stringify(f);

  return (
    <div className="md:grid md:grid-cols-[250px_1fr] md:gap-8">
      <aside className={open ? "fixed inset-0 z-50 flex flex-col bg-black/40 md:static md:bg-transparent" : "hidden md:block"}>
        <Form id="filters" key={formKey} action={basePath}
          // pick an option → results update right away; price boxes wait for Apply/Enter
          // drop empty fields so the URL stays clean (?brand=samsung, not ?brand=samsung&min=&max=…)
          onSubmit={(e) => {
            const empty = [...e.currentTarget.elements].filter((el): el is HTMLInputElement => "name" in el && !!(el as HTMLInputElement).name && !(el as HTMLInputElement).value);
            empty.forEach((el) => (el.disabled = true));
            setTimeout(() => empty.forEach((el) => (el.disabled = false)));
          }}
          onChange={(e) => { if ((e.target as unknown as HTMLInputElement).type !== "number") e.currentTarget.requestSubmit(); }}
          className="mt-auto max-h-[85dvh] overflow-y-auto rounded-t-3xl bg-white px-5 pb-[calc(env(safe-area-inset-bottom)+1rem)] md:sticky md:top-40 md:mt-0 md:max-h-[calc(100dvh-11rem)] md:rounded-none md:px-0 md:pb-0">
          <div className="sticky top-0 z-10 -mx-5 flex items-center justify-between border-b border-line bg-white px-5 py-4 md:static md:mx-0 md:px-0 md:pt-0">
            <h2 className="text-lg font-bold">Filters</h2>
            <button type="button" onClick={() => setOpen(false)} aria-label="Close filters" className="-mr-2 flex h-11 w-11 items-center justify-center rounded-full hover:bg-surface md:hidden"><X size={22} /></button>
          </div>
          {f.q && <input type="hidden" name="q" value={f.q} />}

          {options.brands.length > 1 && (
            <Group title="Brand">
              <Chip name="brand" value="" current={f.brand}>All</Chip>
              {options.brands.map(([slug, name]) => <Chip key={slug} name="brand" value={slug} current={f.brand}>{name}</Chip>)}
            </Group>
          )}

          <fieldset className="border-b border-line py-4">
            <legend className="mb-2 text-sm font-bold">Price (Rs.)</legend>
            <div className="space-y-1.5">
              {PRICE_BANDS.map(([a, b, label]) => (
                <a key={label} href={`${basePath}?${new URLSearchParams(Object.entries({ ...f, min: a, max: b }).filter(([, v]) => v) as [string, string][])}`}
                  className={`block rounded-lg px-2 py-1.5 text-sm hover:bg-surface ${band?.[2] === label ? "bg-brand-soft font-semibold text-brand" : ""}`}>{label}</a>
              ))}
            </div>
            <div className="mt-3 flex items-center gap-2">
              <input name="min" type="number" inputMode="numeric" min={0} step={1000} placeholder="Min" defaultValue={f.min} aria-label="Minimum price" className="h-10 w-full min-w-0 rounded-lg border border-line px-3 text-sm" />
              <span className="text-muted">–</span>
              <input name="max" type="number" inputMode="numeric" min={0} step={1000} placeholder="Max" defaultValue={f.max} aria-label="Maximum price" className="h-10 w-full min-w-0 rounded-lg border border-line px-3 text-sm" />
              <button className="h-10 shrink-0 rounded-lg bg-ink px-3 text-sm font-semibold text-white">Go</button>
            </div>
          </fieldset>

          {options.ram.length > 1 && (
            <Group title="RAM">
              <Chip name="ram" value="" current={f.ram}>Any</Chip>
              {options.ram.map((v) => <Chip key={v} name="ram" value={v} current={f.ram}>{v}</Chip>)}
            </Group>
          )}
          {options.storage.length > 1 && (
            <Group title="Storage">
              <Chip name="storage" value="" current={f.storage}>Any</Chip>
              {options.storage.map((v) => <Chip key={v} name="storage" value={v} current={f.storage}>{v}</Chip>)}
            </Group>
          )}
          {options.pta && (
            <Group title="PTA status">
              <Chip name="pta" value="" current={f.pta}>Any</Chip>
              <Chip name="pta" value="pta" current={f.pta}>PTA Approved</Chip>
              <Chip name="pta" value="non-pta" current={f.pta}>Non-PTA</Chip>
            </Group>
          )}
          {options.conditions.length > 1 && (
            <Group title="Condition">
              <Chip name="condition" value="" current={f.condition}>Any</Chip>
              {options.conditions.map((v) => <Chip key={v} name="condition" value={v} current={f.condition}>{CONDITION[v] ?? v}</Chip>)}
            </Group>
          )}
          {options.warranty.length > 0 && (
            <Group title="Warranty">
              <Chip name="warranty" value="" current={f.warranty}>Any</Chip>
              {options.warranty.map((v) => <Chip key={v} name="warranty" value={v} current={f.warranty}>{WARRANTY[v]}</Chip>)}
            </Group>
          )}
          <label className="flex cursor-pointer items-center justify-between py-4 text-sm font-bold">
            In stock only
            <input type="checkbox" name="stock" value="in" defaultChecked={f.stock === "in"} className="h-5 w-5 accent-brand" />
          </label>

          <div className="sticky bottom-0 -mx-5 flex gap-2 border-t border-line bg-white px-5 py-3 md:hidden">
            <Link href={basePath} className="flex h-12 flex-1 items-center justify-center rounded-full border border-line font-semibold">Clear</Link>
            <button type="button" onClick={() => setOpen(false)} className="h-12 flex-[2] rounded-full bg-brand font-semibold text-white">Show {count} products</button>
          </div>
        </Form>
      </aside>

      <div>
        <div className="mb-4 flex items-center gap-2">
          <button type="button" onClick={() => setOpen(true)} className="flex h-10 items-center gap-2 rounded-full border border-line px-4 text-sm font-semibold md:hidden">
            <SlidersHorizontal size={16} /> Filters{active.length > 0 && <span className="rounded-full bg-brand px-1.5 text-xs text-white">{active.length}</span>}
          </button>
          <span className="whitespace-nowrap text-sm text-muted">{count} products</span>
          <label className="ml-auto flex items-center gap-2 text-sm">
            <span className="hidden text-muted sm:inline">Sort by</span>
            <select form="filters" name="sort" defaultValue={f.sort ?? ""} key={f.sort}
              onChange={(e) => e.currentTarget.form?.requestSubmit()}
              className="h-10 rounded-full border border-line bg-white px-3 text-sm font-medium">
              {SORTS.map(([v, l]) => <option key={v} value={v}>{l}</option>)}
            </select>
          </label>
        </div>
        {active.length > 0 && (
          <div className="mb-5 flex flex-wrap gap-2">
            {active.map(([k, v]) => (
              <Link key={k} href={without(k)} className="flex items-center gap-1 rounded-full bg-brand-soft px-3 py-1 text-sm font-medium text-brand hover:bg-brand hover:text-white">
                {LABELS[k](v!, options)} <X size={14} aria-label="remove" />
              </Link>
            ))}
            <Link href={f.q ? `${basePath}?q=${encodeURIComponent(f.q)}` : basePath} className="px-2 py-1 text-sm text-muted underline">Clear all</Link>
          </div>
        )}
        {children}
      </div>
    </div>
  );
}
