Project rules

- Stack: Astro (static), TypeScript, plain CSS custom properties. No UI or CSS frameworks.
- Never add comments in any file (source, CSS, HTML, JSON, config).
- No analytics, cookies, or runtime network requests. Self-host fonts via @fontsource.
- Content lives in src/content as typed JSON validated with Zod content collections.
- All personal data stays as [BRACKETED] placeholders until replaced by the owner.
- Run these after every milestone and fix failures before continuing: npm run build, npx astro check, npm run lint, npm test.
- Accessibility floor: semantic landmarks, visible focus, 4.5:1 text contrast, prefers-reduced-motion respected.
