import Link from "next/link";
import AuthForm from "@/components/AuthForm";
import { safeNext } from "@/lib/format";

export const metadata = { title: "Customer sign in", robots: { index: false } };

export default async function Page({ searchParams }: { searchParams: Promise<{ next?: string }> }) {
  const next = safeNext((await searchParams).next) ?? "/dashboard";
  return (
    <main className="vayro-auth-page">
      <section className="vayro-auth-layout" aria-labelledby="vayro-login-title">
        <aside className="vayro-auth-story">
          <Link className="vayro-auth-wordmark" href="/">VAYRO<span>®</span></Link>
          <div>
            <p className="vayro-auth-overline">THE FOOTWEAR MARKETPLACE</p>
            <h1>Good shoes.<br />Good days.</h1>
            <p>One account for your footwear journey. Discover, order and keep every detail in one place.</p>
          </div>
          <p className="vayro-auth-story-foot">A better way to find your next pair.</p>
        </aside>
        <div className="vayro-auth-panel">
          <p className="vayro-auth-overline">CUSTOMER ACCOUNT</p>
          <h2 id="vayro-login-title">Welcome back.</h2>
          <p className="vayro-auth-intro">Sign in to continue to your VAYRO account.</p>
          <div className="vayro-auth-role-switch" aria-label="Account type">
            <span className="is-active" aria-current="page">Customer</span>
            <Link href="/seller-login">Seller</Link>
          </div>
          <AuthForm role="customer" redirectTo={next} />
          <p className="vayro-auth-create">New to VAYRO? <Link href="/register">Create an account</Link></p>
          <p className="vayro-auth-help">Having trouble signing in? <Link href="/contact">Contact support</Link>.</p>
        </div>
      </section>
    </main>
  );
}
