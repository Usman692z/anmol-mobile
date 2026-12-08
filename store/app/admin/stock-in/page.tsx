import { StockIn } from "@/components/admin/counter";
import { PageHead } from "@/components/admin/ui";
import { getAdmin } from "@/lib/admin";

export const metadata = { title: "Stock in" };

export default async function StockInPage() {
  const { db } = await getAdmin();
  const { data: suppliers } = await db.from("suppliers").select("id, name").order("name");
  return (
    <>
      <PageHead title="Stock in" sub="New stock from a dealer. Scan every phone's IMEI; for accessories just enter the quantity. Cost prices stay private to admins." />
      <StockIn suppliers={suppliers ?? []} />
    </>
  );
}
