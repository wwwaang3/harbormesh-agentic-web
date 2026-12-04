// Public read-only actions shared by HarborMesh Co-Op with external Open Agentic Web callers
// through its action bridge (loaded in a hidden frame via ./bridge/action-bridge.html).
// Leaves out visitor itinerary state, private emails, and booking mutations.
import { App } from "../script.js";
import { trustedHtml } from "../runtime/trusted-types.js";

/**
 * Shares public catalog, policy, and non-mutating availability reads with any peer origin ("*").
 */
class BridgeActions {
  static CALLERS = ["*"];

  static PAGE = new URL("../index.html", import.meta.url).href;

  static registerActions(actions) {
    actions.register(BridgeActions.getHubStateAction());
    actions.register(BridgeActions.checkAvailabilityAction());
  }

  static getHubStateAction() {
    return {
      name: "get_hub_state",
      description: "Read HarborMesh Co-Op public spaces, gear kits, today's date/time, bookable window, and page policies/links. Changes nothing.",
      effect: "read",
      availability: "bridge",
      callerOrigins: BridgeActions.CALLERS,
      inputSchema: {
        type: "object",
        properties: {},
        additionalProperties: false,
      },
      execute: BridgeActions.getHubState,
    };
  }

  static async getHubState() {
    const page = await BridgeActions.readPage(BridgeActions.PAGE);
    return {
      today: App.today(),
      bookableWindow: App.bookableWindow(),
      spaces: App.spacesState(),
      gearKits: App.gearState(),
      pageFacts: App.factsIn(page),
    };
  }

  static checkAvailabilityAction() {
    return {
      name: "check_space_availability",
      description: "Filter HarborMesh Co-Op studio spaces by attendee count, category, accessibility feature, date, and time. Changes nothing.",
      effect: "read",
      availability: "bridge",
      callerOrigins: BridgeActions.CALLERS,
      inputSchema: {
        type: "object",
        additionalProperties: false,
        properties: {
          category: {
            type: "string",
            enum: ["all", "Podcast & AV", "Fabrication & Laser", "Micro-Event Lounge"],
            description: "Space category filter.",
          },
          attendeeCount: {
            type: "integer",
            minimum: 1,
            maximum: 24,
            description: "Minimum required attendee capacity.",
          },
          accessibilityFeature: {
            type: "string",
            enum: ["all", "Step-free ADA", "Acoustic Isolation", "ESD & Ventilation", "Captioning & Loop"],
            description: "Required room or accessibility feature.",
          },
          sessionDate: {
            type: "string",
            maxLength: 10,
            description: "Date as YYYY-MM-DD.",
          },
          startTime: {
            type: "string",
            maxLength: 5,
            description: "Start time as HH:MM (24h).",
          },
          durationHours: {
            type: "integer",
            minimum: 1,
            maximum: 8,
            description: "Requested hours (1-8).",
          },
        },
      },
      execute: BridgeActions.checkAvailability,
    };
  }

  static checkAvailability(args) {
    // Runs on a fresh stateless App instance without reading visitor DOM state.
    const stateless = Object.create(App.prototype);
    return stateless.checkAvailability(args || {});
  }

  static async readPage(url) {
    if (typeof DOMParser === "undefined") {
      throw new Error("Reading the site's page requires a browser DOMParser.");
    }
    const response = await fetch(url);
    if (!response.ok) {
      throw new Error(`The site's page answered ${response.status}.`);
    }
    const page = new DOMParser().parseFromString(trustedHtml(await response.text()), "text/html");
    const base = page.createElement("base");
    base.href = url;
    page.head.prepend(base);
    return page;
  }
}

export const registerActions = BridgeActions.registerActions;
