// نقطة البداية: الجلسة، والرئيسية، والإعلانات، والحساب
import { EmailAuthProvider, onAuthStateChanged, reauthenticateWithCredential, signOut, updatePassword } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-auth.js";
import { add, count, auth, clearCache, get, list, record, upd, warm, where, del, watch } from "./fb.js";
import { ICONS } from "./icons.js";
import { dirty, dot, go, leave, modeSeg, page, onHash, render, resetNav, setMode, swap, wide } from "./nav.js";
import { shrink } from "./image.js";
import "./club.js";
import "./plan.js";
import "./hifz.js";
import { compsDot, syncAll } from "./comps.js";
import { DEFAULTS, ROLES, S, canLead, has, isStu, mgr, roleOf, seeAll } from "./state.js";
import { $, $$, addDays, byName, dm, esc, today } from "./util.js";
import { ask, busy, empty, fileIn, form, sheet, tag, toast } from "./ui.js";
import { pwBad, pwFields, rules, show, lift, opening } from "./auth.js";
import "./home.js";
import "./grid.js";
import "./reports.js";
import "./run.js";
import "./my.js";
import "./card.js";
import { bindReq, myReq } from "./reqs.js";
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
  const [q] = await Promise.all([get("private/" + S.num), get("reqs/" + S.num).catch(() => null)]), kv = (a, b) => (b ? `<li><div class="gr mut">${a}</div><b class="b"><bdi>${esc(b)}</bdi></b></li>` : "");
  r.innerHTML = `<button class="btn soft" data-card>${ICONS.card}بطاقتي</button>
  <section class="card"><h2>بياناتي</h2><ul class="ls">${kv("الاسم", S.me.name)}${kv("الصف", S.me.grade)}${kv("المدرسة", q?.school)}${kv("السكن", q?.city)}${kv("هاتف التواصل" + (q?.who ? ` (${esc(q.who)})` : ""), S.me.phone)}${kv("هاتف الطالب", q?.phone2)}${kv("التخصص", q?.spec)}${kv("الوظيفة", q?.job)}</ul>${await myReq(q)}</section>
  <section class="card"><h2>المظهر</h2><div class="mt">${modeSeg()}</div></section>
  <section class="card"><button class="lr" id="in"><div class="gr"><b>تثبيت التطبيق على الهاتف</b></div></button><button class="lr" id="tr"><div class="gr"><b>إعادة الجولة التعريفية</b></div></button><button class="lr" id="pw"><div class="gr"><b>تغيير كلمة السر</b></div></button><button class="lr" id="out"><div class="gr"><b style="color:var(--bad)">تسجيل الخروج</b></div></button></section>`;
  $$("[data-m]", r).forEach(b => (b.onclick = () => { setMode(b.dataset.m); ctx.again(); }));
  bindReq(r, q, ctx.again);
  $("#in", r).onclick = install; $("#tr", r).onclick = tour;
  $("#pw", r).onclick = () => { const s = form("تغيير كلمة السر", [{ k: "old", l: "كلمة السر الحالية", t: "password", req: 1 }, { k: "pw", l: "كلمة سر جديدة", t: "password", req: 1 }, { k: "pw2", l: "تأكيدها", t: "password", req: 1 }], async v => { const b = pwBad(v); if (b) return toast(b, true), false; const u = auth.currentUser; try { await reauthenticateWithCredential(u, EmailAuthProvider.credential(u.email, v.old)); } catch { return toast("كلمة السر الحالية غير صحيحة", true), false; } await updatePassword(u, v.pw); toast("تغيّرت كلمة السر"); }); $("#f-pw", s.w).closest(".f").insertAdjacentHTML("beforeend", rules); pwFields(s.w); };
  $("#out", r).onclick = leave;
});
// التثبيت: لا يسمح أي هاتف بإضافة الأيقونة تلقائياً. الأندرويد له زر، والآيفون خطوات، والمتصفح داخل تطبيق آخر لا يستطيع التثبيت
const UA = navigator.userAgent, IOS = /iPhone|iPad|iPod/.test(UA) || (/Macintosh/.test(UA) && navigator.maxTouchPoints > 1), AND = /Android/.test(UA);
const installed = () => matchMedia("(display-mode:standalone)").matches || !!navigator.standalone, inApp = () => /FBAN|FBAV|FB_IAB|Instagram|Snapchat|musical_ly|BytedanceWebview/i.test(UA) || (AND && /; wv\)/.test(UA)) || (IOS && !/Macintosh/.test(UA) && !/Safari\//.test(UA));
function install() {
  if (installed()) return toast("التطبيق مثبّت على جهازك");
  LS.s("lq_inst", "1");
  const app = inApp(), e = !app && window.__inst, link = location.origin + location.pathname, li = a => `<ol class="ins">${a.map(([k, t]) => `<li><span class="ic">${k}</span><b>${t}</b></li>`).join("")}</ol>`, dots = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 5.500v.01M12 12v.01M12 18.500v.01" stroke-width="3.500"/></svg>', add = "اختر «إضافة إلى الشاشة الرئيسية»";
  const body = app ? `<p>أنت تتصفح من داخل تطبيق آخر، ولا يمكن التثبيت منه. انسخ الرابط وافتحه في ${IOS ? "Safari" : "Chrome"}.</p><button class="btn" data-cp>نسخ الرابط</button>`
    : e ? '<button class="btn" data-go>تثبيت الآن</button>'
    : IOS ? li([[ICONS.share, "اضغط زر المشاركة في المتصفح"], [ICONS.plus, add], [ICONS.check, "اضغط «إضافة»"]]) + '<p class="mut sm">إن لم يظهر زر المشاركة فاضغط زر النقاط الثلاث أولاً. وقد يُطلب منك تسجيل الدخول مرة واحدة عند فتح التطبيق من أيقونته.</p>'
    : li([[dots, "افتح قائمة المتصفح"], [ICONS.plus, "اختر «تثبيت التطبيق» أو «إضافة إلى الشاشة الرئيسية»"], [ICONS.check, "أكّد الإضافة"]]);
  const s = sheet("ثبّت التطبيق على هاتفك", `<div class="insh"><img src="app-180.png" alt="" width="64" height="64"><p>يفتح من أيقونته مباشرة، بلا شريط المتصفح.</p></div>${body}<button class="btn soft" data-later>${app || e ? "لاحقاً" : "فهمت"}</button><p class="mut sm">تجد التثبيت في أي وقت في صفحة حسابك.</p>`);
  $("[data-later]", s.w).onclick = s.close;
  if ($("[data-cp]", s.w)) $("[data-cp]", s.w).onclick = async () => { try { await navigator.clipboard.writeText(link); toast("نُسخ الرابط"); } catch { toast(link); } };
  if ($("[data-go]", s.w)) $("[data-go]", s.w).onclick = async () => { s.close(); window.__inst = null; try { await e.prompt(); } catch {} };
}
// تُعرض مرة واحدة على الهاتف: بعد أول دخول وانتهاء الجولة، ولا تقاطع نافذة أخرى
function offer(n = 0) {
  if (!S.user || n > 40 || !(IOS || AND) || wide() || installed() || LS.g("lq_inst")) return;
  if ($(".mdl,.tour,.cdm") || !$("#auth").hidden || !/^#?(home)?$/.test(location.hash)) return void setTimeout(offer, 1500, n + 1);
  install();
}
// الجولة: لكل دور خطواته وكلامه. في الهاتف تتبع الشريط والاختصارات، وفي الكمبيوتر القائمة الجانبية
const tourKey = () => (wide() ? "lq_t2w_" : "lq_t2_") + S.num;
const tourSteps = () => {
  const r = roleOf(), W = wide(), t = k => `[data-t="${k}"]`, h = k => `#side [data-h^="${k}"]`, at = (k, side) => (W ? h(side || k) : "#tabs " + t(k));
  const RP = "لأسبوع أو شهر أو للفصل، وتُنزَّل صورة أو PDF أو Excel.", ANN = at("ann"), LEAD = d => !W && [at("lead"), "الإدارة", d];
  const X = {
    stu: () => [[at("home"), "الرئيسية", "اللقاء القادم وبرنامجه، ومهام الأسبوع، وملاحظاتكم للمشرف أو الإدارة."], [at("rec"), "سجلي", "الحضور والحفظ والأقساط والمهام وملاحظات المشرف."], [at("comps"), "المسابقات", "عبّئ كل يوم قبل الإغلاق، وتابع ترتيبك."], [at("acts"), "الأنشطة", "الرحلات والفعاليات، والتسجيل فيها."], [ANN, "الإعلانات", "كل جديد في النادي وفي الشعبة."], W && [h("msg"), "ملاحظاتي للنادي", "اكتب للمشرف أو للإدارة، وتابع الرد هنا."]],
    mgr: () => [[at("home"), "الرئيسية", "ما يحتاج إلى عملك الآن: طلبات، ولقاءات بلا حضور، وأقساط متأخرة، وملاحظات الأهل."], [at("term", "term/"), "الفصل", "الشعب ومشرفوها، والرسوم، وكل إعدادات الفصل. حضور الطلاب والتسميع والمحاور للاطلاع، ومعها زر «تصحيح»."], W && [h("supatt"), "حضور المشرفين", "جدول واحد لكل المشرفين واللقاءات، ومنه تعيّن المشرف البديل."], W && [h("shoot"), "جدول التصوير", "محاور كل الشعب، وما اختاره الإعلام للتصوير."], W && [h("apps"), "طلبات التسجيل", "راجع الطلب، ثم اقبله أو ضعه على الاحتياط."], [at("people"), "الأعضاء", "ملف كل عضو وحالة حسابه، ونقل الطالب بين الشعب."], W && [h("fees"), "الأقساط", "المدفوع والمتأخر لكل طالب."], [at("reports"), "التقارير", RP], LEAD("كل الأقسام: الطلبات، وحضور المشرفين، والصندوق، وغيرها.")],
    owner: () => [[at("home"), "الرئيسية", "ما يحتاج إلى متابعة في النادي. حسابك يطّلع على كل شيء بلا تعديل."], [at("term", "term/"), "الفصل", "الشعب ومشرفوها ولقاءاتها، ورسوم الفصل."], W && [h("supatt"), "حضور المشرفين", "حضور كل مشرف في كل لقاء."], W && [h("people"), "الأعضاء", "ملف كل عضو وحالة حسابه."], [at("reports"), "التقارير", RP], [at("fund"), "صندوق النادي", "الوارد والصادر والرصيد."], LEAD("كل الأقسام: الطلبات، وحضور المشرفين، والأعضاء، وغيرها.")],
    sup: () => [[at("home"), "الرئيسية", "شعبتك ولقاؤها القادم، وما ينتظر منك تسجيلاً."], [$(".card.run") ? ".card.run" : at("mts", "sec/"), "تشيك المحاور", "يوم اللقاء يظهر برنامجه أول الرئيسية. ضع علامة على كل محور تم. ما يبقى بلا علامة بعد اللقاء يُحسب «لم يتم»."], [at("mts", "sec/"), "اللقاءات", "الحضور والتسميع والمحاور، من صفحة اللقاء نفسها."], [W ? "#side [data-h^='sec/'][data-h$='st']" : at("sts"), "الطلاب", "سجل كل طالب وملاحظاته والتواصل مع أهله."], W && [h("quran"), "متابعة الحفظ", "ما أنجزه كل طالب من المطلوب للفصل."], [ANN, "الإعلانات", "إعلانات النادي، ومنها تنشر إعلاناً لشعبتك."], LEAD("كل ما يخص شعبتك: الخطة والتقارير ورسائل الأهل ولوحة الشرف.")],
    fin: () => [[at("home"), "الرئيسية", "رصيد الصندوق والمتأخرون وآخر الحركات."], [at("fees"), "الأقساط", "المدفوع والمتأخر، وتسجيل الدفعات والخصم."], [at("fund"), "صندوق النادي", "الوارد والصادر والرصيد."], [ANN, "الإعلانات", "كل جديد في النادي."], LEAD("الأقساط والصندوق وتقرير المالية والأعضاء.")],
    reg: () => [[at("home"), "الرئيسية", "طلبات التسجيل الجديدة التي تنتظر المراجعة."], [at("apps"), "طلبات التسجيل", "راجع الطلب، ثم اقبله أو ضعه على الاحتياط أو ارفضه."], [at("people"), "الأعضاء", "إضافة الطلاب وتعديل بياناتهم، وحالة كل حساب."], [ANN, "الإعلانات", "كل جديد في النادي."], LEAD("الطلبات والأعضاء.")],
    media: () => [[at("home"), "الرئيسية", "ما اخترته للتصوير خلال أسبوع، وما تغيّر موعده، وآخر الإعلانات."], [at("shoot"), "جدول التصوير", "لقاءات كل الشعب ومحاورها وأماكنها. اضغط «سأصوّر» على ما تختاره، فيراه المشرف."], [ANN, "الإعلانات", "انشر إعلاناً لكل النادي أو لشعبة."], [at("acts"), "الأنشطة", "الرحلات والفعاليات ومواعيدها."], LEAD("جدول التصوير والإعلانات.")],
  }[r]();
  return [["", "أهلاً بك في نادي لقمان التربوي", "جولة قصيرة على أهم الأماكن."], ...X, [".scs", "اختصارات", "صفحات أخرى تحتاج إليها، بضغطة واحدة. النقطة الحمراء على الأنشطة تعني نشاطاً قريباً."], ["#main [data-card]", "بطاقتي", "بطاقتك في النادي، تحفظها صورة أو تشاركها."], ["#av", "حسابك", "بياناتك، والوضع الداكن، وكلمة السر، وتسجيل الخروج."]].filter(x => x && (!x[0] || $(x[0])?.offsetWidth));
};
function tour() {
  if ($(".tour")) return;
  if (location.hash.slice(1) !== "home") location.hash = "home";
  const T = tourSteps(), w = document.createElement("div"); let i = 0; w.className = "tour"; document.body.append(w); LS.s(tourKey(), "1");
  w.innerHTML = '<div class="ho"></div><div class="tb" role="dialog" aria-modal="true"></div>';
  const end = () => { w.remove(); removeEventListener("resize", d); removeEventListener("keydown", key, true); setTimeout(offer, 700); }, to = n => { if (n < 0) return; if (n >= T.length) return end(); i = n; d(); };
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
// الدور والشعبة يُتابعان ما دام الموقع مفتوحاً: ما تغيّره الإدارة يصل صاحبه فوراً دون إغلاق الموقع
let UNW = null;
const ID = p => JSON.stringify([[...(p?.roles || [])].sort(), p?.type, p?.sec || "", p?.name, p?.grade || "", p?.status, p?.phone]);
const follow = () => { UNW?.(); UNW = watch("people/" + S.num, p => {
  if (!S.user || ID(p) === ID(S.me)) return;
  const r = [...(S.me.roles || [])].sort().join() !== [...(p.roles || [])].sort().join();
  const mv = (S.me.sec || "") !== (p.sec || "");
  S.me = p; clearCache(); resetNav();
  // من يكتب الآن لا تُغلق نافذته: تتحدث صفحته عند أول انتقال
  if (!$(".mdl,.tour") && !dirty() && !/^#(meet|comp)\b/.test(location.hash)) mv && isStu() ? go("home") : render(true); // المنقول لا تبقى أمامه صفحة شعبته السابقة
  if (r) toast("تحدّثت صلاحياتك");
}); };
// بعد غياب طويل: إعدادات النادي والفصل الجاري أيضاً
const refresh = async () => { clearCache(); const [set, T] = await Promise.all([get("settings/main"), list("terms")].map(p => p.catch(() => undefined))); if (T) S.term = T.find(t => t.st === "open") || null; if (T && set !== undefined) S.set = { ...DEFAULTS, ...set, alerts: { ...DEFAULTS.alerts, ...S.term?.alerts } }; if (!$(".mdl,.tour") && !dirty() && !location.hash.startsWith("#meet")) render(true); };
async function enter(u) {
  if (window.__act) return;
  LS.s("lq_in", u ? "1" : "0");
  if (!u) { UNW?.(); UNW = null; S.user = null; try { Object.keys(localStorage).filter(k => k.startsWith("lq_w_")).forEach(k => localStorage.removeItem(k)); } catch {} $("#boot")?.remove(); return show(); }
  const op = (S.op = opening()), WK = "lq_w_" + u.uid, home = /^#?(home)?$/.test(location.hash);
  let ready = false, dead = false, up = null;
  if (op) $("#boot")?.remove();
  try {
    clearCache();
    let W = []; try { W = JSON.parse(LS.g(WK)) || []; } catch {}
    warm(W.filter(x => home || /^(users|people|settings|terms)/.test(x[1])));
    const stop = record();
    // الستارة ترتفع في موعدها، ولا تنتظر الشبكة البطيئة
    up = op?.then(() => { if (dead) return; if (!ready) { $("#top").innerHTML = '<h1>نادي لقمان التربوي<small>جارٍ تحميل بياناتك</small></h1>'; $("#main").innerHTML = '<div class="sk"></div><div class="sk"></div>'; $("#app").hidden = false; } return lift(); });
    const [a, set, T] = await Promise.all([get("users/" + u.uid), get("settings/main"), list("terms")].map((p, i) => (i ? p.catch(() => null) : p)));
    if (!a) { dead = true; await signOut(auth); toast("أُعيد تعيين حسابك. فعّله من جديد", true); return; }
    S.user = u; S.num = a.num;
    S.me = await get("people/" + a.num); if (!T) throw new Error("terms"); S.term = T.find(t => t.st === "open") || null; S.set = { ...DEFAULTS, ...set, alerts: { ...DEFAULTS.alerts, ...S.term?.alerts } };
    $("#boot")?.remove(); if (!op) lift(); $("#app").hidden = false; ready = true;
    follow(); await render(); await S.full?.catch(() => {});
    const seen = stop(); if (home && seen.length) LS.s(WK, JSON.stringify(seen));
    syncAll().catch(() => {});
    if (isStu()) compsDot();
    anns().then(l => { if (l[0] && LS.g("lq_ann") !== l[0].d + l[0].id && !location.hash.startsWith("#ann")) { S.dots.ann = true; dot(); } }).catch(() => {});
    await up; S.op = null;
    if (!LS.g(tourKey()) && !window.__notour) setTimeout(tour, 500); else setTimeout(offer, 1800);
  } catch (e) { console.error(e); dead = true; $("#boot")?.remove(); lift(); $("#app").hidden = false; $("#main").innerHTML = '<div class="card empty"><p>تعذّر الاتصال. تأكد من الإنترنت.</p><button class="btn mt" onclick="location.reload()">إعادة المحاولة</button></div>'; }
}
window.__enter = enter;
// الأجهزة الضعيفة: بطاقات سادة بالألوان نفسها بدل الزجاج
if ((navigator.deviceMemory && navigator.deviceMemory <= 2) || (navigator.hardwareConcurrency && navigator.hardwareConcurrency <= 2 && /Android/.test(navigator.userAgent))) document.documentElement.classList.add("lite");
addEventListener("hashchange", () => S.user && onHash());
document.addEventListener("visibilitychange", () => { if (document.visibilityState === "visible" && S.user && Date.now() - (S.hid || Date.now()) > 300000 && !$(".mdl,.tour")) refresh(); else S.hid = Date.now(); });
if ("serviceWorker" in navigator && location.protocol === "https:") navigator.serviceWorker.register("sw.js").catch(() => {});
onAuthStateChanged(auth, enter);
