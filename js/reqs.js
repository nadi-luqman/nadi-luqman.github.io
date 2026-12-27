// طلب تعديل البيانات: يكتبه العضو من «حسابي»، ويراجعه التسجيل أو الإدارة. مستند واحد لكل عضو: reqs/{الرقم}
// تاريخ الميلاد ورقم الوثيقة خارج الطلب: هما مفتاح تفعيل الحساب، ولا يتغيران إلا لخطأ في الكتابة
import { audit, del, get, list, serverTimestamp, set, upd, where } from "./fb.js";
import { ICONS } from "./icons.js";
import { page } from "./nav.js";
import { GRADES, S, has, isStu, mgr, seeAll } from "./state.js";
import { $, $$, dm, esc, today } from "./util.js";
import { ask, busy, empty, form, toast } from "./ui.js";
import { savePerson } from "./lead.js";
const WHO = ["الأب", "الأم", "الطالب", "غيرهم"];
const FLD = { name: "الاسم الرباعي", grade: "الصف", school: "المدرسة", city: "مكان السكن", phone: "هاتف التواصل", who: "هاتف التواصل لمن؟", phone2: "هاتف الطالب", spec: "التخصص", job: "الوظيفة ومكانها" };
const KEYS = { stu: ["name", "grade", "school", "city", "phone", "who", "phone2"], staff: ["name", "phone", "city", "spec", "job"] }, NEED = ["name", "grade", "school", "city", "phone", "who"];
const F = (k, v) => ({ k, l: FLD[k], v, req: NEED.includes(k) && !(k === "city" && !isStu()), max: { name: 80, school: 80, city: 80, spec: 80, job: 80 }[k] || 20, ...(k === "grade" ? { t: "sel", o: [["", "اختر الصف"], ...GRADES] } : k === "who" ? { t: "sel", o: [["", "اختر"], ...WHO] } : /^phone/.test(k) ? { t: "tel" } : {}) });
const diff = (ch, cur) => Object.keys(FLD).filter(k => k in ch).map(k => `<li><div class="gr"><small>${FLD[k]}</small>${cur ? `<span class="was"><bdi>${esc(cur[k] || "—")}</bdi></span>` : ""}<b class="b"><bdi>${esc(ch[k] || "بلا")}</bdi></b></div></li>`).join("");

// ---------- عند صاحب الحساب ----------
export async function myReq(q) {
  if (mgr()) return `<a class="btn soft mt" href="#person/${S.num}">تعديل بياناتي</a>`;
  const r = await get("reqs/" + S.num).catch(() => null), d = r?.done && `<bdi>${dm(r.done)}</bdi>`;
  if (r?.st === "new") return `<div class="al warn mt"><span>طلب التعديل قيد المراجعة</span></div><ul class="ls rq">${diff(r.ch, { ...q, ...S.me })}</ul><div class="row"><button class="btn soft" data-rqe>تعديل الطلب</button><button class="btn soft redt" data-rqd>إلغاء الطلب</button></div>`;
  return `${r?.st === "ok" ? `<div class="al ok mt"><span>قُبل طلب التعديل يوم ${d}</span></div>` : r?.st === "no" ? `<div class="al bad mt"><span>لم يُقبل طلب التعديل${r.why ? ": " + esc(r.why) : ""}</span></div>` : ""}<button class="btn soft mt" data-rqe>طلب تعديل</button><p class="mut sm mt">تراجع الإدارة الطلب قبل اعتماده. تاريخ الميلاد ورقم الوثيقة يُعدَّلان بالتواصل معها.</p>`;
}
export function bindReq(r, q, again) {
  const cur = { ...q, ...S.me }, K = KEYS[isStu() ? "stu" : "staff"];
  if ($("[data-rqe]", r)) $("[data-rqe]", r).onclick = async () => {
    const old = await get("reqs/" + S.num).catch(() => null), v0 = { ...cur, ...(old?.st === "new" ? old.ch : {}) };
    form("طلب تعديل البيانات", K.map(k => F(k, v0[k] || "")), async v => {
      const ch = Object.fromEntries(K.filter(k => (v[k] || "") !== (cur[k] || "")).map(k => [k, v[k] || ""]));
      if (!Object.keys(ch).length) return toast("لم تغيّر أي معلومة", true), false;
      if (ch.phone && ch.phone.replace(/\D/g, "").length < 9) return toast("تأكد من هاتف التواصل", true), false;
      if (ch.name && ch.name.split(/\s+/).length < 3) return toast("اكتب الاسم الرباعي كاملاً", true), false;
      await set("reqs/" + S.num, { num: S.num, type: S.me.type, ch, st: "new", at: serverTimestamp() }); toast("أُرسل الطلب إلى الإدارة"); again();
    }, { ok: "إرسال الطلب", top: '<p class="mut">غيّر ما تريد فقط، واترك الباقي كما هو.</p>' });
  };
  if ($("[data-rqd]", r)) $("[data-rqd]", r).onclick = async e => { const b = e.currentTarget; if (await ask("إلغاء طلب التعديل؟", "إلغاء الطلب")) busy(b, async () => { await del("reqs/" + S.num); toast("أُلغي الطلب"); again(); }); };
}

// ---------- عند المراجع: التسجيل لطلبات الطلاب، والمدير للجميع ----------
export const openReqs = async () => (!seeAll() && !has("reg") ? [] : list("reqs", where("st", "==", "new"), ...(seeAll() ? [] : [where("type", "==", "stu")])).catch(() => []));
page("reqs", "طلبات تعديل البيانات", async (r, _, ctx) => {
  const L = await Promise.all((await openReqs()).sort((a, b) => (a.at?.seconds || 0) - (b.at?.seconds || 0)).map(async x => { const [p, q] = await Promise.all([get("people/" + x.id), get("private/" + x.id).catch(() => null)]); return { ...x, p, cur: { ...q, ...p }, q }; }));
  const can = x => mgr() || (has("reg") && x.type === "stu" && !("name" in x.ch));
  r.innerHTML = L.filter(x => x.p).map(x => `<section class="card"><a class="lr" href="#person/${x.id}"><div class="gr"><b>${esc(x.p.name)}</b><small><bdi>${x.id}</bdi>، ${x.type === "stu" ? "طالب" : "من الطاقم"}</small></div>${ICONS.chev}</a><ul class="ls rq">${diff(x.ch, x.cur)}</ul>${can(x) ? `<div class="row"><button class="btn soft redt" data-no="${x.id}">رفض</button><button class="btn" data-ok="${x.id}">قبول</button></div>` : has("reg") ? '<p class="mut sm mt">تغيير الاسم يعتمده المدير.</p>' : ""}</section>`).join("") || `<div class="card">${empty("لا توجد طلبات تعديل.")}</div>`;
  const by = { by: S.num, done: today() };
  $$("[data-ok]", r).forEach(b => (b.onclick = () => busy(b, async () => {
    const x = L.find(y => y.id === b.dataset.ok), v = { ...x.q, ...x.p, ...x.ch };
    if (!x.q) return toast("بيانات هذا العضو غير مكتملة. عدّلها من ملفه", true);
    await savePerson(x.id, x.type, v, { ...x.q, sec: x.p.sec, name: x.p.name }); await upd("reqs/" + x.id, { st: "ok", why: "", ...by }); audit(`قبول تعديل بيانات ${x.id}: ${Object.keys(x.ch).map(k => FLD[k]).join("، ")}`); toast("اعتُمد التعديل"); ctx.again();
  })));
  $$("[data-no]", r).forEach(b => (b.onclick = () => form("رفض الطلب", [{ k: "why", l: "السبب", req: 1, max: 160, ph: "مثل: الرقم غير صحيح", h: "يظهر السبب لصاحب الطلب." }], async v => { await upd("reqs/" + b.dataset.no, { st: "no", why: v.why, ...by }); toast("رُفض الطلب"); ctx.again(); }, { ok: "رفض" })));
});
