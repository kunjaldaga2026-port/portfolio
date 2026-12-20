Service portfolio portrait update.
Owner-specified cream/brown and black/off-white palettes, Open Sauce One and Prata, existing split-entry sizes preserved. This explicit portrait/grid specification overrides the design skill's conflicting layout rules.

1. Add validated source dimensions and focal points; generate 3:4 seeds, portrait srcsets and theme-specific social cards; reject invalid sources with filenames. Preserve original owner files.
2. Use one shared portrait renderer and global ratio; rebuild Fashion, Commercial, comp-card and lightbox layouts; add the newly supplied Fashion photograph. Preserve homepage sizing and stacking.
3. Verify source validation failures, srcset outputs, focal point bounds, portrait geometry, filter frames, lightbox natural-size limits, 4/3/2 Fashion columns, no overflow, accessibility and one-page A4 printing. Inspect 1440px and mobile captures, then run Lighthouse.
   After each milestone: npm run build, npx astro check, npm run lint, npm test. Fix failures before continuing.
