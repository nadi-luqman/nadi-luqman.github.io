// الافتتاحية، والدخول، والتفعيل، وتسجيل طالب جديد، ومتابعة الطلب
import { createUserWithEmailAndPassword, signInWithEmailAndPassword } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-auth.js";
import { auth, batch, get, newRef, serverTimestamp } from "./fb.js";
import { ENG, LOGO, PEN } from "./logo.js";
import { GRADES, IDK } from "./state.js";
import { $, $$, actKey, appKey, emailFor, esc, normId, pad4 } from "./util.js";
import { busy, check, dobShow, field, toast, vals } from "./ui.js";
const EYE = '<svg viewBox="0 0 24 24"><path d="M2 12s3.500-7 10-7 10 7 10 7-3.500 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/></svg>';
export const PW = [["8 أحرف أو أكثر", p => p.length >= 8], ["حرف كبير A-Z", p => /[A-Z]/.test(p)], ["حرف صغير a-z", p => /[a-z]/.test(p)], ["رمز خاص !@#$", p => /[^A-Za-z0-9\s]/.test(p)]];
export function pwFields(r) {
  $$("input[type=password]", r).forEach(i => {
    const w = document.createElement("div"); w.className = "pw"; i.dir = "ltr"; i.replaceWith(w); w.append(i);
    w.insertAdjacentHTML("beforeend", `<button type="button" aria-label="إظهار كلمة السر">${EYE}</button>`);
    w.lastChild.onclick = () => (i.type = i.type === "password" ? "text" : "password");
  });
  const u = $(".rules", r), n = r.querySelector('[name="pw"]');
  if (u) n.addEventListener("input", () => [...u.children].forEach((li, k) => li.classList.toggle("ok", PW[k][1](n.value))));
}
export const rules = `<ul class="rules">${PW.map(p => `<li>${p[0]}</li>`).join("")}</ul>`;
export const pwBad = v => (!PW.every(p => p[1](v.pw)) ? "كلمة السر لا تحقق الشروط" : v.pw !== v.pw2 ? "كلمتا السر غير متطابقتين" : "");
const WD = matchMedia("(min-width:1000px)");

// ---------- الشاشات: كل واحدة خطوات، وكل خطوة حقول ----------
const F = L => `<div class="fs">${L.map(field).join("")}</div>`;
const NID = { k: "nid", l: "الرقم الوطني أو رقم الوثيقة", req: 1, t: "doc", max: 20 }, DOB = { k: "dob", l: "تاريخ الميلاد", req: 1, t: "dob" };
const V = {
  login: { s: [["", () => field({ k: "num", l: "رقمك في نادي لقمان", req: 1, t: "tel", max: 4 }) + `<button type="button" class="fgt" data-v="forgot">نسيت كلمة السر؟</button>` + field({ k: "pw", l: "كلمة السر", t: "password", req: 1 })]], ok: "دخول" },
  act: { t: "تفعيل الحساب", s: [["بياناتك", () => F([{ k: "num", l: "رقمك في نادي لقمان", req: 1, t: "tel", max: 4 }, { k: "phone", l: "هاتف التواصل", req: 1, t: "tel", max: 20 }, DOB, NID])], ["كلمة السر", () => field({ k: "pw", l: "كلمة سر جديدة", req: 1, t: "password" }) + rules + field({ k: "pw2", l: "تأكيد كلمة السر", req: 1, t: "password" })]], ok: "تفعيل الحساب" },
  app: { t: "تسجيل طالب جديد", s: [["الطالب", () => F([{ k: "name", l: "الاسم الرباعي", req: 1, max: 80 }, DOB, { k: "idk", l: "نوع الوثيقة", req: 1, t: "sel", o: IDK, half: 1 }, { k: "nid", l: "رقم الوثيقة", req: 1, t: "doc", max: 20, half: 1 }])], ["المدرسة والسكن", () => F([{ k: "grade", l: "الصف", req: 1, t: "sel", o: [["", "اختر الصف"], ...GRADES] }, { k: "school", l: "المدرسة", req: 1, max: 80 }, { k: "city", l: "مكان السكن", req: 1, max: 80 }])], ["التواصل", () => F([{ k: "phone", l: "هاتف التواصل", req: 1, t: "tel", max: 20 }, { k: "who", l: "لمن هذا الهاتف؟", req: 1, t: "sel", o: ["الأب", "الأم", "الطالب", "غيرهم"] }, { k: "phone2", l: "هاتف الطالب", t: "tel", max: 20 }])]], ok: "إرسال الطلب" },
  st: { t: "متابعة الطلب", s: [["بيانات الطالب", () => F([NID, DOB]) + '<div id="res" aria-live="polite"></div>']], ok: "عرض حالة الطلب" },
};
const DO = {
  async login(v) {
    const num = pad4(v.num), n = await get("numbers/" + num).catch(() => null);
    if (n && !n.on) return toast("هذا الحساب غير مفعّل. اضغط «فعّل حسابك»", true);
    try { await signInWithEmailAndPassword(auth, emailFor(num, n?.gen), v.pw); } catch (e) { if (/network/.test(e.code)) throw e; toast(/too-many/.test(e.code) ? "محاولات كثيرة. انتظر قليلاً ثم حاول" : "الرقم أو كلمة السر غير صحيحة", true); }
  },
  // تُفحص البيانات قبل طلب كلمة السر
  async act0(v) {
    const num = pad4(v.num), key = await actKey(num, v.phone, v.dob, v.nid), a = await get("activations/" + key), n = await get("numbers/" + num);
    if (!a || a.num !== num) return toast("البيانات لا تطابق سجل النادي. تأكد منها أو تواصل مع الإدارة", true);
    if (n?.on) return toast("هذا الحساب مفعّل من قبل. سجّل الدخول", true);
    return true;
  },
  async act(v) {
    const bad = pwBad(v), num = pad4(v.num);
    if (bad) return toast(bad, true);
    const key = await actKey(num, v.phone, v.dob, v.nid), n = await get("numbers/" + num);
    window.__act = true;
    try {
      let c;
      try { c = await createUserWithEmailAndPassword(auth, emailFor(num, n.gen), v.pw); }
      catch (e) { if (e.code !== "auth/email-already-in-use") throw e; c = await signInWithEmailAndPassword(auth, emailFor(num, n.gen), v.pw); } // انقطع التفعيل سابقاً في منتصفه
      await batch([["set", "users/" + c.user.uid, { num, key, at: serverTimestamp() }]]);
      await batch([["upd", "numbers/" + num, { on: true }]]);
    } finally { window.__act = false; }
    await welcome(num);
  },
  app0(v) {
    if (v.name.split(/\s+/).length < 3) return toast("اكتب الاسم الرباعي كاملاً", true);
    if (normId(v.nid).length < 5) return toast("تأكد من رقم الوثيقة", true);
    return true;
  },
  async app(v) {
    if (v.phone.replace(/\D/g, "").length < 9) return toast("تأكد من هاتف التواصل", true);
    const key = await appKey(v.nid, v.dob);
    if (await get("appStatus/" + key)) return toast("يوجد طلب سابق بهذه البيانات. افتح «متابعة الطلب»", true);
    await batch([["set", newRef("apps").path, { ...v, nid: normId(v.nid), key, st: "new", at: serverTimestamp() }], ["set", "appStatus/" + key, { st: "new", at: serverTimestamp() }]]);
    title("وصل طلبك", "تسجيل طالب جديد");
    $(".gc").innerHTML = '<div class="gd"><h2>وصل طلبك</h2><p>ستراجعه إدارة النادي. تابع النتيجة من «متابعة الطلب» برقم الوثيقة وتاريخ الميلاد.</p><button class="btn" data-v="login">العودة إلى الدخول</button></div>';
  },
  async st(v) {
    const s = await get("appStatus/" + (await appKey(v.nid, v.dob)));
    const M = { new: ["warn", "طلبك قيد المراجعة."], wait: ["warn", "طلبك على قائمة الاحتياط. سنتواصل معك عند توفر مكان."], no: ["bad", "نعتذر، لم يُقبل الطلب."], ok: ["ok", `تم القبول. رقمك في نادي لقمان: <b><bdi>${esc(s?.num)}</bdi></b>`] };
    $("#res").innerHTML = s ? `<div class="al ${M[s.st][0]} mt"><span>${M[s.st][1]}</span></div>${s.st === "ok" ? '<button type="button" class="btn soft mt" data-v="act">تفعيل الحساب</button>' : ""}` : '<div class="al bad mt">لم نجد طلباً بهذه البيانات.</div>';
  },
};

// على الكمبيوتر يظهر طلب التسجيل كله في صفحة واحدة
const steps = () => (v === "app" && WD.matches ? [["بيانات الطالب", () => V.app.s.map(([t, f]) => `<fieldset><legend>${t}</legend>${f()}</fieldset>`).join("")]] : V[v].s);
// ---------- بطاقة الترحيب بعد التفعيل، مرة واحدة ----------
export const kd = (name, sub, num, sec) => `<div class="kd">${ENG}<img src="mark-cream.svg" alt=""><h3>${esc(name)}</h3><p>${esc(sub)}</p><dl><div><dt>رقمك في نادي لقمان</dt><dd><bdi>${num}</bdi></dd></div>${sec ? `<div><dt>الشعبة</dt><dd>${esc(sec)}</dd></div>` : ""}</dl></div>`;
async function welcome(num) {
  const p = await get("people/" + num).catch(() => null), sec = p?.sec ? await get("sections/" + p.sec).catch(() => null) : null;
  if (!p) return window.__enter(auth.currentUser);
  title("حسابك جاهز", "تم تفعيل حسابك في نادي لقمان");
  $(".gc").innerHTML = `<div class="gd"><h2>أهلاً ${esc(p.name.split(" ")[0])}</h2><p>هذه بطاقتك في النادي</p>${kd(p.name, p.type === "stu" ? (p.grade ? "الصف " + p.grade : "طالب") : "من طاقم النادي", num, sec?.name)}<button class="btn" id="ent">الدخول إلى الموقع</button></div>`;
  $("#ent").onclick = () => window.__enter(auth.currentUser);
}

// ---------- الهيكل: ستارة عليها الشعار، وتحتها النماذج ----------
let v = "login", i = 0, val = {}, vw = 0;
const G = () => $("#auth"), title = (t, s) => { for (const h of [".hd", ".dh"]) { $(h + " h1 span").textContent = t; $(h + " small").textContent = s; } };
const shell = () => {
  G().innerHTML = `<div class="cur">${ENG}${ENG}<div class="hd"><div><button class="bk" aria-label="رجوع"><svg viewBox="0 0 24 24"><path d="M9 5l7 7-7 7"/></svg></button><h1><span></span><small></small></h1></div><div class="pr"><i></i><b></b>${PEN}</div></div>${LOGO}</div><div class="gm"><div class="dh"><button class="bk" aria-label="رجوع"><svg viewBox="0 0 24 24"><path d="M9 5l7 7-7 7"/></svg></button><h1><span></span><small></small></h1></div><div class="gc"></div><div class="gx"><button class="btn soft" data-v="act">أول مرة تدخل؟ فعّل حسابك</button><p class="sp"><span>طالب جديد؟</span></p><div class="row"><button class="btn soft" data-v="app">تسجيل طالب</button><button class="btn soft" data-v="st">متابعة الطلب</button></div></div></div>`;
  $$(".bk", G()).forEach(b => (b.onclick = () => { keep(); if (i && $(".gc form")) { i--; draw(); } else show(); }));
  $(".cur").onclick = () => G().classList.contains("intro") && done();
  $("#logo").onclick = e => { e.stopPropagation(); if (G().classList.contains("intro")) done(); else if (v === "login") play(); };
  G().onclick = e => { const b = e.target.closest("[data-v]"); if (b) b.dataset.v === "forgot" ? forgot() : show(b.dataset.v); };
};
const keep = () => { const f = $(".gc form"); if (f) Object.assign(val, vals(f), { pw: "", pw2: "" }); };
function draw() {
  const P = V[v], Q = steps(), n = Q.length, last = i === n - 1;
  G().classList.toggle("step", v !== "login");
  $(".gc").innerHTML = `<form novalidate class="g-${v}">${Q[i][1]()}<div class="ga">${i ? '<button type="button" class="btn soft pv">السابق</button>' : ""}<button class="btn">${last ? P.ok : "التالي"}</button></div></form>`;
  if (P.t) {
    title(P.t, n > 1 ? `الخطوة ${i + 1} من ${n}: ${Q[i][0]}` : Q[i][0]);
    const p = ((i + 1) / n) * 100 + "%", r = $(".pr"); $("b", r).style.width = p; $(".pen", r).style.right = p; r.classList.remove("wr"); void r.offsetWidth; r.classList.add("wr");
  }
  else title("تسجيل الدخول", "برقمك في نادي لقمان وكلمة السر");
  const f = $("form", $(".gc"));
  for (const e of $$("[name]", f)) if (val[e.name]) e.value = val[e.name];
  dobShow(f);
  pwFields(f);
  if ($(".pv", f)) $(".pv", f).onclick = () => { keep(); i--; draw(); };
  f.onsubmit = e => {
    e.preventDefault();
    if (!check(f)) return;
    const cur = vals(f), all = { ...val, ...cur };
    busy($(".ga .btn:last-child", f), async () => {
      if (!last) { if (DO[v + i] && !(await DO[v + i](all))) return; val = all; i++; draw(); scrollTo(0, 0); return; }
      if (v === "app" && n === 1 && !DO.app0(all)) return;
      const { pw, pw2, ...rest } = all;
      await DO[v](v === "app" ? rest : v === "st" ? cur : all);
    });
  };
  fit();
  if (WD.matches && matchMedia("(hover:hover)").matches) $("input:not([type=date]),select", f)?.focus({ preventScroll: true });
}
WD.addEventListener("change", () => { if (!G().hidden && $(".gc form")) { keep(); i = 0; draw(); } });
function forgot() {
  G().classList.add("step"); v = "forgot";
  title("نسيت كلمة السر؟", "استرجاع الحساب"); $(".pr b").style.width = $(".pen").style.right = "100%";
  $(".gc").innerHTML = '<div class="gd"><h2>كيف تسترجع حسابك؟</h2><ol><li>تواصل مع إدارة النادي واطلب إعادة تعيين حسابك.</li><li>بعد إبلاغك، افتح «تفعيل الحساب» وأدخل بياناتك من جديد.</li><li>اختر كلمة سر جديدة.</li></ol><button class="btn" data-v="act">تفعيل الحساب</button></div>';
}
// الستارة تأخذ ما يتبقى من الشاشة، فلا تحتاج صفحة الدخول إلى تمرير
function fit() {
  if (WD.matches) { G().style.removeProperty("--ch"); G().style.removeProperty("--s"); vw = 0; return; }
  if (v !== "login" || G().hidden || !$(".gx") || (vw === innerWidth && /INPUT|SELECT/.test(document.activeElement.tagName) && G().dataset.fit)) return;
  vw = innerWidth; G().dataset.fit = 1;
  const gp = parseFloat(getComputedStyle(G()).getPropertyValue("--gp")), x = $(".gx"), h = $(".gc").offsetHeight + x.offsetHeight + parseFloat(getComputedStyle(x).marginTop) + gp * 2 + 1, ch = Math.max(118, Math.min(360, innerHeight - h));
  G().style.setProperty("--ch", ch + "px"); G().style.setProperty("--s", Math.min(1.12, (ch - 34) / 230).toFixed(3));
}
addEventListener("resize", () => fit());
export function show(k = "login") {
  const first = G().hidden || !$(".cur") || G().classList.contains("op");
  if (first) { G().hidden = false; $("#app").hidden = true; G().className = ""; shell(); }
  if (k !== v || first) val = {};
  v = k; i = 0; draw(); scrollTo(0, 0);
  if (k === "app") get("settings/reg").then(s => { if (s?.open === false && v === "app") { title("التسجيل مغلق", "تسجيل طالب جديد"); $(".gc").innerHTML = '<div class="gd"><h2>التسجيل مغلق الآن</h2><p>لا يستقبل النادي طلبات جديدة حالياً. من سجّل سابقاً يتابع طلبه من «متابعة الطلب».</p><button class="btn" data-v="login">العودة إلى الدخول</button></div>'; } }).catch(() => {});
  if (first) { document.fonts?.ready.then(fit); if (window.__op) quick(); else { window.__op = true; play(); } }
}

// ---------- لمن سجّل دخوله من قبل: اللقطة نفسها عند كل فتح، والبيانات تُحمَّل خلفها ----------
let fin = null;
export function opening() {
  if (window.__op || calm() || document.hidden) { window.__op = true; return null; }
  window.__op = true; G().hidden = false; shell(); G().className = "op";
  return new Promise(r => { fin = r; play(); setTimeout(() => fin && done(), 6500); });
}
export function lift() {
  const g = G(), end = () => { g.hidden = true; g.innerHTML = ""; g.className = ""; };
  if (!g.classList.contains("op")) return end();
  g.classList.add("up"); return new Promise(r => setTimeout(() => { end(); r(); }, 620));
}
addEventListener("keydown", e => { if (["Escape", "Enter", " "].includes(e.key) && !G().hidden && G().classList.contains("intro") && (fin || !e.target.closest?.("form"))) { e.preventDefault(); done(); } });

// ---------- الافتتاحية: الريشة تكتب «لقمان» ثم ترتفع الستارة ----------
const calm = () => window.__notour || matchMedia("(prefers-reduced-motion:reduce)").matches;
const K = 0.29527, TIP = [163.4, 344.6], R = -64, SC = 0.62, ez = t => (t < 0.5 ? 2 * t * t : 1 - (2 - 2 * t) ** 2 / 2);
const T1 = 260, T2 = T1 + 1200, T3 = T2 + 230, T4 = T3 + 520, T5 = T4 + 480, END = T5 + 750;
let raf, qt;
const segs = () => ["l", "q", "m", "a", "n"].map(k => { const p = $("#w-" + k); return { p, L: p.getTotalLength() }; });
const ink = (s, l) => { s.p.style.strokeDasharray = s.L + 1; s.p.style.strokeDashoffset = s.L + 1 - l; s.p.style.visibility = l > 0 ? "" : "hidden"; };
function done() {
  cancelAnimationFrame(raf);
  const q = $("#quill"), l = $("#logo"), op = G().classList.contains("op");
  if (fin) { fin(); fin = null; }
  if (!q) return;
  segs().forEach(s => ink(s, s.L + 1)); q.removeAttribute("transform"); q.style.opacity = ""; l.classList.remove("wr1", "dot", "nam"); if (!op) G().classList.remove("intro");
}
function quick() {
  if (calm()) return;
  G().classList.add("now", "intro"); void G().offsetWidth; G().classList.remove("now"); G().classList.add("quick");
  clearTimeout(qt); qt = setTimeout(() => { G().classList.remove("intro"); setTimeout(() => G().classList.remove("quick"), 500); }, 380);
}
function play() {
  cancelAnimationFrame(raf);
  if (calm()) return;
  const q = $("#quill"), lg = $("#logo"), sg = segs(), A = sg.slice(0, 4), AL = A.reduce((s, x) => s + x.L, 0);
  const put = (x, y, r, s) => q.setAttribute("transform", `translate(${x} ${y}) rotate(${r}) scale(${s}) translate(${-TIP[0]} ${-TIP[1]})`), at = (s, l) => { const a = s.p.getPointAtLength(l); return [a.x * K, a.y * K]; }, mv = (a, b, k, h) => [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k - Math.sin(k * Math.PI) * h];
  G().classList.add("intro"); lg.classList.remove("dot", "nam"); lg.classList.add("wr1"); sg.forEach(s => ink(s, 0)); q.style.opacity = 0;
  const s0 = at(sg[0], 0), aE = at(sg[3], sg[3].L), nS = at(sg[4], 0), nE = at(sg[4], sg[4].L);
  let t0;
  const f = n => {
    t0 ??= n; const x = n - t0;
    if (x >= END || !q.isConnected) return done();
    if (x < T1) { const k = 1 - (1 - x / T1) ** 3; q.style.opacity = k; put(s0[0] + 40 * (1 - k), s0[1] - 50 * (1 - k), R, SC); }
    else {
      q.style.opacity = 1;
      // «لقما» جرّة واحدة، ثم قوس النون، والريشة مائلة على الجهة الفارغة
      let l = ez(Math.min(1, (x - T1) / (T2 - T1))) * AL, p = aE, hit = false;
      for (const s of A) { const c = Math.min(s.L, Math.max(0, l)); ink(s, l >= s.L ? s.L + 1 : c); if (!hit && l <= s.L) { p = at(s, c); hit = true; } l -= s.L; }
      if (x < T2) put(p[0], p[1], R + Math.sin(x / 110) * 2, SC);
      else if (x < T3) put(...mv(aE, nS, ez((x - T2) / (T3 - T2)), 14), R, SC);
      else if (x < T4) { const c = ez((x - T3) / (T4 - T3)) * sg[4].L; ink(sg[4], c); put(...at(sg[4], c), R, SC); }
      else { ink(sg[4], sg[4].L + 1); lg.classList.add("dot"); const k = ez(Math.min(1, (x - T4) / (T5 - T4))); put(...mv(nE, TIP, k, 34), R * (1 - k), SC + (1 - SC) * k); if (x > T5 - 120) lg.classList.add("nam"); }
    }
    raf = requestAnimationFrame(f);
  };
  raf = requestAnimationFrame(f);
}
