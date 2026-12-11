set shell := ["zsh", "-cu"]

# List available commands
default:
    @just --list

# Install dependencies
install:
    pnpm install

# Start the dev server, plus the Worker behind /api (the chatbot) on :8787.
# Workers AI always runs remotely, even in dev, so the Worker needs Cloudflare
# credentials (through `logos ctx`) and real chat replies spend real neurons.
dev:
    #!/usr/bin/env zsh
    logos ctx ops pnpm dev:worker & worker=$!
    trap 'kill $worker 2>/dev/null' EXIT
    pnpm dev

# Update all dependencies to latest allowed versions
update:
    pnpm update

# Do everything, then deploy to Cloudflare Workers (Cloudflare credentials through `logos ctx`, see ctx.toml):
# clear caches, fix + lint + format, typecheck, unit + browser tests, CV (+ LinkedIn copy), thumbnails,
# build (with discovery), audit meta tags
deploy:
    rm -rf dist .wrangler node_modules/.vite
    pnpm fix
    pnpm typecheck
    pnpm test
    pnpm test:browser
    typst compile cv/cv.typ public/cv.pdf
    pnpm linkedin
    pnpm thumbnails
    pnpm build
    pnpm check:meta
    logos ctx ops pnpm deploy
