# HarborMesh Co-Op — Open Agentic Web Challenge Submission Pack

- **Challenge:** The Open Agentic Web Challenge (Cognizant / Mozilla / MIT NANDA) — https://cognizant-agenticweb.devpost.com/
- **Project Name:** HarborMesh Co-Op (`harbormesh-agentic-web`)
- **Live Site (GitHub Pages):** https://wwwaang3.github.io/harbormesh-agentic-web/
- **Public Agent Network JSON:** https://wwwaang3.github.io/harbormesh-agentic-web/harbormesh_coop.network.json
- **Public Site Manifest JSON:** https://wwwaang3.github.io/harbormesh-agentic-web/agent-manifest.json
- **Public GitHub Repository:** https://github.com/wwwaang3/harbormesh-agentic-web

---

## Devpost Written Submission Answers

### Tagline / Elevator Pitch (under 200 chars)
A 100% browser-executed Open Agentic Web studio & makerspace hub with a 3-agent Neuro SAN network, version-gated bookings, BYOK + zero-key sandbox, and live cross-site federation.

### Inspiration
Most booking sites trap schedules, room specs, and equipment kits inside human-only forms or lock AI assistants behind proprietary server backends. Inspired by the Worldwide Agentic Web MVP Profile 0.3 specification, we wanted to build an independent creative co-op — **HarborMesh Co-Op** — where human visitors, local browser agents, and peer agentic websites share one unified, transparent, privacy-preserving interface with zero servers.

### What it does
- **Interactive Studio & Gear Catalog:** Visitors filter 6 acoustic podcast suites, laser/PCB fabrication bays, and waterfront co-working lounges by category, attendee capacity, and accessibility features (Step-free ADA, Acoustic Isolation, ESD & Ventilation, Captioning & Loop), and pair them with 4 AV/electronics gear kits.
- **3-Agent Browser Network (`concierge`, `space_and_gear_planner`, `external_catering_federation`):** Runs entirely client-side via the official `agentic-web` browser runtime. Humans and agents mutate the exact same `App.page` itinerary and `version` counter.
- **Typed Actions & Irreversible Confirmation Gate:** Exposes `get_hub_state` (`read`), `check_space_availability` (`read`), `add_booking_item` (`write`), `set_booking_quantities` (`write`), and `confirm_reservation` (`irreversible`, gated by a native `<dialog>` review showing itemized details, capacity checks, and stale-version protection).
- **BYOK + Zero-Key Interactive Guided Sandbox:** Visitors can either enter their own key for Mozilla Otari, OpenAI, Anthropic, Google Gemini, OpenRouter, or local Ollama (kept strictly client-side) **or** click 4 one-click guided sandbox scenarios to watch real multi-agent delegation, tool calls, CRUSE tables, confirmation gates, and cross-site consent cards execute immediately without an API key.
- **Cross-Site Federation & WebMCP Discovery:** Inspects live `.json` manifests and network graphs from real Open Agentic Web peers (`Second Helping`, `Lantern Lane Guide`, `Pricing Beacon`, `TrustDesk`) with CORS/offline fail-closed resilience, and exposes HarborMesh's own read-only `ActionBridge` (`callerOrigins: ["*"]`) plus progressive `navigator.modelContext` (WebMCP) tool registration.

### How we built it
1. Modeled the multi-agent topology in `harbormesh_coop.hocon` with deny-by-default `allow.to_downstream.sly_data: []` rules and compiled `harbormesh_coop.network.json`, `.well-known/`, and `bridge/` artifacts using the official `build_network.mjs` compiler with zero errors and zero warnings.
2. Copied the official `cognizant-ai-labs/agentic-web` browser `runtime/` verbatim (`Apache 2.0`), using relative `./` paths throughout so the bundle deploys identically at root or under a GitHub Pages subpath.
3. Implemented `App.page` (`script.js`), `SiteActions` (`site-actions.js`), `BridgeActions` (`bridge/bridge-actions.js`), and `AssistantMount` (`site.js`) so every booking rule (studio hours `08:00–21:00`, 60-day window, room capacity, kit stock, version lock) is enforced deterministically in one place.
4. Verified every requirement with a zero-dependency `node:test` conformance suite (`tests/harbormesh.test.mjs`) and headless Chrome visual checks.

### Challenges we ran into
- Ensuring **GitHub Pages subpath compatibility** (`/harbormesh-agentic-web/`) required keeping every script, manifest, bridge, and worker URL strictly relative (`./`) instead of root-leading (`/`).
- Giving judges and visitors without an API key an authentic walkthrough required wiring the **Zero-Key Guided Sandbox** directly through the real `AgentNetwork`, `ActionRegistry`, `TraceBus`, and native dialogs rather than faking static chat bubbles.
- Selecting live cross-site catering and compute peers that actually return CORS-enabled HTTP 200 manifests and accept `"*"` callers on their `ActionBridge` without redirects or stale origins.

### Accomplishments that we're proud of
- Zero npm runtime dependencies, zero server code, and 0 errors / 0 warnings from the official `build_network.mjs` validator.
- Live cross-site capability inspection and consent-gated federation working directly in Chrome against real Open Agentic Web peers hosted across GitHub Pages and Vercel.
- Strict fail-closed privacy boundaries: organizer emails and BYOK keys never leave the local browser toward peer sites, and `ActionBridge` exposes only public read-only catalog/availability actions.

### What we learned
- Putting business rules and read-only preflight checks inside one shared page controller (`App.page`) eliminates drift between human forms, agent tool calls, and confirmation dialogs.
- Explicit `expectedVersion` counters prevent TOCTOU race conditions when a visitor edits an itinerary while an agent prepares a confirmation.

### What's next for HarborMesh Co-Op
- Adding signed Web Crypto (ECDSA P-256) reservation receipts and listing HarborMesh Co-Op in the community `docs/agentic_websites.md` registry so peer event planners can discover and book workshop space directly.

### Built With
`HTML5`, `CSS3`, `JavaScript (ES Modules)`, `Neuro SAN HOCON`, `Worldwide Agentic Web MVP 0.3`, `CRUSE`, `WebMCP`, `Node.js 22 (node:test)`, `GitHub Pages`

---

## `<2 Minute` Human-Explained YouTube Video Demo Script (Target: ~1:45)

> **Recording Rules Check:** Under 2:00 total, live browser view of `https://wwwaang3.github.io/harbormesh-agentic-web/`, human voiceover explaining what happens on screen — no unverified claims.

- **0:00 – 0:18 | Intro & Live GitHub Pages Site**
  - *Screen:* Show `https://wwwaang3.github.io/harbormesh-agentic-web/` open in Chrome, panning across the Studio Spaces catalog and Live Booking Itinerary.
  - *Voiceover:* "Hi, this is HarborMesh Co-Op, an Open Agentic Website built for the Open Agentic Web Challenge. It runs 100% statically in your browser on GitHub Pages with zero backend servers and zero npm runtime dependencies, modeling an acoustic podcast studio, makerspace, and co-working micro-event hub."

- **0:18 – 0:42 | Shared Human & Agent State + Zero-Key Sandbox**
  - *Screen:* Filter spaces by `Step-free ADA`, click `Add 2h Slot` on Podcast Suite A, then scroll to the Agent Desk and click `1. Filter Accessible Podcast Rooms (Read)` and `2. Add Podcast Suite A + 4K Rig (Write)`. Toggle `⚙ Developer` to show the 3-agent graph (`concierge` → `space_and_gear_planner` + `external_catering_federation`).
  - *Voiceover:* "Humans and agents mutate the exact same live page state. Even without an API key, visitors can use the Zero-Key Guided Sandbox to run real Neuro SAN tool calls through our three-agent network—concierge, space-and-gear planner, and external catering federation—rendering live CRUSE tables and updating the itinerary version counter automatically."

- **0:42 – 1:05 | Irreversible Confirmation Gate & BYOK Settings**
  - *Screen:* Click `3. Trigger Booking Confirmation Gate (Irreversible)`. Point to the native `<dialog>` showing Organizer, Session Window, Capacity check, Technical details, and `expectedVersion`. Click `Confirm Reservation` to show the instant receipt, then briefly expand `⚙ AI model settings` and click a BYOK preset (e.g., Anthropic / OpenAI / Otari).
  - *Voiceover:* "Read and write actions execute right away, while irreversible bookings always pause at a browser-owned confirmation dialog with version locking so an agent can never confirm a stale cart. And whenever you want free-form LLM execution, simply pick a provider preset or paste your own API key—kept strictly in client-side browser storage."

- **1:05 – 1:35 | Cross-Site Federation & Consent Card**
  - *Screen:* Click `4. Federate Catering via Consent Card (Cross-Site)`. Show the orange `Contact Second Helping Catering Peer on your behalf?` consent card (`Allow` / `Always allow` / `Decline`). Click `Allow`, then scroll down to `#federation` showing `HTTP 200 OK`, discovered agents/tools, and HarborMesh's own public `agent-manifest.json`, `.network.json`, and `ActionBridge`.
  - *Voiceover:* "For workshop catering, HarborMesh has no in-house kitchen, so our federation agent asks permission via an explicit consent card before contacting peer Open Agentic Websites like Second Helping or Lantern Lane Guide—never leaking your email or API key—and publishes its own read-only ActionBridge and WebMCP registry for incoming callers."

- **1:35 – 1:45 | Close**
  - *Screen:* Show `harbormesh_coop.network.json` URL and repo link.
  - *Voiceover:* "Check out the live site, inspect our conforming `.network.json` manifest, and try the sandbox yourself on GitHub Pages. Thanks for watching!"
