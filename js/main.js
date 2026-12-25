// نقطة البداية: الجلسة، والرئيسية، والإعلانات، والحساب
import { EmailAuthProvider, onAuthStateChanged, reauthenticateWithCredential, signOut, updatePassword } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-auth.js";
import { add, count, auth, clearCache, get, list, upd, where, del } from "./fb.js";
import { ICONS } from "./icons.js";
import { dot, go, leave, modeSeg, page, onHash, render, setMode } from "./nav.js";
import { fonts, im, sendCanvas, shrink } from "./image.js";
import "./club.js";
import "./plan.js";
import { syncAll } from "./comps.js";
import { DEFAULTS, ROLES, S, canLead, has, isStu, mgr, seeAll } from "./state.js";
import { $, $$, addDays, byName, dm, esc, today } from "./util.js";
import { ask, busy, empty, fileIn, form, sheet, tag, toast } from "./ui.js";
import { kd, pwBad, pwFields, rules, show } from "./auth.js";
import { heroTop, studentHome } from "./student.js";
import { mySections, supCards } from "./sec.js";
import { supCard, supStats } from "./lead.js";
import "./money.js";
const LS = { g: k => { try { return localStorage.getItem(k); } catch { return null; } }, s: (k, v) => { try { localStorage.setItem(k, v); } catch {} } };

page("home", "الرئيسية", async (r, _, ctx) => {
  if (isStu()) return studentHome(r, ctx);
  const f = S.me.name.split(" ")[0], secs = await mySections();
  ctx.head("أهلاً " + f, new Date().getHours() < 12 ? "صباح الخير" : "مساء الخير");
  let h = secs.length ? await supCards(secs) : "";
  if (seeAll() || has("reg")) {
    const [n, all] = await Promise.all([list("apps", where("st", "==", "new")), S.term ? list("sections", where("term", "==", S.term.id)) : []]), stuN = all.length ? await count("people", where("sec", "in", all.map(s => s.id).slice(0, 30))) : 0;
    h += `<section class="card"><h2>${S.term ? esc(S.term.name) : "لا يوجد فصل جارٍ"}</h2><div class="k3"><div><b>${stuN}</b><span>طالب</span></div><div><b>${all.length || "—"}</b><span>شعبة</span></div><div><b>${n.length}</b><span>طلب جديد</span></div></div>${all.sort(byName).map(s => `<a class="lr" href="#sec/${s.id}"><div class="gr"><b>${esc(s.name)}</b><small>${esc(s.supNames || "بلا مشرف")}</small></div>${ICONS.chev}</a>`).join("")}${!S.term && mgr() ? '<a class="btn mt" href="#terms">تجهيز الفصل</a>' : ""}</section>`;
  }
  if (secs.length && S.term && !seeAll()) h += '<a class="btn soft" href="#mine">التزامي كمشرف</a>';
  r.innerHTML = h || `<section class="hero"><img class="fth" src="feather.svg" alt="">${heroTop(S.me.name, "رقمك في نادي لقمان <bdi>" + S.num + "</bdi>")}</section>${canLead() ? "" : `<div class="card">${empty("لم تُسند إليك شعبة بعد.")}</div>`}`;
});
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
page("ann", "الإعلانات", async (r, _, ctx) => {
  const L = await anns(), secs = isStu() ? [] : seeAll() || has("media") ? (S.term ? await list("sections", where("term", "==", S.term.id)) : []) : await mySections(), all = mgr() || has("media"), can = all || (!isStu() && !seeAll() && secs.length), nm = id => (id === "all" ? "كل النادي" : secs.find(s => s.id === id)?.name || "الشعبة");
  LS.s("lq_ann", L[0]?.d + L[0]?.id); S.newAnn = false; dot();
  r.innerHTML = `${can ? '<button class="btn" id="n">إعلان جديد</button>' : ""}${L.length ? L.map(a => `<article class="card">${a.img ? `<img src="${esc(a.img)}" alt="" style="display:block;width:100%;border-radius:16px;margin-bottom:12px">` : ""}<h2>${esc(a.t)}</h2><p style="white-space:pre-line">${esc(a.b)}</p><p class="mut sm mt">${isStu() ? "" : nm(a.to) + "، "}<bdi>${dm(a.d)}</bdi>${a.end && a.end < today() ? "، انتهى" : ""}</p>${all || a.by === S.num ? `<button class="link" data-e="${a.id}">تعديل</button>` : ""}</article>`).join("") : `<div class="card">${empty("لا توجد إعلانات.")}</div>`}`;
  const ed = a => { const s = form(a ? "تعديل الإعلان" : "إعلان جديد", [{ k: "t", l: "العنوان", req: 1, v: a?.t, max: 100 }, { k: "b", l: "النص", t: "area", req: 1, rows: 5, max: 2000, v: a?.b }, { k: "to", l: "لمن؟", t: "sel", req: 1, v: a?.to, o: [...(all ? [["all", "كل النادي"]] : []), ...secs.map(x => [x.id, x.name])] }, { k: "end", l: "يختفي بعد", t: "date", v: a ? a.end : addDays(today(), 14) }], async (v, w) => { const f = $("#im", w).files[0], d = { ...v, img: f ? await shrink(f) : $("#rmi", w)?.checked ? "" : a?.img || "" }; const { to, ...x } = d, at = z => (z === "all" ? "ann" : `sections/${z}/ann`); if (a && a.to === to) await upd(`${at(to)}/${a.id}`, x); else { await add(at(to), { ...x, d: a?.d || today(), by: a?.by || S.num }); if (a) await del(`${at(a.to)}/${a.id}`); } toast(a ? "حُفظ التعديل" : "نُشر الإعلان"); ctx.again(); }, { ok: a ? "حفظ" : "نشر", onDel: a && (async () => { if (!(await ask("حذف هذا الإعلان؟", "حذف"))) return false; await del(`${a.to === "all" ? "ann" : `sections/${a.to}/ann`}/${a.id}`); ctx.again(); }) }); $(".fs", s.w).insertAdjacentHTML("beforeend", `<div class="f"><label>صورة <i class="opt">اختياري</i></label>${fileIn("im", "image/*", "اختيار صورة")}${a?.img ? '<label class="chk"><input type="checkbox" id="rmi"><span>إزالة الصورة الحالية</span></label>' : ""}</div>`); };
  if (can) $("#n", r).onclick = () => ed();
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
function tour() {
  location.hash = "home";
  const T = [["", "أهلاً بك في نادي لقمان", "جولة قصيرة على أهم الأماكن."], ['[data-t="home"]', "الرئيسية", isStu() ? "اللقاء القادم وبرنامجه، ومهام الأسبوع، وملاحظاتكم للمشرف أو الإدارة." : "شعبتك ولقاؤها القادم، وما ينتظر منك تسجيلاً."], ['[data-t="rec"]', "سجلي", "الحضور والأقساط والمهام وملاحظات المشرف."], ['[data-t="lead"]', "الإدارة", "الفصل وشعبه وإعداداته، والأعضاء والمالية، حسب صلاحيتك."], ['[data-t="ann"]', "الإعلانات", "كل جديد في النادي وفي الشعبة."], ['[data-t="club"]', "الأنشطة", "الأنشطة والمسابقات ولوحة الشرف."], ["#av", "حسابك", "بطاقتك، والوضع الداكن، وكلمة السر، وتسجيل الخروج."]].filter(t => !t[0] || $(t[0]));
  const w = document.createElement("div"); w.className = "tour"; let i = 0; document.body.append(w); LS.s("lq_tour_" + S.num, "1");
  const d = () => { const [q, t, b] = T[i], e = q && $(q)?.getBoundingClientRect(); w.innerHTML = `<div class="ho" style="${e ? `left:${e.left - 4}px;top:${e.top - 4}px;width:${e.width + 8}px;height:${e.height + 8}px` : "left:50%;top:40%;width:0;height:0"}"></div><div class="tb" role="dialog" aria-label="${t}" style="${e && e.top < innerHeight / 2 ? `top:${e.bottom + 20}px` : `bottom:${e ? innerHeight - e.top + 20 : innerHeight / 2 - 80}px`}"><h3>${t}</h3><p>${b}</p><div class="row"><button class="btn soft" data-q>إنهاء</button>${i < T.length - 1 ? '<button class="btn" data-n>التالي</button>' : ""}</div></div>`; $("[data-q]", w).onclick = () => w.remove(); if ($("[data-n]", w)) $("[data-n]", w).onclick = () => (i++, d()); };
  setTimeout(d, 60);
}

// ---------- الجلسة ----------
async function enter(u) {
  if (window.__act) return;
  if (!u) { S.user = null; $("#boot")?.remove(); return show(); }
  try {
    clearCache();
    const a = await get("users/" + u.uid);
    if (!a) { await signOut(auth); toast("أُعيد تعيين حسابك. فعّله من جديد", true); return; }
    S.user = u; S.num = a.num;
    const [me, set, T] = await Promise.all([get("people/" + a.num), get("settings/main"), list("terms")]);
    S.me = me; S.term = T.find(t => t.st === "open") || null; S.set = { ...DEFAULTS, ...set, alerts: { ...DEFAULTS.alerts, ...S.term?.alerts } };
    $("#boot")?.remove(); $("#auth").hidden = true; $("#auth").innerHTML = ""; $("#app").hidden = false;
    await render();
    syncAll().catch(() => {});
    anns().then(l => { if (l[0] && LS.g("lq_ann") !== l[0].d + l[0].id && !location.hash.startsWith("#ann")) { S.newAnn = true; dot(); } }).catch(() => {});
    if (!LS.g("lq_tour_" + S.num) && !window.__notour) setTimeout(tour, 500);
  } catch (e) { console.error(e); $("#boot")?.remove(); $("#app").hidden = false; $("#main").innerHTML = '<div class="card empty"><p>تعذّر الاتصال. تأكد من الإنترنت.</p><button class="btn mt" onclick="location.reload()">إعادة المحاولة</button></div>'; }
}
window.__enter = enter;
// الأجهزة الضعيفة: بطاقات سادة بالألوان نفسها بدل الزجاج
if ((navigator.deviceMemory && navigator.deviceMemory <= 2) || (navigator.hardwareConcurrency && navigator.hardwareConcurrency <= 2 && /Android/.test(navigator.userAgent))) document.documentElement.classList.add("lite");
addEventListener("hashchange", () => S.user && onHash());
document.addEventListener("visibilitychange", () => { if (document.visibilityState === "visible" && S.user && Date.now() - (S.hid || Date.now()) > 300000 && !$(".mdl,.tour")) { clearCache(); if (!location.hash.startsWith("#meet")) render(true); } else S.hid = Date.now(); });
if ("serviceWorker" in navigator && location.protocol === "https:") navigator.serviceWorker.register("sw.js").catch(() => {});
onAuthStateChanged(auth, enter);
