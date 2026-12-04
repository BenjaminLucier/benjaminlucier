# benjaminlucier.com

Personal site: Solid 2 + Vite, prerendered to static pages (`dist/client`), with a Cloudflare
Worker behind `/api` for the chatbot (`worker/`). Commands are in the `justfile` and
`package.json` (`pnpm check`, `pnpm typecheck`, `pnpm build`).

## Conventions

- Browser support: Baseline 2025 (tsconfig `target`/`lib` ES2024). Newer or Limited availability
  features (Temporal, `field-sizing`, `scheduler.yield`, anchor positioning, ...) only as progressive
  enhancement behind `@supports` or feature detection, with conditionally loaded polyfills.
