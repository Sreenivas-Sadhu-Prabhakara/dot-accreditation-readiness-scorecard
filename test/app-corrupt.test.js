"use strict";
/* Regression test for the DOM glue (assets/app.js): a corrupt saved checklist must start
   clean AND tell the user, instead of silently loading as an empty scorecard (brief trap 23).
   app.js is a browser IIFE, so we run it under a tiny dependency-free DOM/localStorage stub
   and read the #verdict element it renders. No jsdom, no extra dependencies. */
const test = require("node:test");
const assert = require("node:assert/strict");
const path = require("node:path");

const APP = path.join(__dirname, "..", "assets", "app.js");
const CORE = path.join(__dirname, "..", "assets", "core.js");
const KEY = "omsme-dot-readiness";

function fakeEl(tag) {
  const el = {
    tagName: tag, _text: "", _children: [], className: "", style: {},
    hidden: false, value: "", checked: false, href: "", target: "", rel: "",
    appendChild(c) { this._children.push(c); return c; },
    setAttribute() {}, removeAttribute() {}, addEventListener() {},
    closest() { return null; }, focus() {}
  };
  Object.defineProperty(el, "textContent", {
    get() { return this._text + this._children.map((c) => c.textContent).join(""); },
    set(v) { this._text = String(v); this._children = []; }
  });
  return el;
}

function run(stored) {
  const store = {};
  if (stored !== undefined) store[KEY] = stored;
  const localStorage = {
    getItem(k) { return k in store ? store[k] : null; },
    setItem(k, v) { store[k] = String(v); },
    removeItem(k) { delete store[k]; }
  };
  const byId = {};
  const document = {
    getElementById(id) { return byId[id] || (byId[id] = fakeEl("div")); },
    createElement(tag) { return fakeEl(tag); }
  };
  global.localStorage = localStorage;
  global.document = document;
  global.window = { Scorecard: require(CORE), print() {}, confirm() { return true; }, localStorage };
  delete require.cache[require.resolve(APP)];
  require(APP); // runs the IIFE: load state + first paint
  return document.getElementById("verdict").textContent;
}

test("a corrupt saved checklist shows the 'could not be read' notice (not a silent empty start)", () => {
  assert.match(run("{this is : not json"), /could not be read/i);
});

test("a clean first run shows no corrupt-file notice", () => {
  assert.doesNotMatch(run(undefined), /could not be read/i);
});

test("a valid saved checklist loads without the corrupt-file notice", () => {
  const good = JSON.stringify({ type: "accommodation", app: "new", wfh: false, statusMap: { acc_permit: "ready" }, custom: [] });
  assert.doesNotMatch(run(good), /could not be read/i);
});
