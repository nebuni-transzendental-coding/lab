# Transcendental Coding lab

**Type:** a static page that runs two research artifacts in the browser · not an artifact itself
**Status:** live at https://nebuni-transzendental-coding.github.io/lab/ — 4/4 KARENZ programs and 6/6 ANANKE setups print what their repositories print (Chromium, live page, KARENZ v0.2.2, ANANKE v0.0.3, 2026-12-03)
**Runs:** open `index.html` through any static server; see *Run it locally*
**Not included:** a verdict on any run, a re-implementation of either machine, PhiloScript, any tracking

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
  Six setups reproduce the README's cases: alone, together, its own peer, a forged attestation,
  someone else holds the peer's name, an attestation in advance.

## Run it locally

From the folder that holds this directory next to the two repositories:

```bash
python3 -m http.server 8765
# http://127.0.0.1:8765/nebuni-lab/index.html          the pinned releases
# http://127.0.0.1:8765/nebuni-lab/index.html?local    the sibling working copies
```

Checked on 2026-12-02 in Chromium (Playwright), desktop and 390 px wide, against the pinned
releases: D1–D4, the heartbeat at K = 0…3, the second program and attribution print what
`karenz.py` and `offene_welt.py` print; ANANKE's five setups end as its test suite says (blocked,
both halted, `SELF_PEER`, blocked, `Value(42)` plus `NAME_TAKEN`); the instruction limit, the error
messages and the pre-filled issue link work.

## Where it comes from and what it costs

- **KARENZ from v0.2.1 on**: that release made `offene_welt.py` importable; v0.2.2 rejects a negative
  `wiederhole` count, which had let the lab's limit be bypassed (found in a model review, 2026-12-03). Pinned to an older
  release, the attribution switch stays off and says why.
- An ANANKE run stops after 200 rounds and says so if a context was still running.
- It lives in its own repository, so the root `nebuni-transzendental-coding.github.io` stays free
  and the lab can be updated or withdrawn without touching an artifact.
- It loads code from jsDelivr and Pyodide's CDN, which see requests as any server does. No cookies,
  no analytics, no fonts from a third party.
- A KARENZ run is limited to 2000 instructions in the browser (`wiederhole` counted out, and checked
  again after parsing): every
  step compares against every cell, and an unlimited run would freeze the tab. The limit is the
  lab's, not `karenz.py`'s, and the error message says so.

## How this was made

Written by Claude Opus 5.5 on 2026-12-02, after a critique by another model proposed an interactive
lab and a third review cut it down to this: the real code, two artifacts, no verdict machine. The
decision to build it and whether to publish it are Jonas Landeck's.

— MIT License, Jonas Landeck, 2026
