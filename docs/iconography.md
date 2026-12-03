# CT5K Iconography v1.1

Material Symbols Rounded via npm dependency material-symbols (installed ^0.49.0; exact version in package-lock.json). The package is community-maintained and contains Google's Apache-2.0 icon fonts. Import only material-symbols/rounded.css, bundling the local WOFF2 through the future Vite build. No CDN or manually downloaded font needed.

Use npm ci in frontend to restore dependencies. Do not commit node_modules.
Use shared Icon component and typed semantic registry (40 initial names). Example: <Icon name="datasets" active />. Default 24px, weight 400, grade 0, fill 0; active fill 1; optical size follows size with minimum 20. Parent control .ct5k-icon-control with aria-current="page" or aria-pressed="true" applies active background #E7F0FA. Icon-only buttons need an accessible label. Hover/disabled colors remain provisional.
The old static SVG path registry is replaced. React/Vite scaffold is not initialized; build, glyph coverage and browser tests are pending. Add more mappings as features require.
