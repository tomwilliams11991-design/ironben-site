// עמוד המכירה (ספריות): כפתור הוואטסאפ הצמוד לתחתית מופיע רק אחרי שהכפתור שבראש העמוד יצא מהמסך,
// כדי שלא יהיו שני כפתורים זהים במסך הראשון.
(function () {
  var sticky = document.querySelector(".lp-sticky"), hero = document.querySelector(".lp-hero .lp-wa");
  if (!sticky || !hero || !("IntersectionObserver" in window)) { if (sticky) sticky.classList.add("show"); return; }
  new IntersectionObserver(function (e) { sticky.classList.toggle("show", !e[0].isIntersecting); }).observe(hero);
})();
