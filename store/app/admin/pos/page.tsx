import Link from "next/link";
import { Pos } from "@/components/admin/counter";
import { PageHead } from "@/components/admin/ui";

export const metadata = { title: "Counter sale" };

export default function PosPage() {
  return (
    <>
      <PageHead title="Counter sale" sub="Scan the IMEI or barcode. A USB scanner works like typing; the camera button scans with a phone.">
        <Link href="/admin/sales" className="inline-flex h-10 items-center rounded-full border border-line bg-white px-5 text-sm font-semibold hover:border-ink">Today&apos;s sales</Link>
      </PageHead>
      <Pos />
    </>
  );
}
