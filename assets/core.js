/* DOT Accreditation Readiness Scorecard — pure logic + the single requirements data file.
   No DOM, no network, no timers. Works as a browser global (window.Scorecard) and a
   CommonJS module (node --test imports it).

   WHAT THIS TOOL DOES NOT DO, on purpose:
   - It does not reproduce the DOT self-assessment form's interior facility / star-rating
     criteria, and it computes NO star rating. The current DOT star-rating criteria, fees
     and accreditation validity could not be verified against an authoritative source
     (see README "Scope and accuracy"), so inventing them would be worse than omitting
     them. The operator fills the official self-assessment form directly.
   - It prints no accreditation fee and no validity period (both unverified).
   - It never says a business is accredited, compliant or eligible. DOT decides that.

   The documentary requirements below are attributable to a named published source with a
   date. They may still have changed: the UI stamps them "confirm against the current DOT
   list" and lets the operator edit, remove or add items. */
(function (root) {
  "use strict";

  /* ---- sources (each requirement points at one) ---- */
  var SOURCES = {
    LGU_MINDORO: {
      name: "List of Documentary Requirements for DOT Accreditation, Occidental Mindoro Provincial Tourism Office",
      url: "https://tourism.occidentalmindoro.gov.ph/wp-content/uploads/2023/09/LIST-OF-DOCUMENTARY-REQUIREMENTS.pdf",
      date: "2021-04-13",
      note: "A local-government tourism office's published list reflecting the DOT's streamlined post-2020 requirements. Confirm against the current DOT online accreditation page before filing."
    },
    RA9593: {
      name: "Tourism Act of 2009 (Republic Act No. 9593)",
      url: "https://lawphil.net/statutes/repacts/ra2009/ra_9593_2009.html",
      date: "2009-05-12",
      note: "Defines primary tourism enterprises and makes their national accreditation mandatory."
    },
    DOT_ONLINE: {
      name: "DOT Online Accreditation, Department of Tourism",
      url: "https://tourism.gov.ph/accreditations/online",
      date: "checked 2026-12-29",
      note: "The authoritative, current list of requirements, forms and fees per enterprise type."
    }
  };

  /* ---- enterprise types ---- */
  var TYPES = {
    accommodation: {
      label: "Accommodation establishment (hotel, resort, inn, apartel, homestay)",
      primary: true
    },
    travel_tour: {
      label: "Travel and tour agency / operator",
      primary: true
    }
  };

  var APPS = { new: "New application", renewal: "Renewal" };

  var STATUS = { READY: "ready", NOTYET: "notyet", NA: "na" };

  /* ---- documentary requirements (the single data source) ----
     applies(type, app, wfh) is derived from the fields below:
       types: enterprise types this item is for
       apps:  "new", "renewal", or both
       wfh:   true  -> only when the Work-From-Home arrangement is declared (travel/tour)
              false/undefined -> regardless of WFH
       conditional: true -> the UI hints the item may be "not applicable" (e.g. lease) */
  var REQUIREMENTS = [
    // Accommodation
    { id: "acc_app_new", label: "Accomplished Application Form (need not be notarized)",
      types: ["accommodation"], apps: ["new"], source: "LGU_MINDORO" },
    { id: "acc_selfassess", label: "Accomplished Self-Assessment Form",
      note: "Obtain the current form from the DOT; its interior facility criteria are the operator's to complete \u2014 this tool does not reproduce them.",
      types: ["accommodation"], apps: ["new"], source: "LGU_MINDORO" },
    { id: "acc_app_renew", label: "HRA or MAB Application Form (need not be notarized)",
      types: ["accommodation"], apps: ["renewal"], source: "LGU_MINDORO" },
    { id: "acc_permit", label: "Valid Mayor's or Business Permit",
      types: ["accommodation"], apps: ["new", "renewal"], source: "LGU_MINDORO" },
    { id: "acc_loi", label: "Letter of Intent",
      types: ["accommodation"], apps: ["new", "renewal"], source: "LGU_MINDORO" },
    { id: "acc_sworn", label: "Sworn Statement of Undertaking",
      types: ["accommodation"], apps: ["new", "renewal"], source: "LGU_MINDORO" },
    { id: "acc_wastewater", label: "Valid Waste Water Discharge Permit",
      types: ["accommodation"], apps: ["new", "renewal"], source: "LGU_MINDORO" },

    // Travel and tour agency
    { id: "tt_app", label: "Accomplished Application Form (need not be notarized)",
      types: ["travel_tour"], apps: ["new", "renewal"], source: "LGU_MINDORO" },
    { id: "tt_selfassess", label: "Accomplished Self-Assessment Form",
      note: "Obtain the current form from the DOT; its interior criteria are the operator's to complete \u2014 this tool does not reproduce them.",
      types: ["travel_tour"], apps: ["new"], source: "LGU_MINDORO" },
    { id: "tt_permit", label: "Valid Mayor's or Business Permit",
      types: ["travel_tour"], apps: ["new", "renewal"], source: "LGU_MINDORO" },
    { id: "tt_sworn", label: "Sworn Statement of Undertaking",
      types: ["travel_tour"], apps: ["new", "renewal"], source: "LGU_MINDORO" },
    // Work-from-home additional requirements (travel/tour, both new and renewal)
    { id: "tt_wfh_decl", label: "Declaration of Work-From-Home Operation",
      types: ["travel_tour"], apps: ["new", "renewal"], wfh: true, source: "LGU_MINDORO" },
    { id: "tt_wfh_barangay", label: "Barangay Certificate of Residency (resident of the barangay for at least ONE YEAR)",
      types: ["travel_tour"], apps: ["new", "renewal"], wfh: true, source: "LGU_MINDORO" },
    { id: "tt_wfh_lease", label: "Copy of the Contract of Lease (only if the declared residence is leased, not owned)",
      types: ["travel_tour"], apps: ["new", "renewal"], wfh: true, conditional: true, source: "LGU_MINDORO" }
  ];

  /* The items that apply to a (type, application, work-from-home) combination, in file order. */
  function applicable(type, app, wfh) {
    return REQUIREMENTS.filter(function (r) {
      if (r.types.indexOf(type) === -1) return false;
      if (r.apps.indexOf(app) === -1) return false;
      if (r.wfh && !wfh) return false;
      return true;
    });
  }

  function normStatus(s) {
    return s === STATUS.READY || s === STATUS.NA ? s : STATUS.NOTYET;
  }

  /* Readiness over the applicable documentary items plus any operator-added custom items.
       statusMap: { id -> "ready"|"notyet"|"na" }, default "notyet"
       custom:    [ { id, label, status } ]  (operator's own, e.g. from the official form)
     "na" items are excluded from the count. An untouched list is NOT ready (every default
     is "notyet"), so an empty score never reads as a pass. */
  function score(type, app, wfh, statusMap, custom) {
    statusMap = statusMap || {};
    custom = custom || [];
    var items = [];
    applicable(type, app, wfh).forEach(function (r) {
      items.push({ id: r.id, label: r.label, status: normStatus(statusMap[r.id]), custom: false, conditional: !!r.conditional, source: r.source });
    });
    custom.forEach(function (c) {
      items.push({ id: c.id, label: c.label, status: normStatus(c.status), custom: true, conditional: false, source: null });
    });

    var ready = [], missing = [], na = [];
    items.forEach(function (it) {
      if (it.status === STATUS.READY) ready.push(it);
      else if (it.status === STATUS.NA) na.push(it);
      else missing.push(it);
    });

    var counted = ready.length + missing.length; // na excluded
    var allReady = counted > 0 && missing.length === 0;
    var percent;
    if (counted === 0) percent = null;           // nothing to assess -> not a pass
    else if (allReady) percent = 100;
    else percent = Math.min(99, Math.round(ready.length / counted * 100)); // never 100 while any item is pending

    return {
      items: items,
      readyList: ready,
      missing: missing,
      naList: na,
      counted: counted,
      readyCount: ready.length,
      missingCount: missing.length,
      naCount: na.length,
      percent: percent,
      allReady: allReady
    };
  }

  /* Mandatory-vs-voluntary statement, always shown with its source. Never a bare verdict. */
  function legalStatus(type) {
    var t = TYPES[type];
    if (t && t.primary) {
      return {
        mandatory: true,
        text: "This is a primary tourism enterprise under the Tourism Act of 2009 (RA 9593). National DOT accreditation is required by law and must be renewed periodically. Your city or municipality may also ask for DOT accreditation before issuing or renewing your business permit.",
        source: "RA9593"
      };
    }
    return {
      mandatory: null,
      text: "For enterprises that are not primary tourism enterprises, DOT accreditation is voluntary under RA 9593. Event organizers should ask the DOT whether they are covered. Check your own case with the DOT.",
      source: "RA9593"
    };
  }

  /* ---- saved-state validation (trap: a corrupt file must not load as empty/"clean") ---- */
  function validState(obj) {
    if (!obj || typeof obj !== "object") return false;
    if (!TYPES[obj.type]) return false;
    if (!APPS[obj.app]) return false;
    if (typeof obj.wfh !== "boolean") return false;
    if (obj.statusMap && typeof obj.statusMap !== "object") return false;
    if (obj.custom && !Array.isArray(obj.custom)) return false;
    if (obj.custom) {
      for (var i = 0; i < obj.custom.length; i++) {
        var c = obj.custom[i];
        if (!c || typeof c.id !== "string" || typeof c.label !== "string") return false;
      }
    }
    return true;
  }

  /* Parse a stored JSON string into a usable state, or null if missing/corrupt/unreadable.
     null means "start clean" — the caller must NOT overwrite storage until a real save. */
  function loadState(text) {
    if (typeof text !== "string" || text.trim() === "") return null;
    var obj;
    try { obj = JSON.parse(text); } catch (e) { return null; }
    if (!validState(obj)) return null;
    return {
      type: obj.type,
      app: obj.app,
      wfh: !!obj.wfh,
      business: typeof obj.business === "string" ? obj.business : "",
      statusMap: obj.statusMap || {},
      custom: (obj.custom || []).map(function (c) {
        return { id: c.id, label: c.label, status: normStatus(c.status) };
      })
    };
  }

  function today() {
    var d = new Date();
    var p = function (n) { return (n < 10 ? "0" : "") + n; };
    return d.getFullYear() + "-" + p(d.getMonth() + 1) + "-" + p(d.getDate());
  }

  var api = {
    SOURCES: SOURCES, TYPES: TYPES, APPS: APPS, STATUS: STATUS, REQUIREMENTS: REQUIREMENTS,
    applicable: applicable, score: score, legalStatus: legalStatus,
    normStatus: normStatus, validState: validState, loadState: loadState, today: today
  };
  if (typeof module !== "undefined" && module.exports) module.exports = api;
  else root.Scorecard = api;
})(typeof globalThis !== "undefined" ? globalThis : this);
