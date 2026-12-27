import { requireUser } from "@/lib/auth/guard";
import { db } from "@/lib/db";
import AddressBook from "@/components/AddressBook";
export const dynamic = "force-dynamic";
export const metadata = { title: "Saved addresses", robots: { index: false, follow: false } };
export default async function Page() {
  const user = await requireUser("/dashboard/addresses");
  const addresses = await db.address.findMany({ where: { userId: user.id }, orderBy: [{ isDefault: "desc" }, { createdAt: "desc" }] });
  return <><h1>Saved addresses</h1><p className="lead">Manage delivery addresses for faster checkout. Only you can view or change addresses saved to your account.</p><AddressBook initialAddresses={addresses.map((a) => ({ ...a, phone: a.phone, line2: a.line2 }))} /></>;
}
