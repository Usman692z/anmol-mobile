import { Submit } from "@/components/admin/client";
import { ImageField } from "@/components/admin/photo-field";
import { Card, Field, Notices, PageHead, Toggle } from "@/components/admin/ui";
import { getAdmin } from "@/lib/admin";
import { deleteRow, saveRow } from "../actions";

export const metadata = { title: "Banners" };

type Banner = {
  id: number; title: string; subtitle: string | null; tag: string | null; image_url: string | null; mobile_image_url: string | null;
  link: string | null; sort: number; active: boolean; starts_at: string | null; ends_at: string | null;
};

// timestamptz → value for <input type="datetime-local"> in Pakistan time
const local = (s: string | null) => (s ? new Date(new Date(s).getTime() + 5 * 3600e3).toISOString().slice(0, 16) : "");

function BannerForm({ b }: { b?: Banner }) {
  return (
    <Card>
      <form action={saveRow} className="space-y-4">
        <input type="hidden" name="table" value="banners" /><input type="hidden" name="id" value={b?.id ?? ""} /><input type="hidden" name="return" value="/admin/banners" />
        <div className="flex items-center justify-between">
          <h2 className="font-semibold">{b ? b.title : "New banner"}</h2>
          <Toggle label="Live" name="active" defaultChecked={b?.active ?? true} />
        </div>
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Title" name="title" required defaultValue={b?.title} placeholder="iPhone 17 is here" />
          <Field label="Small tag above title" name="tag" defaultValue={b?.tag ?? ""} placeholder="New arrival" />
          <Field label="Subtitle" name="subtitle" defaultValue={b?.subtitle ?? ""} className="sm:col-span-2" />
          <Field label="Link (where the banner goes)" name="link" defaultValue={b?.link ?? ""} placeholder="/category/mobiles?brand=apple" />
          <Field label="Order" name="sort" inputMode="numeric" defaultValue={b?.sort ?? 0} />
          <ImageField label="Desktop image" name="image_url" defaultValue={b?.image_url ?? ""} />
          <ImageField label="Mobile image (optional)" name="mobile_image_url" defaultValue={b?.mobile_image_url ?? ""} />
          <Field label="Starts (optional)" name="starts_at" type="datetime-local" defaultValue={local(b?.starts_at ?? null)} />
          <Field label="Ends (optional)" name="ends_at" type="datetime-local" defaultValue={local(b?.ends_at ?? null)} hint="The store shows a countdown when an end time is set." />
        </div>
        <div className="flex justify-end gap-2"><Submit>{b ? "Save banner" : "Add banner"}</Submit></div>
      </form>
      {b && (
        <form action={deleteRow} className="mt-2 flex justify-end">
          <input type="hidden" name="table" value="banners" /><input type="hidden" name="id" value={b.id} /><input type="hidden" name="return" value="/admin/banners" />
          <Submit confirm={`Delete banner "${b.title}"?`} className="!h-9 !bg-transparent !px-2 !text-sale hover:underline">Delete banner</Submit>
        </form>
      )}
    </Card>
  );
}

export default async function Banners({ searchParams }: PageProps<"/admin/banners">) {
  const { db } = await getAdmin();
  const { data } = await db.from("banners").select("*").order("sort");
  return (
    <>
      <PageHead title="Banners" sub="Homepage offers. With no live banner, the store shows its built-in hero." />
      <Notices searchParams={searchParams} />
      <div className="space-y-6">
        {(data as Banner[] | null)?.map((b) => <BannerForm key={b.id} b={b} />)}
        <BannerForm />
      </div>
    </>
  );
}
