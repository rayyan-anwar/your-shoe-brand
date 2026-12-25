import Link from "next/link";
import { db } from "@/lib/db";
import { organizationLd, pageMeta } from "@/lib/seo";
import { getSetting } from "@/lib/services/common";
import { listQuery, publicProducts } from "@/lib/services/catalogue";
import ProductPicture from "@/components/ProductPicture";
import JsonLd from "@/components/JsonLd";
import { stagger } from "@/components/motion/stagger";

export const revalidate = 900;
export const metadata = pageMeta({ title: "VAYRO | Footwear, Chosen Well", absoluteTitle: true, description: "Discover considered footwear collections and wholesale sourcing through VAYRO, a footwear marketplace by R-Alpha.", path: "/" });

export default async function Home() {
  let cats: { slug: string; name: string }[] = [];
  let products: Awaited<ReturnType<typeof publicProducts>>["items"] = [];
  let biz = null as Awaited<ReturnType<typeof getSetting<"business">>> | null;
  try {
    [cats, biz] = await Promise.all([
      db.category.findMany({ select: { slug: true, name: true }, orderBy: { sortOrder: "asc" }, take: 8 }),
      getSetting(db, "business"),
    ]);
    products = (await publicProducts(listQuery.parse({ pageSize: 4, sort: "newest" }))).items;
  } catch { /* Keep the editorial storefront available if catalogue data is unavailable. */ }
  const images = products.flatMap((item) => item.image ? [item.image] : []);
  return (
    <main className="vayro-home">
      <section className="v-hero" aria-labelledby="hero-h">
        <div className="v-hero-copy">
          <p className="v-eyebrow rise" style={stagger(0)}><span className="v-eyebrow-line" /> FOOTWEAR, CHOSEN WELL</p>
          <h1 id="hero-h" className="rise" style={stagger(1)}>Find your<br /><em>next favourite.</em></h1>
          <p className="v-hero-lead rise" style={stagger(2)}>A more considered way to discover footwear. Explore standout styles, source for your business, and find the pair that moves you forward.</p>
          <div className="v-hero-actions rise" style={stagger(3)}><Link className="v-button" href="/products">Explore collection <span>↗</span></Link><Link className="v-text-link" href="/become-a-distributor">Source for your business <span>→</span></Link></div>
          <div className="v-hero-footnote rise" style={stagger(4)}><span>01 / DISCOVER</span><span>CURATED FOR EVERY STEP</span></div>
        </div>
        <div className="v-hero-art rise" style={stagger(2)} aria-label="Featured footwear collection">
          <div className="v-art-orbit v-orbit-one" /><div className="v-art-orbit v-orbit-two" />
          {images[0] ? <div className="v-art-main"><ProductPicture img={images[0]} sizes="(min-width: 900px) 42vw, 90vw" priority /><span className="v-art-index">V / 001</span></div> : <div className="v-art-main v-art-placeholder"><div className="v-shoe-silhouette">V</div><span className="v-art-index">V / 001</span></div>}
          {images[1] && <div className="v-art-small v-art-small-one"><ProductPicture img={images[1]} sizes="180px" /><span>FORM / FUNCTION</span></div>}
          {images[2] && <div className="v-art-small v-art-small-two"><ProductPicture img={images[2]} sizes="180px" /><span>BUILT TO MOVE</span></div>}
          <div className="v-art-stamp"><span>VAYRO</span><small>MOVE WITH INTENT</small></div><span className="v-art-vertical">R-ALPHA PRESENTS / FOOTWEAR</span>
        </div>
        <div className="v-scroll-cue"><span /> SCROLL TO EXPLORE</div>
      </section>
      <section className="v-marquee" aria-label="VAYRO values"><div className="v-marquee-track"><span>MOVE WITH INTENT</span><i>✳</i><span>FIND YOUR FORM</span><i>✳</i><span>BUILT FOR EVERY DAY</span><i>✳</i><span>MOVE WITH INTENT</span><i>✳</i><span>FIND YOUR FORM</span></div></section>
      <section className="v-intro section" aria-labelledby="intro-h"><div className="v-section-kicker"><span>01</span><span>THE VAYRO APPROACH</span></div><div className="v-intro-grid"><h2 id="intro-h">Good footwear<br />changes the <em>way forward.</em></h2><div><p>From everyday essentials to statement-making styles, VAYRO brings discovery and sourcing into one clear experience.</p><Link className="v-under-link" href="/finder">Find the right fit <span>↗</span></Link></div></div></section>
      {products.length > 0 && <section className="v-collection section" aria-labelledby="collection-h"><div className="v-section-head"><div><div className="v-section-kicker"><span>02</span><span>THE COLLECTION</span></div><h2 id="collection-h">In the <em>spotlight.</em></h2></div><Link className="v-under-link" href="/products">View all styles <span>↗</span></Link></div>
        <div className="v-product-grid">{products.map((item, n) => <article className="v-product-card" key={item.id} data-reveal="" style={stagger(n % 4)}><Link href={"/products/" + item.slug} className="v-product-image" aria-label={"View " + item.name}>{item.image ? <ProductPicture img={item.image} sizes="(min-width: 900px) 25vw, 50vw" /> : <span className="v-product-no-image">V</span>}<span className="v-product-number">0{n + 1}</span><span className="v-product-arrow">↗</span></Link><div className="v-product-meta"><span>{item.category.name}</span><span>{item.inStock ? "AVAILABLE" : "ENQUIRE"}</span></div><h3><Link href={"/products/" + item.slug}>{item.name}</Link></h3><p>{item.brand || "VAYRO COLLECTION"} · MOQ {item.moq} PAIRS</p></article>)}</div>
      </section>}
      <section className="v-pathways section" aria-label="Explore VAYRO"><Link href="/products" className="v-pathway v-pathway-dark"><span className="v-pathway-no">01 / DISCOVER</span><span className="v-pathway-symbol">↗</span><h2>Explore<br /><em>the collection.</em></h2><span className="v-pathway-cta">BROWSE FOOTWEAR <b>↗</b></span></Link><Link href="/become-a-distributor" className="v-pathway v-pathway-gold"><span className="v-pathway-no">02 / PARTNER</span><span className="v-pathway-symbol">↗</span><h2>Build your<br /><em>business.</em></h2><span className="v-pathway-cta">BECOME A DISTRIBUTOR <b>↗</b></span></Link></section>
      {cats.length > 0 && <section className="v-categories section" aria-labelledby="cat-h"><div className="v-section-kicker"><span>03</span><span>EXPLORE BY CATEGORY</span></div><div className="v-category-list"><h2 id="cat-h">Find your <em>kind.</em></h2><div>{cats.map((c, n) => <Link key={c.slug} href={"/categories/" + c.slug}><span>0{n + 1}</span>{c.name}<b>↗</b></Link>)}</div></div></section>}
      <section className="v-last-call section" data-reveal=""><span className="v-last-orbit" /><p className="v-eyebrow">THE NEXT STEP STARTS HERE</p><h2>Make every step<br /><em>count.</em></h2><div className="v-hero-actions"><Link className="v-button" href="/products">Discover VAYRO <span>↗</span></Link><Link className="v-text-link" href="/contact">Talk to our team <span>→</span></Link></div><small>VAYRO / A FOOTWEAR MARKETPLACE BY R-ALPHA</small></section>
      {biz?.legalName && biz.address && <JsonLd data={organizationLd(biz)} />}
    </main>
  );
}