// HarborMesh Co-Op application logic: studio spaces, gear kits, capacity & accessibility
// filters, itinerary cart with version counter, reservation checks, WebMCP progressive
// registration, and live cross-site Open Agentic Web capability inspection.
//
// Both the manual HTML UI and the agent runtime (site-actions.js / site.js) call the
// exact same methods on App.page so human and agent edits stay synchronized.

/**
 * Runs the HarborMesh Co-Op studio & makerspace booking page.
 */
export class App {
  /**
   * Bookable studio spaces and prototyping bays. Hourly rates in integer USD cents.
   */
  static SPACES = [
    {
      id: "podcast-suite-a",
      kind: "space",
      name: "Podcast Suite A",
      category: "Podcast & AV",
      unitLabel: "hour",
      price: 6500,
      capacity: 4,
      maxHours: 8,
      features: ["Step-free ADA", "Acoustic Isolation", "Captioning & Loop"],
      equipment: "Rodecaster Pro II, 4x Shure SM7B mics, acoustic glass booth, dual monitor arm",
      safetyNote: "Headphone volume limiter active; XLR stems exported to your USB-C drive.",
    },
    {
      id: "laser-prototyping-bay",
      kind: "space",
      name: "Laser & Prototyping Bay",
      category: "Fabrication & Laser",
      unitLabel: "hour",
      price: 5500,
      capacity: 6,
      maxHours: 8,
      features: ["Step-free ADA", "ESD & Ventilation"],
      equipment: "60W CO2 Laser cutter, Prusa MK4S, HEPA fume extractor, 4-channel oscilloscope",
      safetyNote: "Mandatory 5-minute fume-hood orientation and closed-toe shoes on arrival.",
    },
    {
      id: "harbor-lounge",
      kind: "space",
      name: "Harbor Co-Working Lounge",
      category: "Micro-Event Lounge",
      unitLabel: "hour",
      price: 11000,
      capacity: 24,
      maxHours: 8,
      features: ["Step-free ADA", "Captioning & Loop"],
      equipment: "Modular 24-seat event deck, 4K laser projector, PA mics, kitchenette pass-through",
      safetyNote: "Outside food allowed via federated catering peers; no open flames inside.",
    },
    {
      id: "foley-vocal-booth",
      kind: "space",
      name: "Foley & Vocal Isolation Booth",
      category: "Podcast & AV",
      unitLabel: "hour",
      price: 4800,
      capacity: 2,
      maxHours: 8,
      features: ["Acoustic Isolation"],
      equipment: "Neumann TLM 103, Audient iD44, isolated floating floor, talkback intercom",
      safetyNote: "Narrow acoustic airlock entry (not step-free); ideal for solo/duo voiceover.",
    },
    {
      id: "electronics-bench-pod",
      kind: "space",
      name: "Electronics & PCB Bench Pod",
      category: "Fabrication & Laser",
      unitLabel: "hour",
      price: 3200,
      capacity: 4,
      maxHours: 8,
      features: ["Step-free ADA", "ESD & Ventilation"],
      equipment: "ESD-safe mat, Hakko hot-air rework station, Saleae logic analyzer, 30V dual PSU",
      safetyNote: "Lead-free solder and ESD wrist straps provided at bench.",
    },
    {
      id: "screening-deck",
      kind: "space",
      name: "Waterfront Demo & Screening Deck",
      category: "Micro-Event Lounge",
      unitLabel: "hour",
      price: 8500,
      capacity: 16,
      maxHours: 8,
      features: ["Step-free ADA", "Acoustic Isolation", "Captioning & Loop"],
      equipment: "65-inch calibrated OLED display, ATEM switcher, tiered studio seating",
      safetyNote: "Includes wireless presenter clicker and live auto-captioning feed.",
    },
  ];

  /**
   * Add-on AV, recording, and electronics gear kits. Flat per-session fee in cents.
   */
  static GEAR_KITS = [
    {
      id: "cinema-4k-rig",
      kind: "gear",
      name: "4K Dual-Cam Studio Kit",
      category: "AV Gear Kit",
      unitLabel: "session",
      price: 4500,
      stock: 3,
      equipment: "2x Sony FX30 cinema bodies, 24-70mm f/2.8 lenses, dual C-stands & key lights",
    },
    {
      id: "field-recorder-pack",
      kind: "gear",
      name: "Portable Field Recorder Pack",
      category: "AV Gear Kit",
      unitLabel: "session",
      price: 2800,
      stock: 4,
      equipment: "Zoom F6 32-bit float recorder, 2x wireless lavaliers, carbon boom pole",
    },
    {
      id: "pcb-proto-kit",
      kind: "gear",
      name: "Rapid PCB & Sensor Kit",
      category: "Maker Gear Kit",
      unitLabel: "session",
      price: 2200,
      stock: 5,
      equipment: "RP2040/ESP32 dev boards, logic probe set, lead-free solder consumables",
    },
    {
      id: "hybrid-stream-encoder",
      kind: "gear",
      name: "Multi-Platform Stream Encoder",
      category: "AV Gear Kit",
      unitLabel: "session",
      price: 3500,
      stock: 2,
      equipment: "ATEM Mini Extreme ISO, hardware NDI bridge, backup SSD recorder",
    },
  ];

  /**
   * Page-only facts read from DOM elements so HTML and agent tool state stay identical.
   */
  static FACTS = {
    demo: "hub-demo-note",
    openingHours: "hub-hours",
    location: "hub-location",
    accessibility: "hub-accessibility",
    cateringPolicy: "hub-catering-policy",
    federatedPeers: "hub-federation-links",
  };

  static OPEN_HOUR = 8;
  static CLOSE_HOUR = 21;
  static MAX_DAYS_AHEAD = 60;
  static MAX_ATTENDEES = 24;
  static DATE_RE = /^\d{4}-\d{2}-\d{2}$/;
  static TIME_RE = /^([01]\d|2[0-3]):[0-5]\d$/;
  static EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

  /**
   * Singleton page controller shared with site-actions.js and site.js.
   */
  static page = null;

  /**
   * Fixed clock override for deterministic tests, e.g. "2026-12-04T10:30:00".
   */
  static fixedNow = null;

  constructor() {
    this.itinerary = new Map(); // id -> quantity (hours for space, kits for gear)
    this.version = 0;
    this.latestReservation = null;
    this.filters = {
      category: "all",
      minCapacity: 1,
      feature: "all",
    };

    this.spacesGrid = document.querySelector("#spaces-grid");
    this.gearGrid = document.querySelector("#gear-grid");
    this.itineraryList = document.querySelector("#itinerary-items");
    this.form = document.querySelector("#booking-form");
    this.nameField = document.querySelector("#organizer-name");
    this.emailField = document.querySelector("#organizer-email");
    this.dateField = document.querySelector("#session-date");
    this.timeField = document.querySelector("#start-time");
    this.attendeeField = document.querySelector("#attendee-count");
    this.notesField = document.querySelector("#accessibility-needs");
    this.confirmation = document.querySelector("#confirmation");
  }

  static now() {
    return App.fixedNow === null ? new Date() : new Date(App.fixedNow);
  }

  static formatDateISO(date) {
    const y = date.getFullYear();
    const m = String(date.getMonth() + 1).padStart(2, "0");
    const d = String(date.getDate()).padStart(2, "0");
    return `${y}-${m}-${d}`;
  }

  static formatDateReadable(date) {
    return new Intl.DateTimeFormat("en-US", {
      weekday: "short",
      month: "short",
      day: "numeric",
      year: "numeric",
    }).format(date);
  }

  static today() {
    const now = App.now();
    const hh = String(now.getHours()).padStart(2, "0");
    const mm = String(now.getMinutes()).padStart(2, "0");
    return {
      date: App.formatDateISO(now),
      day: App.formatDateReadable(now),
      time: `${hh}:${mm}`,
    };
  }

  static bookableWindow() {
    const start = App.now();
    const end = new Date(start.getTime());
    end.setDate(end.getDate() + App.MAX_DAYS_AHEAD);
    return {
      fromDate: App.formatDateISO(start),
      fromReadable: App.formatDateReadable(start),
      toDate: App.formatDateISO(end),
      toReadable: App.formatDateReadable(end),
      openTime: "08:00",
      closeTime: "21:00",
    };
  }

  static money(cents) {
    return new Intl.NumberFormat("en-US", {
      style: "currency",
      currency: "USD",
    }).format(cents / 100);
  }

  static plain(text) {
    return String(text || "").replace(/\s+/g, " ").trim();
  }

  static refusal(reason, field) {
    return { ok: false, reason, field };
  }

  static findCatalogItem(id) {
    for (const space of App.SPACES) {
      if (space.id === id) return space;
    }
    for (const kit of App.GEAR_KITS) {
      if (kit.id === id) return kit;
    }
    return null;
  }

  static allCatalogIds() {
    return [
      ...App.SPACES.map((s) => s.id),
      ...App.GEAR_KITS.map((k) => k.id),
    ];
  }

  static element(tag, text, className) {
    const node = document.createElement(tag);
    if (text !== undefined) node.textContent = text;
    if (className) node.className = className;
    return node;
  }

  static button(text, label, handler, className = "") {
    const node = App.element("button", text, className || undefined);
    node.type = "button";
    node.setAttribute("aria-label", label);
    node.addEventListener("click", handler);
    return node;
  }

  static createSpaceIcon(category) {
    const ns = "http://www.w3.org/2000/svg";
    const svg = typeof document.createElementNS === "function"
      ? document.createElementNS(ns, "svg")
      : document.createElement("svg");
    svg.setAttribute("viewBox", "0 0 24 24");
    svg.setAttribute("width", "22");
    svg.setAttribute("height", "22");
    svg.setAttribute("aria-hidden", "true");
    const path = typeof document.createElementNS === "function"
      ? document.createElementNS(ns, "path")
      : document.createElement("path");
    path.setAttribute("fill", "none");
    path.setAttribute("stroke", "#0F766E");
    path.setAttribute("stroke-width", "1.8");
    path.setAttribute("stroke-linecap", "round");
    path.setAttribute("stroke-linejoin", "round");
    if (category === "Podcast & AV") {
      path.setAttribute("d", "M12 3a3 3 0 0 1 3 3v6a3 3 0 0 1-6 0V6a3 3 0 0 1 3-3zm7 9a7 7 0 0 1-14 0m7 7v3m-4 0h8");
    } else if (category === "Fabrication & Laser") {
      path.setAttribute("d", "M4 7h16M7 7v10m10-10v10M5 17h14M12 7v5m-2 0h4");
    } else {
      path.setAttribute("d", "M3 10h18v9H3zM7 10V6h10v4M8 14h8");
    }
    svg.appendChild(path);
    return svg;
  }

  start() {
    const catSelect = document.querySelector("#filter-category");
    const capSelect = document.querySelector("#filter-capacity");
    const featSelect = document.querySelector("#filter-feature");
    const resetBtn = document.querySelector("#reset-filters");

    catSelect.addEventListener("change", () => {
      this.filters.category = catSelect.value || "all";
      this.renderSpaces();
    });
    capSelect.addEventListener("change", () => {
      this.filters.minCapacity = Number(capSelect.value) || 1;
      this.renderSpaces();
    });
    featSelect.addEventListener("change", () => {
      this.filters.feature = featSelect.value || "all";
      this.renderSpaces();
    });
    resetBtn.addEventListener("click", () => {
      this.filters = { category: "all", minCapacity: 1, feature: "all" };
      catSelect.value = "all";
      capSelect.value = "1";
      featSelect.value = "all";
      this.renderSpaces();
    });

    const todayIso = App.today().date;
    if (!this.dateField.value) {
      this.dateField.value = todayIso;
    }
    this.dateField.min = todayIso;
    this.dateField.max = App.bookableWindow().toDate;
    if (!this.timeField.value) {
      this.timeField.value = "10:00";
    }
    if (!this.attendeeField.value) {
      this.attendeeField.value = "4";
    }

    this.form.addEventListener("input", this.clearValidity.bind(this));
    this.form.addEventListener("submit", this.onSubmit.bind(this));

    this.renderSpaces();
    this.renderGear();
    this.renderItinerary();
  }

  catalogIds() {
    return App.allCatalogIds();
  }

  static spacesState() {
    return App.SPACES.map((space) => ({
      id: space.id,
      kind: space.kind,
      name: space.name,
      category: space.category,
      hourlyRate: App.money(space.price),
      hourlyRateCents: space.price,
      capacity: space.capacity,
      maxHours: space.maxHours,
      features: [...space.features],
      equipment: space.equipment,
      safetyNote: space.safetyNote,
    }));
  }

  static gearState() {
    return App.GEAR_KITS.map((kit) => ({
      id: kit.id,
      kind: kit.kind,
      name: kit.name,
      category: kit.category,
      sessionFee: App.money(kit.price),
      sessionFeeCents: kit.price,
      stock: kit.stock,
      equipment: kit.equipment,
    }));
  }

  static fact(element) {
    const links = [];
    for (const link of element.querySelectorAll("a")) {
      links.push({
        text: App.plain(link.textContent),
        href: link.href,
      });
    }
    return {
      text: App.plain(element.textContent),
      links,
    };
  }

  static factsIn(doc) {
    const facts = {};
    for (const [topic, id] of Object.entries(App.FACTS)) {
      facts[topic] = App.fact(doc.querySelector(`#${id}`));
    }
    return facts;
  }

  pageFacts() {
    return App.factsIn(document);
  }

  itineraryTotalCents() {
    let total = 0;
    for (const [id, quantity] of this.itinerary) {
      const item = App.findCatalogItem(id);
      if (item) total += item.price * quantity;
    }
    return total;
  }

  bookedSpaceCapacity() {
    let cap = 0;
    let hasSpace = false;
    for (const [id] of this.itinerary) {
      const item = App.findCatalogItem(id);
      if (item && item.kind === "space") {
        hasSpace = true;
        cap += item.capacity;
      }
    }
    return hasSpace ? cap : null;
  }

  bookedMaxHours() {
    let maxH = 0;
    for (const [id, quantity] of this.itinerary) {
      const item = App.findCatalogItem(id);
      if (item && item.kind === "space") {
        maxH = Math.max(maxH, quantity);
      }
    }
    return maxH;
  }

  itineraryLines() {
    const lines = [];
    for (const [id, quantity] of this.itinerary) {
      const item = App.findCatalogItem(id);
      if (!item) continue;
      lines.push({
        id: item.id,
        kind: item.kind,
        name: item.name,
        quantity,
        unitLabel: item.unitLabel,
        unitPrice: App.money(item.price),
        lineTotal: App.money(item.price * quantity),
      });
    }
    return lines;
  }

  itineraryState() {
    const cap = this.bookedSpaceCapacity();
    return {
      version: this.version,
      items: this.itineraryLines(),
      bookedSpaceCapacity: cap,
      totalCents: this.itineraryTotalCents(),
      total: App.money(this.itineraryTotalCents()),
    };
  }

  getState() {
    return {
      today: App.today(),
      bookableWindow: App.bookableWindow(),
      spaces: App.spacesState(),
      gearKits: App.gearState(),
      pageFacts: this.pageFacts(),
      itinerary: this.itineraryState(),
      latestReservation: this.latestReservation === null
        ? null
        : JSON.parse(JSON.stringify(this.latestReservation)),
    };
  }

  /**
   * Read-only filtered space & availability check that leaves page state untouched.
   */
  checkAvailability(query = {}) {
    const category = query.category || "all";
    const minCapacity = query.attendeeCount !== undefined
      ? Number(query.attendeeCount)
      : (query.minCapacity !== undefined ? Number(query.minCapacity) : 1);
    const feature = query.accessibilityFeature || "all";
    const durationHours = query.durationHours !== undefined ? Number(query.durationHours) : 2;
    const sessionDate = query.sessionDate ? String(query.sessionDate).trim() : App.today().date;
    const startTime = query.startTime ? String(query.startTime).trim() : "10:00";

    if (!Number.isInteger(minCapacity) || minCapacity < 1 || minCapacity > App.MAX_ATTENDEES) {
      return App.refusal(`Attendee count must be a whole number from 1 to ${App.MAX_ATTENDEES}.`, "attendeeCount");
    }
    if (!Number.isInteger(durationHours) || durationHours < 1 || durationHours > 8) {
      return App.refusal("Duration must be a whole number from 1 to 8 hours.", "durationHours");
    }
    const dateError = App.validateDate(sessionDate);
    if (dateError) {
      return App.refusal(dateError, "sessionDate");
    }
    const timeCheck = App.validateWindowTime(startTime, durationHours);
    if (!timeCheck.ok) {
      return App.refusal(timeCheck.reason, "startTime");
    }

    const matchingSpaces = App.SPACES.filter((space) => {
      if (category !== "all" && space.category !== category) return false;
      if (space.capacity < minCapacity) return false;
      if (feature !== "all" && !space.features.includes(feature)) return false;
      return true;
    }).map((space) => ({
      id: space.id,
      name: space.name,
      category: space.category,
      capacity: space.capacity,
      hourlyRate: App.money(space.price),
      estimatedSessionTotal: App.money(space.price * durationHours),
      features: [...space.features],
      equipment: space.equipment,
      safetyNote: space.safetyNote,
    }));

    return {
      ok: true,
      query: {
        category,
        attendeeCount: minCapacity,
        accessibilityFeature: feature,
        sessionDate,
        startTime,
        endTime: timeCheck.endTime,
        durationHours,
      },
      matchingSpaces,
      gearKits: App.gearState(),
      cateringNote: "HarborMesh has no in-house kitchen; catering questions can be federated to external food peers after consent.",
    };
  }

  static validateDate(dateStr) {
    if (!App.DATE_RE.test(dateStr)) {
      return "Give sessionDate as YYYY-MM-DD, such as 2026-12-06.";
    }
    const parsed = new Date(`${dateStr}T00:00:00`);
    if (Number.isNaN(parsed.getTime()) || App.formatDateISO(parsed) !== dateStr) {
      return `The date "${dateStr}" is not a real calendar date.`;
    }
    const window = App.bookableWindow();
    if (dateStr < window.fromDate) {
      return `Bookings cannot be in the past; earliest date is ${window.fromDate} (${window.fromReadable}).`;
    }
    if (dateStr > window.toDate) {
      return `Bookings open up to ${App.MAX_DAYS_AHEAD} days ahead (latest ${window.toDate}, ${window.toReadable}).`;
    }
    return null;
  }

  static validateWindowTime(timeStr, hours = 1) {
    if (!App.TIME_RE.test(timeStr)) {
      return { ok: false, reason: "Give startTime as HH:MM on a 24-hour clock, such as 14:00." };
    }
    const [hh, mm] = timeStr.split(":").map(Number);
    const startMins = hh * 60 + mm;
    const openMins = App.OPEN_HOUR * 60;
    const closeMins = App.CLOSE_HOUR * 60;
    if (startMins < openMins || startMins >= closeMins) {
      return { ok: false, reason: "Studio hours are 08:00 to 21:00 daily; choose a start time between 08:00 and 20:00." };
    }
    const endMins = startMins + hours * 60;
    if (endMins > closeMins) {
      return {
        ok: false,
        reason: `A ${hours}-hour session starting at ${timeStr} runs past closing time (21:00). Choose an earlier start time or fewer hours.`,
      };
    }
    const endH = String(Math.floor(endMins / 60)).padStart(2, "0");
    const endM = String(endMins % 60).padStart(2, "0");
    return { ok: true, endTime: `${endH}:${endM}` };
  }

  static checkLines(lines) {
    if (!Array.isArray(lines) || lines.length === 0) {
      return App.refusal("Provide at least one space or gear kit item.", "items");
    }
    const seen = new Set();
    for (const line of lines) {
      const item = App.findCatalogItem(line?.id);
      if (!item) {
        return App.refusal(`No studio space or gear kit has id "${line?.id}".`, "id");
      }
      if (seen.has(item.id)) {
        return App.refusal(`List "${item.id}" only once.`, "id");
      }
      seen.add(item.id);
      if (!Number.isInteger(line.quantity) || line.quantity < 0) {
        return App.refusal("Give each quantity or hour count as a whole number 0 or greater.", "quantity");
      }
      const maxAllowed = item.kind === "space" ? item.maxHours : item.stock;
      if (line.quantity > maxAllowed) {
        return App.refusal(
          `${item.name} allows up to ${maxAllowed} ${item.unitLabel}(s) per booking.`,
          "quantity",
        );
      }
    }
    return null;
  }

  setQuantities(lines) {
    const refused = App.checkLines(lines);
    if (refused !== null) return refused;

    const statusNotes = [];
    for (const line of lines) {
      const item = App.findCatalogItem(line.id);
      if (line.quantity > 0) {
        this.itinerary.set(item.id, line.quantity);
      } else {
        this.itinerary.delete(item.id);
      }
      statusNotes.push(`${item.name}: ${line.quantity} ${item.unitLabel}(s).`);
    }
    this.version += 1;
    this.renderItinerary();
    document.querySelector("#booking-status").textContent =
      `${statusNotes.join(" ")} Total ${App.money(this.itineraryTotalCents())}.`;
    return {
      ok: true,
      itinerary: this.itineraryState(),
    };
  }

  addItem(id, quantity) {
    const item = App.findCatalogItem(id);
    if (!item) {
      return App.refusal(`No studio space or gear kit has id "${id}".`, "id");
    }
    if (!Number.isInteger(quantity) || quantity < 1) {
      return App.refusal("Quantity or hours must be a whole number of 1 or more.", "quantity");
    }
    const nextQty = (this.itinerary.get(id) || 0) + quantity;
    return this.setQuantities([{ id, quantity: nextQty }]);
  }

  changeQuantity(id, delta) {
    const nextQty = Math.max(0, (this.itinerary.get(id) || 0) + delta);
    return this.setQuantities([{ id, quantity: nextQty }]);
  }

  stepFromButton(id, delta) {
    const label = this.focusedItineraryLabel();
    this.changeQuantity(id, delta);
    this.restoreItineraryFocus(label);
  }

  removeFromButton(id) {
    const label = this.focusedItineraryLabel();
    this.setQuantities([{ id, quantity: 0 }]);
    this.restoreItineraryFocus(label);
  }

  focusedItineraryLabel() {
    const active = document.activeElement;
    if (active && this.itineraryList.contains(active)) {
      return active.getAttribute("aria-label");
    }
    return null;
  }

  restoreItineraryFocus(label) {
    if (!label) return;
    let next = null;
    for (const btn of this.itineraryList.querySelectorAll("button")) {
      if (!next && btn.getAttribute("aria-label") === label) {
        next = btn;
      }
    }
    (next || this.nameField).focus();
  }

  renderSpaces() {
    const filtered = App.SPACES.filter((space) => {
      if (this.filters.category !== "all" && space.category !== this.filters.category) return false;
      if (space.capacity < this.filters.minCapacity) return false;
      if (this.filters.feature !== "all" && !space.features.includes(this.filters.feature)) return false;
      return true;
    });

    const summary = document.querySelector("#spaces-summary");
    summary.textContent = `Showing ${filtered.length} of ${App.SPACES.length} studio bays`
      + (this.filters.category !== "all" ? ` · ${this.filters.category}` : "")
      + (this.filters.minCapacity > 1 ? ` · ${this.filters.minCapacity}+ people` : "")
      + (this.filters.feature !== "all" ? ` · ${this.filters.feature}` : "");

    const cards = [];
    for (const space of filtered) {
      const card = App.element("article", undefined, "space-card");
      const top = App.element("div", undefined, "space-top");
      const titleGroup = App.element("div", undefined, "space-title-group");
      const iconWrap = App.element("div", undefined, "space-icon");
      iconWrap.append(App.createSpaceIcon(space.category));
      const titles = App.element("div");
      titles.append(
        App.element("h3", space.name),
        App.element("span", space.category, "space-cat"),
      );
      titleGroup.append(iconWrap, titles);
      top.append(titleGroup, App.element("strong", `${App.money(space.price)}/hr`, "space-price"));

      const tags = App.element("div", undefined, "tag-row");
      tags.append(App.element("span", `Up to ${space.capacity} people`, "tag-chip cap"));
      for (const feat of space.features) {
        tags.append(App.element("span", feat, "tag-chip"));
      }

      const actions = App.element("div", undefined, "space-actions");
      actions.append(
        App.button("Add 1h", `Add 1 hour of ${space.name}`, this.stepFromButton.bind(this, space.id, 1), "btn-ghost"),
        App.button("Add 2h Slot", `Add 2 hours of ${space.name}`, this.stepFromButton.bind(this, space.id, 2), "btn-add"),
      );

      card.append(
        top,
        App.element("p", space.equipment, "space-equip"),
        tags,
        actions,
      );
      cards.push(card);
    }
    this.spacesGrid.replaceChildren(...cards);
  }

  renderGear() {
    const cards = [];
    for (const kit of App.GEAR_KITS) {
      const card = App.element("article", undefined, "gear-card");
      const top = App.element("div", undefined, "gear-top");
      top.append(
        App.element("h3", kit.name),
        App.element("strong", `${App.money(kit.price)}/session`, "space-price"),
      );
      const actions = App.element("div", undefined, "space-actions");
      actions.append(
        App.element("span", `${kit.stock} kits ready`, "tag-chip"),
        App.button("Add Gear Kit", `Add ${kit.name}`, this.stepFromButton.bind(this, kit.id, 1), "btn-add"),
      );
      card.append(top, App.element("p", kit.equipment, "space-equip"), actions);
      cards.push(card);
    }
    this.gearGrid.replaceChildren(...cards);
  }

  renderItinerary() {
    const rows = [];
    for (const [id, quantity] of this.itinerary) {
      const item = App.findCatalogItem(id);
      if (!item) continue;
      const li = App.element("li");
      const line = App.element("div", undefined, "itinerary-line");
      line.append(
        App.element("strong", item.name),
        App.element("span", App.money(item.price * quantity)),
      );
      const controls = App.element("div", undefined, "qty-controls");
      const dec = App.button("-", `Decrease ${item.name}`, this.stepFromButton.bind(this, id, -1));
      const qtySpan = App.element("span", `${quantity} ${item.unitLabel}${quantity > 1 ? "s" : ""}`);
      const inc = App.button("+", `Increase ${item.name}`, this.stepFromButton.bind(this, id, 1));
      const rem = App.button("Remove", `Remove ${item.name}`, this.removeFromButton.bind(this, id), "remove");
      controls.append(dec, qtySpan, inc, rem);
      li.append(line, controls);
      rows.push(li);
    }
    this.itineraryList.replaceChildren(...rows);

    const cap = this.bookedSpaceCapacity();
    document.querySelector("#empty-itinerary").hidden = this.itinerary.size > 0;
    document.querySelector("#itinerary-version").textContent = `v${this.version}`;
    document.querySelector("#itinerary-capacity").textContent =
      cap === null ? "Gear-only (no room limit)" : `Up to ${cap} people`;
    document.querySelector("#itinerary-total").textContent = App.money(this.itineraryTotalCents());
    document.querySelector("#confirm-booking").disabled = this.itinerary.size === 0;
  }

  /**
   * Read-only reservation check used by both confirmation dialog preview and confirmReservation().
   */
  checkReservation(details) {
    if (!this.itinerary.size) {
      return App.refusal("Your itinerary is empty. Add a studio space or gear kit first.", "itinerary");
    }
    if (details.expectedVersion !== this.version) {
      return App.refusal(
        "The itinerary changed since it was last read. Read the hub state again before confirming.",
        "expectedVersion",
      );
    }
    const organizerName = String(details.organizerName || "").trim();
    if (!organizerName) {
      return App.refusal("Please enter the organizer name.", "organizerName");
    }
    const organizerEmail = String(details.organizerEmail || "").trim();
    if (organizerEmail && !App.EMAIL_RE.test(organizerEmail)) {
      return App.refusal("Please enter a valid contact email or leave it blank.", "organizerEmail");
    }
    const sessionDate = String(details.sessionDate || "").trim();
    const dateErr = App.validateDate(sessionDate);
    if (dateErr) {
      return App.refusal(dateErr, "sessionDate");
    }
    const startTime = String(details.startTime || "").trim();
    const maxHours = Math.max(1, this.bookedMaxHours());
    const timeCheck = App.validateWindowTime(startTime, maxHours);
    if (!timeCheck.ok) {
      return App.refusal(timeCheck.reason, "startTime");
    }
    const attendeeCount = Number(details.attendeeCount);
    if (!Number.isInteger(attendeeCount) || attendeeCount < 1 || attendeeCount > App.MAX_ATTENDEES) {
      return App.refusal(`Attendee count must be a whole number from 1 to ${App.MAX_ATTENDEES}.`, "attendeeCount");
    }
    const cap = this.bookedSpaceCapacity();
    if (cap !== null && attendeeCount > cap) {
      return App.refusal(
        `Your booked space capacity is ${cap} attendees, which is smaller than ${attendeeCount}. Add a larger space or reduce attendees.`,
        "attendeeCount",
      );
    }
    const accessibilityNeeds = String(details.accessibilityNeeds || "").trim();
    return {
      ok: true,
      organizerName,
      organizerEmail,
      sessionDate,
      startTime,
      endTime: timeCheck.endTime,
      attendeeCount,
      accessibilityNeeds,
      items: this.itineraryLines(),
      capacityLimit: cap,
      totalCents: this.itineraryTotalCents(),
      total: App.money(this.itineraryTotalCents()),
    };
  }

  confirmReservation(details) {
    const check = this.checkReservation(details);
    if (!check.ok) return check;

    const reservation = {
      reservationId: `HM-${App.now().getTime()}`,
      organizerName: check.organizerName,
      organizerEmail: check.organizerEmail,
      sessionDate: check.sessionDate,
      startTime: check.startTime,
      endTime: check.endTime,
      attendeeCount: check.attendeeCount,
      accessibilityNeeds: check.accessibilityNeeds || "Standard studio setup",
      items: check.items,
      total: check.total,
      totalCents: check.totalCents,
    };

    document.querySelector("#confirmation-summary").textContent =
      `${reservation.organizerName}, reservation ${reservation.reservationId} is confirmed for ${reservation.sessionDate} (${reservation.startTime}–${reservation.endTime}, ${reservation.attendeeCount} attendee(s)).`;

    const listRows = reservation.items.map((line) =>
      App.element("li", `${line.quantity} x ${line.name} — ${line.lineTotal}`),
    );
    document.querySelector("#confirmation-items").replaceChildren(...listRows);
    document.querySelector("#confirmation-total").textContent = `Total: ${reservation.total}`;
    document.querySelector("#confirmation-meta").textContent =
      `Notes: ${reservation.accessibilityNeeds}. Simulated browser receipt — no payment processed.`;

    this.latestReservation = reservation;
    this.itinerary.clear();
    this.version += 1;
    this.renderItinerary();

    // Clear prior custom validity errors without erasing what the visitor typed or moving focus.
    this.nameField.setCustomValidity("");
    this.emailField.setCustomValidity("");
    this.dateField.setCustomValidity("");
    this.timeField.setCustomValidity("");
    this.attendeeField.setCustomValidity("");
    this.confirmation.hidden = false;

    return {
      ok: true,
      reservation: JSON.parse(JSON.stringify(reservation)),
      itinerary: this.itineraryState(),
    };
  }

  formField(field) {
    if (field === "organizerName") return this.nameField;
    if (field === "organizerEmail") return this.emailField;
    if (field === "sessionDate") return this.dateField;
    if (field === "startTime") return this.timeField;
    if (field === "attendeeCount") return this.attendeeField;
    return null;
  }

  clearValidity(event) {
    if (event?.target?.setCustomValidity) {
      event.target.setCustomValidity("");
    }
  }

  onSubmit(event) {
    event.preventDefault();
    if (!this.itinerary.size) return;

    const result = this.confirmReservation({
      organizerName: this.nameField.value,
      organizerEmail: this.emailField.value,
      sessionDate: this.dateField.value,
      startTime: this.timeField.value,
      attendeeCount: Number(this.attendeeField.value),
      accessibilityNeeds: this.notesField.value,
      expectedVersion: this.version,
    });

    if (!result.ok) {
      const target = this.formField(result.field);
      if (target) {
        target.setCustomValidity(result.reason);
        this.form.reportValidity();
      } else {
        document.querySelector("#booking-status").textContent = result.reason;
      }
      return;
    }

    this.form.reset();
    this.dateField.value = App.today().date;
    this.timeField.value = "10:00";
    this.attendeeField.value = "4";
    this.confirmation.focus();
  }
}

/**
 * Browser-only Cross-Site Federation Inspector, Discovery Registry, and WebMCP hooks.
 */
export class FederationWorkbench {
  static DISCOVERY_FILES = [
    { label: "Agent Site Manifest", path: "./agent-manifest.json" },
    { label: "Resolved Agent Network (.json)", path: "./harbormesh_coop.network.json" },
    { label: "Canonical Network (.hocon)", path: "./harbormesh_coop.hocon" },
    { label: "Peer Links Map", path: "./links.json" },
    { label: "MCP Discovery Descriptor", path: "./agent-mcp.json" },
    { label: "Well-Known Link Descriptor", path: "./.well-known/nsdeploy.json" },
    { label: "Cross-Site Action Bridge", path: "./bridge/action-bridge.html" },
  ];

  static REGISTERED_ACTIONS = [
    { name: "get_hub_state", effect: "read", scope: "local + bridge", callers: "*" },
    { name: "check_space_availability", effect: "read", scope: "local + bridge", callers: "*" },
    { name: "add_booking_item", effect: "write", scope: "local-only", callers: "self" },
    { name: "set_booking_quantities", effect: "write", scope: "local-only", callers: "self" },
    { name: "confirm_reservation", effect: "irreversible", scope: "local-only (confirm gate)", callers: "self" },
  ];

  static start() {
    FederationWorkbench.renderRegistry();
    FederationWorkbench.registerWebMcp();

    const preset = document.querySelector("#peer-preset-select");
    const urlInput = document.querySelector("#peer-url-input");
    const inspectBtn = document.querySelector("#inspect-peer-btn");

    preset?.addEventListener("change", () => {
      urlInput.value = preset.value;
      FederationWorkbench.inspect(urlInput.value);
    });
    inspectBtn?.addEventListener("click", () => {
      FederationWorkbench.inspect(urlInput.value);
    });
  }

  static renderRegistry() {
    const list = document.querySelector("#registry-endpoints");
    const tbody = document.querySelector("#webmcp-registry-body");
    if (!list || !tbody) return;

    const base = new URL("./", document.URL).href;
    const items = FederationWorkbench.DISCOVERY_FILES.map((entry) => {
      const li = document.createElement("li");
      const label = App.element("span", entry.label);
      const link = document.createElement("a");
      link.href = entry.path;
      link.target = "_blank";
      link.rel = "noopener noreferrer";
      link.textContent = new URL(entry.path, base).pathname;
      li.append(label, link);
      return li;
    });
    list.replaceChildren(...items);

    const rows = FederationWorkbench.REGISTERED_ACTIONS.map((act) => {
      const tr = document.createElement("tr");
      const tdName = App.element("td");
      tdName.append(App.element("code", act.name));
      const tdEffect = App.element("td");
      tdEffect.append(App.element("span", act.effect, `effect-badge effect-${act.effect}`));
      const tdScope = App.element("td", act.scope);
      const tdCallers = App.element("td");
      tdCallers.append(App.element("code", act.callers));
      tr.append(tdName, tdEffect, tdScope, tdCallers);
      return tr;
    });
    tbody.replaceChildren(...rows);
  }

  static registerWebMcp() {
    const pill = document.querySelector("#webmcp-status");
    if (!pill) return;
    const ctx = typeof navigator !== "undefined" ? navigator.modelContext : null;
    if (ctx && typeof ctx.registerTool === "function") {
      try {
        ctx.registerTool({
          name: "harbormesh_get_hub_state",
          description: "Read HarborMesh Co-Op studio spaces, gear kits, and itinerary state.",
          inputSchema: { type: "object", properties: {}, additionalProperties: false },
          execute: async () => App.page.getState(),
        });
        ctx.registerTool({
          name: "harbormesh_check_space_availability",
          description: "Check HarborMesh Co-Op room availability by attendee count, category, accessibility, date, and time.",
          inputSchema: {
            type: "object",
            properties: {
              attendeeCount: { type: "integer", minimum: 1, maximum: 24 },
              accessibilityFeature: { type: "string" },
            },
          },
          execute: async (args) => App.page.checkAvailability(args || {}),
        });
        pill.textContent = "WebMCP navigator.modelContext active — 2 read tools registered natively.";
      } catch (err) {
        pill.textContent = `WebMCP detected; fallback to nsDeploy ActionBridge (${err.message}).`;
      }
    } else {
      pill.textContent = "Progressive WebMCP ready (browser lacks navigator.modelContext; ActionBridge + JSON manifest active for all callers).";
    }
  }

  static parseTarget(rawUrl) {
    const cleaned = String(rawUrl || "").trim();
    const parsed = new URL(cleaned);
    if (parsed.pathname.endsWith("/agent-manifest.json")) {
      const base = cleaned.replace(/\/agent-manifest\.json$/, "");
      return { base, requestedNetwork: "" };
    }
    const segs = parsed.pathname.split("/").filter(Boolean);
    const last = segs.pop() || "";
    const base = `${parsed.origin}${segs.length ? "/" + segs.join("/") : ""}`;
    return { base, requestedNetwork: last };
  }

  static async fetchJsonWithTimeout(url, timeoutMs = 8000) {
    const ctrl = new AbortController();
    const timer = setTimeout(() => ctrl.abort(), timeoutMs);
    try {
      const resp = await fetch(url, { cache: "no-store", signal: ctrl.signal });
      const status = resp.status;
      if (!resp.ok) {
        return { ok: false, status, error: `HTTP ${status}` };
      }
      const data = await resp.json();
      return { ok: true, status, data };
    } catch (err) {
      return {
        ok: false,
        status: 0,
        error: err.name === "AbortError" ? "Request timed out" : `CORS or network error (${err.message})`,
      };
    } finally {
      clearTimeout(timer);
    }
  }

  static async inspect(rawUrl) {
    const statusEl = document.querySelector("#federation-status");
    const resultsEl = document.querySelector("#federation-results");
    if (!statusEl || !resultsEl) return null;

    let target;
    try {
      target = FederationWorkbench.parseTarget(rawUrl);
    } catch {
      statusEl.className = "fed-status warn";
      statusEl.textContent = "Enter a valid https:// Open Agentic Web network URL.";
      resultsEl.replaceChildren();
      return null;
    }

    statusEl.className = "fed-status";
    statusEl.textContent = `Fetching ${target.base}/agent-manifest.json…`;

    const manifestRes = await FederationWorkbench.fetchJsonWithTimeout(`${target.base}/agent-manifest.json`);
    if (!manifestRes.ok) {
      statusEl.className = "fed-status warn";
      statusEl.textContent = `Offline/CORS resilient fallback: could not fetch ${target.base}/agent-manifest.json (${manifestRes.error}).`;
      const card = App.element("div", `Peer ${target.base} unavailable (${manifestRes.error}). HarborMesh fails closed and keeps visitor session isolated.`, "empty-note");
      resultsEl.replaceChildren(card);
      return { ok: false, error: manifestRes.error };
    }

    const manifest = manifestRes.data;
    const networks = Array.isArray(manifest.networks) ? manifest.networks : [];
    const entry = (target.requestedNetwork
      ? networks.find((n) => n.name === target.requestedNetwork)
      : null) || networks[0];

    const netUrl = entry?.hocon
      ? new URL(entry.hocon, `${target.base}/`).href
      : `${target.base}/${entry?.name || "network"}.network.json`;

    const [netRes, bridgeRes] = await Promise.all([
      FederationWorkbench.fetchJsonWithTimeout(netUrl),
      FederationWorkbench.fetchJsonWithTimeout(`${target.base}/bridge/agent-manifest.json`),
    ]);

    const netData = netRes.ok ? netRes.data : null;
    const agents = Array.isArray(netData?.tools) ? netData.tools : [];
    const agentNames = agents.filter((a) => a && typeof a.name === "string").map((a) => a.name);
    const peerTools = [];
    for (const a of agents) {
      for (const t of Array.isArray(a?.tools) ? a.tools : []) {
        if (typeof t === "string" && /^https?:\/\//i.test(t)) peerTools.push(t);
      }
    }

    statusEl.className = "fed-status ok";
    statusEl.textContent = `HTTP ${manifestRes.status} OK · Discovered "${manifest.brand || entry?.name}" (${netRes.ok ? `network HTTP ${netRes.status}` : `network ${netRes.error}`})`;

    const grid = App.element("div", undefined, "fed-kv-grid");
    const pairs = [
      ["Network & Front Agent", `${entry?.name || "?"} · ${entry?.front_man || "?"}`],
      ["Published Model Hint", netData?.llm_config?.model_name || "caller default"],
      ["Agents in Graph", agentNames.join(", ") || "none"],
      ["Declared Action Tools", (manifest.actions?.agentTools || []).join(", ") || "none"],
      ["Bridge Manifest", bridgeRes.ok ? `HTTP ${bridgeRes.status} (${bridgeRes.data?.actions?.module || "no module"})` : bridgeRes.error],
      ["Peer Policy", `${manifest.peer_policy?.mode || "unspecified"} (${(manifest.allowed_peers || []).length} allowed)`],
    ];
    for (const [k, v] of pairs) {
      const cell = App.element("div", undefined, "fed-kv");
      cell.append(App.element("span", k), App.element("strong", v));
      grid.append(cell);
    }

    const extra = App.element("p", peerTools.length
      ? `External hops declared by peer: ${peerTools.join(", ")}`
      : "No outbound peer hops declared in peer network.", "section-note");

    resultsEl.replaceChildren(grid, extra);
    return {
      ok: true,
      httpStatus: manifestRes.status,
      brand: manifest.brand,
      network: entry?.name,
      frontMan: entry?.front_man,
      agents: agentNames,
      agentTools: manifest.actions?.agentTools || [],
      bridgeOk: bridgeRes.ok,
      base: target.base,
    };
  }
}

if (typeof document !== "undefined" && document.querySelector("#spaces-grid")) {
  App.page = new App();
  App.page.start();
}

if (typeof window !== "undefined") {
  window.addEventListener("DOMContentLoaded", () => {
    FederationWorkbench.start();
  });
}
