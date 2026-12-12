// לקוח אחד לכל העמודים הציבוריים, לשרת של IRON BEN (js/api.js). השם supabase.js נשאר כדי לא לשנות את כל הייבואים.
// אם ההגדרות חסרות או הספרייה לא נטענה, sb הוא null והאתר ממשיך לעבוד בלי הערכה ובלי שליחה.
export const C = window.IRONBEN_CONFIG || {};

export const sb = (() => {
  try {
    if (!C.API_URL || !window.ironbenApi) return null;
    return window.ironbenApi.createClient(C.API_URL);
  } catch { return null; }
})();

/** קריאה לפונקציית SQL (RPC). מחזיר תמיד {data, error} גם כשאין חיבור. */
export async function rpc(name, args) {
  if (!sb) return { data: null, error: new Error("no-client") };
  return sb.rpc(name, args);
}

/** העלאת קובץ ל-bucket. מחזיר את הנתיב, או null אם נכשל. */
export async function upload(bucket, path, body, contentType) {
  if (!sb) return null;
  const r = await sb.storage.from(bucket).upload(path, body, { contentType, upsert: false });
  return r.error ? null : path;
}
