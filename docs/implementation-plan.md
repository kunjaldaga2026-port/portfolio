Service: personal commercial and fashion modeling portfolio.
Design: owner-supplied cream and brown with DM Sans for Commercial; black and Bodoni Moda for Fashion. Owner layouts override random layout deals. Gray generated images override photographic stand-ins. No invented credentials, clients, or personal data.
Voice: direct, restrained, approachable; only supplied facts and bracketed placeholders.
Architecture: static Astro, local JSON content collections validated by Zod, plain CSS, native dialog and browser form POST. Separate optional Node form handler shares validation with the client. No client fetch, analytics, cookies, or remote assets.
Scope: replace React/Vite entry and components; archive former source in .legacy/previous-site.tar.gz. Existing original images and PDF are not imported, copied, or published.

1. Scaffold Astro, ESLint, Prettier, Playwright, axe, fonts, tokens, typed collections, generated placeholders; validate malformed JSON and placeholder fields.
2. Shared Base, Header, Footer, and full-card split entry. Check links, focus, responsive stacking.
3. Fashion grid and native dialog. Test open, arrows, Escape, focus containment and restoration.
4. Commercial hero, gallery filters, hash/history synchronization. Test each category and unknown hash.
5. Comp card and A4 print layout. Check print dimensions and all four images.
6. Contact form: client errors, honeypot, bounded input, strict project/date validation, safe optional endpoint, shared server validation, forwarding failure behavior. Missing configuration never reports success.
7. Unique SEO metadata, local OG image, sitemap, robots, safe Person JSON-LD. Canonical domain remains portfolio.example pending owner configuration.
8. Route, responsive, accessibility, network, print, privacy, source-comment, Lighthouse and design gate audits. Save results in reports.
   After every milestone: npm run build; npx astro check; npm run lint; npm test. Fix failures before advancing.
   Review focus: hidden measurements stay hidden everywhere including JSON-LD and print; unknown hashes are safe; dialog returns focus; malformed and oversized submissions fail without forwarding; missing or invalid form endpoints do not send.
