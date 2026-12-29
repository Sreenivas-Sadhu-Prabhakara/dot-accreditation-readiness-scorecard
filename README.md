# DOT Accreditation Readiness Scorecard

A free, single-page self-check for Philippine tourism businesses preparing for
**Department of Tourism (DOT) accreditation**. It scores how ready you are, lists the
documents you still need, and prints an application-prep pack you can take to your DOT
regional office. Part of the **Open MSME** family of free tools for micro and small
businesses in **India and the Philippines**.

**It is a self-check, not an official assessment. It does not make you accredited and
does not guarantee approval — only the DOT decides that.**

## What it does

- You pick your **enterprise type** (accommodation, or travel &amp; tour agency) and whether
  it is a **new application** or a **renewal** (and, for travel/tour, whether you operate
  under a Work-From-Home arrangement).
- The tool lists the **documentary requirements** for that case and lets you mark each one
  **Ready**, **Not yet**, or **N/A** (not applicable to you).
- It scores **readiness** as the share of applicable documents marked ready (N/A excluded),
  shows the **"still to prepare"** list, and prints an **application-prep pack**.
- You can add **your own criteria** (e.g. items from the official DOT self-assessment form,
  fire-safety or business-registration documents your local office asks for). These are
  clearly marked as your own entries, not from this tool's data.

An untouched list reads as *not ready* — it never shows a pass until documents are actually
marked, and the readiness figure is never rounded up to 100% while any document is pending.

## Who it's for

Homestays, small hotels, resorts, inns and apartels, and travel &amp; tour agencies and
operators in the Philippines who want to see where they stand before starting a DOT
accreditation application, without paying a consultant to interpret the requirements.

## The named rules it implements

| What | Rule / source | Date | URL |
|------|---------------|------|-----|
| Accreditation is **mandatory** for accommodation and travel/tour services (primary tourism enterprises) and must be renewed periodically | Tourism Act of 2009 (Republic Act No. 9593) | enacted 2009-05-12 | https://lawphil.net/statutes/repacts/ra2009/ra_9593_2009.html |
| Documentary requirements per enterprise type (new &amp; renewal; travel/tour Work-From-Home additions) | List of Documentary Requirements for DOT Accreditation, Occidental Mindoro Provincial Tourism Office (reflecting DOT's streamlined post-2020 requirements) | published 2021-04-13 | https://tourism.occidentalmindoro.gov.ph/wp-content/uploads/2023/09/LIST-OF-DOCUMENTARY-REQUIREMENTS.pdf |
| Current forms, fees, validity and the authoritative per-type requirement list | DOT Online Accreditation, Department of Tourism | checked 2026-12-29 | https://tourism.gov.ph/accreditations/online |

Each document in the tool links to its source with the source's date, and the tool invites
you to confirm it against the current DOT list before filing. The requirement data lives in
exactly one file (`assets/core.js`) so it can be corrected in one place.

### Why some things are deliberately missing

The current DOT **star-rating criteria, accreditation fees and validity period** could not
be confirmed against an authoritative, dated source as of December 2026 (only an undated
older scheme was found). Rather than print numbers we are not sure of, this tool:

- computes **no star rating** and does **not** reproduce the interior facility criteria of
  the self-assessment form (fill the official form directly);
- prints **no fee** and **no validity period**;
- treats the self-assessment form as a single document line on the checklist.

An authoritative-looking wrong value would be worse than leaving it out. Confirm all current
figures on the DOT accreditation page above or with your DOT regional office.

## Install and run

It is a static page — no build step, no dependencies, no network calls, no accounts. Serve
the folder and open it:

```sh
python3 -m http.server 8311
```

Then visit <http://localhost:8311/>. You can also open `index.html` directly.

Run the tests (Node 18+):

```sh
npm test      # node --test on the pure logic in assets/core.js
```

## Scope and accuracy (what it does NOT do)

- It is a **self-check**, not a DOT assessment, and it does not submit anything to the DOT.
- It does **not** decide whether you are covered, accredited, compliant or eligible, and it
  does not compute a star rating.
- It prints **no fee and no validity period** (both unverified at the time of writing).
- The documentary list reflects a published 2021 local-government list of the DOT's
  streamlined requirements; **requirements differ by region and change over time** —
  confirm the current list with the DOT before filing.
- Your entries are saved **in this browser on this device only**. There is no account and no
  sync: clearing site data, using a different browser, or using another device starts fresh.
  Nothing you type leaves your device; the only data stored is your checklist and the
  business name you type for the printout.

MIT licensed. Part of Open MSME.
