// לידים: טבלה עם סינון וחיפוש, שינוי סטטוס והערות בשורה, תמונות והדמיות חתומות, כפתור "הצעה" וכפתור "PDF"
// (דף הדפסה של הליד; בדפדפן בוחרים "שמירה כ-PDF". הקישור מהמייל על ליד חדש: admin/#lead=<id> פותח אותו ישר).
import { $, $$, sb, C, esc, ils, heDate, heTime, say, waNumber, options, invoke, KIND, LSTATUS } from "./lib.js";
import { prefillFromLead } from "./builder.js";
import { go } from "./nav.js";

let LEADS = [];

/** שורת ליד אחת. */
function leadRow(L) {
  // inputs מגיעים מהגולש (create_lead): כל מפתח וערך עוברים escape, אחרת HTML זדוני ירוץ בניהול
  const dims = L.inputs ? Object.entries(L.inputs).filter(([k]) => !["finish", "wood"].includes(k)).map(([k, v]) => `${esc(k)}: ${esc(v)}`).join(" · ") : esc(L.dimensions);
  const est = L.estimate_low
    ? `<b class="n">${ils(L.estimate_low)} עד ${ils(L.estimate_high)}</b><small>${esc(L.qty)} ${esc(L.estimate?.unit || "")}${L.inputs?.finish ? " · " + esc(L.inputs.finish) : ""}${L.inputs?.wood ? " / " + esc(L.inputs.wood) : ""}</small>`
    : "<small>בלי הערכה</small>";
  return `<tr><td class="n">${heDate(L.created_at)}<small>${heTime(L.created_at).split(",")[1] || ""}</small></td>
    <td>${esc(L.name)}<small>${KIND[L.customer_kind] || ""}</small><a href="https://wa.me/${waNumber(L.phone)}" target="_blank" rel="noopener">${esc(L.phone)}</a>${L.email ? `<small>${esc(L.email)}</small>` : ""}</td>
    <td>${esc(L.city)}</td><td>${esc(L.product_type)}<small>${dims}</small>${L.message ? `<small>${esc(L.message)}</small>` : ""}</td>
    <td>${est}</td><td class="thumbs" data-id="${L.id}"></td>
    <td><select data-lead="${L.id}">${options(LSTATUS, L.status)}</select></td>
    <td><input class="wide" data-note="${L.id}" value="${esc(L.notes)}" placeholder="הערה"></td>
    <td><button class="btn small" data-q="${L.id}">הצעה</button> <button class="btn small" data-pdf="${L.id}">PDF</button></td></tr>`;
}

/** קישורים חתומים (שעה) להדמיות ולתמונות של ליד, לתוך התא שלו. */
async function fillThumbs(L) {
  const cell = $("leadsT").querySelector(`td.thumbs[data-id="${L.id}"]`); if (!cell) return;
  let html = "";
  const signed = async (bucket, paths) => (await sb.storage.from(bucket).createSignedUrls(paths, 3600)).data || [];
  if (L.render_paths?.length) (await signed(C.BUCKET_RENDERS || "ironben-renders", L.render_paths)).forEach((u) => { if (u.signedUrl) html += `<a href="${u.signedUrl}" target="_blank" rel="noopener"><img class="render" src="${u.signedUrl}" alt="הדמיה"></a>`; });
  if (L.photo_paths?.length) (await signed(C.BUCKET_PHOTOS || "ironben-lead-photos", L.photo_paths)).forEach((u) => { if (u.signedUrl) html += `<a href="${u.signedUrl}" target="_blank" rel="noopener"><img src="${u.signedUrl}" alt=""></a>`; });
  if (L.inspo_paths?.length) (await signed(C.BUCKET_PHOTOS || "ironben-lead-photos", L.inspo_paths)).forEach((u) => { if (u.signedUrl) html += `<a href="${u.signedUrl}" target="_blank" rel="noopener" title="תמונת השראה"><img class="inspo" src="${u.signedUrl}" alt="השראה"></a>`; });
  cell.innerHTML = html;
}

/** מצייר את הטבלה לפי הסינון והחיפוש, ומחבר את הפקדים בשורות. */
function renderLeads() {
  const f = $("leadFilter").value, q = $("leadSearch").value.trim();
  const list = LEADS.filter((L) => (!f || L.status === f) && (!q || [L.name, L.phone, L.city, L.email].join(" ").includes(q)));
  $("leadsT").innerHTML = "<thead><tr><th>תאריך</th><th>לקוח</th><th>עיר</th><th>מה צריך</th><th>הערכה</th><th>הדמיה / תמונות</th><th>סטטוס</th><th>הערות</th><th></th></tr></thead><tbody>" + list.map(leadRow).join("") + "</tbody>";
  $$("select[data-lead]", $("leadsT")).forEach((s) => s.onchange = async () => { const r = await sb.from("leads").update({ status: s.value }).eq("id", s.dataset.lead); say($("leadMsg"), r.error ? r.error.message : "עודכן", !r.error); });
  $$("input[data-note]", $("leadsT")).forEach((i) => i.onchange = async () => { await sb.from("leads").update({ notes: i.value.trim() || null }).eq("id", i.dataset.note); say($("leadMsg"), "ההערה נשמרה", true); });
  $$("button[data-q]", $("leadsT")).forEach((b) => b.onclick = () => { prefillFromLead(LEADS.find((x) => x.id === b.dataset.q)); go("builder"); });
  $$("button[data-pdf]", $("leadsT")).forEach((b) => b.onclick = () => downloadPdf(b));
  list.forEach(fillThumbs);
}

/** דף הדפסה של הליד: פרטים, הערכה פנימית, הודעה ותמונות. "שמירה כ-PDF" בחלון ההדפסה. */
async function downloadPdf(b) {
  b.disabled = true; b.textContent = "...";
  const r = await invoke("lead-view", { lead_id: b.dataset.pdf });
  b.disabled = false; b.textContent = "PDF";
  if (r.error || !r.lead) { say($("leadMsg"), r.error || "הליד לא נמצא", false); return; }
  const L = r.lead, w = window.open("", "_blank");
  if (!w) { say($("leadMsg"), "הדפדפן חסם חלון חדש. אפשרו חלונות קופצים לאתר.", false); return; }
  const row = (k, v) => v ? `<tr><th>${k}</th><td>${esc(v)}</td></tr>` : "";
  const est = L.estimate_low ? `${ils(L.estimate_low)} עד ${ils(L.estimate_high)}` : "";
  const dims = L.inputs ? Object.entries(L.inputs).map(([k, v]) => `${k}: ${v}`).join(" · ") : L.dimensions;
  const imgs = (list, title) => list.length ? `<h2>${title}</h2><div class="g">${list.map((u) => `<img src="${esc(u)}" alt="">`).join("")}</div>` : "";
  w.document.write(`<!doctype html><html lang="he" dir="rtl"><head><meta charset="utf-8"><title>ליד ${esc(L.name)}</title><style>
    body{font-family:Arial,sans-serif;margin:32px;color:#171a1c}h1{margin:0 0 4px}p.sub{color:#6b6b66;margin:0 0 20px}
    table{border-collapse:collapse;width:100%}th,td{text-align:right;padding:7px 10px;border-bottom:1px solid #ddd;vertical-align:top}th{width:28%;color:#555}
    h2{margin:24px 0 8px;font-size:18px}.g{display:grid;grid-template-columns:repeat(2,1fr);gap:10px}.g img{width:100%;border-radius:6px}
    .msg{white-space:pre-wrap;background:#f6f5f1;padding:12px;border-radius:6px}@media print{button{display:none}}</style></head><body>
    <button onclick="print()" style="float:left;padding:8px 14px">הדפסה / שמירה כ-PDF</button>
    <h1>${esc(L.name)}</h1><p class="sub">ליד מהאתר · ${esc(heTime(L.created_at))}</p>
    <table>${row("טלפון", L.phone)}${row("מייל", L.email)}${row("עיר", L.city)}${row("סוג לקוח", KIND[L.customer_kind] || L.customer_kind)}
    ${row("מה צריך", L.product_type)}${row("מידות", dims)}${row("הערכה פנימית (לא נשלחה ללקוח)", est)}${row("סטטוס", LSTATUS[L.status] || L.status)}${row("הערות", L.notes)}</table>
    ${L.message ? `<h2>ההודעה</h2><div class="msg">${esc(L.message)}</div>` : ""}
    ${imgs(r.renders || [], "הדמיה")}${imgs(r.photos || [], "תמונות מהמקום")}${imgs(r.inspo || [], "תמונות השראה")}</body></html>`);
  w.document.close();
}

export async function loadLeads() {
  LEADS = (await sb.from("leads").select("*").order("created_at", { ascending: false }).limit(300)).data || [];
  renderLeads();
  // קישור מהמייל על ליד חדש: admin/#lead=<id> פותח את דף הליד
  const m = /[#&]lead=([0-9a-f-]{36})/.exec(location.hash);
  if (m) { history.replaceState(null, "", location.pathname); const b = $("leadsT").querySelector(`button[data-pdf="${m[1]}"]`); if (b) downloadPdf(b); }
}

export function initLeads() {
  $("leadFilter").innerHTML += options(LSTATUS);
  $("leadFilter").onchange = $("leadSearch").oninput = renderLeads;
}
