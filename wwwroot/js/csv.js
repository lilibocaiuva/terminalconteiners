/* Leitor de CSV (UTF-8, separador vírgula ou ponto e vírgula, aspas duplas). Roda no navegador e no Node. */
(function (root) {
  function parse(txt) {
    txt = txt.replace(/^﻿/, "");
    const l1 = txt.split("\n")[0], sep = (l1.match(/;/g) || []).length > (l1.match(/,/g) || []).length ? ";" : ",", rows = [];
    let r = [], f = "", q = false;
    for (let i = 0; i < txt.length; i++) {
      const c = txt[i];
      if (q) { if (c === '"') { if (txt[i + 1] === '"') { f += '"'; i++; } else q = false; } else f += c; }
      else if (c === '"') q = true;
      else if (c === sep) { r.push(f); f = ""; }
      else if (c === "\n") { r.push(f.replace(/\r$/, "")); rows.push(r); r = []; f = ""; }
      else f += c;
    }
    if (f || r.length) { r.push(f.replace(/\r$/, "")); rows.push(r); }
    return rows.filter(x => x.some(c => c.trim() !== ""));
  }
  function toObjects(txt) {
    const rows = parse(txt); if (!rows.length) return [];
    const h = rows[0].map(x => x.trim());
    return rows.slice(1).map(r => Object.fromEntries(h.map((k, i) => [k, (r[i] ?? "").trim()])));
  }
  function stringify(rows, cols) {
    const esc = v => { v = v == null ? "" : String(v); return /[",\n;]/.test(v) ? '"' + v.replace(/"/g, '""') + '"' : v; };
    return [cols.join(",")].concat(rows.map(r => cols.map(c => esc(r[c])).join(","))).join("\n");
  }
  root.CSV = { parse, toObjects, stringify };
  if (typeof module !== "undefined" && module.exports) module.exports = root.CSV;
})(typeof window !== "undefined" ? window : globalThis);
