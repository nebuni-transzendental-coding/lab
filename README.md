# Transcendental Coding lab

**Type:** a static page that runs two research artifacts in the browser · not an artifact itself
**Status:** private draft, 2026-12-02 — not published
**Runs:** open `index.html` through any static server; see *Run it locally*

The page runs the published code of [KARENZ](https://github.com/nebuni-transzendental-coding/KARENZ)
and [ANANKE](https://github.com/nebuni-transzendental-coding/ANANKE) unchanged, fetched from a fixed
release through jsDelivr. Nothing here re-implements either machine: a port would be a second
implementation with faults of its own, and the lab would then need tests of its own. KARENZ is
Python and runs through [Pyodide](https://pyodide.org) (about 10 MB, loaded once from a CDN);
ANANKE is JavaScript and runs as it is.

The page shows runs; it does not judge them. A checker finds only the breaks it was built for, so
there is no "refuted" banner. Every run can be turned into a pre-filled GitHub issue.

## What it shows

- **KARENZ:** the four example programs from `programme/`, editable; the host contract as switches —
  heartbeat K, a second program, attribution (from `offene_welt.py`).
- **ANANKE:** up to six contexts with names, peers and programs; a bus client that is not a context,
  which can send messages, answer offers blindly, or take a name before the context that needs it.
  Five setups reproduce the README's cases: alone, together, its own peer, a forged attestation,
  someone else holds the peer's name.

## Run it locally

From the folder that holds this directory next to the two repositories:

```bash
python3 -m http.server 8765
# http://127.0.0.1:8765/nebuni-lab/index.html          the pinned releases
# http://127.0.0.1:8765/nebuni-lab/index.html?local    the sibling working copies
```

Checked on 2026-12-02 with `?local` in Chromium (Playwright), desktop and 390 px wide: D1–D4, the
heartbeat at K = 2 and 3, the second program and attribution print what `karenz.py` and
`offene_welt.py` print; ANANKE's five setups end as its test suite says (blocked, both halted,
`SELF_PEER`, blocked, `Value(42)` plus `NAME_TAKEN`).

## Before it can go public

- **KARENZ needs a release with an importable `offene_welt.py`** (local commit `13c9b16`, planned
  as `v0.2.1`). Against `v0.2` the attribution switch stays off and says why.
- Where it lives is open: `nebuni-transzendental-coding.github.io` (user site) or a `lab` repository
  with GitHub Pages.
- It loads code from jsDelivr and Pyodide's CDN. No cookies, no analytics, no fonts from a third party.

## How this was made

Written by Claude Opus 5.5 on 2026-12-02, after a critique by another model proposed an interactive
lab and a third review cut it down to this: the real code, two artifacts, no verdict machine. The
decision to build it and whether to publish it are Jonas Landeck's.

— MIT License, Jonas Landeck, 2026
