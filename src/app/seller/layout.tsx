import Link from "next/link";
import type { ReactNode } from "react";
import { redirect } from "next/navigation";
import SignOut from "@/components/SignOut";
import { requireUser } from "@/lib/auth/guard";
import { isStaff } from "@/lib/rbac";
import { db } from "@/lib/db";
export const dynamic = "force-dynamic";
export const metadata = { title: "Seller workspace", robots: { index: false, follow: false } };
export default async function SellerLayout({children}:{children:ReactNode}) {
 const user=await requireUser("/seller");
 if(isStaff(user.role)) redirect("/admin");
 const seller=await db.seller.findUnique({where:{ownerUserId:user.id},select:{status:true,displayName:true}});
 const nav=seller ? [["Overview","/seller"],["Products","/seller/products"],["Submit a product","/seller/products/new"],["Application status","/seller/apply"]] : [["Apply to sell","/seller/apply"],["Customer account","/dashboard"]];
 return <div className="shell vayro-seller-shell"><aside className="side vayro-seller-side" aria-label="Seller workspace"><div className="vayro-seller-side-brand"><span className="shop-kicker">VAYRO BUSINESS</span><strong>{seller?.displayName ?? "Seller onboarding"}</strong><small>{seller?.status.replaceAll("_"," ") ?? "Not registered"}</small></div>{nav.map(([label,href])=><Link key={href} href={href}>{label}</Link>)}<Link href="/dashboard">Customer account</Link><Link href="/contact?type=General+Business+Enquiry&subject=Seller+support">Seller support</Link><SignOut/></aside><main className="vayro-seller-content">{children}</main></div>;
}
