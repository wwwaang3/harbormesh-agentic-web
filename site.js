// Boots the official HarborMesh Co-Op browser runtime in #agent-app, binds the
// custom confirmation dialog and consent card focus management, and wires the
// Zero-Key Interactive Guided Sandbox + BYOK quick-fill presets.
import { App, FederationWorkbench } from "./script.js";
import { ChatFollow } from "./chat-follow.js";

/**
 * Coordinates the official agent runtime mount, confirmation dialogs, and guided sandbox.
 */
export class AssistantMount {
  static GREETING = "I am the HarborMesh Co-Op concierge. I can search studio rooms and accessibility features, add studio slots and AV gear kits to your itinerary, confirm reservations after you review them, and federate catering or compute checks to partner Open Agentic Web sites.";

  static DIALOGS = {
    "confirm_reservation": {
      title: "Confirm this studio reservation?",
      sentence: "Review your session details below. Nothing is charged online — this records a simulated browser reservation receipt.",
      confirm: "Confirm Reservation",
      decline: "Keep Editing",
    },
  };

  static PRESETS = {
    otari: {
      name: "Mozilla Otari",
      router: "https://api.otari.ai/api/v1",
      model: "alibaba/qwen3.8-flash",
      note: "Mozilla Otari pre-filled. Paste your otk_ key or click Connect with Otari below.",
    },
    openai: {
      name: "OpenAI",
      router: "https://api.openai.com/v1",
      model: "gpt-4o-mini",
      note: "OpenAI pre-filled (gpt-4o-mini). Paste your sk-proj- key and click Save and start.",
    },
    anthropic: {
      name: "Anthropic",
      router: "https://api.anthropic.com/v1",
      model: "claude-sonnet-4-6",
      note: "Anthropic pre-filled (direct browser CORS enabled). Paste your sk-ant- key and click Save and start.",
    },
    gemini: {
      name: "Google AI Studio",
      router: "https://generativelanguage.googleapis.com/v1beta/openai",
      model: "models/gemini-2.5-flash",
      note: "Google Gemini OpenAI-compatible endpoint pre-filled. Paste your AIza/AQ. key and click Save and start.",
    },
    openrouter: {
      name: "OpenRouter",
      router: "https://openrouter.ai/api/v1",
      model: "openai/gpt-4o-mini",
      note: "OpenRouter pre-filled. Paste your sk-or- key or click Connect with OpenRouter below.",
    },
    ollama: {
      name: "Ollama Local",
      router: "http://localhost:11434/v1",
      model: "llama3.2",
      note: "Local Ollama endpoint pre-filled (http://localhost:11434/v1). Enter 'ollama' as the API key if required by the field.",
    },
  };

  static async start() {
    const status = document.querySelector("#assistant-status");
    const siteBase = new URL("./", import.meta.url).href;
    try {
      const { boot } = await import("./runtime/index.js");
      const booted = await boot("#agent-app", {
        originUrl: siteBase,
        sandboxWorkerUrl: new URL("runtime/sandbox-worker.js", siteBase).href,
      });
      AssistantMount.engine = booted.engine;
      AssistantMount.defaultReview = booted.engine.onActionConfirm;
      booted.engine.onActionConfirm = AssistantMount.review;
      AssistantMount.defaultConsent = booted.engine.onConsent;
      booted.engine.onConsent = AssistantMount.consent;

      ChatFollow.start(document.querySelector("#agent-app"));

      const needsKey = !booted.engine.mockLLM
        && (!booted.engine.byokKey || booted.engine.byokKey === "demo");
      status.textContent = needsKey
        ? "Zero-Key Guided Sandbox active — run preset scenarios above or add a BYOK API key in ⚙ AI model settings below."
        : "Live BYOK runtime connected to HarborMesh Co-Op.";

      const modeBadge = document.querySelector("#execution-mode-badge");
      if (modeBadge) {
        if (needsKey) {
          modeBadge.className = "mode-pill mode-sandbox";
          modeBadge.textContent = "Zero-Key Guided Sandbox Active";
        } else {
          modeBadge.className = "mode-pill mode-live";
          modeBadge.textContent = "Live BYOK LLM Runtime Active";
        }
      }

      if (!needsKey) {
        AssistantMount.greet();
      }
      AssistantMount.bindPresets();
      AssistantMount.bindSandbox(booted.engine);
      return booted.engine;
    } catch (error) {
      status.textContent = "The assistant could not load. You can still use the studio catalog and booking form directly.";
      console.error("Assistant startup failed", error);
      return null;
    }
  }

  static greet() {
    const first = document.querySelector("#ns-msgs .ns-msg.bot");
    if (first) {
      first.textContent = AssistantMount.GREETING;
    }
  }

  static async review(items) {
    let confirmed = false;
    const pageOrigin = new URL(document.URL).origin;
    if (items.length > 1) {
      for (const item of items) {
        if (item.origin === pageOrigin && Object.hasOwn(AssistantMount.DIALOGS, item.action)) {
          throw new Error(`Nothing ran. "${AssistantMount.DIALOGS[item.action].confirm}" needs its own confirmation.`);
        }
      }
    }
    const own = items.length === 1 && items[0].origin === pageOrigin;
    if (own && Object.hasOwn(AssistantMount.DIALOGS, items[0].action)) {
      const content = AssistantMount.dialogContent(items[0]);
      if (content.refusal) {
        throw new Error(content.refusal);
      }
      confirmed = await new Promise(AssistantMount.openDialog.bind(null, content));
    } else {
      confirmed = await AssistantMount.defaultReview(items);
    }
    AssistantMount.keepFocusInChat();
    return confirmed;
  }

  static async consent(info) {
    const answer = AssistantMount.defaultConsent(info);
    AssistantMount.focusConsentCard();
    const decision = await answer;
    AssistantMount.keepFocusInChat();
    return decision;
  }

  static focusConsentCard() {
    const cards = document.querySelectorAll("#ns-msgs .ns-consent");
    const card = cards[cards.length - 1];
    const title = card ? card.querySelector(".ns-consent-title") : null;
    if (!title) return;
    card.setAttribute("role", "group");
    card.setAttribute("aria-label", title.textContent);
    const active = document.activeElement;
    if (active && active !== document.body && !active.closest("#agent-app")) {
      return;
    }
    title.tabIndex = -1;
    title.focus();
  }

  static dialogContent(item) {
    let details = {};
    try {
      details = AssistantMount.reviewDetails(item.action, item.arguments) || {};
    } catch (error) {
      console.error("Could not add details to confirmation dialog", error);
    }
    return {
      ...AssistantMount.DIALOGS[item.action],
      details,
      refusal: details.refusal,
      exact: `${item.action} on ${item.origin} (${item.effect})\n${JSON.stringify(item.arguments, null, 2)}`,
    };
  }

  static reviewDetails(action, args) {
    if (action !== "confirm_reservation") return {};
    const check = App.page.checkReservation(args);
    if (!check.ok) return { refusal: check.reason };
    const lines = check.items.map((line) => `${line.quantity} x ${line.name} (${line.lineTotal})`);
    const details = {
      "Items": lines.join(", "),
      "Total": check.total,
      "Organizer": check.organizerName,
      "Session Window": `${check.sessionDate}, ${check.startTime}–${check.endTime}`,
      "Attendees": check.capacityLimit === null
        ? `${check.attendeeCount} (gear-only)`
        : `${check.attendeeCount} of ${check.capacityLimit} room max`,
    };
    if (check.organizerEmail) {
      details["Contact Email (local only)"] = check.organizerEmail;
    }
    if (check.accessibilityNeeds) {
      details["Accessibility Notes"] = check.accessibilityNeeds;
    }
    return details;
  }

  static openDialog(content, resolve) {
    const dialog = document.createElement("dialog");
    dialog.className = "assistant-review";
    dialog.setAttribute("aria-labelledby", "assistant-review-title");
    const heading = document.createElement("h2");
    heading.id = "assistant-review-title";
    heading.textContent = content.title;
    heading.tabIndex = -1;
    heading.autofocus = true;
    const sentence = document.createElement("p");
    sentence.textContent = content.sentence;
    dialog.append(heading, sentence);

    const exact = document.createElement("details");
    const exactLabel = document.createElement("summary");
    exactLabel.textContent = "Technical details";
    const exactText = document.createElement("pre");
    exactText.textContent = content.exact;
    exact.append(exactLabel, exactText);

    const entries = Object.entries(content.details);
    if (entries.length) {
      const list = document.createElement("dl");
      for (const [label, value] of entries) {
        const term = document.createElement("dt");
        term.textContent = label;
        const description = document.createElement("dd");
        description.textContent = String(value);
        list.append(term, description);
      }
      dialog.append(list);
    } else {
      exact.open = true;
    }

    const confirmButton = document.createElement("button");
    confirmButton.textContent = content.confirm;
    confirmButton.addEventListener("click", dialog.close.bind(dialog, "confirm"));
    const declineButton = document.createElement("button");
    declineButton.className = "assistant-decline";
    declineButton.textContent = content.decline;
    declineButton.addEventListener("click", dialog.close.bind(dialog, "decline"));
    dialog.addEventListener("close", AssistantMount.finishDialog.bind(null, dialog, resolve));
    dialog.append(exact, confirmButton, declineButton);
    document.body.append(dialog);
    dialog.showModal();
  }

  static finishDialog(dialog, resolve) {
    dialog.remove();
    resolve(dialog.returnValue === "confirm");
  }

  static keepFocusInChat() {
    if (document.activeElement === document.body || document.activeElement === null) {
      document.querySelector("#ns-input")?.focus();
    }
  }

  static bindPresets() {
    const container = document.querySelector("#provider-presets");
    const status = document.querySelector("#byok-preset-status");
    if (!container) return;

    container.querySelectorAll("[data-preset]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const preset = AssistantMount.PRESETS[btn.dataset.preset];
        if (!preset) return;

        container.querySelectorAll("[data-preset]").forEach((b) => b.classList.remove("active"));
        btn.classList.add("active");

        const settingsDetails = document.querySelector("#agent-app details.ns-settings");
        const advancedDetails = document.querySelector("#agent-app details.ns-settings-advanced");
        const routerEl = document.querySelector("#ns-router");
        const modelEl = document.querySelector("#ns-model");
        const profileNameEl = document.querySelector("#ns-profile-name");
        const keyEl = document.querySelector("#ns-key");

        if (settingsDetails) settingsDetails.open = true;
        if (advancedDetails) advancedDetails.open = true;
        if (profileNameEl) profileNameEl.value = preset.name;
        if (routerEl) {
          routerEl.value = preset.router;
          routerEl.dispatchEvent(new Event("input", { bubbles: true }));
        }
        if (modelEl) {
          modelEl.value = preset.model;
          modelEl.dispatchEvent(new Event("input", { bubbles: true }));
        }
        if (status) status.textContent = preset.note;
        if (keyEl) keyEl.focus();
      });
    });
  }

  static bindSandbox(engine) {
    const btnSearch = document.querySelector("#sandbox-scenario-search");
    const btnBook = document.querySelector("#sandbox-scenario-book");
    const btnConfirm = document.querySelector("#sandbox-scenario-confirm");
    const btnFederate = document.querySelector("#sandbox-scenario-federate");
    const form = document.querySelector("#sandbox-form");
    const input = document.querySelector("#sandbox-prompt");
    const delegateBtn = document.querySelector("#delegate-peer-btn");
    const peerUrlInput = document.querySelector("#peer-url-input");

    btnSearch?.addEventListener("click", () => {
      GuidedSandbox.run(engine, "search", "Find step-free acoustic studio spaces for 4 people and list AV gear kits.");
    });
    btnBook?.addEventListener("click", () => {
      GuidedSandbox.run(engine, "book", "Add 2 hours of Podcast Suite A and 1 4K Dual-Cam Studio Kit to my itinerary.");
    });
    btnConfirm?.addEventListener("click", () => {
      GuidedSandbox.run(engine, "confirm", "Confirm my reservation for today at 14:00 for 4 attendees under Maya Chen.");
    });
    btnFederate?.addEventListener("click", () => {
      GuidedSandbox.run(engine, "federate", "Check cross-site catering options for a 12-person HarborMesh workshop.", peerUrlInput?.value);
    });
    delegateBtn?.addEventListener("click", () => {
      const url = peerUrlInput?.value || "https://second-helping-delta.vercel.app/second_helping";
      document.querySelector("#assistant")?.scrollIntoView({ behavior: "smooth", block: "start" });
      GuidedSandbox.run(engine, "federate", `Federate capability & catering check to ${url}`, url);
    });
    form?.addEventListener("submit", (e) => {
      e.preventDefault();
      const text = (input?.value || "").trim();
      if (!text) return;
      input.value = "";
      GuidedSandbox.run(engine, GuidedSandbox.classifyPrompt(text), text, peerUrlInput?.value);
    });
  }
}

/**
 * Deterministic Zero-Key Guided Sandbox runner driven directly on the real AgentNetwork,
 * ActionRegistry, TraceBus, confirmation dialogs, and cross-site consent cards.
 */
class GuidedSandbox {
  static busy = false;

  static classifyPrompt(text) {
    const t = text.toLowerCase();
    if (/confirm|reserve|checkout|finalize/.test(t)) return "confirm";
    if (/add|book|slot|kit|laser|suite|lounge|booth|pod|deck/.test(t)) return "book";
    if (/cater|food|meal|pizza|lantern|second helping|pricing|federat|peer/.test(t)) return "federate";
    return "search";
  }

  static async run(engine, scenario, prompt, customPeerUrl = "") {
    if (GuidedSandbox.busy || !engine?.top) return;
    GuidedSandbox.busy = true;
    const msgs = document.querySelector("#ns-msgs");
    const status = document.querySelector("#assistant-status");
    const setStatus = (msg) => {
      if (status) status.textContent = msg;
    };

    try {
      const [{ runAgent }, { renderMarkdown }, { renderPresentation }] = await Promise.all([
        import("./runtime/runner.js"),
        import("./runtime/cruse-render.js"),
        import("./runtime/ui.js"),
      ]);

      const userBubble = document.createElement("div");
      userBubble.className = "ns-msg user";
      userBubble.textContent = prompt;
      msgs?.appendChild(userBubble);
      if (msgs) msgs.scrollTop = msgs.scrollHeight;

      setStatus(`Zero-Key Guided Sandbox running "${scenario}" workflow through real AgentNetwork tools…`);

      const runSpan = engine.trace.start("run", {
        origin: new URL(engine.top.base).host,
        input: prompt,
        mode: "zero-key-guided-sandbox",
      });

      const guidedLlm = GuidedSandbox.createModel(engine, scenario, prompt, customPeerUrl, runSpan);
      const ctx = {
        network: engine.top.network,
        manifest: engine.top.manifest,
        actions: engine.actions,
        baseOrigin: engine.top.base,
        displayOrigin: new URL(engine.top.base).host,
        codedToolBundleUrl: engine.top.bundleUrl,
        codedToolIntegrity: engine.top.integrity,
        llm: guidedLlm,
        sandbox: engine.sandbox,
        trace: engine.trace,
        slyData: { guided_sandbox: true },
        composition: {
          remoteCalls: 0,
          peerCalls: new Map(),
          maxRemoteCalls: 4,
          maxCallsPerPeer: 1,
          agentCalls: 0,
          maxAgentCalls: 24,
          deadline: Date.now() + 90_000,
        },
        history: [],
        turnControl: null,
        defaultModel: "guided-sandbox-local",
        isTop: true,
        frontMan: engine.top.network.findFrontMan(),
        requestConsent: (info) => engine.requestConsent(info),
        confirmWebsiteActions: (items) => engine.onActionConfirm(items),
        externalRunner: null,
        routerBaseUrl: "sandbox://guided",
        mock: false,
        publisherFunded: false,
        apiKey: "",
        modelOverride: "",
        maxSteps: 0,
      };

      const result = await runAgent(ctx, engine.top.network.findFrontMan(), prompt, runSpan, [
        `${engine.top.base}::${engine.top.network.name}`,
      ]);
      engine.trace.end(runSpan, { answerPreview: result.text.slice(0, 240) });

      const botBubble = document.createElement("div");
      botBubble.className = "ns-msg bot";
      renderMarkdown(botBubble, result.text);
      msgs?.appendChild(botBubble);
      if (result.presentation) {
        renderPresentation(msgs, result.presentation, () => false, runSpan);
      }
      if (msgs) msgs.scrollTop = msgs.scrollHeight;
      setStatus("Zero-Key Guided Sandbox turn complete — live page state & trace updated.");
    } catch (err) {
      const errBubble = document.createElement("div");
      errBubble.className = "ns-msg bot";
      errBubble.textContent = `Sandbox error: ${err.message}`;
      msgs?.appendChild(errBubble);
      setStatus(`Sandbox error: ${err.message}`);
    } finally {
      GuidedSandbox.busy = false;
    }
  }

  static createModel(engine, scenario, prompt, customPeerUrl, runSpan) {
    let conciergeStep = 0;
    let plannerStep = 0;
    let fedStep = 0;
    let latestFederatedData = null;
    let latestSpecialistSummary = "";

    const toolCall = (name, args) => ({
      content: "",
      toolCalls: [{
        id: `sb_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
        type: "function",
        function: { name, arguments: JSON.stringify(args) },
      }],
    });

    const lastToolResult = (messages) => {
      for (let i = messages.length - 1; i >= 0; i -= 1) {
        if (messages[i]?.role === "tool") {
          try {
            return JSON.parse(messages[i].content);
          } catch {
            return { raw: messages[i].content };
          }
        }
      }
      return null;
    };

    return {
      async chat({ messages }) {
        const sys = String(messages[0]?.content || "");
        const isPlanner = sys.includes("check spaces, gear kits, availability");
        const isFederation = sys.includes("query external open agentic peers");

        if (isPlanner) {
          plannerStep += 1;
          if (scenario === "search") {
            if (plannerStep === 1) {
              return toolCall("website_check_space_availability", {
                attendeeCount: 4,
                accessibilityFeature: "Step-free ADA",
                durationHours: 2,
              });
            }
            const res = lastToolResult(messages)?.result || {};
            const rows = (res.matchingSpaces || []).map((s) => `${s.name} (${s.hourlyRate}/hr, cap ${s.capacity})`).join("; ");
            return {
              content: `Matching ADA spaces for 4+ people: ${rows}. Gear kits ready: 4K Dual-Cam Studio Kit ($45/session), Portable Field Recorder Pack ($28/session), Rapid PCB & Sensor Kit ($22/session), Multi-Platform Stream Encoder ($35/session).`,
              toolCalls: [],
            };
          }

          if (scenario === "book") {
            if (plannerStep === 1) {
              return toolCall("website_add_booking_item", { id: "podcast-suite-a", quantity: 2 });
            }
            if (plannerStep === 2) {
              return toolCall("website_add_booking_item", { id: "cinema-4k-rig", quantity: 1 });
            }
            const state = lastToolResult(messages)?.result?.itinerary || App.page.itineraryState();
            return {
              content: `Added 2 hours of Podcast Suite A and 1 4K Dual-Cam Studio Kit. Live itinerary version is v${state.version} with total ${state.total}.`,
              toolCalls: [],
            };
          }

          if (scenario === "confirm") {
            if (plannerStep === 1) {
              return toolCall("website_get_hub_state", {});
            }
            const hub = lastToolResult(messages)?.result;
            if (plannerStep === 2 && (!hub?.itinerary?.items?.length)) {
              return toolCall("website_add_booking_item", { id: "podcast-suite-a", quantity: 2 });
            }
            if (plannerStep === 2 || (plannerStep === 3 && !lastToolResult(messages)?.result?.spaces)) {
              const latest = App.page.getState();
              const todayDate = latest.today.date;
              const startTime = App.page.timeField?.value || "14:00";
              const name = (App.page.nameField?.value || "").trim() || "Maya Chen";
              const attendees = Number(App.page.attendeeField?.value) || 4;
              return toolCall("website_confirm_reservation", {
                organizerName: name,
                sessionDate: todayDate,
                startTime,
                attendeeCount: attendees,
                accessibilityNeeds: "Step-free dock entry",
                expectedVersion: latest.itinerary.version,
              });
            }
            const receipt = lastToolResult(messages);
            if (receipt?.status === "cancelled") {
              return { content: "Visitor cancelled the confirmation dialog; itinerary unchanged.", toolCalls: [] };
            }
            if (receipt?.result?.ok) {
              const r = receipt.result.reservation;
              return {
                content: `Confirmed reservation ${r.reservationId} for ${r.organizerName} on ${r.sessionDate} (${r.startTime}-${r.endTime}), total ${r.total}.`,
                toolCalls: [],
              };
            }
            return {
              content: `Reservation could not proceed: ${receipt?.result?.reason || receipt?.error || "unknown"}.`,
              toolCalls: [],
            };
          }
        }

        if (isFederation) {
          fedStep += 1;
          if (fedStep === 1) {
            return toolCall("website_get_hub_state", {});
          }
          const targetUrl = customPeerUrl && /^https?:\/\//i.test(customPeerUrl)
            ? customPeerUrl
            : "https://second-helping-delta.vercel.app/second_helping";
          const targetParsed = FederationWorkbench.parseTarget(targetUrl);
          const peerHost = new URL(targetUrl).host;
          const peerLabel = engine.top.network.linkLabels?.[targetUrl] || peerHost;
          const reqPreview = "Workshop catering inquiry for 12 attendees at HarborMesh Co-Op (no personal data).";

          const decision = await engine.requestConsent({
            kind: "network",
            peerLabel,
            peerOrigin: peerHost,
            requestText: reqPreview,
            est: { totalTokens: 420, costText: "$0.00 (sandbox discovery)" },
          });

          if (decision === "decline") {
            engine.trace.note("consent", {
              parent: runSpan,
              origin: new URL(engine.top.base).host,
              peerOrigin: peerHost,
              decision: "declined",
            });
            return {
              content: `The user declined to contact ${peerHost}. HarborMesh sent zero network requests to that peer.`,
              toolCalls: [],
            };
          }

          const fetchSpan = engine.trace.start("remote_fetch", {
            parent: runSpan,
            origin: new URL(engine.top.base).host,
            peerOrigin: peerHost,
            url: targetUrl,
          });
          latestFederatedData = await FederationWorkbench.inspect(targetUrl);
          if (latestFederatedData?.ok) {
            engine.trace.end(fetchSpan, {
              network: latestFederatedData.network,
              brand: latestFederatedData.brand,
              peerOrigin: peerHost,
            });
            return {
              content: `Contacted ${peerLabel} (${targetParsed.base}, HTTP ${latestFederatedData.httpStatus}). Discovered front agent "${latestFederatedData.frontMan}", agents [${latestFederatedData.agents.join(", ")}], tools [${latestFederatedData.agentTools.join(", ") || "none"}], bridge status: ${latestFederatedData.bridgeOk ? "ready" : "unavailable"}.`,
              toolCalls: [],
            };
          }
          engine.trace.fail(fetchSpan, new Error(latestFederatedData?.error || "Fetch failed"));
          return {
            content: `Attempted to inspect ${peerLabel} (${targetUrl}) after consent, but received: ${latestFederatedData?.error || "network error"}.`,
            toolCalls: [],
          };
        }

        // Front agent: concierge
        conciergeStep += 1;
        if (conciergeStep === 1) {
          if (scenario === "federate") {
            return toolCall("external_catering_federation", { request: prompt });
          }
          return toolCall("space_and_gear_planner", { request: prompt });
        }

        const childResult = lastToolResult(messages);
        if (childResult && typeof childResult.text === "string" && childResult.text.trim()) {
          latestSpecialistSummary = childResult.text.trim();
        }
        const childText = latestSpecialistSummary || "Completed.";

        if (conciergeStep === 2 && scenario === "search") {
          const spaces = App.page.checkAvailability({ attendeeCount: 4, accessibilityFeature: "Step-free ADA" }).matchingSpaces || [];
          return toolCall("render_cruse", {
            presentation: {
              version: 1,
              components: [
                {
                  id: "accessible-spaces-table",
                  kind: "table",
                  title: "Step-Free ADA Studio Spaces (4+ Attendees)",
                  columns: ["Space", "Capacity", "Hourly Rate", "Features"],
                  rows: spaces.map((s) => [s.name, String(s.capacity), s.hourlyRate, s.features.join(", ")]),
                },
              ],
            },
          });
        }

        if (conciergeStep === 2 && scenario === "federate" && latestFederatedData?.ok) {
          return toolCall("render_cruse", {
            presentation: {
              version: 1,
              components: [
                {
                  id: "federated-peer-info",
                  kind: "info",
                  title: `Live Federated Peer: ${latestFederatedData.brand || latestFederatedData.network}`,
                  fields: {
                    "HTTP Status": `${latestFederatedData.httpStatus} OK`,
                    "Front Agent": latestFederatedData.frontMan || "unknown",
                    "Agents": latestFederatedData.agents.join(", ") || "none",
                    "Bridge Tools": latestFederatedData.agentTools.join(", ") || "none",
                  },
                },
              ],
            },
          });
        }

        return {
          content: childText,
          toolCalls: [],
        };
      },
    };
  }
}

if (typeof window !== "undefined") {
  await AssistantMount.start();
}
