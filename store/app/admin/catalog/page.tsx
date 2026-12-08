import { Submit } from "@/components/admin/client";
import { Card, Field, Notices, PageHead, Select, Toggle } from "@/components/admin/ui";
import { getAdmin } from "@/lib/admin";
import { deleteRow, saveRow } from "../actions";

export const metadata = { title: "Categories & brands" };
const ICONS = ["smartphone", "refurbished", "tablet", "watch", "headphones", "charger", "shield"];

type Row = { id: number; name: string; slug: string; sort: number; active: boolean; icon?: string | null; logo_url?: string | null };

function RowForm({ table, row }: { table: "categories" | "brands"; row?: Row }) {
  return (
    <div className="flex flex-wrap items-end gap-3 border-b border-line py-3 last:border-0">
      <form action={saveRow} className="flex flex-1 flex-wrap items-end gap-3">
        <input type="hidden" name="table" value={table} /><input type="hidden" name="id" value={row?.id ?? ""} /><input type="hidden" name="return" value="/admin/catalog" />
        <Field label="Name" name="name" defaultValue={row?.name} required placeholder={row ? "" : table === "brands" ? "New brand" : "New category"} className="min-w-40 flex-1" />
        <Field label="Slug" name="slug" defaultValue={row?.slug} placeholder="auto" className="w-36" />
        {table === "categories" ? (
          <Select label="Icon" name="icon" defaultValue={row?.icon ?? "smartphone"} className="w-36">
            {ICONS.map((i) => <option key={i}>{i}</option>)}
          </Select>
        ) : (
          <Field label="Logo URL" name="logo_url" defaultValue={row?.logo_url ?? ""} placeholder="https://…" className="w-48" />
        )}
        <Field label="Order" name="sort" inputMode="numeric" defaultValue={row?.sort ?? 0} className="w-20" />
        <div className="pb-2"><Toggle label="Shown" name="active" defaultChecked={row?.active ?? true} /></div>
        <Submit className="!h-10">{row ? "Save" : "Add"}</Submit>
      </form>
      {row && (
        <form action={deleteRow}>
          <input type="hidden" name="table" value={table} /><input type="hidden" name="id" value={row.id} /><input type="hidden" name="return" value="/admin/catalog" />
          <Submit confirm={`Delete ${row.name}? Products in it stay, without this ${table === "brands" ? "brand" : "category"}.`} className="!h-10 !bg-white !text-sale border border-line hover:!border-sale">Delete</Submit>
        </form>
      )}
    </div>
  );
}

export default async function Catalog({ searchParams }: PageProps<"/admin/catalog">) {
  const { db } = await getAdmin();
  const [{ data: cats }, { data: brands }] = await Promise.all([
    db.from("categories").select("id, name, slug, icon, sort, active").order("sort"),
    db.from("brands").select("id, name, slug, logo_url, sort, active").order("sort"),
  ]);
  return (
    <>
      <PageHead title="Categories & brands" sub="Lower order numbers show first. Untick “Shown” to hide one without deleting it." />
      <Notices searchParams={searchParams} />
      <div className="space-y-6">
        <Card>
          <h2 className="font-semibold">Categories</h2>
          {cats?.map((c) => <RowForm key={c.id} table="categories" row={c} />)}
          <RowForm table="categories" />
        </Card>
        <Card>
          <h2 className="font-semibold">Brands</h2>
          {brands?.map((b) => <RowForm key={b.id} table="brands" row={b} />)}
          <RowForm table="brands" />
        </Card>
      </div>
    </>
  );
}
