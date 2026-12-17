/* Blockbild-Editor – Übersetzung in eine HTML-Seite, die das Programm direkt im Browser ausführt
 *
 *   Grundlage ist der JavaScript-Export (jsgen, Variante opts.html): Unterprogramme sind async, Eingaben
 *   warten auf die Eingabezeile der Seite, jede Schleife gibt dem Browser kurz Luft (__bbTick).
 *   JavaScript-Felder (wie im Editor 2.x) werden unverändert übernommen und laufen hier echt im Browser –
 *   z. B. Function(…)(…), window.…, document.…; timer.intervalTime gibt es als Attrappe.
 *   Die Seite braucht nichts von außen (kein Server, keine Bibliothek) und funktioniert auch als data:-Link.
 */
(function (G) {
  'use strict';
  const BBE = G.BBE = G.BBE || {};

  const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  const jsStr = (s) => JSON.stringify(String(s)).replace(/</g, '\\u003c');

  function generate(program, opts = {}) {
    const tr = opts.t || ((k) => k);
    const { code, readLine } = BBE.jsgen.generate(program, Object.assign({}, opts, { html: true }));
    const title = String(opts.title || 'Blockbild').trim() || 'Blockbild';
    const lang = tr('htmlLang');
    // "</script" darf im Skript nicht vorkommen (auch nicht in Texten oder Kommentaren)
    const body = code.replace(/<\/(script)/gi, '<\\/$1').replace(/<!--/g, '<\\!--').replace(/^/gm, '  ').replace(/^ +$/gm, '');

    return `<!DOCTYPE html>
<!-- ${esc(tr('htmlHeader1'))} -->
<!-- ${esc(tr('htmlHeader2'))} -->
<html lang="${lang}">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(title)}</title>
<style>
  :root { color-scheme: light dark; --bg: #f6f7fb; --fg: #1d2333; --muted: #6b7487; --line: #d9dde8; --acc: #3b6fd8; --err: #c62828; }
  @media (prefers-color-scheme: dark) { :root { --bg: #141822; --fg: #e4e8f2; --muted: #8b93a7; --line: #2c3344; --acc: #7aa2ff; --err: #ff7b7b; } }
  * { box-sizing: border-box; }
  body { margin: 0; min-height: 100vh; display: flex; flex-direction: column; background: var(--bg); color: var(--fg);
    font: 15px/1.5 system-ui, -apple-system, "Segoe UI", Roboto, sans-serif; }
  header { padding: 10px 16px; border-bottom: 1px solid var(--line); font-weight: 600; }
  header small { color: var(--muted); font-weight: 400; margin-left: 8px; }
  main { flex: 1; padding: 12px 16px; overflow: auto; }
  #bb-out { margin: 0; white-space: pre-wrap; word-break: break-word; font: 14px/1.5 ui-monospace, "Cascadia Mono", Consolas, monospace; }
  #bb-out .in { color: var(--acc); }
  #bb-out .end { color: var(--muted); font-style: italic; }
  #bb-out .err { color: var(--err); }
  form { display: flex; gap: 8px; padding: 10px 16px; border-top: 1px solid var(--line); }
  form[hidden] { display: none; }
  input { flex: 1; min-width: 0; padding: 8px 10px; border: 1px solid var(--line); border-radius: 8px; background: transparent;
    color: inherit; font: 16px ui-monospace, "Cascadia Mono", Consolas, monospace; }
  button { padding: 8px 16px; border: 0; border-radius: 8px; background: var(--acc); color: #fff; font: inherit; cursor: pointer; }
</style>
</head>
<body>
<header>${esc(title)}<small>Blockbild-Editor</small></header>
<main><pre id="bb-out"></pre></main>
<form id="bb-in" hidden autocomplete="off"><input id="bb-line" aria-label="${esc(tr('htmlInput'))}"><button>${esc(tr('htmlOk'))}</button></form>
<script>
(async function () {
  'use strict';
  const __out = document.getElementById('bb-out'), __form = document.getElementById('bb-in'), __line = document.getElementById('bb-line');
  function __print(text, cls) {
    const node = cls ? Object.assign(document.createElement('span'), { className: cls, textContent: text }) : document.createTextNode(text);
    __out.appendChild(node);
    __out.parentNode.scrollTop = __out.parentNode.scrollHeight;
  }
  // Ausgabe des Programms in die Seite
  const console = { log: (...a) => __print(a.join(' ') + '\\n') };
  // wie im Blockbild-Editor 2.x: timer.intervalTime (hier ohne Wirkung)
  const timer = { intervalTime: 0 };
  // Schleifen geben dem Browser regelmäßig Luft, damit die Seite bedienbar bleibt
  let __last = Date.now();
  async function __bbTick() {
    if (Date.now() - __last > 12) { await new Promise((r) => setTimeout(r, 0)); __last = Date.now(); }
  }
  // Eingabe: Frage in die Ausgabe, Antwort über die Eingabezeile
  function ${readLine}(question) {
    __print(String(question));
    __form.hidden = false;
    __line.value = '';
    __line.focus();
    return new Promise((resolve) => {
      __form.onsubmit = (e) => {
        e.preventDefault();
        const v = __line.value;
        __form.hidden = true;
        __form.onsubmit = null;
        __print(v + '\\n', 'in');
        __last = Date.now();
        resolve(v);
      };
    });
  }

  try {
${body}
    __print(${jsStr(tr('console.finished'))} + '\\n', 'end');
  } catch (e) {
    __print(${jsStr(tr('console.error'))} + ': ' + (e && e.message ? e.message : e) + '\\n', 'err');
  }
})();
</script>
</body>
</html>
`;
  }

  /** data:-Link zum Öffnen in der Adresszeile (alles in der URL, keine Datei nötig) */
  const dataUrl = (html) => 'data:text/html;charset=utf-8,' + encodeURIComponent(html);

  BBE.htmlgen = { generate, dataUrl };
})(typeof window !== 'undefined' ? window : globalThis);
