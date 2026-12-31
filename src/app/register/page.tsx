import Link from "next/link";
import JsonForm from "@/components/JsonForm";
import { safeNext } from "@/lib/format";
export const metadata = { title: "Create a customer account", robots: { index: false } };
export default async function Page({ searchParams }: { searchParams: Promise<{ next?: string }> }) {
 const next = safeNext((await searchParams).next) ?? "/dashboard";
 return <main className="vayro-auth-page"><section className="vayro-auth-panel"><p className="shop-kicker">JOIN VAYRO</p><h1>Your footwear, all in one place.</h1><p className="lead">Create an account to save shoes, check out, track deliveries and manage returns.</p><JsonForm action="/api/auth/register" submit="Create customer account" redirect={next} track="sign_up" fields={[{name:"name",label:"Full name",required:true,autoComplete:"name"},{name:"email",label:"Email address",type:"email",required:true,autoComplete:"email"},{name:"password",label:"Password",type:"password",required:true,autoComplete:"new-password",hint:"At least 10 characters"},{name:"phone",label:"Mobile number (optional)",type:"tel",autoComplete:"tel"}]}/><p className="mute">Already have an account? <Link href="/login">Sign in</Link>.</p><p className="vayro-auth-switch">Want to sell on VAYRO? <Link href="/seller/register">Create a seller account</Link>.</p></section></main>;
}
