Service portfolio shoot gallery update.

Use the existing lightbox for per-card media groups. Card 03 contains the provided Instagram reel followed by the three supplied photos. Its first photo is the grid cover and reel preview. Cards with multiple items show exactly three decorative dots and an accessible item count. Single-photo cards open only their own photo.

Keep media references and canonical reel URLs in validated JSON content. Generate native WebP sources and the existing responsive variants. Reuse the modal, arrows, Escape, focus restoration and portrait frames. Load the Instagram iframe only after Play is clicked; remove it on navigation or close. Always provide the original reel link. This is the owner-requested exception to the no-external-requests rule; no Instagram script or request on initial page load or photo viewing.

1. Add failing media/schema and gallery browser tests, then typed media content and the three photos. Run build, Astro check, lint and unit tests.
2. Render the three-dot marker and grouped viewer with lazy reel loading. Run all four checks, browser/axe/geometry/print audits, inspect desktop and mobile captures and verify live provider availability where possible.
3. Refresh Lighthouse and document results and any provider restrictions. No changes to the homepage, other card photos, colors, typography or removed comp-card navigation.
