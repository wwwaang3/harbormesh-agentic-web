// Registers HarborMesh Co-Op's typed operations with the browser agent runtime.
// Loaded by agent-manifest.json ("actions.module": "./site-actions.js").
// Imports ./script.js by the exact relative path index.html uses so humans and agents
// share the single App.page instance and state.
import { App } from "./script.js";

/**
 * Exposes HarborMesh Co-Op read, write, and irreversible site actions.
 */
class SiteActions {
  static registerActions(actions) {
    actions.register(SiteActions.getHubStateAction());
    actions.register(SiteActions.checkAvailabilityAction());
    actions.register(SiteActions.addBookingItemAction());
    actions.register(SiteActions.setBookingQuantitiesAction());
    actions.register(SiteActions.confirmReservationAction());
  }

  static getHubStateAction() {
    return {
      name: "get_hub_state",
      description: "Read spaces, gear kits, today's date/time, bookable window, page policies/peer links, itinerary with version, and latest reservation. Call again each turn before acting or answering.",
      effect: "read",
      inputSchema: {
        type: "object",
        properties: {},
        additionalProperties: false,
      },
      execute: SiteActions.getHubState,
    };
  }

  static getHubState() {
    return App.page.getState();
  }

  static checkAvailabilityAction() {
    return {
      name: "check_space_availability",
      description: "Read-only filter of spaces by category, attendeeCount, accessibilityFeature, sessionDate (YYYY-MM-DD), startTime (HH:MM), and durationHours (1-8). Changes nothing.",
      effect: "read",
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
            description: "Date as YYYY-MM-DD from today up to 60 days ahead.",
          },
          startTime: {
            type: "string",
            maxLength: 5,
            description: "Start time as HH:MM (24h, studio hours 08:00-21:00).",
          },
          durationHours: {
            type: "integer",
            minimum: 1,
            maximum: 8,
            description: "Requested hours (1-8).",
          },
        },
      },
      execute: SiteActions.checkAvailability,
    };
  }

  static checkAvailability(args) {
    return App.page.checkAvailability(args || {});
  }

  static addBookingItemAction() {
    return {
      name: "add_booking_item",
      description: "Call it only when the visitor asks, with an id from website_get_hub_state. Adds hours (for spaces) or kits (for gear) to the live itinerary and returns the new version. Does not confirm.",
      effect: "write",
      inputSchema: {
        type: "object",
        additionalProperties: false,
        required: ["id", "quantity"],
        properties: {
          id: {
            type: "string",
            enum: App.page.catalogIds(),
            description: "Space or gear kit id from website_get_hub_state.",
          },
          quantity: {
            type: "integer",
            minimum: 1,
            maximum: 8,
            description: "Hours for a space (1-8) or kit count for gear.",
          },
        },
      },
      execute: SiteActions.addBookingItem,
    };
  }

  static addBookingItem(args) {
    return App.page.addItem(args.id, args.quantity);
  }

  static setBookingQuantitiesAction() {
    return {
      name: "set_booking_quantities",
      description: "Call it only when the visitor asks to change or remove itinerary items. Sets exact hours/quantities per listed id (0 removes). Checks all lines before changing any.",
      effect: "write",
      inputSchema: {
        type: "object",
        additionalProperties: false,
        required: ["items"],
        properties: {
          items: {
            type: "array",
            minItems: 1,
            maxItems: App.allCatalogIds().length,
            description: "Lines to update.",
            items: {
              type: "object",
              additionalProperties: false,
              required: ["id", "quantity"],
              properties: {
                id: {
                  type: "string",
                  enum: App.page.catalogIds(),
                  description: "Space or gear kit id.",
                },
                quantity: {
                  type: "integer",
                  minimum: 0,
                  maximum: 8,
                  description: "Exact hours/kits (0 removes).",
                },
              },
            },
          },
        },
      },
      execute: SiteActions.setBookingQuantities,
    };
  }

  static setBookingQuantities(args) {
    return App.page.setQuantities(args.items);
  }

  static confirmReservationAction() {
    return {
      name: "confirm_reservation",
      description: "Confirm the current itinerary reservation. First ask for organizerName, sessionDate (YYYY-MM-DD), startTime (HH:MM), and attendeeCount (optional organizerEmail and accessibilityNeeds). In the turn you call it, call website_get_hub_state first for expectedVersion. Browser asks visitor to confirm.",
      effect: "irreversible",
      inputSchema: {
        type: "object",
        additionalProperties: false,
        required: ["organizerName", "sessionDate", "startTime", "attendeeCount", "expectedVersion"],
        properties: {
          organizerName: {
            type: "string",
            maxLength: 80,
            description: "Organizer name given by visitor.",
          },
          organizerEmail: {
            type: "string",
            maxLength: 120,
            description: "Optional contact email (never shared externally).",
          },
          sessionDate: {
            type: "string",
            maxLength: 10,
            description: "Session date YYYY-MM-DD.",
          },
          startTime: {
            type: "string",
            maxLength: 5,
            description: "Start time HH:MM (24h, 08:00-20:00).",
          },
          attendeeCount: {
            type: "integer",
            minimum: 1,
            maximum: 24,
            description: "Total attendees (must fit booked rooms).",
          },
          accessibilityNeeds: {
            type: "string",
            maxLength: 240,
            description: "Optional accessibility or room setup notes.",
          },
          expectedVersion: {
            type: "integer",
            minimum: 0,
            description: "Latest itinerary version from website_get_hub_state or last cart write in this turn.",
          },
        },
      },
      execute: SiteActions.confirmReservation,
    };
  }

  static confirmReservation(args) {
    return App.page.confirmReservation(args);
  }
}

export const registerActions = SiteActions.registerActions;
