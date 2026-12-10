import { Suspense } from "react";
import { one } from "@/lib/catalog";
import { LoginForm } from "./login-form";

export const metadata = { title: "Sign in", robots: { index: false } };

export default function LoginPage({ searchParams }: PageProps<"/login">) {
  return (
    <div className="mx-auto max-w-sm px-4 py-12">
      <h1 className="text-2xl font-bold tracking-tight md:text-3xl">Sign in</h1>
      <p className="mb-8 mt-2 text-muted">Sign in with an email code or your password. New here? Use an email code — it creates your account.</p>
      <Suspense>
        <Form searchParams={searchParams} />
      </Suspense>
    </div>
  );
}

async function Form({ searchParams }: { searchParams: PageProps<"/login">["searchParams"] }) {
  return <LoginForm next={one((await searchParams).next)} />;
}
