import Link from "next/link";
import JsonForm from "@/components/JsonForm";
import { safeNext } from "@/lib/format";
export const metadata = { title: "Sign in", robots: { index: false } };
export default async function Page({ searchParams }: { searchParams: Promise<{ next?: string }> }) {
  const next = safeNext((await searchParams).next) ?? "/dashboard"; // /dashboard sends staff on to /admin
  return (<main style={{ maxWidth: 520 }}><h1 style={{ fontSize: "clamp(2rem,4vw,2.8rem)" }}>Sign in</h1><JsonForm action="/api/auth/login" submit="Sign in" redirect={next} fields={[{ name: "email", label: "Email address", type: "email", required: true, autoComplete: "username" }, { name: "password", label: "Password", type: "password", required: true, autoComplete: "current-password" }]} />
    <p className="mute">New here? <Link href="/register">Create an account</Link> or <Link href="/become-a-distributor">apply as a distributor</Link>.</p></main>);
}
