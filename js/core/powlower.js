/* Blockbild-Editor – Hochzahlen (a ** b) für die Exporte
 *
 * Viele Zielsprachen haben keinen ganzzahligen Potenz-Operator (Java, C#, C++, Rust, Lua, Assembler,
 * Brainfuck, Whitespace …). Statt jeden Generator einzeln zu erweitern, wird das Programm vor dem Export
 * umgeschrieben: jedes a ** b wird zu einer Hilfsvariable, die vorher per Aufruf eines zusätzlichen
 * Unterprogramms hoch(basis, exponent) berechnet wird. Unterprogramm-Aufrufe beherrscht jeder Export.
 *
 *   AUSGABE "x: " + 2 ** n      →   hoch1 = hoch(2, n)
 *                                    AUSGABE "x: " + hoch1
 *
 * Bedingungen von SOLANGE werden vor der Schleife und am Ende jedes Durchlaufs neu berechnet,
 * die von WIEDERHOLE…BIS am Ende jedes Durchlaufs. Ausdrücke haben keine Nebenwirkungen
 * (keine Funktionsaufrufe in Ausdrücken), daher ändert das Vorziehen nichts am Ergebnis.
 *
 * C (eigene Hilfsfunktion int_pow) und Python (** gibt es dort) werden nicht umgeschrieben.
 */
(function (global) {
  'use strict';
  const BBE = global.BBE || (global.BBE = {});
  const E = BBE.expr;
  const M = BBE.model;

  /** Ausdrucksbaum wieder als Text (gleiche Token-Reihenfolge, Klammern bleiben als paren-Knoten erhalten). */
  function print(a) {
    switch (a.k) {
      case 'num': return a.raw != null ? a.raw : String(a.v);
      case 'str': return a.raw != null ? a.raw : JSON.stringify(a.v);
      case 'id': return a.name;
      case 'paren': return '(' + print(a.e) + ')';
      case 'idx': return print(a.obj) + '[' + print(a.index) + ']';
      case 'len': return print(a.obj) + '.length';
      case 'un': { const s = print(a.a); return a.op + (s[0] === a.op ? ' ' : '') + s; }
      case 'bin': return print(a.a) + ' ' + a.op + ' ' + print(a.b);
      default: throw new Error('powlower: unbekannter Knoten ' + a.k);
    }
  }

  const hasPow = (src) => typeof src === 'string' && src.includes('**');

  function lower(program) {
    // Nur wenn überhaupt ** vorkommt – sonst das Programm unverändert lassen
    let any = false;
    const used = new Set();
    for (const fn of program.fns) {
      used.add(fn.name);
      fn.params.forEach((p) => used.add(p.name));
      M.walkSeq(fn.body, (n) => {
        for (const k of ['init', 'length', 'expr', 'cond', 'from', 'to', 'step', 'target', 'prompt']) if (hasPow(n[k])) any = true;
        if (n.kind === 'call' && n.args.some(hasPow)) any = true;
        for (const k of ['name', 'counter', 'target']) if (typeof n[k] === 'string') used.add(n[k]);
      });
      if (hasPow(fn.resultInit)) any = true;
    }
    if (!any) return program;

    const fresh = (base) => { let i = 1; while (used.has(base + i)) i++; used.add(base + i); return base + i; };
    const fnName = (() => { let n = 'hoch', i = 2; while (used.has(n)) n = 'hoch' + i++; used.add(n); return n; })();
    let usedHelper = false;

    const copy = JSON.parse(JSON.stringify(program));
    for (const fn of copy.fns) {
      const temps = [];
      // Text umschreiben; pre bekommt die nötigen Aufrufe (innerste Hochzahl zuerst)
      const lowerText = (src, pre) => {
        if (!hasPow(src)) return src;
        let ast;
        try { ast = E.parse(src); } catch (e) { return src; }
        let changed = false;
        const rec = (a) => {
          switch (a.k) {
            case 'paren': return Object.assign({}, a, { e: rec(a.e) });
            case 'idx': return Object.assign({}, a, { obj: rec(a.obj), index: rec(a.index) });
            case 'len': return Object.assign({}, a, { obj: rec(a.obj) });
            case 'un': return Object.assign({}, a, { a: rec(a.a) });
            case 'bin': {
              const l = rec(a.a), r = rec(a.b);
              if (a.op !== '**') return Object.assign({}, a, { a: l, b: r });
              const tmp = fresh('hoch');
              temps.push(tmp);
              const call = M.createNode('call');
              Object.assign(call, { fn: fnName, target: tmp, args: [print(l), print(r)] });
              pre.push(call);
              changed = usedHelper = true;
              return { k: 'id', name: tmp, pos: a.pos };
            }
            default: return a;
          }
        };
        const out = rec(ast);
        return changed ? print(out) : src;
      };

      const doSeq = (seq) => {
        const res = [];
        for (const n of seq) {
          const pre = [];
          switch (n.kind) {
            case 'decl': n.init = lowerText(n.init, pre); n.length = lowerText(n.length, pre); break;
            case 'input': n.prompt = lowerText(n.prompt, pre); n.target = lowerText(n.target, pre); break;
            case 'output': n.expr = lowerText(n.expr, pre); break;
            case 'assign': n.target = lowerText(n.target, pre); n.expr = lowerText(n.expr, pre); break;
            case 'if': n.cond = lowerText(n.cond, pre); break;
            case 'switch': n.expr = lowerText(n.expr, pre); break;
            case 'for': n.from = lowerText(n.from, pre); n.to = lowerText(n.to, pre); n.step = lowerText(n.step, pre); break;
            case 'call': n.target = lowerText(n.target, pre); n.args = n.args.map((a) => lowerText(a, pre)); break;
            case 'while': {
              n.cond = lowerText(n.cond, pre);
              // dieselben Aufrufe am Ende jedes Durchlaufs wiederholen
              const again = pre.map((c) => Object.assign(M.createNode('call'), { fn: c.fn, target: c.target, args: c.args.slice() }));
              n.body = doSeq(n.body).concat(again);
              res.push(...pre, n);
              continue;
            }
            case 'until': {
              const post = [];
              n.cond = lowerText(n.cond, post);
              n.body = doSeq(n.body).concat(post);
              res.push(n);
              continue;
            }
          }
          if (n.kind === 'if') { n.then = doSeq(n.then); if (n.else) n.else = doSeq(n.else); }
          if (n.kind === 'for') n.body = doSeq(n.body);
          if (n.kind === 'switch') { n.cases.forEach((c) => { c.body = doSeq(c.body); }); if (n.else) n.else = doSeq(n.else); }
          res.push(...pre, n);
        }
        return res;
      };

      fn.body = doSeq(fn.body);
      if (temps.length) {
        const decls = temps.map((name) => Object.assign(M.createNode('decl'), { vtype: 'integer', name, init: '0' }));
        fn.body = decls.concat(fn.body);
      }
    }

    if (usedHelper) {
      // hoch(basis, exponent): result = basis · basis · … (exponent-mal); Hochzahl < 0 ergibt 1
      const helper = M.createFunction(fnName);
      helper.returnType = 'integer';
      helper.resultInit = '1';
      // eigene Variablen des Unterprogramms – kollidieren nicht mit anderen Unterprogrammen
      const pb = Object.assign(M.createParam(), { name: 'basis' });
      const pe = Object.assign(M.createParam(), { name: 'exponent' });
      const cnt = 'zaehler';
      helper.params = [pb, pe];
      const loop = M.createNode('while');
      loop.cond = cnt + ' < ' + pe.name;
      loop.body = [
        Object.assign(M.createNode('assign'), { target: 'result', expr: 'result * ' + pb.name }),
        Object.assign(M.createNode('assign'), { target: cnt, expr: cnt + ' + 1' })
      ];
      helper.body = [Object.assign(M.createNode('decl'), { vtype: 'integer', name: cnt, init: '0' }), loop];
      copy.fns.push(helper);
    }
    return copy;
  }

  /**
   * Nicht deklarierte Zähler von FÜR-Schleifen (in der Simulation erlaubt) für alle Exporte als
   * DEKLARATION Zahl name = 0 an den Anfang des Unterprogramms stellen.
   */
  function declareCounters(program) {
    const A = BBE.analyze;
    if (!program.fns.some((fn) => A.implicitCounters(fn).length)) return program;
    const copy = JSON.parse(JSON.stringify(program));
    for (const fn of copy.fns) {
      const names = A.implicitCounters(fn);
      if (names.length) fn.body.unshift(...names.map((name) => Object.assign(M.createNode('decl'), { vtype: 'integer', name, init: '0' })));
    }
    return copy;
  }

  // Exporte ohne eigenen Potenz-Operator: Programm vorher umschreiben; Zähler-Deklarationen für alle
  const NATIVE = new Set(['cgen', 'pygen']);
  for (const key of Object.keys(BBE)) {
    if (!/gen$/.test(key) || !BBE[key] || typeof BBE[key].generate !== 'function') continue;
    const orig = BBE[key].generate;
    const native = NATIVE.has(key);
    BBE[key].generate = function (program, opts) { const p = declareCounters(program); return orig.call(this, native ? p : lower(p), opts); };
  }

  BBE.powlower = { lower, print, declareCounters };
})(typeof window !== 'undefined' ? window : globalThis);
