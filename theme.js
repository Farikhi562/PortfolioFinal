/* theme.js: tombol terang/gelap. Bawaan terang; pilihan disimpan di localStorage.
   Atribut awal dipasang script inline di <head> supaya tidak berkedip. */
(function () {
  "use strict";
  var root = document.documentElement;
  function dark() { return root.getAttribute("data-theme") === "dark"; }
  function sync() {
    document.querySelectorAll("[data-theme-toggle]").forEach(function (b) { b.setAttribute("aria-pressed", dark() ? "true" : "false"); });
    var m = document.querySelector('meta[name="theme-color"]'); if (m) m.setAttribute("content", dark() ? "#10222A" : "#FFFFFF");
  }
  document.addEventListener("click", function (e) {
    if (!(e.target.closest && e.target.closest("[data-theme-toggle]"))) return;
    if (dark()) root.removeAttribute("data-theme"); else root.setAttribute("data-theme", "dark");
    try { localStorage.setItem("theme", dark() ? "dark" : "light"); } catch (err) {}
    sync();
  });
  sync();
})();
