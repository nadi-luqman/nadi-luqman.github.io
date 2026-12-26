// نقطة البداية: الجلسة، والرئيسية، والإعلانات، والحساب
import { EmailAuthProvider, onAuthStateChanged, reauthenticateWithCredential, signOut, updatePassword } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-auth.js";
import { add, count, auth, clearCache, get, list, upd, where, del } from "./fb.js";
import { ICONS } from "./icons.js";
import { dot, go, leave, modeSeg, page, onHash, render, setMode, swap, wide } from "./nav.js";
import { fonts, im, sendCanvas, shrink } from "./image.js";
import "./club.js";
import "./plan.js";
import "./hifz.js";
import { compsDot, syncAll } from "./comps.js";
import { DEFAULTS, ROLES, S, canLead, has, isStu, mgr, seeAll } from "./state.js";
import { $, $$, addDays, byName, dm, esc, today } from "./util.js";
import { ask, busy, empty, fileIn, form, sheet, tag, toast } from "./ui.js";
import { kd, pwBad, pwFields, rules, show, lift, opening } from "./auth.js";
import "./home.js";
import "./grid.js";
import "./reports.js";
import "./run.js";
import { mySections } from "./sec.js";
import { supCard } from "./lead.js";
import "./money.js";
const LS = { g: k => { try { return localStorage.getItem(k); } catch { return null; } }, s: (k, v) => { try { localStorage.setItem(k, v); } catch {} } };

page("mine", "التزامي كمشرف", async r => {
  const { loadSec } = await import("./sec.js"), secs = (await mySections()).filter(s => s.staff.includes(S.num)), a = await get(`staffAtt/${S.term.id}_${S.num}`), o = { num: S.num, name: S.me.name, secs: secs.map(s => s.name), n: 0, tp: 0, done: 0, came: 0, reg: 0, late: 0 };
  for (const s of secs) for (const m of (await loadSec(s.id)).meets) if (!m.off && m.d < today()) { o.n++; if (m.tp?.length) o.tp++; if (m.done) o.done++; const x = a?.r?.[`${s.id}_${m.id}`]; if (x) { o.reg++; if ("pl".includes(x)) o.came++; if (x === "l") o.late++; } }
  r.innerHTML = supCard(o);
});

// ---------- الإعلانات ----------
async function anns() {
  const mine = isStu() ? (S.me.sec ? [S.me.sec] : []) : seeAll() || has("media") ? (S.term ? (await list("sections", where("term", "==", S.term.id)).catch(() => [])).map(s => s.id) : []) : (await mySections()).map(s => s.id), t = today();
  const L = (await Promise.all([list("ann").then(l => l.map(a => ({ ...a, to: "all" }))), ...mine.map(x => list(`sections/${x}/ann`).then(l => l.map(a => ({ ...a, to: x }))))])).flat();
  return L.filter(a => !a.end || a.end >= t || !isStu()).sort((a, b) => (b.d + b.id).localeCompare(a.d + a.id));
}
page("ann", "الإعلانات", async (r, [nw], ctx) => {
  const L = await anns(), secs = isStu() ? [] : seeAll() || has("media") ? (S.term ? await list("sections", where("term", "==", S.term.id)) : []) : await mySections(), all = mgr() || has("media"), can = all || (!isStu() && !seeAll() && secs.length), nm = id => (id === "all" ? "كل النادي" : secs.find(s => s.id === id)?.name || "الشعبة");
  LS.s("lq_ann", L[0]?.d + L[0]?.id); S.dots.ann = false; dot();
  r.innerHTML = `${can ? '<button class="btn" id="n">إعلان جديد</button>' : ""}${L.length ? L.map(a => `<article class="card">${a.img ? `<img src="${esc(a.img)}" alt="" style="display:block;width:100%;border-radius:16px;margin-bottom:12px">` : ""}<h2>${esc(a.t)}</h2><p style="white-space:pre-line">${esc(a.b)}</p><p class="mut sm mt">${isStu() ? "" : nm(a.to) + "، "}<bdi>${dm(a.d)}</bdi>${a.end && a.end < today() ? "، انتهى" : ""}</p>${all || a.by === S.num ? `<button class="link" data-e="${a.id}">تعديل</button>` : ""}</article>`).join("") : `<div class="card">${empty("لا توجد إعلانات.")}</div>`}`;
  const ed = a => { const s = form(a ? "تعديل الإعلان" : "إعلان جديد", [{ k: "t", l: "العنوان", req: 1, v: a?.t, max: 100 }, { k: "b", l: "النص", t: "area", req: 1, rows: 5, max: 2000, v: a?.b }, { k: "to", l: "لمن؟", t: "sel", req: 1, v: a?.to, o: [...(all ? [["all", "كل النادي"]] : []), ...secs.map(x => [x.id, x.name])] }, { k: "end", l: "يختفي بعد", t: "date", v: a ? a.end : addDays(today(), 14) }], async (v, w) => { const f = $("#im", w).files[0], d = { ...v, img: f ? await shrink(f) : $("#rmi", w)?.checked ? "" : a?.img || "" }; const { to, ...x } = d, at = z => (z === "all" ? "ann" : `sections/${z}/ann`); if (a && a.to === to) await upd(`${at(to)}/${a.id}`, x); else { await add(at(to), { ...x, d: a?.d || today(), by: a?.by || S.num }); if (a) await del(`${at(a.to)}/${a.id}`); } toast(a ? "حُفظ التعديل" : "نُشر الإعلان"); ctx.again(); }, { ok: a ? "حفظ" : "نشر", onDel: a && (async () => { if (!(await ask("حذف هذا الإعلان؟", "حذف"))) return false; await del(`${a.to === "all" ? "ann" : `sections/${a.to}/ann`}/${a.id}`); ctx.again(); }) }); $(".fs", s.w).insertAdjacentHTML("beforeend", `<div class="f"><label>صورة <i class="opt">اختياري</i></label>${fileIn("im", "image/*", "اختيار صورة")}${a?.img ? '<label class="chk"><input type="checkbox" id="rmi"><span>إزالة الصورة الحالية</span></label>' : ""}</div>`); };
  if (can) { $("#n", r).onclick = () => ed(); if (nw === "new") { swap("#ann"); setTimeout(ed); } }
  $$("[data-e]", r).forEach(b => (b.onclick = () => ed(L.find(a => a.id === b.dataset.e))));
});

// ---------- الحساب ----------
page("me", "حسابي", async (r, _, ctx) => {
  const q = await get("private/" + S.num), kv = (a, b) => (b ? `<li><div class="gr mut">${a}</div><b class="b"><bdi>${esc(b)}</bdi></b></li>` : "");
  const sec = isStu() && S.me.sec ? await get("sections/" + S.me.sec) : null;
  r.innerHTML = `${kd(S.me.name, isStu() ? (S.me.grade ? "الصف " + S.me.grade : "طالب") : (S.me.roles || []).map(x => ROLES[x]?.[0]).join("، ") || "مشرف", S.num, sec?.name)}<button class="btn soft" id="cd">${ICONS.card}حفظ البطاقة كصورة</button>
  <section class="card"><h2>بياناتي</h2><ul class="ls">${kv("الصف", S.me.grade)}${kv("المدرسة", q?.school)}${kv("السكن", q?.city)}${kv("هاتف التواصل", S.me.phone)}${kv("التخصص", q?.spec)}</ul><p class="mut sm">لتعديل البيانات تواصل مع إدارة النادي.</p></section>
  <section class="card"><h2>المظهر</h2><div class="mt">${modeSeg()}</div></section>
  <section class="card"><button class="lr" id="in"><div class="gr"><b>تثبيت التطبيق على الهاتف</b></div></button><button class="lr" id="tr"><div class="gr"><b>إعادة الجولة التعريفية</b></div></button><button class="lr" id="pw"><div class="gr"><b>تغيير كلمة السر</b></div></button><button class="lr" id="out"><div class="gr"><b style="color:var(--bad)">تسجيل الخروج</b></div></button></section>`;
  $$("[data-m]", r).forEach(b => (b.onclick = () => { setMode(b.dataset.m); ctx.again(); }));
  $("#in", r).onclick = install; $("#tr", r).onclick = tour; $("#cd", r).onclick = e => busy(e.currentTarget, card);
  $("#pw", r).onclick = () => { const s = form("تغيير كلمة السر", [{ k: "old", l: "كلمة السر الحالية", t: "password", req: 1 }, { k: "pw", l: "كلمة سر جديدة", t: "password", req: 1 }, { k: "pw2", l: "تأكيدها", t: "password", req: 1 }], async v => { const b = pwBad(v); if (b) return toast(b, true), false; const u = auth.currentUser; try { await reauthenticateWithCredential(u, EmailAuthProvider.credential(u.email, v.old)); } catch { return toast("كلمة السر الحالية غير صحيحة", true), false; } await updatePassword(u, v.pw); toast("تغيّرت كلمة السر"); }); $("#f-pw", s.w).closest(".f").insertAdjacentHTML("beforeend", rules); pwFields(s.w); };
  $("#out", r).onclick = leave;
});
async function card() {
  await fonts();
  const c = document.createElement("canvas"), x = c.getContext("2d"), W = (c.width = 1080), H = (c.height = 640), F = (w, s) => (x.font = `${w} ${s}px "IBM Plex Sans Arabic", sans-serif`), g = x.createLinearGradient(W, 0, 0, H);
  g.addColorStop(0, "#42806d"); g.addColorStop(0.55, "#2a5f50"); g.addColorStop(1, "#173a30"); x.fillStyle = g; x.fillRect(0, 0, W, H);
  x.globalAlpha = 0.16; x.drawImage(await im("feather.svg"), 330, -60, 420, 784); x.globalAlpha = 1; x.drawImage(await im("mark-cream.svg"), 64, 60, 190, 196);
  x.direction = "rtl"; x.textAlign = "right"; x.fillStyle = "#fff"; F(600, 38); x.fillText("نادي لقمان التربوي", W - 64, 116); let z = 66; do F(700, z); while (x.measureText(S.me.name).width > W - 128 && (z -= 2) > 30); x.fillText(S.me.name, W - 64, 400); F(500, 36);
  const s = isStu() && S.me.sec ? (await get("sections/" + S.me.sec))?.name : ""; x.fillText(isStu() ? [S.me.grade && "الصف " + S.me.grade, s].filter(Boolean).join("، ") || "طالب" : (S.me.roles || []).map(k => ROLES[k]?.[0]).join("، ") || "مشرف", W - 64, 464); F(500, 32); x.fillText("رقمك في نادي لقمان", W - 64, 560); x.direction = "ltr"; x.textAlign = "left"; F(700, 60); x.fillText(S.num, 64, 566);
  return sendCanvas(c, `luqman-${S.num}.png`);
}
function install() {
  if (matchMedia("(display-mode:standalone)").matches) return toast("التطبيق مثبّت على جهازك");
  if (window.__inst) return window.__inst.prompt();
  sheet("تثبيت التطبيق", /iPhone|iPad/.test(navigator.userAgent) ? "<ol><li>افتح الموقع من Safari.</li><li>اضغط زر المشاركة.</li><li>اختر «إضافة إلى الشاشة الرئيسية».</li></ol>" : "<ol><li>افتح قائمة المتصفح (النقاط الثلاث).</li><li>اختر «تثبيت التطبيق» أو «إضافة إلى الشاشة الرئيسية».</li></ol>");
}
// الجولة: خطواتها حسب الدور، وعلى الكمبيوتر تشير إلى أقسام القائمة الجانبية
const tourKey = () => (wide() ? "lq_tourw_" : "lq_tour_") + S.num;
const tourSteps = () => {
  const t = k => `[data-t="${k}"]`, s = k => `#side [data-h^="${k}"]`, first = ["", "أهلاً بك في نادي لقمان", "جولة قصيرة على أهم الأماكن."], av = ["#av", "حسابك", "بطاقتك، والوضع الداكن، وكلمة السر، وتسجيل الخروج."], stuHome = "اللقاء القادم وبرنامجه، ومهام الأسبوع، وملاحظاتكم للمشرف أو الإدارة.", staffHome = mgr() ? "ما يحتاج إلى عملك الآن: طلبات، ولقاءات بلا حضور، وملاحظات الأهل." : has("finance") ? "رصيد الصندوق والمتأخرون وآخر الحركات." : "شعبتك ولقاؤها القادم، وما ينتظر منك تسجيلاً.";
  const L = wide() ? (isStu()
    ? [[s("home"), "الرئيسية", stuHome], [s("rec"), "سجلي", "الحضور والحفظ والأقساط والمهام وملاحظات المشرف."], [s("comps"), "المسابقات", "عبّئ كل يوم قبل الإغلاق، وتابع ترتيبك."], [s("acts"), "الأنشطة", "الرحلات والفعاليات، والتسجيل فيها."], [s("msg"), "ملاحظاتي للنادي", "اكتب للمشرف أو للإدارة، وتابع الرد هنا."]]
    : [[s("home"), "الرئيسية", staffHome], [s("term/"), "الفصل والشعب", "الشعب ومشرفوها، والرسوم، وكل إعدادات الفصل."], [s("supatt"), "حضور المشرفين", "جدول واحد لكل المشرفين واللقاءات، والمشرف البديل."], ...(mgr() ? [] : [["#side [data-h^='sec/'][data-h$='meets']", "اللقاءات والحضور", "حضور الطلاب والتسميع والمحاور، من صفحة اللقاء نفسها."], ["#side [data-h^='sec/'][data-h$='st']", "الطلاب", "سجل كل طالب وملاحظاته والتواصل مع أهله."]]), [s(mgr() ? "qall" : "quran"), "متابعة الحفظ", "ما أنجزه كل طالب من المطلوب للفصل."], [s("apps"), "طلبات التسجيل", "راجع الطلب، ثم اقبله أو ضعه على الاحتياط."], [s("people"), "الأعضاء", "ملف كل عضو وحالة حسابه، وزر الفلتر."], [s("fees"), "الأقساط", "المدفوع والمتأخر وتسجيل الدفعات."], [s("shoot"), "جدول التصوير", "لقاءات الشعب ومحاورها وأماكنها، واختيار ما يُصوَّر."], [s("reports"), "التقارير", "لأسبوع أو شهر أو للفصل، صورة أو PDF أو Excel."]])
    : [[t("home"), "الرئيسية", isStu() ? stuHome : staffHome], [t("rec"), "سجلي", "الحضور والحفظ والأقساط والمهام وملاحظات المشرف."], [t("comps"), "المسابقات", "عبّئ كل يوم قبل الإغلاق، وتابع ترتيبك."], [t("acts"), "الأنشطة", "الرحلات والفعاليات، والتسجيل فيها."], [t("ann"), "الإعلانات", "كل جديد في النادي وفي الشعبة."], [t("lead"), "الإدارة", mgr() ? "الفصل وشعبه، والأعضاء والمالية والتقارير." : has("finance") ? "الأقساط والصندوق وتقرير المالية." : "شعبتك: الحضور والطلاب والمهام والحفظ والتقارير."]];
  return [first, ...L, av].filter(x => !x[0] || $(x[0])?.offsetWidth);
};
function tour() {
  if ($(".tour")) return;
  if (location.hash.slice(1) !== "home") location.hash = "home";
  const T = tourSteps(), w = document.createElement("div"); let i = 0; w.className = "tour"; document.body.append(w); LS.s(tourKey(), "1");
  w.innerHTML = '<div class="ho"></div><div class="tb" role="dialog" aria-modal="true"></div>';
  const end = () => { w.remove(); removeEventListener("resize", d); removeEventListener("keydown", key, true); }, to = n => { if (n < 0) return; if (n >= T.length) return end(); i = n; d(); };
  const key = e => { const k = { ArrowLeft: 1, ArrowRight: -1 }[e.key]; if (e.key === "Escape") { e.stopPropagation(); end(); } else if (k) { e.preventDefault(); to(Math.min(T.length - 1, i + k)); } };
  // الشرح لا يخرج من الشاشة: تحت العنصر أو فوقه، وبجانبه إن كان في القائمة الجانبية
  const d = () => {
    const [q, t, b] = T[i], el = q ? $(q) : null, box = $(".tb", w), ho = $(".ho", w), last = i === T.length - 1; el?.scrollIntoView({ block: "nearest" });
    const e = el?.getBoundingClientRect(), W = innerWidth, H = innerHeight, cl = (x, a, z) => Math.max(a, Math.min(x, z));
    ho.style.cssText = e ? `left:${e.left - 4}px;top:${e.top - 4}px;width:${e.width + 8}px;height:${e.height + 8}px` : `left:${W / 2}px;top:${H * 0.4}px;width:0;height:0`;
    box.setAttribute("aria-label", t);
    box.innerHTML = `<div class="bt"><h3>${t}</h3><span class="mut sm">${i + 1} من ${T.length}</span></div><p>${b}</p><div class="row">${i ? '<button class="btn soft" data-p>السابق</button>' : '<button class="btn soft" data-q>تخطي</button>'}<button class="btn" data-n>${last ? "إنهاء" : "التالي"}</button></div>${i && !last ? '<button class="link" data-q>إنهاء الجولة</button>' : ""}`;
    const bw = box.offsetWidth, bh = box.offsetHeight, side = el?.closest("#side"), x = !e ? (W - bw) / 2 : side ? e.left - bw - 22 : wide() ? cl(e.left + e.width / 2 - bw / 2, 20, W - bw - 20) : (W - bw) / 2, y = !e ? (H - bh) / 2 : side ? e.top + e.height / 2 - 44 : e.top < H / 2 ? e.bottom + 20 : e.top - bh - 20;
    box.style.cssText = `left:${cl(x, 12, W - bw - 12)}px;top:${cl(y, 12, H - bh - 12)}px`;
    if ($("[data-q]", box)) $("[data-q]", box).onclick = end; if ($("[data-p]", box)) $("[data-p]", box).onclick = () => to(i - 1); $("[data-n]", box).onclick = () => to(i + 1); $("[data-n]", box).focus({ preventScroll: true });
  };
  addEventListener("resize", d); addEventListener("keydown", key, true);
  setTimeout(d, 60);
}

// ---------- الجلسة ----------
async function enter(u) {
  if (window.__act) return;
  LS.s("lq_in", u ? "1" : "0");
  if (!u) { S.user = null; $("#boot")?.remove(); return show(); }
  const op = opening();
  if (op) $("#boot")?.remove();
  try {
    clearCache();
    const a = await get("users/" + u.uid);
    if (!a) { await signOut(auth); toast("أُعيد تعيين حسابك. فعّله من جديد", true); return; }
    S.user = u; S.num = a.num;
    const [me, set, T] = await Promise.all([get("people/" + a.num), get("settings/main"), list("terms")]);
    S.me = me; S.term = T.find(t => t.st === "open") || null; S.set = { ...DEFAULTS, ...set, alerts: { ...DEFAULTS.alerts, ...S.term?.alerts } };
    $("#boot")?.remove(); if (!op) lift(); $("#app").hidden = false;
    await render();
    syncAll().catch(() => {});
    if (isStu()) compsDot();
    anns().then(l => { if (l[0] && LS.g("lq_ann") !== l[0].d + l[0].id && !location.hash.startsWith("#ann")) { S.dots.ann = true; dot(); } }).catch(() => {});
    if (op) { await op; await lift(); }
    if (!LS.g(tourKey()) && !window.__notour) setTimeout(tour, 500);
  } catch (e) { console.error(e); $("#boot")?.remove(); lift(); $("#app").hidden = false; $("#main").innerHTML = '<div class="card empty"><p>تعذّر الاتصال. تأكد من الإنترنت.</p><button class="btn mt" onclick="location.reload()">إعادة المحاولة</button></div>'; }
}
window.__enter = enter;
// الأجهزة الضعيفة: بطاقات سادة بالألوان نفسها بدل الزجاج
if ((navigator.deviceMemory && navigator.deviceMemory <= 2) || (navigator.hardwareConcurrency && navigator.hardwareConcurrency <= 2 && /Android/.test(navigator.userAgent))) document.documentElement.classList.add("lite");
addEventListener("hashchange", () => S.user && onHash());
document.addEventListener("visibilitychange", () => { if (document.visibilityState === "visible" && S.user && Date.now() - (S.hid || Date.now()) > 300000 && !$(".mdl,.tour")) { clearCache(); if (!location.hash.startsWith("#meet")) render(true); } else S.hid = Date.now(); });
if ("serviceWorker" in navigator && location.protocol === "https:") navigator.serviceWorker.register("sw.js").catch(() => {});
onAuthStateChanged(auth, enter);
