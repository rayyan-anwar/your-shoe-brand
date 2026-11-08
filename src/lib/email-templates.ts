// Plain-text only: no HTML, so nothing a visitor types can become markup in a staff mailbox.
type D = Record<string, string>; export type Mail = { subject: string; text: string };
const clean = (s: string | undefined, n = 600) => (s ?? "").replace(/[\r\n]+/g, " ").slice(0, n);
const foot = "\n\n-- YOUR SHOE BRAND";
const T: Record<string, (d: D) => Mail> = {
  application_received: (d) => ({ subject: `We received your distributor application ${d.reference}`, text: `Thank you for applying.\n\nYour reference is ${d.reference}. Our team reviews every application; applying does not unlock wholesale prices by itself. You can check the status on the website with this reference and your email address.${foot}` }),
  application_staff: (d) => ({ subject: `New distributor application ${d.reference}`, text: `${clean(d.name)} (${clean(d.business)}) applied. Review it in the admin area: ${d.site}/admin/applications${foot}` }),
  application_approved: (d) => ({ subject: "Your distributor application is approved", text: d.link ? `Good news: your application ${d.reference} is approved.\n\nSet your password to sign in (link valid for 72 hours):\n${d.link}${foot}` : `Good news: your application ${d.reference} is approved. You can now sign in.${foot}` }),
  application_rejected: (d) => ({ subject: `Update on your distributor application ${d.reference}`, text: `We are unable to approve your application at this time.${d.message ? `\n\n${clean(d.message, 1000)}` : ""}${foot}` }),
  application_info: (d) => ({ subject: `More information needed for application ${d.reference}`, text: `Our team needs more information:\n\n${clean(d.message, 1000)}\n\nReply to this email or contact us with your reference ${d.reference}.${foot}` }),
  password_reset: (d) => ({ subject: "Reset your password", text: `Use this link to set a new password (valid for 1 hour):\n${d.link}\n\nIf you did not ask for this, ignore this email.${foot}` }),
  order_placed: (d) => ({ subject: `Order ${d.orderNumber} received`, text: `We received your order ${d.orderNumber} (total ₹${d.total}). It is not final until our team confirms it; you will be emailed as it progresses.${foot}` }),
  order_staff: (d) => ({ subject: `New order ${d.orderNumber}`, text: `Order ${d.orderNumber} (₹${d.total}) from ${clean(d.buyer)}: ${d.site}/admin/orders${foot}` }),
  order_status: (d) => ({ subject: `Order ${d.orderNumber} is ${d.status.toLowerCase()}`, text: `Your order ${d.orderNumber} is now ${d.status.toLowerCase()}.${d.tracking ? `\nCarrier / tracking: ${clean(d.tracking)}` : ""}${foot}` }),
  payment_received: (d) => ({ subject: `Payment received for order ${d.orderNumber}`, text: `We recorded a payment of ₹${d.amount} for order ${d.orderNumber}.${foot}` }),
  quotation_staff: (d) => ({ subject: `New quotation request ${d.number}`, text: `${clean(d.buyer)} requested a quotation: ${d.site}/admin/quotations${foot}` }),
  quotation_ready: (d) => ({ subject: `Your quotation ${d.number} is ready`, text: `Your quotation ${d.number} is ready and valid until ${d.validUntil}. Review and accept it in your account.${foot}` }),
  quotation_accepted: (d) => ({ subject: `Quotation ${d.number} accepted`, text: `${clean(d.buyer)} accepted quotation ${d.number}.${foot}` }),
  enquiry_staff: (d) => ({ subject: `New enquiry ${d.reference}: ${clean(d.subject, 80)}`, text: `Reference: ${d.reference}\nFrom: ${clean(d.name)} <${clean(d.email)}> ${clean(d.phone)}\nBusiness: ${clean(d.business) || "-"}\nType: ${clean(d.type)}\nEstimated quantity: ${clean(d.qty) || "-"}\n\n${(d.message ?? "").slice(0, 3000)}\n\nManage: ${d.site}/admin/enquiries${foot}` }),
};
export const render = (type: string, d: D): Mail => { const f = T[type]; if (!f) throw new Error(`Unknown email template ${type}`); return f(d); };
