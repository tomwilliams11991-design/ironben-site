// IRON BEN: לקוח קטן לשרת ב-Cloudflare (worker/), במקום ספריית Supabase. אותו ממשק שהקוד באתר ובניהול כבר משתמש בו:
//   sb.rpc(name, args) · sb.from(t).select().eq()...order().limit().single() · insert / update / upsert / delete
//   sb.storage.from(b).upload / createSignedUrl(s) · sb.functions.invoke(name, {body}) · sb.auth (כניסת מנהל בקישור למייל)
// כל קריאה מחזירה {data, error} ולא זורקת, כמו supabase-js. קובץ רגיל (לא module), כדי שגם classic scripts יוכלו להשתמש.
(function () {
  var TOKEN_KEY = "ironben_admin_token";

  function createClient(base) {
    base = String(base || "").replace(/\/+$/, "");
    var token = null;
    try { token = localStorage.getItem(TOKEN_KEY); } catch (e) { /* בלי אחסון: בלי כניסה */ }

    function headers(extra) {
      var h = { "Content-Type": "application/json" };
      if (token) h.Authorization = "Bearer " + token;
      for (var k in extra || {}) h[k] = extra[k];
      return h;
    }
    async function post(path, body) {
      try {
        var r = await fetch(base + path, { method: "POST", headers: headers(), body: JSON.stringify(body == null ? {} : body) });
        var j = await r.json().catch(function () { return null; });
        if (!r.ok) return { data: null, error: { message: (j && j.error) || "HTTP " + r.status, status: r.status } };
        return { data: j, error: null };
      } catch (e) { return { data: null, error: { message: String((e && e.message) || e) } }; }
    }

    /** בונה שאילתה כמו supabase-js, ושולח אותה ל-/db כשמחכים לה (await). */
    function Query(table) {
      this.q = { table: table, action: "select", filters: [], order: [] };
    }
    Query.prototype.select = function (cols) {
      if (this.q.action === "select") this.q.select = cols || "*"; else this.q.returning = true;
      return this;
    };
    Query.prototype.insert = function (v) { this.q.action = "insert"; this.q.values = v; this.q.returning = false; return this; };
    Query.prototype.upsert = function (v, o) { this.q.action = "upsert"; this.q.values = v; this.q.onConflict = o && o.onConflict; this.q.returning = false; return this; };
    Query.prototype.update = function (v) { this.q.action = "update"; this.q.values = v; this.q.returning = false; return this; };
    Query.prototype.delete = function () { this.q.action = "delete"; this.q.returning = false; return this; };
    ["eq", "neq", "gt", "gte", "lt", "lte", "like", "ilike", "in", "is"].forEach(function (op) {
      Query.prototype[op] = function (col, val) { this.q.filters.push({ col: col, op: op, val: val }); return this; };
    });
    Query.prototype.not = function (col, op, val) {
      if (op === "is" && val === null) this.q.filters.push({ col: col, op: "not_is", val: null });
      return this;
    };
    Query.prototype.order = function (col, o) { this.q.order.push({ col: col, asc: !(o && o.ascending === false), nullsFirst: o && o.nullsFirst }); return this; };
    Query.prototype.limit = function (n) { this.q.limit = n; return this; };
    Query.prototype.range = function (a, b) { this.q.offset = a; this.q.limit = b - a + 1; return this; };
    Query.prototype.single = function () { this.q.single = "single"; this.q.returning = true; return this; };
    Query.prototype.maybeSingle = function () { this.q.single = "maybe"; this.q.returning = true; return this; };
    Query.prototype.then = function (ok, fail) {
      return post("/db", this.q).then(function (r) { return r.error ? r : { data: r.data && r.data.data, error: null }; }).then(ok, fail);
    };

    function bucket(b) {
      return {
        upload: async function (path, body, o) {
          try {
            var r = await fetch(base + "/upload/" + encodeURIComponent(b) + "/" + path.split("/").map(encodeURIComponent).join("/"),
              { method: "POST", headers: { "Content-Type": (o && o.contentType) || (body && body.type) || "application/octet-stream" }, body: body });
            var j = await r.json().catch(function () { return null; });
            return r.ok ? { data: { path: path }, error: null } : { data: null, error: { message: (j && j.error) || "HTTP " + r.status } };
          } catch (e) { return { data: null, error: { message: String(e) } }; }
        },
        createSignedUrls: async function (paths, seconds) {
          var r = await post("/storage/sign", { bucket: b, paths: paths, expiresIn: seconds });
          return r.error ? r : { data: r.data.data, error: null };
        },
        createSignedUrl: async function (path, seconds) {
          var r = await post("/storage/sign", { bucket: b, paths: [path], expiresIn: seconds });
          return r.error ? r : { data: { signedUrl: r.data.data[0] && r.data.data[0].signedUrl }, error: null };
        },
      };
    }

    var auth = {
      signInWithOtp: async function (o) { var r = await post("/auth/login", { email: o && o.email, redirect: location.origin + location.pathname }); return { error: r.error }; },
      /** כניסה: קישור מהמייל (#login=...) הופך לאסימון שנשמר בדפדפן. אחר כך בודקים שהאסימון עדיין תקף. */
      getSession: async function () {
        var m = /[#&]login=([^&]+)/.exec(location.hash);
        if (m) {
          history.replaceState(null, "", location.pathname + location.search);
          var v = await post("/auth/verify", { token: decodeURIComponent(m[1]) });
          if (v.data && v.data.token) { token = v.data.token; try { localStorage.setItem(TOKEN_KEY, token); } catch (e) { /* */ } }
          else return { data: { session: null }, error: v.error };
        }
        // במחשב של תום (tools/serve.py): כניסה אוטומטית, בלי מייל
        if (!token && /^(localhost|127\.0\.0\.1)$/.test(location.hostname)) {
          try {
            var ls = await fetch("/local-session");
            if (ls.ok) { token = (await ls.json()).token; try { localStorage.setItem(TOKEN_KEY, token); } catch (e) { /* */ } }
          } catch (e) { /* בלי השרת המקומי: כניסה רגילה במייל */ }
        }
        if (!token) return { data: { session: null }, error: null };
        try {
          var r = await fetch(base + "/auth/me", { headers: headers() });
          if (!r.ok) throw new Error("expired");
          var j = await r.json();
          return { data: { session: { user: { email: j.email } } }, error: null };
        } catch (e) {
          token = null; try { localStorage.removeItem(TOKEN_KEY); } catch (x) { /* */ }
          return { data: { session: null }, error: null };
        }
      },
      signOut: async function () { token = null; try { localStorage.removeItem(TOKEN_KEY); } catch (e) { /* */ } return { error: null }; },
    };

    return {
      from: function (t) { return new Query(t); },
      rpc: function (name, args) {
        return post("/rpc/" + name, args || {});
      },
      storage: { from: bucket },
      functions: {
        invoke: async function (name, o) {
          var r = await post("/fn/" + String(name).replace(/^ironben-/, ""), (o && o.body) || {});
          if (r.error) r.error.context = { json: async function () { return { error: r.error.message }; } };
          return r;
        },
      },
      auth: auth,
    };
  }

  window.ironbenApi = { createClient: createClient };
})();
