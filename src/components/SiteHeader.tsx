import Link from "next/link";
export default function SiteHeader() {
  return (<header className="site-header"><div className="bar"><Link className="brand" href="/">YOUR SHOE BRAND</Link>
    <nav aria-label="Main"><Link className="link-u" href="/products">Products</Link><Link className="link-u" href="/finder">Shoe finder</Link><Link className="link-u" href="/custom-orders">Custom orders</Link><Link className="link-u" href="/become-a-distributor">Become a distributor</Link><Link className="link-u" href="/contact">Contact</Link><Link className="btn btn-sm" href="/login">Sign in</Link></nav></div></header>);
}
