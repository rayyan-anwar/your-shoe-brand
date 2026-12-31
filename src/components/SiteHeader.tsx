import ThemeToggle from "@/components/ThemeToggle";
import Link from "next/link";

function InfinityMark() {
  return (
    <span className="vayro-mark" role="img" aria-label="VAYRO footwear logo with infinity symbol inside a shoe">
      <svg className="vayro-shoe" viewBox="0 0 150 66" aria-hidden="true">
        <defs>
          <linearGradient id="vayro-shoe-gold" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0" stopColor="#f4e4bf"/><stop offset=".55" stopColor="#d1b477"/><stop offset="1" stopColor="#987342"/>
          </linearGradient>
        </defs>
        <path className="shoe-outline" d="M12 39c8-1 16-5 23-12l13-13c3-3 8-3 11 0l12 12c8 7 18 10 29 11l23 2c7 1 12 6 12 12 0 5-4 8-10 8H27C15 59 7 54 7 47c0-4 2-7 5-8Z"/>
        <path className="shoe-sole" d="M9 48c19 5 41 4 62 4h56c5 0 8-2 9-5"/>
        <path className="shoe-stitch" d="m47 20 12 11m-5-15 12 12m-2-16 12 12"/>
        <path className="shoe-collar" d="m22 37 13 1 9-8"/>
        <path className="shoe-infinity" d="M76 35c-6-8-12-10-17-6-6 5-3 13 3 13 5 0 8-5 14-8 6-4 11-9 17-5 6 5 3 13-3 13-5 0-8-5-14-7Z"/>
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
        <div className="shop-header-actions"><ThemeToggle/>
          <Link href="/login"><span className="header-action-icon">♙</span><span><small>Customer account</small><b>Sign in</b></span></Link>
          <Link href="/dashboard/cart"><span className="header-action-icon">🛍</span><span><small>Shopping</small><b>Your cart</b></span></Link><Link href="/dashboard"><span className="header-action-icon">▤</span><span><small>Track & manage</small><b>Your account</b></span></Link><Link href="/seller-login"><span className="header-action-icon">▧</span><span><small>Business account</small><b>Seller portal</b></span></Link>
        </div>
      </div>
      <div className="shop-header-sub">
        <span className="shop-delivery"><b>⌖</b><span><small>Marketplace by R-Alpha</small><strong>Shop footwear across brands</strong></span></span>
        <nav aria-label="Main navigation">
          <Link href="/products">Shop all</Link><Link href="/finder">Shoe finder</Link><Link href="/stores">Seller directory</Link><Link href="/custom-orders">Custom orders</Link><Link href="/seller-register">Sell on VAYRO</Link><Link href="/contact">Help</Link>
        </nav>
      </div>
    </header>
  );
}