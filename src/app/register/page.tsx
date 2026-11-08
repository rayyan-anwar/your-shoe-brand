import Link from "next/link";
import JsonForm from "@/components/JsonForm";
export const metadata = { title: "Create an account", robots: { index: false } };
export default function Page() { return (<main style={{ maxWidth: 520 }}><h1 style={{ fontSize: "clamp(2rem,4vw,2.8rem)" }}>Create an account</h1><p className="mute">An account lets you request quotations and track enquiries. Wholesale prices need an approved distributor application.</p>
  <JsonForm action="/api/auth/register" submit="Create account" redirect="/dashboard" track="sign_up" fields={[{ name: "name", label: "Full name", required: true, autoComplete: "name" }, { name: "email", label: "Email address", type: "email", required: true, autoComplete: "email" }, { name: "password", label: "Password", type: "password", required: true, autoComplete: "new-password", hint: "At least 10 characters" }]} />
  <p className="mute">Already registered? <Link href="/login">Sign in</Link>. Or <Link href="/become-a-distributor">apply as a distributor</Link>.</p></main>); }
