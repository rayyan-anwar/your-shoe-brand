import Link from "next/link";

function InfinityMark() {
  return (
    <span className="vayro-mark" role="img" aria-label="VAYRO infinity mark; letters orbit the symbol and assemble into the VAYRO wordmark">
      <svg className="vayro-infinity" viewBox="0 0 64 34" aria-hidden="true">
        <defs><linearGradient id="vayro-infinity-gold" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#f2dfb2"/><stop offset=".52" stopColor="#d1b477"/><stop offset="1" stopColor="#987342"/></linearGradient></defs>
        <path className="infinity-trail" d="M32 17C23 5 15 2 8 8c-8 7-3 20 6 20 7 0 11-7 18-11 9-7 15-13 23-7 8 7 3 20-6 20-7 0-11-7-17-13Z" />
        <path className="infinity-core" d="M32 17C23 5 15 2 8 8c-8 7-3 20 6 20 7 0 11-7 18-11 9-7 15-13 23-7 8 7 3 20-6 20-7 0-11-7-17-13Z" />
        <circle className="infinity-orbit" cx="32" cy="17" r="2.1"/>
      </svg>
      <span className="vayro-letters" aria-hidden="true">
        <span className="vayro-letter letter-v">V</span><span className="vayro-letter letter-a">A</span><span className="vayro-letter letter-y">Y</span><span className="vayro-letter letter-r">R</span><span className="vayro-letter letter-o">O</span>
      </span>
    </span>
  );
}

export default function SiteHeader() {
  return (
    <header className="site-header shop-header">
      <div className="shop-header-main">
        <Link className="brand shop-brand" href="/" aria-label="VAYRO home"><InfinityMark/><span className="shop-brand-reg">®</span></Link>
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