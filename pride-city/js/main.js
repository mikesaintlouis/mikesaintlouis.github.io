/* GAYFOLK: Pride City — JS mínimo, sin dependencias.
   ÚNICO sitio donde se cambia el enlace del botón «Jugar gratis» de toda la web: */
const PLAY_URL = "https://mikesaintlouis.com/gayfolk/";

(function () {
  var d = document, h = d.documentElement;
  h.classList.add("js");
  d.querySelectorAll("a[data-play]").forEach(function (a) { a.href = PLAY_URL; });

  var b = d.querySelector(".burger"), n = d.getElementById("nav");
  if (b && n) {
    b.addEventListener("click", function () {
      var o = n.classList.toggle("open");
      b.setAttribute("aria-expanded", o ? "true" : "false");
    });
    n.addEventListener("click", function (e) {
      if (e.target.closest("a")) { n.classList.remove("open"); b.setAttribute("aria-expanded", "false"); }
    });
    d.addEventListener("keydown", function (e) {
      if (e.key === "Escape" && n.classList.contains("open")) { n.classList.remove("open"); b.setAttribute("aria-expanded", "false"); b.focus(); }
    });
  }

  var rv = d.querySelectorAll(".rv");
  if ("IntersectionObserver" in window && !matchMedia("(prefers-reduced-motion: reduce)").matches) {
    var io = new IntersectionObserver(function (es) {
      es.forEach(function (e) { if (e.isIntersecting) { e.target.classList.add("in"); io.unobserve(e.target); } });
    }, { rootMargin: "0px 0px -8% 0px" });
    rv.forEach(function (el) { io.observe(el); });
  } else { rv.forEach(function (el) { el.classList.add("in"); }); }

  d.querySelectorAll(".copiar").forEach(function (btn) {
    btn.addEventListener("click", function () {
      var t = d.getElementById(btn.getAttribute("data-copy")); if (!t) return;
      var txt = t.innerText.trim(), old = btn.textContent;
      var ok = function () { btn.textContent = btn.getAttribute("data-ok"); setTimeout(function () { btn.textContent = old; }, 1600); };
      if (navigator.clipboard) { navigator.clipboard.writeText(txt).then(ok, function () {}); }
      else { var r = d.createRange(); r.selectNodeContents(t); var s = getSelection(); s.removeAllRanges(); s.addRange(r); try { d.execCommand("copy"); ok(); } catch (e) {} }
    });
  });
})();
