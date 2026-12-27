import { requirePerm } from "@/lib/auth/guard";
import { cartView } from "@/lib/services/cart";
import Cart from "@/components/Cart";
export const dynamic = "force-dynamic";
export const metadata = { title: "Shopping cart", robots: { index: false, follow: false } };
export default async function Page() {
 const user=await requirePerm("order:place","/dashboard/cart");
 const cart=await cartView(user);
 return <><h1>Your cart</h1><p className="lead">Review your selected footwear before checkout.</p><Cart initial={cart}/></>;
}
