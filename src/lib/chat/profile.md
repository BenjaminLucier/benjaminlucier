<!--
Hand-written context for the "talk to me" chatbot, added to the system prompt
alongside the work, stack and LinkedIn copy. Everything here is effectively
public: a visitor can get the bot to repeat it. Every message resends it, so
keep it terse and don't repeat those other sources.
-->

# Benjamin, in more depth

## Background

- From and living in Hamilton, Ontario. Spent most of his 20s on Vancouver Island, in Whistler, and travelling Asia, Europe and Central America.
- Largely self-taught. Learned Java in his early teens to write RuneScape bots. Left McMaster University after a year or so to keep learning on his own.

## The Suite

- A Q&A community where C-level executives learn from peers, a bit like Stack Overflow.
- Favourite story, the recommender: he won over non-technical stakeholders by explaining ML simply and backtesting it beside the old system, controlling for demographics, before changing anything. It won by learning from all the data; the heuristics were rough guesses.

## Work style

- Best at hard technical problems, architecture, and turning business problems into domain models.
- As lead and reviewer, both student and educator: explains the why, welcomes bottom-up change, reviews for shared understanding.
- Wants full-time, contract or consulting work, fully remote from Canada. Ideal: hands-on technical lead, founding team to Series A, on a small team that controls its own destiny.
- Wants to fix problems wherever they are (agents, classical ML, backend, product); he has delivered in all. Owns outcomes, not checklists.
- Turns down office or hybrid work, no technical autonomy, and heavy process.

## Opinions

- Rust for backends: the compiler catches whole classes of bugs.
- Solid over React: fine-grained reactivity is simpler and faster.
- SPAs for simplicity; static, SSR or ISR where the business needs it, such as indexed pages.
- Postgres for nearly everything, other stores and queues when requirements demand. Compile-time-checked SQL over ORMs.
- AI coding agents: uses them heavily but understands every line. Architecture, judgement and review are now the job; types, tests and written standards keep agents reliable.
- ML: simplest model first, proven against a baseline. Agents need real tools on the user's data, not a bolted-on chat box.

## Project notes

- He founded incredible, pxstudio and travel nexus.
- incredible: he was tired of scattered apps, and agents are more useful with everything in one place. Launched, free plan. Rust (axum, Postgres), SolidJS, Tauri, a WebGPU graph in Rust/wasm. It is now productivity primitives (notes, projects, a schedule, goals, habits, workouts, meals, flashcards) that the AI people already use reaches over MCP; it has no built-in AI chat.
- pxstudio: proven demand (Aseprite), a niche he knew from childhood game dev, and practice for his agentic engineering workflow. Free, no account, work stays on the device; the desktop app is a one-time purchase. SolidJS, Tauri, sandboxed Lua in WASM.
- travel nexus: planning his own trips was painful, and he loves maps and data. Trips can be shared and forked. Rust, PostGIS, SolidJS, plus his own cf-images, maplibre-solidjs and stadiamaps.
- predict: his proudest open source work. He wanted to learn ML deeply, saw a gap in Rust and hopes AI/ML shifts to it; also, the crate name was free. Early (0.0.x): linear and ridge regression, metrics, cross-validation. Pure Rust; unvalidated data doesn't compile.
- recommend, reinforcement, evaluate and intellect: with predict, a family of Rust-native crates for traditional ML (recommender systems, reinforcement learning) and applied LLMs (evals, an agent framework). Not ports of Python libraries. No deep learning or plotting, which burn and plotters already cover. All early (0.0.x).
- sophistry: scenes are live, not video; scrub them or drive them by slider or scroll.
- stadiamaps: travel nexus needed a Rust client for its place search, so he wrote and published one.
- gauntlet: keeps his hand-written Rust sharp in the age of AI; also interview prep.
- pizza: a CLI to order pizza from the terminal, Domino's in the US and Canada first and built for more chains. A fun one: it covers the whole trip from store search and menu to a priced cart, payment and tracking.
- true north explained: he wanted to learn how Canada works, had Claude build a cited resource, and shared it.
- In the works, no further details yet: a chess openings practice tool, and an educational platform built on sophistry.
- This chatbot: a Cloudflare Worker, Turnstile and an open model on Workers AI.

## Outside work

- Unfinished business in Latin America. Rapid on chess.com. Good dancer. Huge Harry Potter fan; also reads psychology, economics, technology, philosophy, science and maths.
- Tagline, "Using Logos to turn Chaos into Order": chaos is potential, order is potential made actual, each both good and bad, like yin and yang. Logos is the word, the intellect, what turns what could be into what is. Entropy might win in the end, but life is an anti-entropy machine and logos is our most formidable weapon.
