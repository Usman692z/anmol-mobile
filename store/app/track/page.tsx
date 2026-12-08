import { TrackForm } from "./track-form";

export const metadata = { title: "Track your order" };

export default function TrackPage() {
  return (
    <div className="mx-auto max-w-2xl px-4 py-10">
      <h1 className="text-3xl font-semibold tracking-tight">Track your order</h1>
      <p className="mt-2 text-muted">Enter the order number (e.g. AM10001) and the mobile number you used at checkout.</p>
      <TrackForm />
    </div>
  );
}
