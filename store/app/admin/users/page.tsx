import { Submit } from "@/components/admin/client";
import { Card, Field, Notices, PageHead } from "@/components/admin/ui";
import { getAdmin, pkTime } from "@/lib/admin";
import { addAdmin, removeAdmin } from "../actions";

export const metadata = { title: "Users" };

type Row = { user_id: string; email: string; last_sign_in_at: string | null; is_me: boolean };
type Account = { user_id: string; email: string; created_at: string; last_sign_in_at: string | null; is_admin: boolean };

export default async function AdminUsers({ searchParams }: PageProps<"/admin/users">) {
  const { db } = await getAdmin();
  const [{ data }, { data: acc }] = await Promise.all([db.rpc("list_admins"), db.rpc("list_accounts")]);
  const rows = (data ?? []) as Row[];
  const accounts = (acc ?? []) as Account[];

  return (
    <>
      <PageHead title="Users" sub="Admins can open this admin panel. Website accounts are customers who signed in on the store with their email." />
      <Notices searchParams={searchParams} />

      <h2 className="mb-2 font-semibold">Admins ({rows.length})</h2>
      <Card className="mb-4">
        <form action={addAdmin} className="flex flex-col gap-3 sm:flex-row sm:items-end">
          <input type="hidden" name="return" value="/admin/users" />
          <Field label="Add an admin by email" name="email" type="email" required placeholder="worker@gmail.com" className="flex-1"
            hint="They must sign in once at anmolmobile.store/login first. Then add them here." />
          <Submit>Add admin</Submit>
        </form>
      </Card>

      <Card className="!p-0">
        <ul className="divide-y divide-line">
          {rows.map((r) => (
            <li key={r.user_id} className="flex flex-wrap items-center justify-between gap-3 px-4 py-3">
              <div className="min-w-0">
                <p className="truncate font-medium">{r.email}{r.is_me && <span className="ml-2 rounded bg-brand-soft px-1.5 py-0.5 text-[11px] font-semibold text-brand">You</span>}</p>
                <p className="text-xs text-muted">{r.last_sign_in_at ? `Last sign-in ${pkTime(r.last_sign_in_at)}` : "Never signed in"}</p>
              </div>
              {!r.is_me && (
                <form action={removeAdmin}>
                  <input type="hidden" name="return" value="/admin/users" />
                  <input type="hidden" name="user_id" value={r.user_id} />
                  <Submit confirm={`Remove ${r.email} as admin? They will lose admin access at once.`} className="!h-9 !bg-transparent !px-3 !text-sale hover:underline">Remove</Submit>
                </form>
              )}
            </li>
          ))}
        </ul>
      </Card>

      <h2 className="mb-2 mt-8 font-semibold">Website accounts ({accounts.length})</h2>
      <Card className="!p-0">
        {accounts.length ? (
          <ul className="divide-y divide-line">
            {accounts.map((a) => (
              <li key={a.user_id} className="flex flex-wrap items-center justify-between gap-3 px-4 py-3">
                <div className="min-w-0">
                  <p className="truncate font-medium">{a.email}{a.is_admin && <span className="ml-2 rounded bg-ink px-1.5 py-0.5 text-[11px] font-semibold text-white">Admin</span>}</p>
                  <p className="text-xs text-muted">Joined {pkTime(a.created_at)} · {a.last_sign_in_at ? `last sign-in ${pkTime(a.last_sign_in_at)}` : "never signed in"}</p>
                </div>
                {!a.is_admin && (
                  <form action={addAdmin}>
                    <input type="hidden" name="return" value="/admin/users" />
                    <input type="hidden" name="email" value={a.email} />
                    <Submit confirm={`Make ${a.email} an admin? They will be able to see orders, sales and change prices.`} className="!h-9 !border !border-line !bg-white !px-3 !text-ink hover:!border-ink">Make admin</Submit>
                  </form>
                )}
              </li>
            ))}
          </ul>
        ) : <p className="px-4 py-6 text-sm text-muted">No website accounts yet.</p>}
      </Card>
    </>
  );
}
