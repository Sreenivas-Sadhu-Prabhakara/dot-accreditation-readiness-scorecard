/* DOT Accreditation Readiness Scorecard — DOM glue. No network, no timers.
   Pure logic and the requirements data live in core.js (window.Scorecard). State is
   saved in localStorage on this device only. All sizing is set through classes or the
   CSSOM (element.style), never through inline style attributes, so the strict CSP that
   blocks injected inline styles cannot silently drop it. */
(function () {
  "use strict";
  var S = window.Scorecard;
  var KEY = "omsme-dot-readiness";

  var $ = function (id) { return document.getElementById(id); };

  // ---- state ----
  // Declared before loadOrDefault() runs: that call may set corruptShown, so a later
  // "var corruptShown = false" would clobber it and the corrupt-file notice would never show.
  var corruptShown = false;
  function warnCorrupt() { corruptShown = true; }
  var state = loadOrDefault();

  function defaults() {
    return { type: "accommodation", app: "new", wfh: false, business: "", statusMap: {}, custom: [] };
  }
  function loadOrDefault() {
    var raw = null;
    try { raw = localStorage.getItem(KEY); } catch (e) { raw = null; }
    var loaded = S.loadState(raw);
    if (!loaded) {
      // Missing OR corrupt. Start clean and do NOT overwrite storage until the user
      // actually changes something, so a damaged entry is never silently replaced blind.
      if (raw && raw.trim() !== "") warnCorrupt();
      return defaults();
    }
    return loaded;
  }
  function save() {
    try { localStorage.setItem(KEY, JSON.stringify(state)); } catch (e) { /* storage off: run without persistence */ }
  }

  // ---- source helper ----
  function sourceLink(key) {
    var s = S.SOURCES[key];
    if (!s) return null;
    var a = document.createElement("a");
    a.href = s.url;
    a.target = "_blank";
    a.rel = "noopener noreferrer";
    a.className = "src";
    a.textContent = "source: " + s.name.split(",")[0] + " (" + s.date + ")";
    return a;
  }

  // ---- render the checklist of known documents ----
  function statusSelect(id, current, labelText) {
    var sel = document.createElement("select");
    sel.className = "statussel";
    sel.setAttribute("aria-label", "Status for: " + labelText);
    [["notyet", "Not yet"], ["ready", "Ready"], ["na", "N/A"]].forEach(function (pair) {
      var o = document.createElement("option");
      o.value = pair[0];            // explicit value, always (never the label text)
      o.textContent = pair[1];
      if (pair[0] === current) o.selected = true;
      sel.appendChild(o);
    });
    sel.setAttribute("data-status-class", "");
    sel.className = "statussel s-" + current;
    sel.addEventListener("change", function () {
      state.statusMap[id] = sel.value;
      sel.className = "statussel s-" + sel.value;
      save();
      render();
    });
    return sel;
  }

  function docRow(opts) {
    var row = document.createElement("div");
    row.className = "doc";
    var main = document.createElement("div");
    main.className = "doc-main";
    var lab = document.createElement("div");
    lab.className = "doc-label";
    lab.textContent = opts.label;
    main.appendChild(lab);
    if (opts.note) {
      var note = document.createElement("div");
      note.className = "doc-note";
      note.textContent = opts.note;
      main.appendChild(note);
    }
    if (opts.srcKey) {
      var sl = sourceLink(opts.srcKey);
      if (sl) main.appendChild(sl);
    }
    if (opts.custom) {
      var tag = document.createElement("div");
      tag.className = "doc-note own";
      tag.textContent = "Your own entry \u2014 not from this tool's data.";
      main.appendChild(tag);
    }
    row.appendChild(main);

    var right = document.createElement("div");
    right.className = "doc-ctl";
    right.appendChild(opts.control);
    if (opts.onRemove) {
      var rm = document.createElement("button");
      rm.type = "button";
      rm.className = "btn-x";
      rm.textContent = "Remove";
      rm.setAttribute("aria-label", "Remove: " + opts.label);
      rm.addEventListener("click", opts.onRemove);
      right.appendChild(rm);
    }
    row.appendChild(right);
    return row;
  }

  function renderChecklist() {
    var box = $("checklist");
    box.textContent = "";
    var items = S.applicable(state.type, state.app, state.wfh);
    items.forEach(function (r) {
      var cur = S.normStatus(state.statusMap[r.id]);
      box.appendChild(docRow({
        label: r.label,
        note: r.note || (r.conditional ? "Mark N/A if this does not apply to you." : null),
        srcKey: r.source,
        control: statusSelect(r.id, cur, r.label)
      }));
    });
  }

  function renderCustom() {
    var box = $("custom-list");
    box.textContent = "";
    state.custom.forEach(function (c) {
      var cur = S.normStatus(c.status);
      var sel = document.createElement("select");
      sel.className = "statussel s-" + cur;
      sel.setAttribute("aria-label", "Status for: " + c.label);
      [["notyet", "Not yet"], ["ready", "Ready"], ["na", "N/A"]].forEach(function (pair) {
        var o = document.createElement("option");
        o.value = pair[0];
        o.textContent = pair[1];
        if (pair[0] === cur) o.selected = true;
        sel.appendChild(o);
      });
      sel.addEventListener("change", function () {
        c.status = sel.value;
        sel.className = "statussel s-" + sel.value;
        save();
        render();
      });
      box.appendChild(docRow({
        label: c.label,
        custom: true,
        control: sel,
        onRemove: function () {
          state.custom = state.custom.filter(function (x) { return x.id !== c.id; });
          save();
          renderCustom();
          render();
        }
      }));
    });
  }

  // ---- result ----
  function renderLegal() {
    var ls = S.legalStatus(state.type);
    var box = $("legal");
    box.textContent = "";
    var p = document.createElement("div");
    p.textContent = ls.text;
    box.appendChild(p);
    var sl = sourceLink(ls.source);
    if (sl) box.appendChild(sl);
    box.className = "statusbox " + (ls.mandatory ? "req" : "");
  }

  function listItem(it) {
    var li = document.createElement("li");
    var t = document.createElement("span");
    t.className = "li-label";
    t.textContent = it.label;
    li.appendChild(t);
    if (it.custom) {
      var o = document.createElement("span");
      o.className = "li-src";
      o.textContent = "your own entry";
      li.appendChild(o);
    } else if (it.source && S.SOURCES[it.source]) {
      var s = document.createElement("span");
      s.className = "li-src";
      s.textContent = "per " + S.SOURCES[it.source].name.split(",")[0];
      li.appendChild(s);
    }
    return li;
  }

  function render() {
    renderLegal();
    var r = S.score(state.type, state.app, state.wfh, state.statusMap, state.custom);

    // headline
    var main = $("score-main"), sub = $("score-sub"), fill = $("bar-fill");
    if (r.percent === null) {
      main.textContent = "\u2014";
      sub.textContent = "Nothing to assess yet \u2014 mark the required documents.";
      fill.style.width = "0%";
    } else {
      main.textContent = r.percent + "%";
      sub.textContent = r.readyCount + " of " + r.counted + " applicable document" + (r.counted === 1 ? "" : "s") + " ready";
      fill.style.width = r.percent + "%"; // CSSOM, not an inline style attribute
    }
    fill.className = "bar-fill" + (r.allReady ? " done" : "");

    // verdict
    var v = $("verdict");
    v.textContent = "";
    if (r.counted === 0) {
      v.className = "statusbox";
      v.textContent = "Mark at least the required documents to see your readiness.";
    } else if (r.allReady) {
      v.className = "statusbox ok";
      v.textContent = "All listed documents are marked ready. This is your own self-check against this tool's list \u2014 confirm the current DOT requirements and file with the DOT. It does not make you accredited or guarantee approval.";
    } else {
      v.className = "statusbox warn";
      v.textContent = r.missingCount + " document" + (r.missingCount === 1 ? "" : "s") + " still to prepare. You are not ready to apply yet.";
    }

    // lists
    fillList("missing-list", r.missing, "missing-h", "Still to prepare", r.missingCount);
    fillList("ready-list", r.readyList, "ready-h", "Marked ready", r.readyCount);
    var naSec = $("na-section");
    if (r.naCount) {
      naSec.hidden = false;
      fillList("na-list", r.naList, null, null, r.naCount);
    } else {
      naSec.hidden = true;
    }

    // context + date, taken fresh each render
    var ctx = describeContext();
    $("prepared").textContent = ctx + " \u00b7 Prepared on " + S.today();

    if (corruptShown) {
      corruptShown = false;
      var v2 = $("verdict");
      var warn = document.createElement("div");
      warn.className = "doc-note own";
      warn.textContent = "A saved checklist on this device could not be read and was ignored; this is a fresh start.";
      v2.appendChild(warn);
    }
  }

  function fillList(listId, items, headId, headText, count) {
    var ul = $(listId);
    ul.textContent = "";
    items.forEach(function (it) { ul.appendChild(listItem(it)); });
    if (headId && $(headId)) {
      $(headId).textContent = headText + " (" + count + ")";
    }
    var sec = ul.closest(".result-section");
    if (sec && headId) sec.hidden = false;
    if (!items.length && listId === "missing-list") {
      var li = document.createElement("li");
      li.className = "li-none";
      li.textContent = "Nothing pending.";
      ul.appendChild(li);
    }
    if (!items.length && listId === "ready-list") {
      var li2 = document.createElement("li");
      li2.className = "li-none";
      li2.textContent = "None marked ready yet.";
      ul.appendChild(li2);
    }
  }

  function describeContext() {
    var typeLabel = S.TYPES[state.type] ? S.TYPES[state.type].label : state.type;
    var appLabel = S.APPS[state.app] || state.app;
    var biz = state.business ? state.business + " \u2014 " : "";
    var wfh = (state.type === "travel_tour" && state.wfh) ? " (Work-From-Home)" : "";
    return biz + typeLabel + " \u00b7 " + appLabel + wfh;
  }

  // ---- wire inputs ----
  function syncControls() {
    $("biz").value = state.business || "";
    $("type").value = state.type;
    $("app").value = state.app;
    $("wfh").checked = !!state.wfh;
    $("wfh-field").hidden = state.type !== "travel_tour";
  }

  $("biz").addEventListener("input", function () { state.business = $("biz").value; save(); render(); });

  $("type").addEventListener("change", function () {
    if (!S.TYPES[$("type").value]) return;          // never trust an unknown selection
    state.type = $("type").value;
    if (state.type !== "travel_tour") state.wfh = false; // WFH only applies to travel/tour
    $("wfh-field").hidden = state.type !== "travel_tour";
    $("wfh").checked = !!state.wfh;
    save();
    renderChecklist();
    render();
  });

  $("app").addEventListener("change", function () {
    if (!S.APPS[$("app").value]) return;
    state.app = $("app").value;
    save();
    renderChecklist();
    render();
  });

  $("wfh").addEventListener("change", function () {
    state.wfh = $("wfh").checked;
    save();
    renderChecklist();
    render();
  });

  function addCustom() {
    var inp = $("custom-text");
    var text = (inp.value || "").trim();
    if (!text) return;
    var id = "c" + Date.now() + "_" + Math.random().toString(36).slice(2, 7);
    state.custom.push({ id: id, label: text, status: "notyet" });
    inp.value = "";
    save();
    renderCustom();
    render();
    inp.focus();
  }
  $("custom-add").addEventListener("click", addCustom);
  $("custom-text").addEventListener("keydown", function (e) {
    if (e.key === "Enter") { e.preventDefault(); addCustom(); }
  });

  $("print").addEventListener("click", function () { render(); window.print(); });

  $("reset").addEventListener("click", function () {
    if (!window.confirm("Clear this checklist and start fresh? Your saved entries on this device will be removed.")) return;
    state = defaults();
    try { localStorage.removeItem(KEY); } catch (e) { /* ignore */ }
    syncControls();
    renderChecklist();
    renderCustom();
    render();
  });

  // ---- first paint ----
  syncControls();
  renderChecklist();
  renderCustom();
  render();
})();
