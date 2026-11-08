"use client";
import { useEffect } from "react";
import { track } from "@/lib/analytics";
/** `purchase` fires only for an order the server reports as PAID, once per browser session per order. No personal data is sent. */
export default function PurchaseTrack({ orderNumber, value }: { orderNumber: string; value: number }) {
  useEffect(() => { const k = `purchase:${orderNumber}`; try { if (sessionStorage.getItem(k)) return; sessionStorage.setItem(k, "1"); } catch { return; } track("purchase", { transaction_id: orderNumber, value, currency: "INR" }); }, [orderNumber, value]);
  return null;
}
