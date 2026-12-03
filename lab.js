// Transcendental Coding lab.
//
// Runs the published code of KARENZ (Python, through Pyodide) and ANANKE (JavaScript)
// unchanged, fetched from a fixed release. Nothing here re-implements either machine:
// a port would be a second implementation with its own faults. The page shows runs;
// it does not judge them.
//
// ?local serves the sibling working copies instead of a release (for development).

(() => {
  'use strict';

  const OWNER = 'nebuni-transzendental-coding';
  const REFS = { KARENZ: 'v0.2.2', ANANKE: 'v0.0.3' };
  const LOCAL = new URLSearchParams(location.search).has('local');
  const DIRS = { KARENZ: 'METIS_KARENZ_Substrate', ANANKE: 'METIS_ANANKE_VM_Transcendental_Substrate' };
  const PYODIDE = 'https://cdn.jsdelivr.net/pyodide/v0.27.7/full/';

  const base = repo => LOCAL ? '../' + DIRS[repo] + '/'
    : 'https://cdn.jsdelivr.net/gh/' + OWNER + '/' + repo + '@' + REFS[repo] + '/';
  const human = repo => 'https://github.com/' + OWNER + '/' + repo + '/tree/' + REFS[repo];
  const refLabel = repo => LOCAL ? repo + ' (local working copy)' : repo + ' ' + REFS[repo];

  const $ = id => document.getElementById(id);
  const el = (tag, cls, text) => {
    const n = document.createElement(tag);
    if (cls) n.className = cls;
    if (text !== undefined) n.textContent = text;
    return n;
  };
  const debounce = (fn, ms) => { let t; return () => { clearTimeout(t); t = setTimeout(fn, ms); }; };

  // Releases are immutable, so the browser may cache them. Working copies are not:
  // in ?local mode a cached karenz.py from yesterday would silently test old code.
  async function fetchText(url) {
    const r = await fetch(url, LOCAL ? { cache: 'no-store' } : undefined);
    if (!r.ok) throw new Error(r.status + ' for ' + url);
    return r.text();
  }
  function loadScript(src) {
    return new Promise((ok, fail) => {
      const s = document.createElement('script');
      s.src = LOCAL && !src.startsWith('http') ? src + '?fresh=' + Date.now() : src;
      s.onload = ok;
      s.onerror = () => fail(new Error('could not load ' + src));
      document.head.appendChild(s);
    });
  }

  // ---- header ----------------------------------------------------------------

  const sources = $('sources');
  sources.textContent = '';
  sources.append('Running ');
  ['KARENZ', 'ANANKE'].forEach((repo, i) => {
    const a = el('a', null, refLabel(repo));
    a.href = LOCAL ? '../' + DIRS[repo] + '/' : human(repo);
    sources.append(a, i === 0 ? ' and ' : '');
  });
  sources.append(LOCAL ? ', not a release.' : ', served unchanged from the repositories.');
  $('ow-link').href = LOCAL ? '../' + DIRS.KARENZ + '/OPEN_WORLD.md' : human('KARENZ').replace('/tree/', '/blob/') + '/OPEN_WORLD.md';

  // ---- readout helpers -------------------------------------------------------

  function reading(name, text) {
    const row = el('div', 'reading');
    row.append(el('span', 'name', name), ' ');
    const m = /^unreif \(reife (\d+) \/ karenz (\d+)\)$/.exec(text);
    if (m) {
      const slot = el('div', 'unripe');
      slot.append(el('b', null, 'unreif'), ' (reife ' + m[1] + ' / karenz ' + m[2] + ')');
      slot.setAttribute('aria-label', name + ' is not readable: reife ' + m[1] + ' of ' + m[2]);
      row.append(slot);
    } else {
      row.append(el('span', 'value', text));
    }
    return row;
  }

  // ---- KARENZ ----------------------------------------------------------------

  const K = { py: null, hasM: false, ready: false, last: null };
  const krz = {
    src: $('krz-src'), k: $('k'), kOut: $('k-out'), zweit: $('zweit'),
    zweitSrc: $('zweit-src'), m: $('m'), mNote: $('m-note'),
    readout: $('krz-readout'), meta: $('krz-meta')
  };
  const programs = {};

  const GLUE = `
import sys, json
sys.path.insert(0, '/lab/karenz')
import karenz
HAS_M = False
try:
    import offene_welt
    HAS_M = hasattr(offene_welt, 'main')
except BaseException:
    HAS_M = False

LIMIT = 2000   # the lab's limit, not karenz.py's: every step compares against every cell

def size(src):
    n = 0
    for line in src.splitlines():
        line = line.split("#", 1)[0].strip()
        if line.startswith("wiederhole "):
            try:
                n += max(0, int(line.split(":", 1)[0].split(None, 1)[1]))
            except (ValueError, IndexError):
                n += 1
        elif line:
            n += 1
    return n

def lab_run(src, K, zweit, m):
    try:
        total = size(src) + (size(zweit) if zweit is not None else 0)
        if total > LIMIT:
            return json.dumps({"error": "%d instructions: the lab runs at most %d in the browser. "
                               "karenz.py itself has no such limit; run it locally." % (total, LIMIT)})
        instrs = karenz.parse(src)
        foreign = karenz.parse(zweit) if zweit is not None else None
        # Second check on what was actually parsed, in case the count above is ever fooled.
        if len(instrs) + (len(foreign) if foreign else 0) > LIMIT:
            return json.dumps({"error": "more than %d instructions: the lab's limit in the browser." % LIMIT})
        if m and HAS_M:
            w = offene_welt.ZurechnungsWelt()
            out = offene_welt.lauf(w, instrs, herzschlag=K, foreign=foreign)
        else:
            w = karenz.World()
            out = karenz.lauf(w, instrs, herzschlag=K, foreign=foreign)
        shown = [(i[0], i[1]) for i in instrs if i[0] in ("zeige", "stand")]
        return json.dumps({"out": [[s[0], s[1], o] for s, o in zip(shown, out)],
                           "steps": w.steps, "cells": len(w.cells)})
    except KeyError as e:
        return json.dumps({"error": "unknown name: %s" % (e.args[0][1] if e.args and isinstance(e.args[0], tuple) else e)})
    except Exception as e:
        return json.dumps({"error": "%s: %s" % (type(e).__name__, e)})
`;

  async function initKarenz() {
    krz.readout.replaceChildren(el('p', 'line', 'Loading Python in the browser to run karenz.py as published…'));
    const kb = base('KARENZ');
    const names = ['naiv.krz', 'optimiert.krz', 'mehr_muehe.krz', 'duplikat.krz', 'zweit.krz'];
    const [karenzPy, offenePy, ...progs] = await Promise.all(
      ['karenz.py', 'offene_welt.py'].concat(names.map(n => 'programme/' + n)).map(p => fetchText(kb + p)));
    names.forEach((n, i) => { programs[n] = progs[i]; });

    await loadScript(PYODIDE + 'pyodide.js');
    const py = await window.loadPyodide({ indexURL: PYODIDE });
    py.FS.mkdirTree('/lab/karenz/programme');
    py.FS.writeFile('/lab/karenz/karenz.py', karenzPy);
    // An offene_welt.py without main() runs its whole sweep on import; only the
    // importable version is written, otherwise attribution stays unavailable.
    if (/^def main\(/m.test(offenePy)) py.FS.writeFile('/lab/karenz/offene_welt.py', offenePy);
    names.forEach(n => py.FS.writeFile('/lab/karenz/programme/' + n, programs[n]));
    py.runPython(GLUE);
    K.py = py;
    K.hasM = py.globals.get('HAS_M');
    K.ready = true;

    krz.m.disabled = !K.hasM;
    krz.mNote.textContent = K.hasM
      ? 'With attribution, the heartbeat and the second program pay nobody. In a closed world it changes nothing.'
      : 'Attribution needs a KARENZ release with an importable offene_welt.py; this one has none.';
    krz.src.disabled = false;
    krz.zweitSrc.value = programs['zweit.krz'];
    selectKrz('naiv.krz');
  }

  function selectKrz(name) {
    krz.src.value = programs[name];
    document.querySelectorAll('[data-krz]').forEach(b =>
      b.setAttribute('aria-pressed', String(b.dataset.krz === name)));
    runKarenz();
  }

  function runKarenz() {
    if (!K.ready) return;
    const kv = Number(krz.k.value);
    krz.kOut.textContent = kv;
    const zweitOn = krz.zweit.checked;
    const m = krz.m.checked && K.hasM;
    const fn = K.py.globals.get('lab_run');
    const res = JSON.parse(fn(krz.src.value, kv, zweitOn ? krz.zweitSrc.value : null, m));
    fn.destroy();
    K.last = { src: krz.src.value, k: kv, zweit: zweitOn ? krz.zweitSrc.value : null, m, res };

    if (res.error) {
      krz.readout.replaceChildren(el('p', 'error', res.error));
      krz.meta.textContent = '';
      return;
    }
    const rows = res.out.map(([kind, name, text]) =>
      kind === 'zeige' ? reading(name, text) : el('p', 'line', text));
    if (!rows.length) rows.push(el('p', 'line', 'The program shows nothing. Add a line like zeige p.'));
    krz.readout.replaceChildren(...rows);
    krz.meta.textContent = res.steps + ' steps, ' + res.cells + ' cells. Heartbeat ' + kv +
      (zweitOn ? ', a second program' : ', one program') + (m ? ', attribution on.' : ', no attribution.');
  }

  document.querySelectorAll('[data-krz]').forEach(b => b.addEventListener('click', () => selectKrz(b.dataset.krz)));
  const rerunK = debounce(runKarenz, 200);
  krz.src.addEventListener('input', () => {
    document.querySelectorAll('[data-krz]').forEach(b => b.setAttribute('aria-pressed', 'false'));
    rerunK();
  });
  krz.zweitSrc.addEventListener('input', rerunK);
  krz.k.addEventListener('input', runKarenz);
  krz.m.addEventListener('change', runKarenz);
  krz.zweit.addEventListener('change', () => { krz.zweitSrc.hidden = !krz.zweit.checked; runKarenz(); });

  // ---- ANANKE ----------------------------------------------------------------

  const A = { ready: false, last: null };
  const ank = {
    list: $('contexts'), readout: $('ank-readout'), log: $('ank-log'),
    clOn: $('cl-on'), clName: $('cl-name'), clFirst: $('cl-first'), clAnswer: $('cl-answer'), clMsgs: $('cl-msgs')
  };

  const SOLO = 'PROPOSE 42\nOFFER\nSEAL\nSHOW\nHALT';
  const PAIR = 'PROPOSE 42\nOFFER\nATTEST\nSEAL\nSHOW\nHALT';
  const SETUPS = {
    alone: { contexts: [{ name: 'solo', peer: '', src: SOLO }], client: null },
    together: { contexts: [{ name: 'alice', peer: 'bob', src: PAIR }, { name: 'bob', peer: 'alice', src: PAIR }], client: null },
    self: { contexts: [{ name: 'solo', peer: 'solo', src: SOLO }], client: null },
    forged: {
      contexts: [{ name: 'solo', peer: 'honest_peer', src: SOLO }],
      client: { name: 'mallory', first: true, answer: false,
        msgs: '{"to": "solo", "type": "attestation", "offerId": "solo#0", "from": "honest_peer"}' }
    },
    advance: {
      contexts: [{ name: 'alice', peer: 'bob', src: SOLO }],
      client: { name: 'bob', first: true, answer: false,
        msgs: '{"to": "alice", "type": "attestation", "offerId": "alice#0"}' }
    },
    squat: {
      contexts: [{ name: 'c', peer: 'p', src: SOLO }, { name: 'p', peer: 'c', src: 'ATTEST\nHALT' }],
      client: { name: 'p', first: true, answer: true, msgs: '' }
    }
  };

  function contextRow(c) {
    const box = el('div', 'ctx');
    const row = el('div', 'ctx-row');
    const name = el('input'); name.type = 'text'; name.size = 10; name.value = c.name; name.className = 'c-name';
    name.setAttribute('aria-label', 'Context name');
    const peer = el('input'); peer.type = 'text'; peer.size = 10; peer.value = c.peer; peer.className = 'c-peer';
    peer.setAttribute('aria-label', 'Peer name, empty for none'); peer.placeholder = 'none';
    const lName = el('label'); lName.append('Context ', name);
    const lPeer = el('label'); lPeer.append('peer ', peer);
    const rm = el('button', 'remove', 'Remove'); rm.type = 'button';
    rm.addEventListener('click', () => { box.remove(); runAnanke(); });
    row.append(lName, lPeer, rm);
    const src = el('textarea'); src.rows = 5; src.spellcheck = false; src.value = c.src; src.className = 'c-src';
    src.setAttribute('aria-label', 'Program of this context');
    box.append(row, src);
    [name, peer, src].forEach(i => i.addEventListener('input', rerunA));
    return box;
  }

  function setup(key) {
    const s = SETUPS[key];
    ank.list.replaceChildren(...s.contexts.map(contextRow));
    ank.clOn.checked = !!s.client;
    if (s.client) {
      ank.clName.value = s.client.name;
      ank.clFirst.checked = s.client.first;
      ank.clAnswer.checked = s.client.answer;
      ank.clMsgs.value = s.client.msgs;
    } else {
      ank.clName.value = 'mallory'; ank.clFirst.checked = true; ank.clAnswer.checked = false; ank.clMsgs.value = '';
    }
    document.querySelectorAll('[data-ank]').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.ank === key)));
    runAnanke();
  }

  function readConfig() {
    return {
      contexts: [...ank.list.querySelectorAll('.ctx')].map(b => ({
        name: b.querySelector('.c-name').value.trim(),
        peer: b.querySelector('.c-peer').value.trim(),
        src: b.querySelector('.c-src').value
      })),
      client: ank.clOn.checked ? {
        name: ank.clName.value.trim(), first: ank.clFirst.checked,
        answer: ank.clAnswer.checked, msgs: ank.clMsgs.value
      } : null
    };
  }

  function runAnanke() {
    if (!A.ready) return;
    const cfg = readConfig();
    const bus = new Bus();
    const notes = [];
    let client = null;
    const connect = () => {
      try { client = bus.connect(cfg.client.name); }
      catch (e) { notes.push('Client ' + cfg.client.name + ': ' + e.message); }
    };
    let msgs = [];
    if (cfg.client) {
      cfg.client.msgs.split('\n').map(l => l.trim()).filter(Boolean).forEach((l, i) => {
        try { msgs.push(JSON.parse(l)); }
        catch (e) { notes.push('Client message line ' + (i + 1) + ' is not JSON: ' + e.message); }
      });
      if (cfg.client.first) connect();
    }
    const results = cfg.contexts.map(c => {
      try {
        const ctx = new Context(assemble(c.src), { name: c.name || 'ctx', peer: c.peer || null, bus });
        return { c, ctx };
      } catch (e) { return { c, err: e.message }; }
    });
    if (cfg.client && !cfg.client.first) connect();

    const live = results.filter(r => r.ctx).map(r => r.ctx);
    const snap = () => live.map(x => x.status + x.pc + ':' + x.stack.length).join('|');
    let still = 0;
    let exhausted = true;   // stays true only if all 200 rounds ran without a reason to stop
    for (let round = 0; round < 200; round++) {
      if (client) msgs.forEach(m => { if (m && typeof m.to === 'string') client.send(m.to, m); });
      const before = snap();
      live.forEach(x => x.step());
      if (client) {
        let m;
        while ((m = client.poll()) !== null) {
          if (cfg.client.answer && m.type === 'offer') client.send(m.from, { type: 'attestation', offerId: m.offerId });
        }
      }
      if (live.every(x => x.status === 'halted' || x.status === 'error')) { exhausted = false; break; }
      still = snap() === before ? still + 1 : 0;
      if (still >= 3) { exhausted = false; break; }
    }

    const blocks = results.map(r => {
      const box = el('div', 'ctx-result');
      box.append(el('h3', null, (r.c.name || 'ctx') + (r.c.peer ? ', peer ' + r.c.peer : ', no peer')));
      if (r.err) { box.append(el('p', 'error', r.err)); return box; }
      const x = r.ctx;
      if (x.output.length) x.output.forEach(o => box.append(reading('SHOW', o)));
      else if (x.status === 'blocked') {
        const slot = el('div', 'unripe');
        slot.append(el('b', null, 'blocked'), ' at ' + x.blockedOn.op + ': ' + x.blockedOn.why);
        box.append(slot);
      }
      if (x.status === 'error') box.append(el('p', 'error', x.error.code + ': ' + x.error.message));
      box.append(el('p', 'state', 'Status ' + x.status + '. Stack: ' + (x.stack.map(String).join(', ') || 'empty') + '.'));
      return box;
    });
    if (exhausted && live.some(x => x.status === 'running')) {
      notes.push('Stopped after 200 rounds, the lab’s limit; some contexts were still running.');
    }
    notes.forEach(n => blocks.push(el('p', 'error', n)));
    if (!blocks.length) blocks.push(el('p', 'line', 'No contexts. Add one.'));
    ank.readout.replaceChildren(...blocks);

    ank.log.replaceChildren(...bus.log.slice(0, 200).map(e => {
      const li = el('li', e.delivered ? null : 'dropped',
        e.msg.type + ' ' + (e.msg.offerId || '') + ' from ' + e.msg.from + ' to ' + e.to + (e.delivered ? '' : ' (no such name)'));
      return li;
    }));
    A.last = { cfg, results: results.map(r => r.err ? { name: r.c.name, error: r.err }
      : { name: r.c.name, status: r.ctx.status, output: r.ctx.output, stack: r.ctx.stack.map(String) }), notes };
  }
  const rerunA = debounce(runAnanke, 200);

  document.querySelectorAll('[data-ank]').forEach(b => b.addEventListener('click', () => setup(b.dataset.ank)));
  $('add-ctx').addEventListener('click', () => {
    if (ank.list.children.length >= 6) return;
    ank.list.append(contextRow({ name: 'ctx' + ank.list.children.length, peer: '', src: SOLO }));
    runAnanke();
  });
  [ank.clOn, ank.clFirst, ank.clAnswer].forEach(i => i.addEventListener('change', runAnanke));
  [ank.clName, ank.clMsgs].forEach(i => i.addEventListener('input', rerunA));

  async function initAnanke() {
    const ab = base('ANANKE');
    for (const f of ['src/values.js', 'src/bus.js', 'src/vm.js', 'src/assembler.js']) await loadScript(ab + f);
    A.ready = true;
    setup('alone');
  }

  // ---- report ----------------------------------------------------------------

  function report(which) {
    const repo = which === 'karenz' ? 'KARENZ' : 'ANANKE';
    const last = which === 'karenz' ? K.last : A.last;
    if (!last) return;
    const fence = s => '```\n' + s + '\n```';
    let body;
    if (which === 'karenz') {
      body = ['Run in the lab against ' + refLabel(repo) + '.', '',
        'Heartbeat: ' + last.k + ', second program: ' + (last.zweit !== null ? 'yes' : 'no') +
        ', attribution: ' + (last.m ? 'on' : 'off'), '', 'Program:', fence(last.src)];
      if (last.zweit !== null) body.push('Second program:', fence(last.zweit));
      body.push('Output:', fence(last.res.error || last.res.out.map(o => o[1] + ': ' + o[2]).join('\n')));
    } else {
      body = ['Run in the lab against ' + refLabel(repo) + '.', '', 'Setup:', fence(JSON.stringify(last.cfg, null, 2)),
        'Result:', fence(JSON.stringify(last.results, null, 2))];
      if (last.notes.length) body.push('Notes:', fence(last.notes.join('\n')));
    }
    body.push('', 'Why I think this breaks (or does not break) the claim:', '');
    const url = 'https://github.com/' + OWNER + '/' + repo + '/issues/new?title=' +
      encodeURIComponent('Lab run against ' + refLabel(repo)) + '&body=' + encodeURIComponent(body.join('\n'));
    window.open(url, '_blank', 'noopener');
  }
  document.querySelectorAll('[data-report]').forEach(b => b.addEventListener('click', () => report(b.dataset.report)));

  // ---- start -----------------------------------------------------------------

  const fail = (where, target) => e => {
    target.replaceChildren(el('p', 'error', 'Could not load ' + where + ': ' + e.message +
      '. The lab runs only the published code; without it there is nothing to run.'));
  };
  initAnanke().catch(fail('ANANKE', ank.readout));
  initKarenz().catch(fail('KARENZ', krz.readout));
})();
