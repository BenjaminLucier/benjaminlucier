# benjaminlucier.com

Personal site: Solid 2 + Vite, prerendered to static pages (`dist/client`), with a Cloudflare
Worker behind `/api` for the chatbot (`worker/`). Commands are in the `justfile` and
`package.json` (`pnpm check`, `pnpm typecheck`, `pnpm test`, `pnpm test:browser`, `pnpm build`).

## Conventions

- Browser support: Baseline 2025 (tsconfig `target`/`lib` ES2024). Newer or Limited availability
  features (Temporal, `field-sizing`, `scheduler.yield`, anchor positioning, ...) only as progressive
  enhancement behind `@supports` or feature detection, with conditionally loaded polyfills.
- UI controls: native elements wherever the platform does the job (`<a>`, `<button>`, checkbox,
  textarea, `<dialog>` with `showModal()`); no UI library. The rest is the site's own small kit in
  `src/components/ui` (Select, Dialog, Button, Checkbox), built on `ui/behaviors` (dismiss layer
  stack, focus, presence for exit animations, scroll lock, position, roving, typeahead, IME) and
  following the WAI-ARIA APG pattern for each. Floating layers are `popover="manual"`. Kit
  components get browser tests (`*.browser.test.tsx`, Vitest in Chromium, WebKit and Firefox:
  keys, focus, Escape and outside presses, axe); pure logic gets node tests (`*.test.ts`).
