# Project Mandates

## Internationalization (i18n)
- **Zero Inline Conditionals:** NEVER use inline language checks (e.g., `{lang === 'cs' ? ... : ...}`) for text strings, formatting, or labels.
- **Centralized Translations:** All user-visible text, including error messages, tooltips, and labels, MUST reside in `apps/web/src/i18n/ui.ts`.
- **Locale-Aware Formatting:** Use translation keys for locale strings (e.g., `common.locale`, `common.currency`) to drive `toLocaleDateString` and `toLocaleString`.
- **Pluralization:** Implement pluralization using indexed keys (e.g., `common.night.1`, `common.night.2_4`, `common.night.5_plus`) rather than inline logic.
