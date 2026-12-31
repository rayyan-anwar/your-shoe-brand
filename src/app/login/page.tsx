import Link from "next/link";
import JsonForm from "@/components/JsonForm";
import { safeNext } from "@/lib/format";
export const metadata = { title: "Customer sign in", robots: { index: false } };
export default async function Page({ searchParams }: { searchParams: Promise<{ next?: string }> }) {
  const next = safeNext((await searchParams).next) ?? "/dashboard";
  return <main className="vayro-auth-page"><section className="vayro-auth-panel"><p className="shop-kicker">VAYRO CUSTOMER ACCOUNT</p><h1>Welcome back.</h1><p className="lead">Sign in to manage your footwear orders, saved products, addresses, payments and returns.</p><JsonForm action="/api/auth/login" submit="Sign in to your account" redirect={next} fields={[{name:"email",label:"Email address",type:"email",required:true,autoComplete:"username"},{name:"password",label:"Password",type:"password",required:true,autoComplete:"current-password"}]}/><p className="mute">New to VAYRO? <Link href="/register">Create a customer account</Link>.</p><p className="vayro-auth-switch">Selling footwear? <Link href="/seller/login">Seller sign in</Link> · <Link href="/seller/register">Become a seller</Link></p></section></main>;
}
