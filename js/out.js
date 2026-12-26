// إخراج التقارير: صورة وPDF وExcel من البيانات نفسها، دون مكتبات
// blocks: {h, l:[[عنوان، قيمة، لون]]} أو {h, t:[[رؤوس],[صف]...]}. v: للعرض فقط، x: لملف Excel فقط
// القيمة: نص أو رقم أو {p: نسبة} أو {m: مبلغ}
import { fonts, im } from "./image.js";
import { ICONS } from "./icons.js";
import { $, cnt, dmy, today } from "./util.js";
import { busy } from "./ui.js";
export const fmt = c => (c == null || c === "" ? "—" : typeof c === "object" ? ("p" in c ? (c.p == null ? "—" : Math.round(c.p * 100) + "%") : (+c.m || 0).toLocaleString("en-US", { maximumFractionDigits: 2 })) : String(c));
const send = async (parts, type, name) => {
  const b = new Blob(parts, { type }), f = new File([b], name, { type });
  if (/Android|iPhone|iPad|Mobile/.test(navigator.userAgent) && navigator.canShare?.({ files: [f] })) return navigator.share({ files: [f] }).catch(() => {});
  const a = document.createElement("a"); a.href = URL.createObjectURL(b); a.download = name; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 6e4);
};
const bin = u => Uint8Array.from(atob(u.split(",")[1]), x => x.charCodeAt(0));

// ---------- الرسم ----------
const FF = '"IBM Plex Sans Arabic", sans-serif', INK = "#17211d", MUT = "#4c5a54", ACC = "#24594a", MAX = 40;
const wrap = (x, t, w) => { const o = []; for (const p of String(t).split("\n")) { let l = ""; for (const k of p.split(" ")) { const n = l ? l + " " + k : k; if (l && x.measureText(n).width > w) { o.push(l); l = k; } else l = n; } o.push(l); } return o; };
const cut = (x, s, w) => { if (x.measureText(s).width <= w) return s; while (s.length > 2 && x.measureText(s + "…").width > w) s = s.slice(0, -1); return s + "…"; };
// أسطر مستقلة بارتفاعها، لتُقسَّم على الصفحات. head: رأس الجدول يتكرر في أول كل صفحة
function lines(x, blocks, W, P, k, all) {
  const R = [], F = (w, s) => (x.font = `${w} ${Math.round(s * k)}px ${FF}`), w = W - 2 * P, put = (t, X, y, c, al) => { x.textAlign = al; x.fillStyle = c; x.fillText(/^-/.test(t) ? "\u200e" + t : t, X, y); };
  for (const b of blocks.filter(b => !b.x)) {
    if (b.h) R.push({ h: 74 * k, title: 1, d: y => { F(700, 32); put(b.h, W - P, y + 48 * k, ACC, "right"); x.fillStyle = "#42806d44"; x.fillRect(P, y + 62 * k, w, 2); } });
    for (const [a, v, c] of b.l || []) { const s = v === "" || v == null ? "" : fmt(v); F(700, 29); const vw = s ? x.measureText(s).width : 0; F(500, 29); const L = wrap(x, a, w - vw - 30); R.push({ h: (L.length * 42 + 10) * k, d: y => { L.forEach((t, i) => { F(500, 29); put(t, W - P, y + (36 + i * 42) * k, INK, "right"); }); if (s) { F(700, 29); put(s, P, y + 36 * k, c || INK, "left"); } } }); }
    if (b.t) {
      const T = all ? b.t : b.t.slice(0, MAX + 1), n = b.t[0].length, G = 22 * k, S = T.map(r => r.map(fmt)); F(600, 26);
      const nat = Array.from({ length: n }, (_, i) => Math.max(...S.map(r => x.measureText(r[i]).width)) + G);
      let tot = nat.reduce((a, v) => a + v, 0);
      // الضيق يُؤخذ من الأعمدة الأعرض، والزيادة للعمود الأول
      while (tot > w) { const i = nat.indexOf(Math.max(...nat)), d = Math.min(tot - w, nat[i] * 0.08); nat[i] -= d; tot -= d; if (d < 0.5) break; }
      nat[0] += Math.max(0, w - tot);
      const X = []; let q = W - P; for (const c of nat) { X.push(q); q -= c; }
      const row = (r, hd) => ({ h: 50 * k, d: y => { if (hd) { x.fillStyle = "#e3efe9"; x.fillRect(P, y, w, 48 * k); } F(hd ? 700 : 500, hd ? 24 : 26); r.forEach((s, i) => { const t = cut(x, s, nat[i] - G / 2); i ? put(t, X[i] - nat[i] / 2, y + 34 * k, hd ? ACC : INK, "center") : put(t, X[0] - 8 * k, y + 34 * k, hd ? ACC : INK, "right"); }); if (!hd) { x.fillStyle = "#24594a1f"; x.fillRect(P, y + 48 * k, w, 1); } } });
      const H = row(S[0], true); R.push(H); S.slice(1).forEach(r => R.push({ ...row(r), head: H }));
      if (T.length < b.t.length) R.push({ h: 52 * k, d: y => { F(500, 25); put(`و${b.t.length - T.length} غيرهم في ملف Excel`, W - P, y + 36 * k, MUT, "right"); } });
    }
  }
  return R;
}
async function head(x, W, P, k, title, sub) {
  const h = 200 * k, [mark, fe] = await Promise.all([im("mark-cream.svg"), im("feather.svg")]), g = x.createLinearGradient(W, 0, 0, h);
  g.addColorStop(0.3, "#42806d"); g.addColorStop(1, "#33695a"); x.fillStyle = g; x.fillRect(0, 0, W, h);
  x.save(); x.beginPath(); x.rect(0, 0, W, h); x.clip(); x.globalAlpha = 0.13; x.drawImage(fe, W * 0.3, -90 * k, 210 * k, 393 * k); x.restore(); x.drawImage(mark, P, 34 * k, 128 * k, 132 * k);
  x.fillStyle = "#fff4ee"; x.textAlign = "right"; let z = 46; do x.font = `700 ${Math.round(z * k)}px ${FF}`; while (x.measureText(title).width > W - 2 * P - 160 * k && (z -= 2) > 24); x.fillText(title, W - P, 94 * k); x.font = `500 ${Math.round(28 * k)}px ${FF}`; x.fillText(cut(x, sub, W - 2 * P - 160 * k), W - P, 146 * k);
  return h;
}
const paper = (W, H) => { const c = document.createElement("canvas"); c.width = W; c.height = Math.ceil(H); const x = c.getContext("2d"); x.fillStyle = "#fbfdfc"; x.fillRect(0, 0, W, H); x.direction = "rtl"; return [c, x]; };
export async function outImage(title, sub, blocks, name) {
  await fonts(); const W = 1080, P = 60, L = lines(paper(8, 8)[1], blocks, W, P, 1), H = Math.max(820, 200 + L.reduce((a, r) => a + r.h, 0) + 110), [c, x] = paper(W, H);
  let y = await head(x, W, P, 1, title, sub) + 6; const D = lines(x, blocks, W, P, 1); for (const r of D) { r.d(y); y += r.h; }
  x.textAlign = "center"; x.fillStyle = MUT; x.font = `500 24px ${FF}`; x.fillText(`نادي لقمان التربوي، ${dmy(today())}`, W / 2, H - 40);
  return send([bin(c.toDataURL("image/png"))], "image/png", name + ".png");
}
// ---------- PDF: صفحات A4 ----------
export async function outPdf(title, sub, blocks, name) {
  await fonts(); const W = 1240, H = 1754, P = 76, k = 1, pages = []; let [c, x] = paper(W, H), y = await head(x, W, P, k, title, sub) + 10;
  let L = lines(x, blocks, W, P, k, true); const end = H - 90;
  const next = () => { pages.push(c); [c, x] = paper(W, H); L = lines(x, blocks, W, P, k, true); y = 60; };
  for (let i = 0; i < L.length; i++) { const need = L[i].h + (L[i].title ? (L[i + 1]?.h || 0) + (L[i + 2]?.h || 0) : 0); if (y + need > end) { next(); if (L[i].head) { L[i].head.d(y); y += L[i].head.h; } } L[i].d(y); y += L[i].h; }
  pages.push(c);
  const enc = new TextEncoder(), out = [], off = []; let n = 0; const w = s => { const b = typeof s === "string" ? enc.encode(s) : s; out.push(b); n += b.length; }, obj = (i, s) => { off[i] = n; w(`${i} 0 obj\n${s}\nendobj\n`); };
  w("%PDF-1.4\n"); obj(1, "<</Type/Catalog/Pages 2 0 R/ViewerPreferences<</Direction/R2L>>>>"); obj(2, `<</Type/Pages/Count ${pages.length}/Kids[${pages.map((_, i) => `${3 + i * 3} 0 R`).join(" ")}]>>`);
  pages.forEach((c, i) => {
    const x = c.getContext("2d"); x.textAlign = "center"; x.fillStyle = MUT; x.font = `500 22px ${FF}`; x.fillText(`نادي لقمان التربوي، ${dmy(today())}، صفحة ${i + 1} من ${pages.length}`, W / 2, H - 38);
    const j = bin(c.toDataURL("image/jpeg", 0.88)), a = 3 + i * 3, s = "q 595 0 0 842 0 0 cm /I Do Q";
    obj(a, `<</Type/Page/Parent 2 0 R/MediaBox[0 0 595 842]/Contents ${a + 1} 0 R/Resources<</XObject<</I ${a + 2} 0 R>>>>>>`); obj(a + 1, `<</Length ${s.length}>>stream\n${s}\nendstream`);
    off[a + 2] = n; w(`${a + 2} 0 obj\n<</Type/XObject/Subtype/Image/Width ${W}/Height ${H}/ColorSpace/DeviceRGB/BitsPerComponent 8/Filter/DCTDecode/Length ${j.length}>>stream\n`); w(j); w("\nendstream\nendobj\n");
  });
  const at = n; w(`xref\n0 ${off.length}\n0000000000 65535 f \n${off.slice(1).map(o => String(o).padStart(10, "0") + " 00000 n \n").join("")}trailer\n<</Size ${off.length}/Root 1 0 R>>\nstartxref\n${at}\n%%EOF`);
  return send(out, "application/pdf", name + ".pdf");
}
// ---------- Excel ----------
const CRC = Array.from({ length: 256 }, (_, n) => { for (let k = 0; k < 8; k++) n = n & 1 ? (n >>> 1) ^ 0xedb88320 : n >>> 1; return n >>> 0; }), crc = b => { let c = ~0; for (const v of b) c = CRC[(c ^ v) & 255] ^ (c >>> 8); return ~c >>> 0; };
function zip(files) {
  const enc = new TextEncoder(), out = [], dir = []; let n = 0; const le = (v, s) => Array.from({ length: s }, (_, i) => (v >>> (8 * i)) & 255), add = b => { out.push(b); n += b.length; };
  for (const [name, text] of files) { const f = enc.encode(name), d = enc.encode(text), m = [...le(20, 2), ...le(0x800, 2), ...le(0, 2), ...le(0, 2), ...le(0x5a21, 2), ...le(crc(d), 4), ...le(d.length, 4), ...le(d.length, 4), ...le(f.length, 2), ...le(0, 2)]; dir.push([f, m, n]); add(new Uint8Array([0x50, 0x4b, 3, 4, ...m])); add(f); add(d); }
  const s = n; for (const [f, m, o] of dir) { add(new Uint8Array([0x50, 0x4b, 1, 2, ...le(20, 2), ...m, ...le(0, 2), ...le(0, 2), ...le(0, 2), ...le(0, 4), ...le(o, 4)])); add(f); }
  add(new Uint8Array([0x50, 0x4b, 5, 6, 0, 0, 0, 0, ...le(dir.length, 2), ...le(dir.length, 2), ...le(n - s, 4), ...le(s, 4), 0, 0])); return out;
}
const X = s => String(s).replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f]/g, "").replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);
const col = i => (i > 25 ? String.fromCharCode(64 + Math.floor(i / 26)) : "") + String.fromCharCode(65 + (i % 26));
export function outXlsx(title, sub, blocks, name) {
  const cell = (c, r, i, st = 0) => { const at = `${col(i)}${r}`; if (c == null || c === "") return ""; if (typeof c === "object") { const v = "p" in c ? c.p : +c.m || 0; return v == null ? "" : `<c r="${at}" s="${"p" in c ? 2 : 3}"><v>${v}</v></c>`; } return typeof c === "number" ? `<c r="${at}" s="${st}"><v>${c}</v></c>` : `<c r="${at}" t="inlineStr" s="${st}"><is><t xml:space="preserve">${X(c)}</t></is></c>`; };
  const sheets = [], one = (nm, rows, hd) => { let s = String(nm).replace(/[[\]:*?/\\']/g, " ").slice(0, 28) || "ورقة", q = s, i = 2; while (sheets.some(z => z.n === q)) q = s + " " + i++; const n = Math.max(1, ...rows.map(r => r.length)), W = Array.from({ length: n }, (_, i) => Math.min(48, 4 + Math.max(8, ...rows.map(r => (r[i] == null ? 0 : fmt(r[i]).length)))));
    sheets.push({ n: q, x: `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main"><sheetViews><sheetView rightToLeft="1" workbookViewId="0">${hd ? '<pane ySplit="1" topLeftCell="A2" activePane="bottomLeft" state="frozen"/>' : ""}</sheetView></sheetViews><cols>${W.map((w, i) => `<col min="${i + 1}" max="${i + 1}" width="${w}" customWidth="1"/>`).join("")}</cols><sheetData>${rows.map((r, k) => `<row r="${k + 1}">${r.map((c, i) => cell(c, k + 1, i, (hd && !k) || r.hd ? 1 : 0)).join("")}</row>`).join("")}</sheetData>${hd && rows.length > 1 ? `<autoFilter ref="A1:${col(n - 1)}${rows.length}"/>` : ""}</worksheet>` }); };
  const hd = r => ((r.hd = 1), r), B = blocks.filter(b => !b.v), S = [hd([title]), [sub]];
  for (const b of B.filter(b => b.l)) { S.push([], hd([b.h || ""])); b.l.forEach(([a, v]) => S.push([a, v])); }
  one("الملخص", S); B.filter(b => b.t).forEach(b => one(b.h || "جدول", b.t, true));
  const ns = "http://schemas.openxmlformats.org/", H = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>';
  const F = [["[Content_Types].xml", `${H}<Types xmlns="${ns}package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/><Override PartName="/xl/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.styles+xml"/>${sheets.map((_, i) => `<Override PartName="/xl/worksheets/sheet${i + 1}.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/>`).join("")}</Types>`],
    ["_rels/.rels", `${H}<Relationships xmlns="${ns}package/2006/relationships"><Relationship Id="rId1" Type="${ns}officeDocument/2006/relationships/officeDocument" Target="xl/workbook.xml"/></Relationships>`],
    ["xl/workbook.xml", `${H}<workbook xmlns="${ns}spreadsheetml/2006/main" xmlns:r="${ns}officeDocument/2006/relationships"><sheets>${sheets.map((s, i) => `<sheet name="${X(s.n)}" sheetId="${i + 1}" r:id="rId${i + 1}"/>`).join("")}</sheets></workbook>`],
    ["xl/_rels/workbook.xml.rels", `${H}<Relationships xmlns="${ns}package/2006/relationships">${sheets.map((_, i) => `<Relationship Id="rId${i + 1}" Type="${ns}officeDocument/2006/relationships/worksheet" Target="worksheets/sheet${i + 1}.xml"/>`).join("")}<Relationship Id="rId${sheets.length + 1}" Type="${ns}officeDocument/2006/relationships/styles" Target="styles.xml"/></Relationships>`],
    ["xl/styles.xml", `${H}<styleSheet xmlns="${ns}spreadsheetml/2006/main"><fonts count="2"><font><sz val="12"/><name val="Arial"/></font><font><b/><sz val="12"/><color rgb="FFFFFFFF"/><name val="Arial"/></font></fonts><fills count="3"><fill><patternFill patternType="none"/></fill><fill><patternFill patternType="gray125"/></fill><fill><patternFill patternType="solid"><fgColor rgb="FF42806D"/></patternFill></fill></fills><borders count="1"><border/></borders><cellStyleXfs count="1"><xf/></cellStyleXfs><cellXfs count="4"><xf numFmtId="0" fontId="0" fillId="0" borderId="0"/><xf numFmtId="0" fontId="1" fillId="2" borderId="0" applyFont="1" applyFill="1"/><xf numFmtId="9" fontId="0" fillId="0" borderId="0" applyNumberFormat="1"/><xf numFmtId="4" fontId="0" fillId="0" borderId="0" applyNumberFormat="1"/></cellXfs><cellStyles count="1"><cellStyle name="Normal" xfId="0" builtinId="0"/></cellStyles></styleSheet>`],
    ...sheets.map((s, i) => [`xl/worksheets/sheet${i + 1}.xml`, s.x])];
  return send(zip(F), "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet", name + ".xlsx");
}
// أزرار التنزيل الثلاثة، موحّدة في كل التقارير
export const outBtns = `<div class="obs"><button class="btn" data-o="i">${ICONS.share}صورة</button><button class="btn soft" data-o="p">PDF</button><button class="btn soft" data-o="x">Excel</button></div>`;
export const bindOut = (r, f) => { for (const [k, o] of [["i", outImage], ["p", outPdf], ["x", outXlsx]]) $(`[data-o=${k}]`, r).onclick = e => busy(e.currentTarget, () => o(...f())); };
