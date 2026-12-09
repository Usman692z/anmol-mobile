import { Submit } from "@/components/admin/client";
import { Card, Field, Notices, PageHead } from "@/components/admin/ui";
import { getAdmin } from "@/lib/admin";
import { deleteRow, saveRow } from "../actions";

export const metadata = { title: "Delivery rates" };
type Rate = { id: number; city: string; charge: number; eta_days: string | null };

function RateForm({ r }: { r?: Rate }) {
  const isDefault = r?.city === "*";
  return (
    <div className="flex flex-wrap items-end gap-3 border-b border-line py-3 last:border-0">
      <form action={saveRow} className="flex flex-1 flex-wrap items-end gap-3">
        <input type="hidden" name="table" value="delivery_rates" /><input type="hidden" name="id" value={r?.id ?? ""} /><input type="hidden" name="return" value="/admin/delivery" />
        {isDefault ? <input type="hidden" name="city" value="*" /> : null}
        <Field label="City" name={isDefault ? "_city" : "city"} defaultValue={isDefault ? "Every other city" : r?.city} disabled={isDefault} required={!isDefault} placeholder={r ? "" : "New city, e.g. Lahore"} className="min-w-44 flex-1" />
        <Field label="Charge (Rs., 0 = free)" name="charge" inputMode="numeric" defaultValue={r?.charge ?? ""} required className="w-40" />
        <Field label="Delivery time" name="eta_days" defaultValue={r?.eta_days ?? ""} placeholder="2-4 days" className="w-36" />
        <Submit className="!h-10">{r ? "Save" : "Add"}</Submit>
      </form>
      {r && (
        <form action={deleteRow}>
          <input type="hidden" name="table" value="delivery_rates" /><input type="hidden" name="id" value={r.id} /><input type="hidden" name="city" value={r.city} /><input type="hidden" name="return" value="/admin/delivery" />
          <Submit confirm={isDefault ? "Remove the default? Cities not listed will show \"confirmed on call\"." : `Remove the ${r.city} rate?`} className="!h-10 !bg-white !text-sale border border-line hover:!border-sale">Remove</Submit>
        </form>
      )}
    </div>
  );
}

export default async function Delivery({ searchParams }: PageProps<"/admin/delivery">) {
  const { db } = await getAdmin();
  const { data } = await db.from("delivery_rates").select("*").order("city");
  const rates = (data ?? []) as Rate[];
  const def = rates.find((r) => r.city === "*");
  return (
    <>
      <PageHead title="Delivery rates" sub="Optional. Checkout charges by the customer's city. A city with no rate (and no default) shows “Delivery charge confirmed on call”." />
      <Notices searchParams={searchParams} />
      <Card>
        {def && <RateForm r={def} />}
        {rates.filter((r) => r.city !== "*").map((r) => <RateForm key={r.id} r={r} />)}
        <RateForm />
      </Card>
    </>
  );
}
