import { TrackForm } from "./track-form";

export const metadata = { title: "Track your order" };

export default function TrackPage() {
  return (
    <div className="mx-auto max-w-2xl px-4 py-10">
      <h1 className="text-2xl font-bold tracking-tight md:text-3xl">Track your order</h1>
      <p className="mt-2 text-muted">Enter the order number (e.g. AM10001) and the mobile number you used at checkout.</p>
      <TrackForm />
    </div>
  );
}
