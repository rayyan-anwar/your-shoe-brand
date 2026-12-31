import Link from "next/link";
import { db } from "@/lib/db";
import { organizationLd, pageMeta } from "@/lib/seo";
import { getSetting } from "@/lib/services/common";
import { listQuery, publicProducts } from "@/lib/services/catalogue";
import ProductPicture from "@/components/ProductPicture";
import ShoePlaceholder from "@/components/ShoePlaceholder";
import JsonLd from "@/components/JsonLd";
import StorefrontJourney from "@/components/StorefrontJourney";
import { officialBrandSlides, officialBrandStores, officialBrandProductPages } from "@/lib/brand-slides";
import BrandCarousel from "@/components/BrandCarousel";
import BrandProductImage from "@/components/BrandProductImage";

export const dynamic = "force-dynamic";
export const metadata = pageMeta({ title: "VAYRO | Shop Footwear", absoluteTitle: true, description: "Shop footwear from VAYRO and approved brands. Discover everyday shoes, sneakers, formal footwear and wholesale collections.", path: "/" });

const officialBrandPhotos: Record<string, { url: string; alt: string; source: string }> = {
  skechers: {
    url: "https://images.skechers.com/image%3Bwidth%3D1120%2Cformat%3Dauto/54351ID_BLU_HERO_LG?width=800",
    alt: "Skechers GO RUN 400 blue running shoe, official product image",
    source: "Skechers official product page",
  },
  puma: {
    url: "https://images.puma.com/image/upload/f_auto%2Cq_auto%2Cb_rgb%3Afafafa%2Cw_600%2Ch_600/global/399781/15/sv01/fnd/IND/fmt/png/Suede-Classic-Sneakers",
    alt: "PUMA Suede Classic sneaker, official product image",
    source: "PUMA India official product page",
  },
  adidas: {
    url: "https://assets.adidas.com/images/w_500%2Cf_auto%2Cq_auto/4c70105150234ac4b948a8bf01187e0c_9366/Samba_OG_Shoes_Black_B75807_01_standard.jpg",
    alt: "adidas Samba OG black shoe, official product image",
    source: "adidas India official product page",
  },
  converse: {
    url: "https://converse.in/cdn/shop/files/m9160c_a_107x1-web_7a2ad499-86c8-475f-9795-210bfd542e40.jpg?v=1785503368&width=3840",
    alt: "Converse Chuck Taylor All Star black high-top, official product image",
    source: "Converse India official product page",
  },
  walkaroo: {
    url: "https://www.walkaroo.in/cdn/shop/files/WGR53512-OLIVE-GENTS.jpg?v=1787896021&width=1600",
    alt: "Walkaroo WGR53512 olive daily-wear sandal, official product image",
    source: "Walkaroo official product page",
  },
  woodland: {
    url: "https://assets.woodland.social/product/images/FGC0510T7762A/BEIGE/FGC0510T7762A_003_0.webp",
    alt: "Woodland Woodsport beige casual shoe for men, official product image",
    source: "Woodland official product page",
  },
  metro: {
    url: "https://www.metroshoes.com/cdn/shop/files/71-457-20-3.jpg?v=1793348729&width=800",
    alt: "Metro Men beige casual sneakers, official product image",
    source: "Metro Shoes official product page",
  },
  redtape: {
    url: "https://redtape.com/cdn/shop/files/RSL1330_1_8668051c-f6c5-4f37-94bc-46cd62efdfae.jpg?v=1760004106&width=1200",
    alt: "Red Tape men's grey casual sneaker, official product image",
    source: "Red Tape official product page",
  },
  newbalance: {
    url: "https://nb.scene7.com/is/image/NB/w574ph_nb_02_i?%24pdpflexf2%24=&hei=800&wid=800",
    alt: "New Balance 574 black with linen sneaker, official product image",
    source: "New Balance official product page",
  },
  paragon: {
    url: "https://paragonfootwear.com/cdn/shop/files/SOLEA-700042-BLACK_9f31b26c-d272-48c0-8d6e-66f6d2f6fa69.jpg?v=1776242556&width=1000",
    alt: "Paragon 700042 black women's sandals, official product image",
    source: "Paragon official product page",
  },
  baccabucci: {
    url: "https://baccabucci.com/cdn/shop/files/IMG_6177copy-min_0716af1a-49b7-4a5c-8747-f2aa4e94ae3e.jpg?v=1775729019&width=1200",
    alt: "Bacca Bucci Essential blue men's sports shoes, official product image",
    source: "Bacca Bucci official product page",
  },
  clarks: {
    url: "https://cdn.media.amplience.net/i/clarks/26155522_GW_1?fmt=auto&img404=imageNotFound&qlt=75&w=1200",
    alt: "Clarks Wallabee black suede shoe, official product image",
    source: "Clarks official product page",
  },
  nike: {
    url: "https://static.nike.com/a/images/t_PDP_1728_v1/f_auto%2Cq_auto%3Aeco%2Cu_9ddf04c7-2a9a-4d76-add1-d15af8f0263d%2Cc_scale%2Cfl_relative%2Cw_1.0%2Ch_1.0%2Cfl_layer_apply/8861a585-43b0-491a-9229-14f9d1ebfb35/AIR%2BFORCE%2B1%2B%2707.png",
    alt: "Nike Air Force 1 07 white and black men's sneaker, official product image",
    source: "Nike official product page",
  },
  jordan: {
    url: "https://static.nike.com/a/images/t_PDP_1728_v1/f_auto%2Cq_auto%3Aeco%2Cu_126ab356-44d8-4a06-89b4-fcdcc8df0245%2Cc_scale%2Cfl_relative%2Cw_1.0%2Ch_1.0%2Cfl_layer_apply/f646c32b-b292-4bad-ab5a-0ed31acffb39/AIR%2BJORDAN%2B1%2BLOW%2BGCEL.png",
    alt: "Air Jordan 1 Low Summit White men's shoe, official product image",
    source: "Jordan product on Nike official store",
  },
  vans: {
    url: "https://assets.vans.com/images/t_img/c_fill%2Cg_center%2Cf_auto%2Ch_573%2Ce_unsharp_mask%3A100%2Cw_458/dpr_2.0/v1797379697/VN000Z4FBKA-HERO/Old-Skool-Shoe-VANS-Black-Black-HERO.jpg",
    alt: "Vans Old Skool black black shoe, official product image",
    source: "Vans official product page",
  },
  birkenstock: {
    url: "https://www.birkenstock.com/dw/image/v2/BLZD_PRD/on/demandware.static/-/Sites-master-catalog-amer/default/dw7c22fcee/51791/51791.jpg?q=85&sh=1200&sm=fit&sw=1200",
    alt: "Birkenstock Arizona black Birko-Flor sandal, official product image",
    source: "Birkenstock official product page",
  },
  salomon: {
    url: "https://cdn.dam.salomon.com/b0fff940-2909-4454-a498-b2f401614dd6/L41086600/PNG-2000px-max-72dpi.png?auto=avif&bg-color=f5f5f5&canvas=116p%2C144p&fit=cover&format=pjpg&optimize=medium&width=1200",
    alt: "Salomon XT-6 black unisex sneaker, official product image",
    source: "Salomon official product page",
  },
  drmartens: {
    url: "https://cdn.media.amplience.net/i/drmartens/NX_11822006.80?fmt=auto&qlt=80&sm=center&upscale=false&w=1200",
    alt: "Dr. Martens 1460 smooth leather black lace-up boot, official product image",
    source: "Dr. Martens official product page",
  },
  timberland: {
    url: "https://assets.timberland.com/images/t_img/f_auto%2Ch_650%2Ce_sharpen%3A60%2Cw_650/dpr_2.0/v1762980714/TB0A6FD6EPV-HERO/Mens-Timberland-Premium-6Inch-Boot-TBL-HERO.png",
    alt: "Timberland Premium 6-Inch black leather boot, official product image",
    source: "Timberland official product page",
  },
  hoka: {
    url: "https://in.hoka.com/cdn/shop/files/1176573-WWH_1.png?v=1783670763&width=1200",
    alt: "Hoka Clifton 11 white women's road running shoe, official product image",
    source: "Hoka India official product page",
  },
  asics: {
    url: "https://www.asics.co.in/media/catalog/product/1/0/1011b867_800_sl_lt_glb.jpg?optimize=high&bg-color=255,255,255&fit=bounds&height=&width=",
    alt: "ASICS GEL-KAYANO 31 Mojave Pure Silver men's running shoe, official product image",
    source: "ASICS India official product page",
  },
  liberty: {
    url: "https://www.libertyshoesonline.com/cdn/shop/files/5824015100_1.jpg?v=1721759627&width=1090",
    alt: "Liberty Force 10 black sports lacing shoe, official product image",
    source: "Liberty Shoes official product page",
  },
  khadims: {
    url: "https://www.khadims.com/cdn/shop/files/50201833660_1_e891bfc8-d010-4a0f-a08e-85696577b076.jpg?v=1744825453&width=1200",
    alt: "Khadim black slip-on formal loafer for men, official product image",
    source: "Khadim's official product page",
  },
  aqualite: {
    url: "https://www.aqualiteindia.com/wp-content/uploads/2024/07/AG-02-WHWH-600x600.jpg",
    alt: "Aqualite AG 02 white school shoe, official product image",
    source: "Aqualite official product page",
  },
  comet: {
    url: "https://www.wearcomet.com/cdn/shop/files/1_2_feed0adc-e21e-4676-8425-110896d435c9.jpg?v=1797233584&width=800",
    alt: "Comet X Lows Nightcrawler black sneaker, official product image",
    source: "Comet official product page",
  },
  mochi: {
    url: "https://www.mochishoes.com/cdn/shop/files/19-2978O23_547ce5bc-160a-4559-ae10-3c14171828d2.jpg?v=1793706812&width=1200",
    alt: "Mochi men's tan formal Oxford shoe, official product image",
    source: "Mochi official product page",
  },
  relaxo: {
    url: "https://relaxofootwear.com/cdn/shop/files/PUGN42G-BKTN-1.jpg?v=1744184758&width=800",
    alt: "Relaxo PUG 42 black tan men's slipper, official product image",
    source: "Relaxo official product page",
  },
  plaeto: {
    url: "https://plaeto.in/cdn/shop/files/1_8f1ee5fa-0963-4e58-bc8e-b2c478e09e62.jpg?v=1754980133&width=1200",
    alt: "Plaeto Classic Trainer white women's sneaker, official product image",
    source: "Plaeto official product page",
  },
  yoho: {
    url: "https://yoholife.in/cdn/shop/files/Moodshot_e189a01c-9de2-4384-b656-1983ebb688d7.webp?v=1784018126&width=1200",
    alt: "Yoho Blinc Hunks beige hands-free sneaker, official product image",
    source: "Yoho official product page",
  },
  vkc: {
    url: "https://vkcparivar.com/uploads/catlog/product/VKC%20Pride-GP4719-Blue-Gents_1.jpg",
    alt: "VKC Pride GP4719 navy blue men's sandal, official product image",
    source: "VKC Pride official product catalogue",
  },
  fila: {
    url: "https://fila.co.in/cdn/shop/files/11011174_1.jpg?v=1738149601&width=1080",
    alt: "Fila TERATECH 600 black men's sneaker, official product image",
    source: "Fila India official product page",
  },
  crocs: {
    url: "https://www.crocs.in/media/catalog/product/1/0/10001-410.png",
    alt: "Crocs Classic Clog navy unisex clog, official product image",
    source: "Crocs India official product page",
  },
  sparx: {
    url: "https://relaxofootwear.com/cdn/shop/files/SN1086G-PWNG-9.jpg?v=1762923832&width=823",
    alt: "Sparx SM 1086 Pearl White Green sneaker, official product image",
    source: "Sparx product on Relaxo official store",
  },
  flite: {
    url: "https://relaxofootwear.com/cdn/shop/files/PUG199G-TNTN-9.jpg?v=1781612574&width=533",
    alt: "Flite PUG-199 tan men's slipper, official product image",
    source: "Flite product on Relaxo official store",
  },
  bahamas: {
    url: "https://relaxofootwear.com/cdn/shop/files/BHG-246OLSA_1.jpg?v=1730872516&width=1500",
    alt: "Bahamas BHG 246 green flip-flop, official product image",
    source: "Bahamas product on Relaxo official store",
  },
  neemans: {
    url: "https://neemans.com/cdn/shop/files/crossfade_black_01.png?crop=center&height=800&v=1797589619&width=800",
    alt: "Neeman’s Crossfade Brogues black shoe, official product image",
    source: "Neeman’s official product page",
  },
  reebok: {
    url: "https://www.reebok.eu/cdn/shop/files/JPG-100009940_SLC_eCom.jpg?v=1758529496&width=600",
    alt: "Reebok Club C 85 white leather sneaker, product image",
    source: "Reebok official product page",
  },
  underarmour: {
    url: "https://underarmourcol.vtexassets.com/arquivos/ids/547835/3026175_004_N11_1.png?v=638277517924930000",
    alt: "Under Armour Charged Assert 10 black running shoe, product image",
    source: "Under Armour official product page",
  },
  mizuno: {
    url: "https://jpn.mizuno.com/static/mallDefault/images/goods/zoom1000/SH_J1GD220371_02_XL.jpg",
    alt: "Mizuno Wave Rider 26 teal running shoe, product image",
    source: "Mizuno official product page",
  },
  campus: {
    url: "https://www.campusshoes.com/cdn/shop/files/CAMP_CLINT_WHT_GRNG8_3_3ff3eec1-906a-4782-958d-c46740344191.jpg?v=1757479645",
    alt: "Campus Camp-Clint white and green men's sneaker, product image",
    source: "Campus official product page",
  },
  action: {
    url: "https://cdn.shopify.com/s/files/1/0804/6519/9392/files/NITRO-802-BLACK-GREY_3.jpg?v=1707460272",
    alt: "Action Nitro 802 black and grey athletic sneaker, product image",
    source: "Action official product catalogue",
  },
  lakhani: {
    url: "https://www.lakhanifootwear.com/media/catalog/product/cache/1/image/9df78eab33525d08d6e5fb8d27136e95/l/s/ls-1420_b2_copy_4.jpg",
    alt: "Lakhani Sports 1420 navy and blue sneaker, product image",
    source: "Lakhani official product catalogue",
  },
  solethreads: {
    url: "https://images-static.nykaa.com/media/catalog/product/3/5/35ba7f6NK_SOLET00001943_1.jpg",
    alt: "Solethreads Ohana black men's slides, retailer product image",
    source: "Nykaa Man product listing",
  },
};

const money = (value: string | null) => value ? new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR", maximumFractionDigits: 0 }).format(Number(value)) : null;

const quickLinks = [
  ["All footwear", "/products"], ["Men", "/categories/men"], ["Women", "/categories/women"],
  ["Sneakers", "/categories/sneakers"], ["Sports", "/categories/sports"], ["Formal", "/categories/formal"],
  ["Casual", "/categories/casual"], ["Wholesale", "/become-a-distributor"],
];

export default async function Home() {
  let cats: { slug: string; name: string }[] = [];
  let products: Awaited<ReturnType<typeof publicProducts>>["items"] = [];
  let brandProducts: { brand: string | null; name: string; slug: string; srp: string | null; image: { url: string; alt: string; width: number; height: number; baseKey: string; widths: number[] } | null }[] = [];
  let categoryProducts: { categorySlug: string; image: { url: string; alt: string; width: number; height: number; baseKey: string; widths: number[] } | null }[] = [];
  let biz = null as Awaited<ReturnType<typeof getSetting<"business">>> | null;
  try {
    [cats, biz] = await Promise.all([
      db.category.findMany({ select: { slug: true, name: true }, orderBy: { sortOrder: "asc" }, take: 8 }),
      getSetting(db, "business"),
    ]);
    [products, brandProducts, categoryProducts] = await Promise.all([
      publicProducts(listQuery.parse({ pageSize: 8, sort: "newest" })).then((r) => r.items),
      db.product.findMany({ where: { status: "PUBLISHED" }, select: { brand: true, name: true, slug: true, srp: true, images: { orderBy: { sortOrder: "asc" }, take: 1, select: { url: true, alt: true, width: true, height: true, baseKey: true, widths: true } } }, orderBy: { createdAt: "desc" } }).then((rows) => rows.map((r) => ({ brand: r.brand, name: r.name, slug: r.slug, srp: r.srp?.toString() ?? null, image: r.images[0] ?? null }))),
      db.product.findMany({ where: { status: "PUBLISHED", category: { slug: { in: ["sneakers", "casual", "formal", "sports"] } } }, select: { category: { select: { slug: true } }, images: { orderBy: { sortOrder: "asc" }, take: 1, select: { url: true, alt: true, width: true, height: true, baseKey: true, widths: true } } }, orderBy: { createdAt: "desc" }, take: 100 }).then((rows) => rows.map((r) => ({ categorySlug: r.category.slug, image: r.images[0] ?? null }))),
    ]);
  } catch { /* Keep shopping discovery usable when catalogue services are unavailable. */ }

  const publishedMarketplaceCards = brandProducts.map((item) => ({
    key: "product-" + item.slug,
    brand: item.brand || "VAYRO",
    title: item.name,
    href: "/products/" + item.slug,
    price: item.srp,
    image: item.image,
    photo: null as string | null,
    photoAlt: "",
    photoSource: "",
    status: "PUBLISHED PRODUCT",
  }));
  const combinedMarketplaceCards = publishedMarketplaceCards;

  const categoryNames = cats.length ? cats : [
    { slug: "sneakers", name: "Sneakers" }, { slug: "sports", name: "Sports shoes" },
    { slug: "formal", name: "Formal" }, { slug: "casual", name: "Casual" },
  ];

  return (
    <main className="vayro-shop">
      <div className="shop-promo vayro-promo-brand"><span className="vayro-promo-wordmark">VAYRO</span><span>FOOTWEAR, SELECTED WITH PURPOSE.</span><Link href="/become-a-distributor">Partner with VAYRO ↗</Link></div>
      <nav className="shop-categories" aria-label="Shop categories">
        {quickLinks.map(([label, href]) => <Link key={label} href={href}>{label}</Link>)}
      </nav>

      <section className="shop-hero shop-hero-tiles-only" aria-label="VAYRO footwear discovery">
        <div className="shop-hero-copy">
          <span className="shop-kicker">THE VAYRO FOOTWEAR MARKETPLACE</span>
          <h1>Find your <em>next pair.</em></h1>
          <p>Explore footwear brands, discover approved seller listings, or bring your own collection to a marketplace built for retail and wholesale.</p>
          <div className="shop-hero-actions">
            <Link className="shop-primary" href="/products">Shop all footwear <span>↗</span></Link>
            <Link className="shop-secondary" href="/become-a-distributor">Sell on VAYRO</Link>
          </div>
          <small className="shop-hero-note">Featured brand imagery is for discovery. Live prices and availability appear only on approved product listings.</small>
        </div>
        <StorefrontJourney items={publishedMarketplaceCards.map((item) => ({
          brand: item.brand,
          title: item.title,
          href: item.href,
          price: item.price,
          image: item.image,
        }))} />
      </section>

      <section className="shop-brand-section vayro-marketplace-section" aria-label="Unified footwear marketplace">
        <div className="shop-brand-heading vayro-marketplace-heading">
          <div><span className="vayro-brand-wall-mark">VAYRO</span><h2>All footwear.<br/><em>All brands. One marketplace.</em></h2></div>
          <p>Every published shoe appears with its company name, product image and verified seller price.</p>
        </div>
        <div className="vayro-marketplace-toolbar">
          <strong>{combinedMarketplaceCards.length.toLocaleString("en-IN")} products</strong>
          <Link href="/products">Browse complete catalogue ↗</Link>
        </div>
        {combinedMarketplaceCards.length ? (
          <div className="vayro-marketplace-grid">
            {combinedMarketplaceCards.map((item) => (
              <article className="vayro-marketplace-card" key={item.key}>
                <Link href={item.href} className="vayro-marketplace-image" aria-label={"View " + item.title + " by " + item.brand}>
                  {item.image ? <ProductPicture img={item.image} sizes="(min-width: 1200px) 18vw, (min-width: 700px) 25vw, 46vw"/> : <ShoePlaceholder label={item.title + " product image unavailable"}/>}
                  
                </Link>
                <div className="vayro-marketplace-card-copy">
                  <span className="vayro-marketplace-brand">{item.brand}</span>
                  <h3><Link href={item.href}>{item.title}</Link></h3>
                  <strong className="vayro-marketplace-price">{item.price ? money(item.price) : "Price not listed on VAYRO"}</strong>
                  <small>{item.price ? "Published seller price" : "Price on request"}</small>
                  <Link className="vayro-marketplace-view" href={item.href}>View product ↗</Link>
                </div>
              </article>
            ))}
          </div>
        ) : <div className="shop-empty"><p>No approved seller products are available yet.</p><span>Brand discovery is available above. Product prices and stock will appear here after sellers submit listings and VAYRO approves them.</span><Link href="/become-a-distributor">Apply to sell on VAYRO ↗</Link></div>}
        <div className="shop-brand-discovery shop-brand-invitation"><strong>Are you a footwear brand or seller?</strong><span>Apply to join VAYRO and list your products in this marketplace.</span><Link href="/become-a-distributor">Sell on VAYRO ↗</Link></div>
      </section>

      <section className="shop-benefits" aria-label="Marketplace benefits">
        <div><b>01</b><span><strong>More to discover</strong><small>Styles across categories</small></span></div>
        <div><b>02</b><span><strong>Trusted marketplace</strong><small>Seller approval by R-Alpha</small></span></div>
        <div><b>03</b><span><strong>Retail & wholesale</strong><small>Shop single pairs or source in bulk</small></span></div>
        <div><b>04</b><span><strong>Seller support</strong><small>One place to grow your business</small></span></div>
      </section>

      <section className="shop-section">
        <div className="shop-section-heading"><div><span className="shop-kicker">BROWSE THE EDIT</span><h2>Shop by <em>category</em></h2></div><Link href="/products">Browse all footwear ↗</Link></div>
        <div className="shop-category-grid">
          {categoryNames.slice(0, 8).map((cat, i) => { const categoryImage = categoryProducts.find((item) => item.categorySlug === cat.slug)?.image; return <Link href={"/categories/" + cat.slug} className={"shop-category-tile tile-" + (i % 4)} key={cat.slug}><span className="tile-number">0{i + 1}</span><div className="shop-category-image">{categoryImage ? <ProductPicture img={categoryImage} sizes="(min-width: 900px) 22vw, (min-width: 600px) 40vw, 80vw"/> : <ShoePlaceholder label={cat.name + " footwear illustration"}/>}</div><strong>{cat.name}</strong><span className="tile-arrow">↗</span></Link>; })}
        </div>
      </section>

      <section className="shop-section shop-brand-directory" aria-label="Footwear brand discovery">
        <div className="shop-section-heading">
          <div>
            <span className="shop-kicker">BRAND DISCOVERY</span>
            <h2>Explore footwear <em>brands</em></h2>
            <p>Discover 43 footwear labels. Brand photos are for discovery; listings, prices and stock are shown only after seller approval.</p>
          </div>
          <span className="catalogue-count">43 brands</span>
        </div>
        <BrandCarousel label="43 footwear brands">
          {officialBrandSlides.map((brand) => (
            <article className="shop-brand-tile" key={brand.brand}>
              <a href={officialBrandProductPages[brand.brand] ?? officialBrandStores[brand.brand] ?? "https://www.google.com/search?q=" + encodeURIComponent(brand.brand + " official store")} target="_blank" rel="noopener noreferrer" className="shop-brand-photo" aria-label={"Open " + brand.brand + " official store"}>
                <BrandProductImage src={brand.image} alt={brand.brand + " " + brand.title + " shoe product photograph"} />
                <span className="shop-brand-photo-source">BRAND DISCOVERY</span>
              </a>
              <div className="shop-brand-meta">
                <span className="shop-brand-logo" aria-hidden="true">{brand.brand.replace(/[^A-Za-z]/g, "").slice(0, 2).toUpperCase()}</span>
                <strong className="shop-brand-name">{brand.brand}</strong>
                <span className="shop-brand-arrow" aria-hidden="true">↗</span>
              </div>
            </article>
          ))}
        </BrandCarousel>
      </section>

      <section className="shop-wholesale">
        <div><span className="shop-kicker">FOR RETAILERS & BUSINESSES</span><h2>Buying for your<br/><em>business?</em></h2><p>Discover wholesale footwear, connect with the marketplace and apply to sell your own brand on VAYRO.</p><Link className="shop-primary" href="/become-a-distributor">Explore wholesale & selling <span>→</span></Link></div>
        <div className="wholesale-stamp"><span>V</span><small>VAYRO BUSINESS</small></div>
      </section>

      <section className="shop-bottom-links"><div><span className="shop-kicker">YOUR VAYRO ACCOUNT</span><h2>Shopping, made <em>simple.</em></h2></div><Link href="/login">Sign in / Create account ↗</Link><Link href="/contact">Help & customer support ↗</Link><Link href="/finder">Shoe finder ↗</Link></section>
      {biz?.legalName && biz.address && <JsonLd data={organizationLd(biz)} />}
    </main>
  );
}