import JsonForm from "@/components/JsonForm";
export const metadata = { title: "Set your password", robots: { index: false } };
export default async function Page({ searchParams }: { searchParams: Promise<{ token?: string }> }) {
  const { token } = await searchParams;
  return (<main><h1>Set your password</h1>{token ? <JsonForm action="/api/auth/reset" submit="Save password" redirect="/login" hidden={{ token }} fields={[{ name: "password", label: "New password", type: "password", required: true, autoComplete: "new-password", hint: "At least 10 characters" }]} /> : <p>This link is missing its token. Request a new one.</p>}</main>);
}
