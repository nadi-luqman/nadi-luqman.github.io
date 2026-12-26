// الصور: تصغير صورة الإعلان، ورسم البطاقة والتقرير كصورة للمشاركة
export const shrink = f => new Promise((ok, no) => { const i = new Image(); i.onload = () => { const k = Math.min(1, 1100 / Math.max(i.width, i.height)), c = document.createElement("canvas"); c.width = i.width * k; c.height = i.height * k; c.getContext("2d").drawImage(i, 0, 0, c.width, c.height); let q = 0.75, d; do d = c.toDataURL("image/jpeg", q); while (d.length > 7e5 && (q -= 0.15) > 0.2); URL.revokeObjectURL(i.src); ok(d); }; i.onerror = () => no(new Error("img")); i.src = URL.createObjectURL(f); });
export const im = s => new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = no; i.src = s; });
export async function sendCanvas(c, name) {
  const b = new Blob([Uint8Array.from(atob(c.toDataURL("image/png").split(",")[1]), x => x.charCodeAt(0))], { type: "image/png" }), f = new File([b], name, { type: "image/png" });
  if (navigator.canShare?.({ files: [f] })) return navigator.share({ files: [f] }).catch(() => {});
  const a = document.createElement("a"); a.href = URL.createObjectURL(b); a.download = name; a.click();
}
const FF = '"IBM Plex Sans Arabic", sans-serif';
// الخط بأوزانه كلها قبل الرسم، وإلا رُسم بعض النص بخط الجهاز
export const fonts = () => Promise.all([500, 600, 700].map(w => document.fonts.load(`${w} 30px "IBM Plex Sans Arabic"`, "نادي 12"))).catch(() => {});

