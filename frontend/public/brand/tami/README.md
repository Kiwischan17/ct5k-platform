# Tami — CT5K mascot

The approved reference is the Tami character sheet with the original CT5K logo on the belly. Do not generate a new character for each page or state. WebP assets are transparent cutouts of the approved sheet; keep them fixed and versioned. The corresponding PNG masters are retained separately for future artwork.

Upload the 10 WebP files from Tami_CT5K_Web_Assets.zip into this folder (not a nested tami folder). Exact names: tami-default.webp, tami-icon.webp, tami-focused.webp, tami-thinking.webp, tami-surprised.webp, tami-success.webp, tami-wink.webp, tami-analytics.webp, tami-search.webp, tami-report.webp.

Use the shared component `Tami` with a fixed variant and size. Use the compact icon on navigation and the master illustration only where it supports the content. Motion is opt-in and respects reduced-motion settings. The simple SVG fallback is intentional for the icon if the art is absent. Decorative artwork is hidden from assistive technology. No network image generation, third-party service, or random artwork selection is used.

Before merging: confirm all ten files are present, run the frontend build, visually inspect the home and M4 pages on desktop and mobile, and verify the exact group logo on the default illustration.
