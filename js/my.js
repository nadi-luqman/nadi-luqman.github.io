// صفحات المشرف المباشرة من الشريط والاختصارات: يفتح كل منها على شعبته، ويبدّل من فوق إن كان له أكثر من شعبة
import { page, PAGES } from "./nav.js";
import { S } from "./state.js";
import { $, $$, byName, esc } from "./util.js";
import { empty, seg } from "./ui.js";
import { loadSec, mySections, secTab } from "./sec.js";
const KEY = () => "lq_sec_" + S.num, saved = () => { try { return localStorage.getItem(KEY()); } catch { return ""; } };
let CUR = "";
const tab = k => async (b, sec, ctx) => { const L = await loadSec(sec.id); await secTab(b, L, k, ctx); };
const open = (k, args) => (b, sec, ctx) => PAGES[k].f(b, args(sec), ctx);
for (const [k, t, f] of [["mts", "اللقاءات", tab("meets")], ["sts", "الطلاب", tab("st")], ["tks", "المهام", tab("tasks")], ["qrn", "متابعة الحفظ", open("quran", s => [s.id])], ["cps", "المسابقات", open("comps", s => [s.term, s.id])]])
  page(k, t, async (r, _, ctx) => {
    const A = (await mySections()).sort(byName), sec = A.find(s => s.id === (CUR || saved())) || A[0];
    if (!sec) { r.innerHTML = `<div class="card">${empty("لم تُسند إليك شعبة بعد.")}</div>`; return; }
    const b = document.createElement("div"); b.className = "gap myb"; b.id = "b";
    await f(b, sec, { ...ctx, head() {} });
    ctx.head(t, sec.name);
    if (A.length > 1) { r.innerHTML = seg(A.map(s => [s.id, esc(s.name)]), sec.id); $$("[data-seg]", r).forEach(x => (x.onclick = () => { CUR = x.dataset.seg; try { localStorage.setItem(KEY(), CUR); } catch {} ctx.again(); })); }
    r.append(b);
  });
