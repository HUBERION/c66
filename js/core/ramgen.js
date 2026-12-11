/* Blockbild-Editor – Übersetzung für die RAM (Random-Access-Maschine, Registermaschine) + Interpreter
 *
 *   RAM: ein Akkumulator (AKKU) und unendlich viele Register 0, 1, 2, … mit beliebig großen ganzen Zahlen (am Anfang 0).
 *   Befehle (wie im Lehrbuch von Aho/Hopcroft/Ullman):
 *     LOAD a   AKKU := a            STORE r  Register r := AKKU
 *     ADD a    AKKU := AKKU + a     SUB a    AKKU := AKKU − a
 *     MULT a   AKKU := AKKU · a     DIV a    AKKU := AKKU / a (ganzzahlig, schneidet ab wie C)
 *     READ r   Zahl einlesen        WRITE a  Zahl ausgeben (ohne Zeilenumbruch)
 *     JUMP L   Sprung               JZERO L  Sprung, wenn AKKU = 0     JGTZ L  Sprung, wenn AKKU > 0
 *     HALT     Ende
 *   Operanden: =5 Konstante, 5 Register 5, *5 Register, dessen Nummer in Register 5 steht (indirekt).
 *   Erweiterung für Texte (wie bei MARTIN GOES): ein Text liegt ab Register r: Länge, dann die Zeichencodes.
 *     WRITE "…"  Textkonstante ausgeben (\n \" \\)       WRITE $r / $*r  Text ab Register r ausgeben
 *     READ $r    Zeile als Text einlesen                  TEXT r "…"      Textkonstante ab Register r ablegen
 *
 *   Übersetzung: über den MARTIN-GOES-Generator im RAM-Modus (gleicher Speicherplan, gleiche Unterprogramm-Technik).
 *   Jeder MARTIN-GOES-Befehl wird zu RAM-Befehlen über den AKKU (S x y → LOAD y / STORE x); Vorzeichen-Tests nutzen
 *   JGTZ, Division und Rest DIV. Danach entfällt LOAD x direkt nach STORE x und JUMP auf die nächste Zeile.
 */
(function (G) {
  'use strict';
  const BBE = G.BBE = G.BBE || {};

  /** MARTIN-GOES-Operand → RAM-Operand (#5 → =5, @5 → *5; $ und Textkonstanten bleiben). */
  function opnd(o) {
    o = String(o);
    if (o.startsWith('"')) return o;
    if (o.startsWith('$')) return '$' + opnd(o.slice(1));
    if (o.startsWith('#')) return '=' + o.slice(1);
    if (o.startsWith('@')) return '*' + o.slice(1);
    return o;
  }
  const num = (o) => opnd(String(o).replace(/^\$/, ''));

  function generate(program, opts = {}) {
    const tr = opts.t || ((k) => k);
    const res = BBE.mggen.generate(program, Object.assign({}, opts, { ram: true, report: false }));
    const lines = [];   // { label, op, arg, cmt } oder { text }
    for (const c of res.code) {
      if (c.text !== undefined) { lines.push({ text: c.text }); continue; }
      const out = [];
      const put = (op, arg) => out.push({ op, arg: arg == null ? '' : arg });
      const [x, y] = c.args;
      switch (c.op) {
        case 'S':
          if (String(x).startsWith('$') && String(y).startsWith('"')) put('TEXT', num(x) + ' ' + y);
          else { put('LOAD', num(y)); put('STORE', num(x)); }
          break;
        case 'A': case 'R': case 'M':
          put('LOAD', num(x)); put({ A: 'ADD', R: 'SUB', M: 'MULT' }[c.op], num(y)); put('STORE', num(x));
          break;
        case 'N': put('LOAD', '=0'); put('SUB', num(x)); put('STORE', num(x)); break;
        case 'T': put('HALT'); break;
        case 'G': put('JUMP', x); break;
        case 'E': put('LOAD', num(x)); put('JZERO', y); break;
        case 'I': put('READ', opnd(x)); break;
        case 'O': put('WRITE', opnd(x)); break;
        case 'JNEG': // x < 0  ⇔  0 − x > 0
          put('LOAD', '=0'); put('SUB', num(x)); put('JGTZ', c.args[1]); put('JUMP', c.args[2]);
          break;
        case 'DIV': case 'MOD': {
          const [dst, a, d, end, t] = c.args.map(String);
          const D = num(d);
          if (!/^=-?[1-9]/.test(D)) { put('LOAD', D); put('JZERO', end); }   // Division durch 0 → Programmende
          put('LOAD', num(a)); put('DIV', D);
          if (c.op === 'MOD') { put('MULT', D); put('STORE', t); put('LOAD', num(a)); put('SUB', t); }
          put('STORE', num(dst));
          break;
        }
        default: throw new Error('RAM: unbekannter Befehl ' + c.op);
      }
      out[0].label = c.label;
      out[0].cmt = c.cmt;
      lines.push(...out);
    }

    // Guckloch-Optimierung: LOAD x direkt nach STORE x (ohne Sprungmarke dazwischen) ist überflüssig
    for (let i = 1; i < lines.length; i++) {
      const p = lines[i - 1], c = lines[i];
      if (c.op === 'LOAD' && !c.label && p.op === 'STORE' && p.arg === c.arg) {
        const n = lines[i + 1];
        if (c.cmt && n && n.op && !n.label && !n.cmt) n.cmt = c.cmt;
        lines.splice(i, 1); i--;
      }
    }
    // JUMP auf die direkt folgende Sprungmarke entfernen
    for (let i = 0; i < lines.length; i++) {
      const c = lines[i];
      if (c.op !== 'JUMP' || c.label) continue;
      let j = i + 1;
      while (j < lines.length && lines[j].text !== undefined) j++;
      if (j < lines.length && lines[j].label === c.arg) { lines.splice(i, 1); i--; }
    }

    const out = ['; ' + tr('ramHeader1'), '; ' + tr('ramHeader2'), '; ' + tr('ramHeader3'), ';'];
    if (res.plan.length) { out.push('; ' + tr('ramPlan')); for (const p of res.plan) out.push(';   ' + p); }
    if (res.unsupported.length) out.push(';', '; ⚠ ' + res.unsupported.join(' '));
    out.push('');
    for (const c of lines) {
      if (c.text !== undefined) { out.push(c.text); continue; }
      const lab = c.label ? (c.label + ': ').padEnd(12) : ' '.repeat(12);
      const ins = (c.op.padEnd(6) + c.arg).trimEnd();
      out.push((lab + (c.cmt ? ins.padEnd(22) + '; ' + c.cmt : ins)).trimEnd());
    }
    const text = out.join('\n') + '\n';
    return opts.report ? { code: text, unsupported: res.unsupported } : text;
  }

  // ------------------------------------------------------------ Interpreter

  /** Zeile zerlegen: Sprungmarke, Befehl, Operanden (Textkonstanten dürfen ; und Leerzeichen enthalten). */
  function parseLine(s) {
    const toks = [];
    let i = 0;
    while (i < s.length) {
      const c = s[i];
      if (c === ';') break;
      if (/\s/.test(c)) { i++; continue; }
      if (c === '"') {
        let j = i + 1, v = '';
        while (j < s.length && s[j] !== '"') {
          if (s[j] === '\\' && j + 1 < s.length) { const e = s[j + 1]; v += e === 'n' ? '\n' : e === 't' ? '\t' : e === 'r' ? '\r' : e; j += 2; }
          else v += s[j++];
        }
        toks.push({ str: v });
        i = j + 1;
        continue;
      }
      let j = i;
      while (j < s.length && !/[\s;"]/.test(s[j])) j++;
      toks.push(s.slice(i, j));
      i = j;
    }
    let label = null;
    const m = toks.length && typeof toks[0] === 'string' ? /^([A-Za-z_]\w*):(.*)$/.exec(toks[0]) : null;
    if (m) { label = m[1]; if (m[2]) toks[0] = m[2]; else toks.shift(); }
    return { label, toks };
  }

  /**
   * Führt ein RAM-Programm aus.
   * @param src  Quelltext
   * @param io   { input(): string|null (eine Zeile) oder stdin: string, output(string), maxSteps }
   * @returns    { steps, error }
   */
  function run(src, io = {}) {
    const prog = [];
    const labels = new Map();
    String(src).split('\n').forEach((raw, lineNo) => {
      const { label, toks } = parseLine(raw);
      if (label) labels.set(label, prog.length);
      if (!toks.length) return;
      const [op, ...args] = toks;
      prog.push({ op: String(op).toUpperCase(), args, line: lineNo + 1 });
    });
    const mem = new Map();
    const get = (a) => mem.get(a.toString()) || 0n;
    const set = (a, v) => mem.set(a.toString(), v);
    const err = (ins, m) => new Error('Zeile ' + ins.line + ': ' + m);
    const plain = (o, ins) => { if (typeof o !== 'string' || o === '') throw err(ins, 'Operand fehlt'); return o; };
    const addr = (o, ins) => {
      o = plain(o, ins).replace(/^\$/, '');
      if (o.startsWith('=')) throw err(ins, 'Konstante als Ziel');
      if (o.startsWith('*')) return get(BigInt(o.slice(1)));
      return BigInt(o);
    };
    const value = (o, ins) => (plain(o, ins).startsWith('=') ? BigInt(o.slice(1)) : get(addr(o, ins)));
    const readText = (a) => {
      const n = Number(get(a));
      let s = '';
      for (let k = 1; k <= n; k++) s += String.fromCodePoint(Number(get(a + BigInt(k))));
      return s;
    };
    const writeText = (a, s) => {
      const cps = [...s];
      set(a, BigInt(cps.length));
      cps.forEach((ch, k) => set(a + BigInt(k + 1), BigInt(ch.codePointAt(0))));
    };
    const jump = (l, ins) => { if (!labels.has(l)) throw err(ins, 'Sprungmarke ' + l + ' fehlt'); return labels.get(l); };
    const out = (s) => { if (io.output) io.output(s); };
    if (!io.input && io.stdin != null) {
      const ls = String(io.stdin).split('\n');
      if (ls.length && ls[ls.length - 1] === '') ls.pop();
      io = Object.assign({}, io, { input: () => (ls.length ? ls.shift() : null) });
    }
    let pc = 0, steps = 0, acc = 0n;
    const max = io.maxSteps || 50000000;
    try {
      while (pc < prog.length) {
        if (++steps > max) return { steps, error: 'Schrittgrenze erreicht' };
        const ins = prog[pc++];
        const [x, y] = ins.args;
        switch (ins.op) {
          case 'LOAD': acc = value(x, ins); break;
          case 'STORE': set(addr(x, ins), acc); break;
          case 'ADD': acc += value(x, ins); break;
          case 'SUB': acc -= value(x, ins); break;
          case 'MULT': acc *= value(x, ins); break;
          case 'DIV': { const d = value(x, ins); if (d === 0n) throw err(ins, 'Division durch 0'); acc /= d; break; }
          case 'READ': {
            const line = io.input ? io.input() : null;
            if (typeof x === 'string' && x.startsWith('$')) writeText(addr(x, ins), line == null ? '' : String(line).replace(/\r$/, ''));
            else { const t = String(line == null ? '' : line).trim(); set(addr(x, ins), /^[+-]?\d+$/.test(t) ? BigInt(t) : 0n); }
            break;
          }
          case 'WRITE':
            if (x && typeof x !== 'string') out(x.str);
            else if (plain(x, ins).startsWith('$')) out(readText(addr(x, ins)));
            else out(value(x, ins).toString());
            break;
          case 'TEXT': if (!y || typeof y === 'string') throw err(ins, 'Textkonstante fehlt'); writeText(addr(x, ins), y.str); break;
          case 'JUMP': pc = jump(x, ins); break;
          case 'JZERO': if (acc === 0n) pc = jump(x, ins); break;
          case 'JGTZ': if (acc > 0n) pc = jump(x, ins); break;
          case 'HALT': return { steps };
          default: throw err(ins, 'unbekannter Befehl ' + ins.op);
        }
      }
      return { steps };
    } catch (e) {
      return { steps, error: e.message };
    }
  }

  BBE.ramgen = { generate, run };
})(typeof window !== 'undefined' ? window : globalThis);
