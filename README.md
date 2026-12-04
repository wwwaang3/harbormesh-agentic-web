# HarborMesh Co-Op (`harbormesh-agentic-web`)

**HarborMesh Co-Op** is an **Open Agentic Web** website for an interactive **Makerspace, Podcast/Recording Studio & Co-Working Micro-Event Hub**, built to the [Worldwide Agentic Web MVP Specification (Profile 0.3)](https://github.com/cognizant-ai-labs/agentic-web/blob/main/docs/worldwide_agentic_web_mvp_spec.md) for **The Open Agentic Web Challenge (Cognizant / Mozilla / MIT NANDA)**.

- **Live Site (GitHub Pages):** https://wwwaang3.github.io/harbormesh-agentic-web/
- **Public Agent Network JSON:** https://wwwaang3.github.io/harbormesh-agentic-web/harbormesh_coop.network.json
- **Public Site Manifest:** https://wwwaang3.github.io/harbormesh-agentic-web/agent-manifest.json
- **Zero Server Backend:** 100% static HTML, CSS, ES modules, JSON, and the unmodified official browser runtime (`runtime/`).

---

## Architecture Overview

### 1. Multi-Agent Network (`harbormesh_coop.hocon` → `harbormesh_coop.network.json`)
| Agent | Role | Tools & Boundaries |
| --- | --- | --- |
| `concierge` *(front agent)* | Greets visitors, routes space/gear requests and cross-site catering/compute queries, renders CRUSE tables/cards | Delegates to `space_and_gear_planner` and `external_catering_federation` |
| `space_and_gear_planner` | Evaluates room capacity, accessibility features, studio hours (`08:00`–`21:00`), AV gear kits, itinerary state, and booking confirmation | Uses `website_*` tools; `allow.to_downstream.sly_data: []` |
| `external_catering_federation` | Federates workshop catering, dietary food stall menus, and AI compute rate queries to external Open Agentic Websites | Calls live peers after visitor consent card; `allow.to_downstream.sly_data: []` |

### 2. Typed Site Actions (`site-actions.js` & `App.page`)
Human controls in the HTML UI and agent tool calls in `site-actions.js` call the exact same `App.page` methods so live DOM state stays unified:

| Action | Effect | Scope | Guardrails |
| --- | --- | --- | --- |
| `get_hub_state` | `read` | local + bridge | Returns spaces, gear kits, today's date/time, 60-day window, page facts/links, itinerary + `version` (bridge omits itinerary & PII) |
| `check_space_availability` | `read` | local + bridge | Non-mutating search by category, attendee capacity, accessibility feature, date, and closing-time check |
| `add_booking_item` | `write` | local-only | Adds studio hours (`1–8`) or gear kits (`1–stock`) and increments itinerary `version` |
| `set_booking_quantities` | `write` | local-only | Atomic line update/removal (`0` removes); validates every line before mutating any |
| `confirm_reservation` | `irreversible` | local-only | Always opens the visitor confirmation dialog (`AssistantMount.review`), verifies `expectedVersion`, room capacity, date window, and studio hours |

### 3. Dual Execution Modes: Zero-Key Guided Sandbox + BYOK Runtime
- **Zero-Key Interactive Guided Sandbox:** Visitors without an API key can immediately run 4 guided workflows (or enter commands) directly through the real `AgentNetwork`, `ActionRegistry`, `CRUSE` presentation renderer, `AssistantMount.review` confirmation dialog, and `AssistantMount.consent` card.
- **BYOK Client-Side LLM Runtime:** Selecting any provider preset (**Mozilla Otari**, **OpenAI**, **Anthropic**, **Google Gemini**, **OpenRouter**, or **Ollama Local**) or pasting an API key in **⚙ AI model settings** runs the unmodified official `runtime/` LLM loop directly from the browser. Keys stay strictly in browser storage (`localStorage` / `sessionStorage`) and are never sent to any host backend or external peer.
  - *Local testing note:* After testing with your own key on `localhost` or `127.0.0.1`, click **Delete setup** under **Advanced settings (optional)** and close the tab so the loopback cookie is cleared.

### 4. Cross-Site Federation & Progressive WebMCP (`#federation`)
- **Outbound Federation:** `external_catering_federation` is configured with `peer_policy.mode: "closed"` and exact `allowed_peers` origins for live peers listed in `docs/agentic_websites.md`:
  - [Second Helping](https://second-helping-delta.vercel.app/) (`https://second-helping-delta.vercel.app/second_helping`)
  - [Lantern Lane Guide](https://jottuyhoa2-beep.github.io/night-market-agents/) (`https://jottuyhoa2-beep.github.io/night-market-agents/lantern_lane_guide`)
  - [Pricing Beacon](https://pricing-beacon-hub.github.io/) (`https://pricing-beacon-hub.github.io/pricing_beacon`)
- **Live Peer Capability Inspector:** Fetches external `agent-manifest.json`, `.network.json`, and `bridge/agent-manifest.json` over HTTPS with timeout and CORS/offline fail-closed handling.
- **Inbound ActionBridge & WebMCP:** Publishes `bridge/action-bridge.html` and `bridge/bridge-actions.js` sharing public read-only `get_hub_state` and `check_space_availability` (`callerOrigins: ["*"]`), plus progressive `navigator.modelContext` registration when supported by the browser.

---

## Screenshots

| Studio Catalog & Live Itinerary | Multi-Agent Network & Guided Sandbox |
| --- | --- |
| ![Venue Catalog](docs/screenshots/1-venue-catalog.png) | ![Agent Network Chat](docs/screenshots/2-agent-network-chat.png) |

| BYOK Provider Settings | Cross-Site Federation & WebMCP Registry |
| --- | --- |
| ![BYOK LLM Config](docs/screenshots/3-byok-llm-config.png) | ![Cross-Site Federation](docs/screenshots/4-cross-site-federation.png) |

---

## Repository Structure

```text
.
├── index.html                      # Studio catalog, gear kits, itinerary form, sandbox & federation UI
├── styles.css                      # Warm architectural studio styling + #agent-app runtime overrides
├── script.js                       # App.page state machine, filters, WebMCP & FederationWorkbench
├── site.js                         # AssistantMount runtime boot, confirmation dialog, presets & sandbox
├── site-actions.js                 # Typed local site action definitions (read / write / irreversible)
├── chat-follow.js                  # Scroll helper for growing chat stream
├── favicon.svg                     # Brand icon
├── harbormesh_coop.hocon           # Canonical Neuro SAN network definition
├── harbormesh_coop.network.json    # Generated resolved JSON network artifact
├── agent-manifest.json             # Open Agentic Web site manifest (relative subpath-safe URLs)
├── links.json                      # Peer-network link map
├── agent-mcp.json                  # Generated MCP discovery descriptor
├── .well-known/                    # Generated nsdeploy discovery metadata
├── bridge/                         # Cross-site hidden iframe ActionBridge + shared read-only actions
├── runtime/                        # Unmodified official cognizant-ai-labs/agentic-web browser runtime (Apache 2.0)
├── tests/                          # Node 22 conformance & action guardrail tests (zero npm dependencies)
├── docs/screenshots/               # Verified 1280x720 browser screenshots
├── SUBMISSION_PACK.md              # Devpost submission copy & <2 min video demo script
└── package.json                    # Zero-dependency ESM manifest ("type": "module")
```

---

## Running Locally & Verifying Conformance

Requires **Node.js 22+** (zero `npm install` needed; zero runtime dependencies):

```bash
# Run full conformance, guardrail, bridge, and multi-agent delegation test suite
npm test
# or directly:
node --test "tests/*.test.mjs"
```

To preview locally over HTTP (ES modules and `fetch` require HTTP, not `file://`):

```bash
# Any static server works; e.g., Python or Node static server
python3 -m http.server 8080
# Open http://127.0.0.1:8080/
```

For production static hosts that allow custom headers (Netlify/Apache/Cloudflare), serve `agent-manifest.json`, `harbormesh_coop.network.json`, `links.json`, `agent-mcp.json`, and `.well-known/*.json` with `Access-Control-Allow-Origin: *`, leave `bridge/` frameable, and serve `runtime/sandbox-worker.js` with `Content-Security-Policy: default-src 'none'; script-src blob:; connect-src 'none'; worker-src 'none'`. On GitHub Pages (`github.io`), JSON and static pages are automatically served with CORS `*` and relative `./` paths work identically at `https://wwwaang3.github.io/harbormesh-agentic-web/`.

---

## License

- Application code: **MIT License** (see [LICENSE](LICENSE))
- Official browser runtime (`runtime/`): **Apache License 2.0** from `cognizant-ai-labs/agentic-web` / `nsdeploy` (see [runtime/LICENSE.txt](runtime/LICENSE.txt) and [runtime/README.md](runtime/README.md)).
