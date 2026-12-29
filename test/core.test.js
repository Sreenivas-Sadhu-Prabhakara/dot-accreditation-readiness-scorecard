"use strict";
const test = require("node:test");
const assert = require("node:assert/strict");
const S = require("../assets/core.js");

const READY = S.STATUS.READY, NOTYET = S.STATUS.NOTYET, NA = S.STATUS.NA;

// Build a statusMap that marks the given ids ready.
function allReadyMap(type, app, wfh) {
  const m = {};
  S.applicable(type, app, wfh).forEach((r) => (m[r.id] = READY));
  return m;
}

/* ---- MISLEAD 1: an untouched / empty scorecard must never read as a pass ---- */
test("an untouched scorecard is NOT ready and is not 100%", () => {
  const r = S.score("accommodation", "new", false, {}, []);
  assert.equal(r.allReady, false);
  assert.notEqual(r.percent, 100);
  assert.equal(r.readyCount, 0);
  assert.ok(r.missingCount > 0, "every default item is pending");
  assert.equal(r.missing.length, r.counted);
});

test("a scorecard with nothing to assess (all N/A) is not a pass", () => {
  const app = S.applicable("travel_tour", "new", false);
  const m = {};
  app.forEach((r) => (m[r.id] = NA));
  const r = S.score("travel_tour", "new", false, m, []);
  assert.equal(r.counted, 0);
  assert.equal(r.percent, null); // null renders as "mark the required documents", never "ready"
  assert.equal(r.allReady, false);
});

/* ---- MISLEAD 2: the percentage must be honest about rounding ---- */
test("percent is never 100 while any item is still pending", () => {
  // 6 accommodation items (new): mark 5 ready, 1 pending -> 83%, capped below 100
  const app = S.applicable("accommodation", "new", false);
  assert.equal(app.length, 6);
  const m = {};
  app.forEach((r, i) => (m[r.id] = i === 0 ? NOTYET : READY));
  const r = S.score("accommodation", "new", false, m, []);
  assert.equal(r.readyCount, 5);
  assert.equal(r.missingCount, 1);
  assert.ok(r.percent < 100, "a pending item cannot round up to 100%");
  assert.equal(r.percent, 83); // round(5/6*100)=83
});

test("N/A items are excluded from the count, and full readiness is exactly 100", () => {
  const m = allReadyMap("accommodation", "new", false);
  // mark the waste-water permit N/A
  m["acc_wastewater"] = NA;
  const r = S.score("accommodation", "new", false, m, []);
  assert.equal(r.naCount, 1);
  assert.equal(r.counted, 5);
  assert.equal(r.readyCount, 5);
  assert.equal(r.percent, 100);
  assert.equal(r.allReady, true);
});

/* ---- MISLEAD 3: wrong requirement set for the type / application / WFH ---- */
test("new and renewal differ, and WFH adds exactly three travel/tour items", () => {
  const ttNew = S.applicable("travel_tour", "new", false).map((r) => r.id);
  const ttRenew = S.applicable("travel_tour", "renewal", false).map((r) => r.id);
  // Self-assessment form is a new-application item only
  assert.ok(ttNew.includes("tt_selfassess"));
  assert.ok(!ttRenew.includes("tt_selfassess"));

  const ttNewWfh = S.applicable("travel_tour", "new", true).map((r) => r.id);
  const added = ttNewWfh.filter((id) => !ttNew.includes(id));
  assert.deepEqual(added, ["tt_wfh_decl", "tt_wfh_barangay", "tt_wfh_lease"]);

  // WFH items never leak into accommodation
  const accWfh = S.applicable("accommodation", "new", true).map((r) => r.id);
  assert.ok(!accWfh.some((id) => id.startsWith("tt_wfh")));
});

test("accommodation renewal swaps the application form and drops the self-assessment form", () => {
  const accNew = S.applicable("accommodation", "new", false).map((r) => r.id);
  const accRenew = S.applicable("accommodation", "renewal", false).map((r) => r.id);
  assert.ok(accNew.includes("acc_app_new") && !accNew.includes("acc_app_renew"));
  assert.ok(accRenew.includes("acc_app_renew") && !accRenew.includes("acc_app_new"));
  assert.ok(!accRenew.includes("acc_selfassess"));
});

/* ---- MISLEAD 4: a bare verdict with no rule / no source ---- */
test("legal status is always mandatory-for-primary and always cites a source", () => {
  ["accommodation", "travel_tour"].forEach((t) => {
    const ls = S.legalStatus(t);
    assert.equal(ls.mandatory, true);
    assert.ok(S.SOURCES[ls.source], "the cited source exists");
    assert.match(ls.text, /RA 9593/);
  });
});

/* ---- MISLEAD 5: inventing criteria, fees or validity presented as official ---- */
test("every seeded requirement cites a real source, and no fee or validity is embedded", () => {
  S.REQUIREMENTS.forEach((r) => {
    assert.ok(S.SOURCES[r.source], `${r.id} points at a known source`);
  });
  // Each source has a name, url and date.
  Object.values(S.SOURCES).forEach((s) => {
    assert.ok(s.name && s.url && s.date);
  });
  // No fee amount (peso figure) and no validity-period text anywhere in the data.
  const blob = JSON.stringify({ r: S.REQUIREMENTS, s: S.SOURCES, t: S.TYPES });
  assert.doesNotMatch(blob, /\u20b1\s*\d/, "no peso fee amounts in the data");
  assert.doesNotMatch(blob, /valid(ity)? for \d|valid for \d|\d\s*year(s)? valid/i, "no validity period in the data");
});

test("no star rating is produced and the self-assessment form is only a document line", () => {
  // The engine exposes no star-rating function and no star field in the score result.
  assert.equal(typeof S.starRating, "undefined");
  const r = S.score("accommodation", "new", false, allReadyMap("accommodation", "new", false), []);
  assert.ok(!("stars" in r) && !("rating" in r));
});

/* ---- MISLEAD 6: a corrupt saved file loading silently as empty ---- */
test("loadState rejects corrupt, empty and malformed state (start clean, never crash)", () => {
  assert.equal(S.loadState(""), null);
  assert.equal(S.loadState("   "), null);
  assert.equal(S.loadState("{not json"), null);
  assert.equal(S.loadState("null"), null);
  assert.equal(S.loadState(JSON.stringify({ type: "unknown", app: "new", wfh: false })), null);
  assert.equal(S.loadState(JSON.stringify({ type: "accommodation", app: "bad", wfh: false })), null);
  assert.equal(S.loadState(JSON.stringify({ type: "accommodation", app: "new", wfh: "no" })), null);
  assert.equal(S.loadState(JSON.stringify({ type: "accommodation", app: "new", wfh: false, custom: [{ id: 1 }] })), null);
});

test("loadState normalizes a valid state and unknown statuses fall back to notyet", () => {
  const good = S.loadState(JSON.stringify({
    type: "travel_tour", app: "renewal", wfh: true, business: "Isla Tours",
    statusMap: { tt_permit: "ready", tt_sworn: "bogus" },
    custom: [{ id: "c1", label: "Own criterion", status: "ready" }]
  }));
  assert.ok(good);
  assert.equal(good.type, "travel_tour");
  assert.equal(good.wfh, true);
  assert.equal(good.business, "Isla Tours");
  assert.equal(good.custom[0].status, "ready");
  // feed it through score: the bogus status is treated as notyet
  const r = S.score(good.type, good.app, good.wfh, good.statusMap, good.custom);
  const sworn = r.items.find((i) => i.id === "tt_sworn");
  assert.equal(sworn.status, "notyet");
});

/* ---- MISLEAD 7 (bonus): operator's own criteria must count toward readiness ---- */
test("custom items are counted and flagged as the operator's own", () => {
  const custom = [
    { id: "c1", label: "Fire safety inspection certificate", status: READY },
    { id: "c2", label: "DTI business name registration", status: NOTYET }
  ];
  const base = allReadyMap("travel_tour", "new", false);
  const r = S.score("travel_tour", "new", false, base, custom);
  assert.equal(r.missingCount, 1); // c2 pending
  assert.ok(r.items.find((i) => i.id === "c1").custom === true);
  // travel/tour new = 4 items, all ready + c1 ready = 5 ready, c2 pending -> round(5/6*100)=83
  assert.equal(r.percent, 83);
  assert.ok(r.percent < 100);
  // the one pending item appears in the missing list
  assert.ok(r.missing.some((i) => i.id === "c2"));
});

/* ---- today() is taken at call time (trap: a stale date on a page left open) ---- */
test("today() returns an ISO date for the current day", () => {
  assert.match(S.today(), /^\d{4}-\d{2}-\d{2}$/);
});
