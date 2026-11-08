# Google Search Console (owner must complete these steps)
Nothing here is done for you, and nobody can promise indexing.
1. Open Search Console and add your site as a **Domain** property (DNS TXT verification at your registrar) or a URL-prefix property.
2. For URL-prefix with the HTML-tag method: put the token (the `content` value only) in `GOOGLE_SITE_VERIFICATION`, rebuild, deploy, then click Verify.
3. Submit `https://your-domain/sitemap.xml` under Sitemaps. It lists public pages, categories and published products only.
4. Use URL Inspection on the home page and one product to check indexing and rendering; use Request indexing sparingly.
5. Monitor Pages (indexing) for errors and Core Web Vitals for field data. Lab scores must be measured with Lighthouse on the real deployment: none are claimed here.
6. Check `https://your-domain/robots.txt` shows your sitemap line; if `NEXT_PUBLIC_SITE_URL` was missing at build time it will not.
