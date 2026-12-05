# CT5K Settings — Sắc Việt

Local profile, six conceptual accent themes, light/dark/system, density, text size and six navigation/settings locales. Profile and preferences are stored in a versioned browser localStorage entry, not server accounts. Profile photos are resized locally. No changes to numerical algorithms or API credentials.

Scope: translation currently covers settings and primary navigation, not full M1–M5 content; Arabic direction is scoped to Settings. Color migration covers common CSS literals, not all chart styles or inline styles. Full dark-mode visual QA, WCAG contrast verification and full localization are still required before release. Density affects table row padding; font scaling affects rem-based styles. Existing fixed px styles may need further migration.

Manual QA: open /settings/profile, save name/photo, reload; switch each theme and mode, reload; test system dark preference; test six languages, Arabic settings, narrow layout; visit M1–M5; verify original numerical results and chart semantics; build with npm run build.
