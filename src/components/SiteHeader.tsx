import Link from "next/link";

export default function SiteHeader() {
  return (
    <header className="site-header shop-header">
      <div className="shop-header-main">
        <Link className="brand shop-brand" href="/" aria-label="VAYRO home">VAYRO<span>®</span></Link>
        <form className="shop-search" action="/products" method="get" role="search">
          <label className="sr" htmlFor="vayro-search">Search footwear</label>
          <input id="vayro-search" type="search" name="q" placeholder="Search shoes, sneakers, brands and more" />
          <button type="submit" aria-label="Search">⌕</button>
        </form>
        <div className="shop-header-actions">
          <Link href="/login"><span className="header-action-icon">♙</span><span><small>Welcome</small><b>Sign in</b></span></Link>
          <Link href="/dashboard"><span className="header-action-icon">▤</span><span><small>Track & manage</small><b>Your account</b></span></Link>
        </div>
      </div>
      <div className="shop-header-sub">
        <span className="shop-delivery"><b>⌖</b><span><small>Marketplace by R-Alpha</small><strong>Shop footwear across brands</strong></span></span>
        <nav aria-label="Main navigation">
          <Link href="/products">Shop all</Link>
          <Link href="/finder">Shoe finder</Link>
          <Link href="/custom-orders">Custom orders</Link>
          <Link href="/become-a-distributor">Sell on VAYRO</Link>
          <Link href="/contact">Help</Link>
        </nav>
      </div>
    </header>
  );
}