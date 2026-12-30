// بطاقة العضو: طولية، تطفو في وسط الشاشة، وتُحفظ صورة بالشكل نفسه
import { get, list, where } from "./fb.js";
import { ICONS } from "./icons.js";
import { fonts, im } from "./image.js";
import { ROLES, S } from "./state.js";
import { $, byName, esc } from "./util.js";
import { oops, toast } from "./ui.js";
const { ENG } = window.__st;
// ما يظهر على البطاقة. لا رقم وطني ولا تاريخ ميلاد ولا هاتف، فالبطاقة تُحفظ وتُرسل
export async function cardData(p, num) {
  const stu = p.type === "stu", no = () => null, term = S.term || (await list("terms").catch(() => [])).find(t => t.st === "open");
  const sec = stu && p.sec ? await get("sections/" + p.sec).catch(no) : null, mine = stu ? [] : (await list("sections", where("staff", "array-contains", num), where("open", "==", true)).catch(() => [])).sort(byName);
  const role = stu ? "طالب" + (p.grade ? "، الصف " + p.grade : "") : (p.roles || []).map(k => ROLES[k]?.[0]).concat(mine.length ? "مشرف" : []).filter(Boolean).join("، ") || "مشرف", j = /^(\d{4})-(\d\d)/.exec(p.joined || "");
  return { num, name: p.name, role, rows: [sec && ["الشعبة", sec.name], sec?.supNames && ["المشرف", sec.supNames], mine.length && [mine.length > 1 ? "الشعب" : "الشعبة", mine.map(s => s.name).join("، "), 1], term && ["الفصل", term.name.replace(/^الفصل /, "")], j && ["عضو منذ", `${+j[2]}/${j[1]}`]].filter(Boolean) };
}
export const cardHTML = d => `<div class="mc" role="img" aria-label="بطاقة ${esc(d.name)}، الرقم ${d.num}">${ENG}${ENG}<i class="mch"></i><img src="mark-cream.svg" alt=""><p class="mcc">نادي لقمان التربوي</p><div class="mcn"><b>${esc(d.name)}</b><span>${esc(d.role)}</span></div><div class="mcf"><div class="mci"><small>رقمك في نادي لقمان التربوي</small><b><bdi>${d.num}</bdi></b></div>${d.rows.map(([a, b, w]) => `<div ${w ? 'class="w"' : ""}><small>${a}</small><b>${esc(b)}</b></div>`).join("")}</div></div>`;

// ---------- الصورة المحفوظة ----------
export async function cardImage(d) {
  await fonts();
  const [mark, fe] = await Promise.all([im("mark-cream.svg"), im("feather.svg")]), k = 3.6, W = 1080, FF = '"IBM Plex Sans Arabic", sans-serif';
  const c = document.createElement("canvas"), x = c.getContext("2d"); c.width = W; c.height = 10;
  const F = (w, s) => (x.font = `${w} ${s * k}px ${FF}`), wrap = (t, w) => { const o = []; let l = ""; for (const q of String(t).split(" ")) { const n = l ? l + " " + q : q; if (l && x.measureText(n).width > w * k) { o.push(l); l = q; } else l = n; } o.push(l); return o; };
  F(700, 22); const N = wrap(d.name, 264); F(600, 14); const R = wrap(d.role, 236); F(700, 15);
  // الخانات صفّان، والعريضة صف كامل
  const cells = []; let y = 0, col = 0, h = 0;
  for (const [a, b, w] of d.rows) { const L = wrap(b, w ? 264 : 124), hh = 20 + L.length * 21; if (w && col) { y += h + 9; col = 0; h = 0; } cells.push({ a, L, X: w || !col ? 282 : 145, y }); h = Math.max(h, hh); if (w || col) { y += h + 9; col = 0; h = 0; } else col = 1; }
  if (col) y += h + 9;
  const top = 212 + N.length * 31 + R.length * 21 + 40, foot = 13 + 45 + 9 + y + 8, H = Math.max(476, top + foot), T = H - foot;
  c.height = Math.ceil(H * k); const S1 = v => v * k;
  const g = x.createLinearGradient(W * 0.8, 0, W * 0.2, S1(T)); g.addColorStop(0, "#478a76"); g.addColorStop(0.55, "#3a7462"); g.addColorStop(1, "#2b6050"); x.fillStyle = g; x.fillRect(0, 0, W, S1(T));
  const eng = (X, Y, w, r, flip, a) => { x.save(); x.beginPath(); x.rect(0, 0, W, S1(T)); x.clip(); x.globalAlpha = a; x.translate(S1(X + w / 2), S1(Y + (w * 250) / 134 / 2)); if (flip) x.scale(-1, 1); x.rotate((r * Math.PI) / 180); x.drawImage(fe, S1(-w / 2), S1((-w * 250) / 134 / 2), S1(w), S1((w * 250) / 134)); x.restore(); };
  eng(-96, -64, 330, 8, 0, 0.12); eng(174, 200, 230, 10, 1, 0.07);
  x.fillStyle = "#e3edea"; x.beginPath(); x.roundRect(S1(121), S1(15), S1(58), S1(11), S1(5.5)); x.fill();
  x.drawImage(mark, S1(94), S1(44), S1(112), S1((112 * mark.height) / mark.width));
  x.direction = "rtl"; x.textAlign = "center"; x.fillStyle = "#fff4ee"; F(600, 15); x.fillText("نادي لقمان التربوي", W / 2, S1(184));
  let q = 184 + (T - 184 - (N.length * 31 + R.length * 21 + 18)) / 2; F(700, 22); N.forEach((t, i) => x.fillText(t, W / 2, S1(q + 23 + i * 31))); q += N.length * 31 + 7;
  F(600, 14); const pw = Math.max(...R.map(t => x.measureText(t).width)) + S1(28), ph = R.length * 21 + 7; x.fillStyle = "#fff4ee2b"; x.beginPath(); x.roundRect((W - pw) / 2, S1(q), pw, S1(ph), S1(Math.min(15, ph / 2))); x.fill(); x.fillStyle = "#fff4ee"; R.forEach((t, i) => x.fillText(t, W / 2, S1(q + 19 + i * 21)));
  x.fillStyle = "#fff4ee"; x.fillRect(0, S1(T), W, S1(foot)); x.fillStyle = "#1f4d40"; x.textAlign = "right"; F(400, 14); x.globalAlpha = 0.85; x.fillText("رقمك في نادي لقمان التربوي", S1(282), S1(T + 35)); x.globalAlpha = 1;
  x.save(); x.direction = "ltr"; x.textAlign = "left"; F(700, 29); if ("letterSpacing" in x) x.letterSpacing = "10px"; x.fillText(d.num, S1(18), S1(T + 40)); x.restore(); x.globalAlpha = 0.2; x.fillRect(S1(18), S1(T + 53), S1(264), 3); x.globalAlpha = 1;
  x.direction = "rtl"; x.textAlign = "right"; for (const o of cells) { const Y = T + 62 + o.y; x.globalAlpha = 0.85; F(400, 12.5); x.fillText(o.a, S1(o.X), S1(Y + 14)); x.globalAlpha = 1; F(700, 15); o.L.forEach((t, i) => x.fillText(t, S1(o.X), S1(Y + 34 + i * 21))); }
  // للحفظ: البطاقة وحدها، وزواياها وفتحة التعليق شفافة. وللمشاركة: على خلفية فاتحة، لأن بعض تطبيقات المراسلة يلوّن الشفاف
  const cut = document.createElement("canvas"), v = cut.getContext("2d"); cut.width = W; cut.height = c.height;
  v.beginPath(); v.roundRect(0, 0, W, c.height, S1(26)); v.clip(); v.drawImage(c, 0, 0); v.globalCompositeOperation = "destination-out"; v.beginPath(); v.roundRect(S1(121), S1(15), S1(58), S1(11), S1(5.5)); v.fill();
  const w = 700, hh = Math.round((c.height * w) / W), o = document.createElement("canvas"), z = o.getContext("2d"), X = (W - w) / 2, Y = 141, path = () => { z.beginPath(); z.roundRect(X, Y, w, hh, 62); };
  o.width = W; o.height = hh + Y * 2; z.fillStyle = "#e3edea"; z.fillRect(0, 0, W, o.height);
  z.save(); z.shadowColor = "#0f2a2266"; z.shadowBlur = 60; z.shadowOffsetY = 22; z.fillStyle = "#3a7462"; path(); z.fill(); z.restore();
  z.save(); path(); z.clip(); z.imageSmoothingQuality = "high"; z.drawImage(c, X, Y, w, hh); z.restore();
  const file = q => new File([Uint8Array.from(atob(q.toDataURL("image/png").split(",")[1]), z => z.charCodeAt(0))], `luqman-${d.num}.png`, { type: "image/png" });
  return { save: file(cut), share: file(o) };
}

// ---------- العرض ----------
export async function openCard() {
  if ($(".cdm")) return;
  const d = await cardData(S.me, S.num), w = document.createElement("div"), was = document.activeElement;
  w.className = "mdl cdm"; w.innerHTML = `<button class="cdx" data-x aria-label="إغلاق">${ICONS.x}</button><div class="cdb" role="dialog" aria-modal="true" aria-label="بطاقتي">${cardHTML(d)}<div class="cda"><button class="btn" id="cdsv">${ICONS.img}حفظ كصورة</button><button class="btn hg" id="cdsh" hidden>${ICONS.share}مشاركة</button></div></div>`;
  const close = () => { w.remove(); document.removeEventListener("keydown", k); was?.focus?.({ preventScroll: true }); }, k = e => e.key === "Escape" && close();
  document.addEventListener("keydown", k); document.body.append(w); $(".cdx", w).focus({ preventScroll: true });
  // الصورة تُجهَّز فور الفتح: بعض الهواتف يرفض المشاركة إن تأخرت عن الضغطة
  const P = cardImage(d), phone = /iPhone|iPad/.test(navigator.userAgent) || (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1), sh = f => navigator.share({ files: [f] }).catch(() => {});
  let F = null; P.then(f => { F = f; $("#cdsh", w).hidden = !navigator.canShare?.({ files: [f.share] }); }).catch(() => {});
  const save = f => { if (phone && navigator.canShare?.({ files: [f] })) return sh(f); const a = document.createElement("a"), u = URL.createObjectURL(f); a.href = u; a.download = f.name; a.click(); setTimeout(() => URL.revokeObjectURL(u), 6e4); toast("حُفظت البطاقة"); };
  w.addEventListener("click", async e => {
    if (e.target.closest("#cdsv")) { try { save((F || (await P)).save); } catch (x) { oops(x); } } else if (e.target.closest("#cdsh")) sh(F.share); else if (e.target.closest("[data-x]") || !e.target.closest(".mc,.btn")) close();
  });
}
document.addEventListener("click", e => { const b = e.target.closest("[data-card]"); if (b && S.me) { e.preventDefault(); openCard().catch(oops); } });
