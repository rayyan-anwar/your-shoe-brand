"use client";

import { useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import Link from "next/link";
import ProductPicture, { type Pic } from "@/components/ProductPicture";
import ShoePlaceholder from "@/components/ShoePlaceholder";

type Shoe = {
  brand: string;
  title: string;
  href: string;
  price: string | null;
  image: Pic | null;
};

type Props = { items: Shoe[] };

function BrandWordmark({ children, className = "" }: { children: ReactNode; className?: string }) {
  return <span className={`vayro-brand-wordmark ${className}`}>{children}</span>;
}

// Official product photography already curated in the VAYRO homepage.
// These are discovery slides, not fabricated marketplace inventory or prices.
const officialBrandSlides = [
  { brand:"Skechers", title:"GO RUN 400", image:"https://images.skechers.com/image%3Bwidth%3D1120%2Cformat%3Dauto/54351ID_BLU_HERO_LG?width=800" },
  { brand:"PUMA", title:"Suede Classic", image:"https://images.puma.com/image/upload/f_auto%2Cq_auto%2Cb_rgb%3Afafafa%2Cw_600%2Ch_600/global/399781/15/sv01/fnd/IND/fmt/png/Suede-Classic-Sneakers" },
  { brand:"adidas", title:"Samba OG", image:"https://assets.adidas.com/images/w_500%2Cf_auto%2Cq_auto/4c70105150234ac4b948a8bf01187e0c_9366/Samba_OG_Shoes_Black_B75807_01_standard.jpg" },
  { brand:"Converse", title:"Chuck Taylor All Star", image:"https://converse.in/cdn/shop/files/m9160c_a_107x1-web_7a2ad499-86c8-475f-9795-210bfd542e40.jpg?v=1785503368&width=3840" },
  { brand:"Walkaroo", title:"WGR53512 Olive", image:"https://www.walkaroo.in/cdn/shop/files/WGR53512-OLIVE-GENTS.jpg?v=1787896021&width=1600" },
  { brand:"Woodland", title:"Woodsport Casual", image:"https://assets.woodland.social/product/images/FGC0510T7762A/BEIGE/FGC0510T7762A_003_0.webp" },
  { brand:"Metro Shoes", title:"Men's Casual Sneakers", image:"https://www.metroshoes.com/cdn/shop/files/71-457-20-3.jpg?v=1793348729&width=800" },
  { brand:"Red Tape", title:"Men's Casual Sneaker", image:"https://redtape.com/cdn/shop/files/RSL1330_1_8668051c-f6c5-4f37-94bc-46cd62efdfae.jpg?v=1760004106&width=1200" },
  { brand:"New Balance", title:"574 Series", image:"https://nb.scene7.com/is/image/NB/w574ph_nb_02_i?%24pdpflexf2%24=&hei=800&wid=800" },
  { brand:"Paragon", title:"Solea Sandals", image:"https://paragonfootwear.com/cdn/shop/files/SOLEA-700042-BLACK_9f31b26c-d272-48c0-8d6e-66f6d2f6fa69.jpg?v=1776242556&width=1000" },
  { brand:"Bacca Bucci", title:"Essential Sports Shoes", image:"https://baccabucci.com/cdn/shop/files/IMG_6177copy-min_0716af1a-49b7-4a5c-8747-f2aa4e94ae3e.jpg?v=1775729019&width=1200" },
  { brand:"Clarks", title:"Wallabee", image:"https://cdn.media.amplience.net/i/clarks/26155522_GW_1?fmt=auto&img404=imageNotFound&qlt=75&w=1200" },
  { brand:"Nike", title:"Air Force 1 '07", image:"https://static.nike.com/a/images/t_PDP_1728_v1/f_auto%2Cq_auto%3Aeco%2Cu_9ddf04c7-2a9a-4d76-add1-d15af8f0263d%2Cc_scale%2Cfl_relative%2Cw_1.0%2Ch_1.0%2Cfl_layer_apply/8861a585-43b0-491a-9229-14f9d1ebfb35/AIR%2BFORCE%2B1%2B%2707.png" },
  { brand:"Jordan", title:"Air Jordan 1 Low", image:"https://static.nike.com/a/images/t_PDP_1728_v1/f_auto%2Cq_auto%3Aeco%2Cu_126ab356-44d8-4a06-89b4-fcdcc8df0245%2Cc_scale%2Cfl_relative%2Cw_1.0%2Ch_1.0%2Cfl_layer_apply/f646c32b-b292-4bad-ab5a-0ed31acffb39/AIR%2BJORDAN%2B1%2BLOW%2BGCEL.png" },
  { brand:"Vans", title:"Old Skool", image:"https://assets.vans.com/images/t_img/c_fill%2Cg_center%2Cf_auto%2Ch_573%2Ce_unsharp_mask%3A100%2Cw_458/dpr_2.0/v1797379697/VN000Z4FBKA-HERO/Old-Skool-Shoe-VANS-Black-Black-HERO.jpg" },
  { brand:"Birkenstock", title:"Arizona Sandals", image:"https://www.birkenstock.com/dw/image/v2/BLZD_PRD/on/demandware.static/-/Sites-master-catalog-amer/default/dw7c22fcee/51791/51791.jpg?q=85&sh=1200&sm=fit&sw=1200" },
  { brand:"Salomon", title:"XT-6", image:"https://cdn.dam.salomon.com/b0fff940-2909-4454-a498-b2f401614dd6/L41086600/PNG-2000px-max-72dpi.png?auto=avif&bg-color=f5f5f5&canvas=116p%2C144p&fit=cover&format=pjpg&optimize=medium&width=1200" },
  { brand:"Dr. Martens", title:"1460 Smooth Leather Boot", image:"https://cdn.media.amplience.net/i/drmartens/NX_11822006.80?fmt=auto&qlt=80&sm=center&upscale=false&w=1200" },
  { brand:"Timberland", title:"Premium 6-Inch Boot", image:"https://assets.timberland.com/images/t_img/f_auto%2Ch_650%2Ce_sharpen%3A60%2Cw_650/dpr_2.0/v1762980714/TB0A6FD6EPV-HERO/Mens-Timberland-Premium-6Inch-Boot-TBL-HERO.png" },
  { brand:"HOKA", title:"Clifton 11", image:"https://in.hoka.com/cdn/shop/files/1176573-WWH_1.png?v=1783670763&width=1200" },
  { brand:"ASICS", title:"GEL-KAYANO 31", image:"https://www.asics.co.in/media/catalog/product/1/0/1011b867_800_sl_lt_glb.jpg?optimize=high&bg-color=255,255,255&fit=bounds&height=&width=" },
  { brand:"Liberty", title:"Force 10 Sports Shoe", image:"https://www.libertyshoesonline.com/cdn/shop/files/5824015100_1.jpg?v=1721759627&width=1090" },
  { brand:"Khadim's", title:"Men's Formal Loafer", image:"https://www.khadims.com/cdn/shop/files/50201833660_1_e891bfc8-d010-4a0f-a08e-85696577b076.jpg?v=1744825453&width=1200" },
  { brand:"Aqualite", title:"AG-02 School Shoe", image:"https://www.aqualiteindia.com/wp-content/uploads/2024/07/AG-02-WHWH-600x600.jpg" },
  { brand:"Comet", title:"X Lows Nightcrawler", image:"https://www.wearcomet.com/cdn/shop/files/1_2_feed0adc-e21e-4676-8425-110896d435c9.jpg?v=1797233584&width=800" },
  { brand:"Mochi", title:"Men's Formal Oxford", image:"https://www.mochishoes.com/cdn/shop/files/19-2978O23_547ce5bc-160a-4559-ae10-3c14171828d2.jpg?v=1793706812&width=1200" },
  { brand:"Relaxo", title:"PUG 42 Slippers", image:"https://relaxofootwear.com/cdn/shop/files/PUGN42G-BKTN-1.jpg?v=1744184758&width=800" },
  { brand:"Plaeto", title:"Classic Trainer", image:"https://plaeto.in/cdn/shop/files/1_8f1ee5fa-0963-4e58-bc8e-b2c478e09e62.jpg?v=1754980133&width=1200" },
  { brand:"Yoho", title:"Blinc Hunks Sneaker", image:"https://yoholife.in/cdn/shop/files/Moodshot_e189a01c-9de2-4384-b656-1983ebb688d7.webp?v=1784018126&width=1200" },
  { brand:"VKC Pride", title:"GP4719 Sandal", image:"https://vkcparivar.com/uploads/catlog/product/VKC%20Pride-GP4719-Blue-Gents_1.jpg" },
  { brand:"Fila", title:"TERATECH 600", image:"https://fila.co.in/cdn/shop/files/11011174_1.jpg?v=1738149601&width=1080" },
  { brand:"Crocs", title:"Classic Clog", image:"https://www.crocs.in/media/catalog/product/1/0/10001-410.png" },
  { brand:"Sparx", title:"SM 1086 Sneaker", image:"https://relaxofootwear.com/cdn/shop/files/SN1086G-PWNG-9.jpg?v=1762923832&width=823" },
  { brand:"Flite", title:"PUG-199 Slipper", image:"https://relaxofootwear.com/cdn/shop/files/PUG199G-TNTN-9.jpg?v=1781612574&width=533" },
  { brand:"Bahamas", title:"BHG 246 Flip-Flop", image:"https://relaxofootwear.com/cdn/shop/files/BHG-246OLSA_1.jpg?v=1730872516&width=1500" },
  { brand:"Neeman's", title:"Crossfade Brogues", image:"https://neemans.com/cdn/shop/files/crossfade_black_01.png?crop=center&height=800&v=1797589619&width=800" },
  { brand:"Reebok", title:"Club C 85", image:"https://www.reebok.eu/cdn/shop/files/JPG-100009940_SLC_eCom.jpg?v=1758529496&width=600" },
  { brand:"Under Armour", title:"Charged Assert 10", image:"https://underarmourcol.vtexassets.com/arquivos/ids/547835/3026175_004_N11_1.png?v=638277517924930000" },
  { brand:"Mizuno", title:"Wave Rider", image:"https://jpn.mizuno.com/static/mallDefault/images/goods/zoom1000/SH_J1GD220371_02_XL.jpg" },
  { brand:"Campus", title:"Camp-Clint Sneaker", image:"https://www.campusshoes.com/cdn/shop/files/CAMP_CLINT_WHT_GRNG8_3_3ff3eec1-906a-4782-958d-c46740344191.jpg?v=1757479645" },
  { brand:"Action", title:"Nitro 802", image:"https://cdn.shopify.com/s/files/1/0804/6519/9392/files/NITRO-802-BLACK-GREY_3.jpg?v=1707460272" },
  { brand:"Lakhani", title:"Sports 1420", image:"https://www.lakhanifootwear.com/media/catalog/product/cache/1/image/9df78eab33525d08d6e5fb8d27136e95/l/s/ls-1420_b2_copy_4.jpg" },
  { brand:"Solethreads", title:"Ohana Slides", image:"https://images-static.nykaa.com/media/catalog/product/3/5/35ba7f6NK_SOLET00001943_1.jpg" },
];

export default function StorefrontJourney({ items }: Props) {
  const [start, setStart] = useState(0);
  const [isPaused, setIsPaused] = useState(false);
  const boardRef = useRef<HTMLDivElement>(null);
  const slides = useMemo(() => {
    const live = items.map((item) => ({ ...item, photo: null as string | null }));
    const liveBrands = new Set(live.map((item) => item.brand.trim().toLowerCase()));
    const discovery = officialBrandSlides
      .filter((item) => !liveBrands.has(item.brand.toLowerCase()))
      .map((item) => ({ brand:item.brand, title:item.title, href:"/products?brand=" + encodeURIComponent(item.brand), price:null, image:null, photo:item.image }));
    return [...live, ...discovery];
  }, [items]);

  useEffect(() => {
    const resumeOnActivity = (event?: Event) => {
      if (event?.type === "pointerdown" && boardRef.current?.contains(event.target as Node)) return;
      setIsPaused(false);
    };
    const onOutsideTouch = (event: PointerEvent) => resumeOnActivity(event);
    window.addEventListener("pointerdown", onOutsideTouch, true);
    window.addEventListener("scroll", resumeOnActivity, { passive: true });
    return () => {
      window.removeEventListener("pointerdown", onOutsideTouch, true);
      window.removeEventListener("scroll", resumeOnActivity);
    };
  }, []);

  useEffect(() => {
    setStart(0);
    setIsPaused(false);
  }, [slides.length]);

  useEffect(() => {
    if (slides.length <= 4 || isPaused) return;
    const timer = window.setInterval(() => setStart((current) => (current + 4) % slides.length), 10_000);
    return () => window.clearInterval(timer);
  }, [slides.length, isPaused]);

  const visible = Array.from({ length: Math.min(4, slides.length) }, (_, slot) =>
    slides.length ? slides[(start + slot) % slides.length] : null
  );
  const tileClasses = ["vayro-tile-feature", "vayro-tile-sneakers", "vayro-tile-market", "vayro-tile-business"];
  return (
    <div ref={boardRef} onPointerDown={() => setIsPaused(true)} className="shop-hero-visual vayro-tile-board" aria-label={isPaused ? "Footwear brand and product slides paused" : "All footwear brands, rotating every ten seconds"} data-rotation-paused={isPaused}>
      {visible.map((item, slot) => item ? (
        <Link href={item.href} className={`vayro-tile ${tileClasses[slot]}`} key={item.href + "-" + slot} aria-label={`View ${item.title} by ${item.brand}`} onClick={() => setIsPaused(true)}>
          <div className={slot === 0 ? "vayro-tile-feature-image" : "vayro-tile-photo"}>
            {item.image ? <ProductPicture img={item.image} sizes="(min-width: 900px) 45vw, 90vw" priority={slot === 0} /> :
              item.photo ? <img src={item.photo} alt={item.brand + " " + item.title + " official product photo"} loading={slot === 0 ? "eager" : "lazy"} /> :
              <ShoePlaceholder label={item.title + " product image"} />}
          </div>
          <div className={`vayro-tile-brand-lockup ${slot === 0 ? "vayro-lockup-vayro" : ""}`}>
            {slot === 0 && <span className="vayro-mark" aria-hidden="true">⌁</span>}
            <BrandWordmark>{item.brand || "VAYRO"}</BrandWordmark>
          </div>
          <div className={slot === 0 ? "vayro-tile-feature-caption" : "vayro-tile-card-copy"}>
            <strong>{item.title}</strong>
            <small>{item.price ? new Intl.NumberFormat("en-IN", { style:"currency", currency:"INR", maximumFractionDigits:0 }).format(Number(item.price)) : item.photo ? "Explore official collection" : "View product"} <b>↗</b></small>
          </div>
        </Link>
      ) : null)}
      {slides.length > 4 && <span className="vayro-tile-rotation-status" aria-live="polite">{isPaused ? "Paused on selected deck" : "Auto-changing every 10 seconds"} · {Math.min(start + 4, slides.length)} / {slides.length}</span>}
    </div>
  );
}
