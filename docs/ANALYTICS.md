# Google Analytics 4
1. In GA4 create a property and a Web data stream; copy the Measurement ID (`G-XXXXXXXXXX`).
2. Set `NEXT_PUBLIC_GA_MEASUREMENT_ID` and rebuild. With no ID the site works and shows no cookie banner (no optional cookies exist).
3. Behaviour: the banner offers Accept and Reject with equal weight; nothing from Google loads until a visitor accepts. "Cookie preferences" in the footer changes the choice; rejecting clears `_ga*` cookies and stops sending.
4. Events sent (only with consent, never with names, emails, phones, addresses or private prices): `page_view` (path only), `view_item`, `view_item_list`, `search`, `generate_lead` (contact and application forms), `sign_up`, `add_to_cart`, `begin_checkout`, and `purchase` once per order that the server reports as PAID.
5. Verify: GA4 Admin > DebugView, or the Realtime report, after accepting cookies. **Not verified in a browser here**: owner must confirm events arrive. Do not treat analytics as working until you have seen them.
