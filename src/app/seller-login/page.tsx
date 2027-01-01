import Link from "next/link";
import AuthForm from "@/components/AuthForm";

export const metadata = { title: "Seller sign in", robots: { index: false } };

export default function SellerLoginPage() {
  return (
    <main className="vayro-auth-page">
      <section className="vayro-auth-layout vayro-auth-layout-seller" aria-labelledby="vayro-login-title">
        <aside className="vayro-auth-story">
          <Link className="vayro-auth-wordmark" href="/">VAYRO<span>®</span></Link>
          <div>
            <p className="vayro-auth-overline">VAYRO SELLER WORKSPACE</p>
            <h1>Your store.<br />Your business.</h1>
            <p>Manage your product submissions, inventory, customer orders and settlements from one seller workspace.</p>
          </div>
          <p className="vayro-auth-story-foot">Built for footwear businesses.</p>
        </aside>
        <div className="vayro-auth-panel">
          <p className="vayro-auth-overline">SELLER ACCOUNT</p>
          <h2 id="vayro-login-title">Welcome back.</h2>
          <p className="vayro-auth-intro">Sign in to manage your VAYRO store.</p>
          <div className="vayro-auth-role-switch" aria-label="Account type">
            <Link href="/login">Customer</Link>
            <span className="is-active" aria-current="page">Seller</span>
          </div>
          <AuthForm role="seller" redirectTo="/seller" />
          <p className="vayro-auth-create">New seller? <Link href="/seller-register">Apply to sell on VAYRO</Link></p>
          <p className="vayro-auth-help">Need help with your seller account? <Link href="/contact">Contact support</Link>.</p>
        </div>
      </section>
    </main>
  );
}
