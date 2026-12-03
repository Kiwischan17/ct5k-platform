# CT5K Typography v1.0

Five selected families: MuseoModerno (display), Raleway (heading), Be Vietnam Pro (body), Roboto (UI), Inter (data). The CSS uses rem units and tabular numerals for data. This is a CT5K-specific type scale inspired by Material Design 3 and Google web typography guidance.

## Import supplied font archives

From the repository root, run (Python 3, standard library only):

```powershell
python frontend/scripts/import_fonts.py "C:\path\Be_Vietnam_Pro,Inter,Raleway,Roboto.zip" "C:\path\MuseoModerno.zip"
```

The script copies eight original TTF faces and five OFL licenses into frontend/src/assets/fonts. Commit the generated assets and licenses, not the full archives. Four variable faces and four static Be Vietnam Pro weights are selected. Italics are not included in this initial configuration. Original TTF is retained to preserve exact supplied font binaries; WOFF2 optimization can be evaluated separately.

After initializing React/Vite, import `./shared/styles/typography.css` from `src/main.tsx`. The stylesheet will resolve the assets once imported. Use .type-display-lg, .type-heading-1, .type-body-md, .type-ui-md, .type-kpi-lg, .type-table-data and related classes. For charts, set fontFamily to the resolved --font-data value.

Before release: verify actual font loading, Vietnamese rendering, responsive headings, numeric alignment and network size in browser. No frontend or deployment currently exists.
