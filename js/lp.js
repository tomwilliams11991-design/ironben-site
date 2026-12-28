// עמוד המכירה (ספריות): כפתור הוואטסאפ הצמוד לתחתית מופיע רק אחרי שהכפתור שבראש העמוד יצא מהמסך,
// כדי שלא יהיו שני כפתורים זהים במסך הראשון.
(function () {
  var sticky = document.querySelector(".lp-sticky"), hero = document.querySelector(".lp-hero .lp-wa");
  if (!sticky || !hero || !("IntersectionObserver" in window)) { if (sticky) sticky.classList.add("show"); return; }
  new IntersectionObserver(function (e) { sticky.classList.toggle("show", !e[0].isIntersecting); }).observe(hero);
})();

// "השאירו טלפון ונחזור אליכם": שם וטלפון בלבד, נשמר כפנייה (create_lead) ומגיע לבן ולתום כמו כל פנייה מהאתר.
(function () {
  var C = window.IRONBEN_CONFIG || {};
  document.querySelectorAll(".lp-call").forEach(function (f) {
    var msg = f.querySelector(".lp-call-msg"), btn = f.querySelector("button");
    f.addEventListener("submit", function (ev) {
      ev.preventDefault();
      var name = f.name.value.trim(), phone = f.phone.value.trim();
      if (name.length < 2) { msg.textContent = "כתבו שם, בבקשה."; f.name.focus(); return; }
      if (phone.replace(/\D/g, "").length < 9) { msg.textContent = "כתבו מספר טלפון מלא, בבקשה."; f.phone.focus(); return; }
      btn.disabled = true; msg.textContent = "שולחים...";
      var src = ""; try { src = sessionStorage.getItem("ib_src") || ""; } catch (e) {}
      fetch(C.API_URL + "/rpc/create_lead", {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ p: { name: name, phone: phone, product_type: f.dataset.product,
          message: "ביקש/ה שנחזור אליו/ה בטלפון (טופס \"חזרו אליי\" בדף " + f.dataset.page + ")",
          utm: ((location.search || "") + (src ? " src=" + src : "")).slice(0, 300) || null } })
      }).then(function (r) {
        if (r.ok) {
          f.innerHTML = '<p class="lp-call-done">תודה, ' + name.replace(/[<>&"]/g, "") + '! קיבלנו, ונחזור אליכם בהקדם.</p>';
          if (window.track) window.track("lead_submitted", { via: "callback", page: f.dataset.page });
        } else {
          btn.disabled = false;
          msg.textContent = r.status === 429 ? "כבר קיבלנו ממך פנייה, נחזור אליך בקרוב." : "משהו השתבש. אפשר לנסות שוב, או לשלוח לנו הודעה בוואטסאפ.";
        }
      }).catch(function () { btn.disabled = false; msg.textContent = "אין חיבור כרגע. אפשר לנסות שוב, או לשלוח לנו הודעה בוואטסאפ."; });
    });
  });
})();
