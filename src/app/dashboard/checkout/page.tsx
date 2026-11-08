import { requireBuyer, requirePerm } from "@/lib/auth/guard";
import Checkout from "@/components/Checkout";
import { getSetting } from "@/lib/services/common";
import { razorpayConfig } from "@/lib/services/payments";
import { db } from "@/lib/db";
export default async function Page({ searchParams }: { searchParams: Promise<{ quotation?: string }> }) {
  const { quotation } = await searchParams;
  const u = quotation ? await requirePerm("quote:request", "/dashboard/checkout") : await requireBuyer("/dashboard/checkout");
  const pay = await getSetting(db, "payments"), rz = razorpayConfig(); const methods: { value: string; label: string }[] = [];
  if (pay.razorpay && rz) methods.push({ value: "RAZORPAY", label: `Pay online (UPI, cards, netbanking)${rz.mode === "TEST" ? " — TEST MODE, no real money" : ""}` });
  if (pay.bankTransfer) methods.push({ value: "BANK_TRANSFER", label: "Bank transfer (pay after we confirm the order)" });
  if (pay.cod) methods.push({ value: "COD", label: "Cash on delivery" });
  if (pay.creditTerms && u.distributor?.creditEnabled) methods.push({ value: "CREDIT_TERMS", label: "Approved credit terms" });
  return (<><h1>{quotation ? "Order from your quotation" : "Checkout"}</h1>{methods.length ? <Checkout quotationId={quotation} methods={methods} gstin={u.distributor?.gstin ?? ""} /> : <p className="err">No payment method is enabled yet. Please contact sales.</p>}</>);
}
