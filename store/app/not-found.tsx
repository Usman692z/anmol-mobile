import Link from "next/link";
import { buttonClass } from "@/components/ui/button";
import StoreLayout from "./(store)/layout";

export default function NotFound() {
  return (
    <StoreLayout>
    <div className="mx-auto max-w-md px-4 py-24 text-center">
      <p className="text-sm font-semibold text-brand">404</p>
      <h1 className="mt-2 text-2xl font-bold tracking-tight md:text-3xl">This page isn&apos;t here</h1>
      <p className="mt-2 text-muted">The product may have sold out or the link is wrong.</p>
      <div className="mt-8 flex justify-center gap-3">
        <Link href="/" className={buttonClass({ variant: "dark" })}>Go home</Link>
        <Link href="/search" className={buttonClass({ variant: "outline" })}>Search</Link>
      </div>
    </div>
    </StoreLayout>
  );
}
