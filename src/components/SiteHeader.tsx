import Link from "next/link";
export default function SiteHeader() {
  return (<header className="site-header"><div className="bar"><Link className="brand" href="/" aria-label="VAYRO home">VAYRO</Link>
    <nav aria-label="Main"><Link className="link-u" href="/products">Marketplace</Link><Link className="link-u" href="/finder">Shoe finder</Link><Link className="link-u" href="/custom-orders">Custom orders</Link><Link className="link-u" href="/become-a-distributor">Sell with VAYRO</Link><Link className="link-u" href="/contact">Contact</Link><Link className="btn btn-sm" href="/login">Sign in</Link></nav></div></header>);
}
