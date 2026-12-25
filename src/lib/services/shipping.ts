import { db } from "../db";
import { HttpError } from "../http";
import { requireBusiness } from "./settings";

type Address = Record<string, unknown>;
type Package = { weight: number; length: number; breadth: number; height: number };
type SrResponse = Record<string, any>;
const base = "https://apiv2.shiprocket.in/v1/external";
const str = (v: unknown) => typeof v === "string" ? v.trim() : "";
const num = (v: unknown) => Number(v ?? 0);
const jsonAddress = (v: unknown): Address => v && typeof v === "object" && !Array.isArray(v) ? v as Address : {};
const credentials = () => {
  const email = process.env.SHIPROCKET_EMAIL, password = process.env.SHIPROCKET_PASSWORD;
  if (!email || !password) throw new HttpError(503, "Shiprocket API credentials are not configured.", "SHIPPING_NOT_CONFIGURED");
  return { email, password };
};
async function request(path: string, token: string, body?: unknown) {
  const res = await fetch(base + path, {
    method: body === undefined ? "GET" : "POST",
    headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
    ...(body === undefined ? {} : { body: JSON.stringify(body) }),
    cache: "no-store",
  });
  const data = await res.json().catch(() => ({})) as SrResponse;
  if (!res.ok) {
    const message = str(data.message) || str(data.errors?.[0]?.message) || "Shiprocket rejected the request.";
    throw new HttpError(502, message.slice(0, 240), "COURIER_PROVIDER_ERROR");
  }
  return data;
}
async function token() {
  const { email, password } = credentials();
  const res = await fetch(base + "/auth/login", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ email, password }), cache: "no-store" });
  const data = await res.json().catch(() => ({})) as SrResponse;
  if (!res.ok || !str(data.token)) throw new HttpError(502, "Could not authenticate with Shiprocket. Check the API user credentials.", "COURIER_AUTH_FAILED");
  return str(data.token);
}
async function pickupFor(groupKey: string) {
  if (groupKey === "VAYRO") {
    const required = ["SHIPROCKET_PICKUP_LOCATION", "VAYRO_PICKUP_NAME", "VAYRO_PICKUP_ADDRESS", "VAYRO_PICKUP_CITY", "VAYRO_PICKUP_STATE", "VAYRO_PICKUP_PIN", "VAYRO_PICKUP_PHONE", "VAYRO_PICKUP_EMAIL"] as const;
    const missing = required.filter(k => !process.env[k]);
    if (missing.length) throw new HttpError(503, "VAYRO pickup address is incomplete in server configuration.", "PICKUP_NOT_CONFIGURED");
    return {
      pickupLocation: process.env.SHIPROCKET_PICKUP_LOCATION!,
      name: process.env.VAYRO_PICKUP_NAME!, address: process.env.VAYRO_PICKUP_ADDRESS!,
      city: process.env.VAYRO_PICKUP_CITY!, state: process.env.VAYRO_PICKUP_STATE!,
      pin: process.env.VAYRO_PICKUP_PIN!, phone: process.env.VAYRO_PICKUP_PHONE!,
      email: process.env.VAYRO_PICKUP_EMAIL!,
    };
  }
  const seller = await db.seller.findUnique({ where: { id: groupKey } });
  if (!seller || seller.status !== "APPROVED") throw new HttpError(409, "This seller is not approved for dispatch.", "SELLER_NOT_APPROVED");
  const a = jsonAddress(seller.address);
  const fields = { pickupLocation: str(a.pickupLocationName), name: str(a.name) || seller.displayName, address: str(a.line1), city: str(a.city), state: str(a.state), pin: str(a.pin), phone: str(a.phone) || seller.phone, email: str(a.email) || seller.email };
  if (Object.values(fields).some(v => !v)) throw new HttpError(422, "Seller pickup address is incomplete. Add a registered Shiprocket pickup location name, address, city, state, PIN, phone and email.", "SELLER_PICKUP_INCOMPLETE");
  return fields;
}
function customerAddress(v: unknown, fallbackPhone = "") {
  const a = jsonAddress(v);
  const fields = { name: str(a.name), address: [str(a.line1), str(a.line2)].filter(Boolean).join(", "), city: str(a.city), state: str(a.state), pin: str(a.pin), phone: str(a.phone) || fallbackPhone };
  if (Object.values(fields).some(v => !v)) throw new HttpError(422, "Customer shipping address needs a contact phone before courier booking.", "CUSTOMER_PHONE_REQUIRED");
  const parts = fields.name.split(/\s+/);
  return { first: parts[0], last: parts.slice(1).join(" ") || "-", ...fields };
}
export async function bookShiprocketShipment(orderId: string, groupKey: string, pack: Package) {
  if (![pack.weight, pack.length, pack.breadth, pack.height].every(v => Number.isFinite(v) && v > 0)) throw new HttpError(422, "Enter positive parcel weight and dimensions.", "INVALID_PACKAGE");
  const order = await db.order.findUnique({ where: { id: orderId }, include: { user: true, items: { include: { variant: { include: { product: true } } } }, shipments: true } });
  if (!order) throw new HttpError(404, "Order not found.", "NOT_FOUND");
  if (order.status !== "PACKED" && order.status !== "SHIPPED") throw new HttpError(409, "Confirm and pack the order before booking a courier pickup.", "ORDER_NOT_PACKED");
  if (order.paymentMethod !== "COD" && order.paymentStatus !== "PAID") throw new HttpError(409, "Confirm receipt of payment before booking a prepaid shipment.", "PAYMENT_NOT_CONFIRMED");
  const selected = order.items.filter(i => (i.variant?.product.sellerId ?? "VAYRO") === groupKey);
  if (!selected.length) throw new HttpError(404, "No items from this pickup location are in the order.", "PICKUP_GROUP_EMPTY");
  const pickup = await pickupFor(groupKey);
  const dest = customerAddress(order.shippingAddress, order.user.phone ?? "");
  const bill = customerAddress(order.billingAddress, order.user.phone ?? "");
  const existing = order.shipments.find(s => s.pickupGroupKey === groupKey && s.provider === "SHIPROCKET");
  if (existing?.awbCode && existing.shipmentStatus === "PICKUP_SCHEDULED") return { shipment: existing, duplicate: true };
  const auth = await token();
  let providerShipmentId = existing?.providerShipmentId;
  let providerOrderId = existing?.providerOrderId;
  let courierId = existing?.courierId;
  let freight = existing?.shippingCharge ? Number(existing.shippingCharge) : 0;
  if (!providerShipmentId) {
    const cod = order.paymentMethod === "COD" && order.paymentStatus !== "PAID";
    const rates = await request(`/courier/serviceability/?pickup_postcode=${encodeURIComponent(pickup.pin)}&delivery_postcode=${encodeURIComponent(dest.pin)}&weight=${pack.weight}&cod=${cod ? 1 : 0}`, auth);
    const couriers = rates.data?.available_courier_companies ?? [];
    if (!Array.isArray(couriers) || !couriers.length) throw new HttpError(422, "No courier partner is currently serviceable for this pickup and delivery PIN code.", "NO_COURIER_AVAILABLE");
    const chosen = [...couriers].sort((a: SrResponse, b: SrResponse) => num(a.freight_charge) - num(b.freight_charge))[0];
    courierId = Number(chosen.courier_company_id);
    freight = num(chosen.freight_charge);
    const buyerPhone = dest.phone || order.user.phone || "";
    const subtotal = selected.reduce((s, i) => s + Number(i.lineTotal), 0);
    const create = await request("/orders/create/adhoc", auth, {
      order_id: `${order.orderNumber}-${groupKey === "VAYRO" ? "V" : groupKey.slice(-8)}`,
      order_date: order.placedAt.toISOString().slice(0, 19).replace("T", " "),
      pickup_location: pickup.pickupLocation,
      billing_customer_name: bill.first, billing_last_name: bill.last,
      billing_address: bill.address, billing_city: bill.city, billing_pincode: bill.pin,
      billing_state: bill.state, billing_country: "India",
      billing_email: order.user.email, billing_phone: bill.phone || buyerPhone,
      shipping_is_billing: false,
      shipping_customer_name: dest.first, shipping_last_name: dest.last,
      shipping_address: dest.address, shipping_city: dest.city, shipping_pincode: dest.pin,
      shipping_state: dest.state, shipping_country: "India", shipping_email: order.user.email, shipping_phone: buyerPhone,
      order_items: selected.map(i => ({ name: i.productName, sku: i.sku, units: i.qty, selling_price: Number(i.unitPrice), discount: Number(i.discount), tax: Number(i.taxAmount) })),
      payment_method: cod ? "COD" : "Prepaid",
      sub_total: subtotal,
      ...(cod ? { cod_amount: Number(order.grandTotal) } : {}),
      length: pack.length, breadth: pack.breadth, height: pack.height, weight: pack.weight,
    });
    providerOrderId = String(create.order_id ?? "");
    providerShipmentId = String(create.shipment_id ?? "");
    if (!providerShipmentId) throw new HttpError(502, "Shiprocket did not return a shipment ID.", "COURIER_CREATE_FAILED");
    const prior = existing;
    if (prior) await db.shipment.update({ where: { id: prior.id }, data: { providerOrderId, providerShipmentId, courierId, shippingCharge: freight, pickupLocation: pickup.pickupLocation, pickupOwnerName: pickup.name, shipmentStatus: "ORDER_CREATED" } });
    else await db.shipment.create({ data: { orderId, carrier: "Shiprocket", provider: "SHIPROCKET", providerOrderId, providerShipmentId, courierId, shippingCharge: freight, pickupLocation: pickup.pickupLocation, pickupOwnerName: pickup.name, pickupGroupKey: groupKey, shipmentStatus: "ORDER_CREATED" } });
  }
  if (!courierId) throw new HttpError(502, "Courier selection is missing; retry booking.", "COURIER_ID_MISSING");
  let awb = existing?.awbCode ?? "";
  let courierName = existing?.carrier ?? "Shiprocket courier";
  if (!awb) {
    const assigned = await request("/courier/assign/awb", auth, { shipment_id: providerShipmentId, courier_id: courierId });
    awb = str(assigned.response?.data?.awb_code ?? assigned.awb_code);
    courierName = str(assigned.response?.data?.courier_name ?? assigned.courier_name) || courierName;
    if (!awb) throw new HttpError(502, "Courier AWB was not returned. The shipment is saved for retry.", "AWB_NOT_CREATED");
    await db.shipment.update({ where: { orderId_pickupGroupKey: { orderId, pickupGroupKey: groupKey } }, data: { awbCode: awb, trackingNumber: awb, carrier: courierName, shipmentStatus: "AWB_ASSIGNED" } });
  }
  await request("/courier/generate/pickup", auth, { shipment_id: [Number(providerShipmentId)] });
  let labelUrl: string | null = null;
  try { const label = await request("/courier/generate/label", auth, { shipment_id: [Number(providerShipmentId)] }); labelUrl = str(label.label_url ?? label.response?.label_url) || null; } catch { /* label can be regenerated from the provider dashboard */ }
  const shipment = await db.shipment.update({
    where: { orderId_pickupGroupKey: { orderId, pickupGroupKey: groupKey } },
    data: { carrier: courierName, trackingNumber: awb, trackingUrl: "https://www.shiprocket.in/shipment-tracking/", awbCode: awb, courierId, labelUrl, shipmentStatus: "PICKUP_SCHEDULED", shippedAt: null },
  });
  return { shipment, duplicate: false, courierFreight: freight };
}
export async function getShiprocketTracking(awb: string) {
  const auth = await token();
  return request(`/courier/track/awb/${encodeURIComponent(awb)}`, auth);
}
