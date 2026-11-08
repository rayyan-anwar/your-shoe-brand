"use client";
import { useState } from "react";
import DocUpload from "./DocUpload";
import JsonForm, { type Field } from "./JsonForm";
export default function ApplicationForm({ fields }: { fields: Field[] }) {
  const [sent, setSent] = useState<{ reference: string; email: string } | null>(null);
  return (<><JsonForm action="/api/applications" columns={2} track="generate_lead" submit="Submit application" success="Application received. Your reference is {reference}. Keep it with your email address to check the status." fields={fields} onSuccess={(d, b) => setSent({ reference: String(d.reference), email: String(b.email) })} />
    {sent && <DocUpload reference={sent.reference} email={sent.email} />}</>);
}
