/* theme.js — toggle dark/light. Default dark; pilihan disimpan di localStorage.
   Atribut awal dipasang lebih dulu oleh script inline di <head> (tanpa kedip). */
(function () {
  "use strict";
  var root = document.documentElement;
  function current() { return root.getAttribute("data-theme") === "light" ? "light" : "dark"; }
  function sync() {
    var light = current() === "light";
    document.querySelectorAll("[data-theme-toggle]").forEach(function (b) { b.setAttribute("aria-pressed", light ? "true" : "false"); });
    var m = document.querySelector('meta[name="theme-color"]'); if (m) m.setAttribute("content", light ? "#FAFAF7" : "#0E0E12");
  }
  function set(t) {
    if (t === "light") root.setAttribute("data-theme", "light"); else root.removeAttribute("data-theme");
    try { localStorage.setItem("theme", t); } catch (e) {}
    sync();
  }
  document.addEventListener("click", function (e) {
    var b = e.target.closest && e.target.closest("[data-theme-toggle]");
    if (b) set(current() === "light" ? "dark" : "light");
  });
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", sync); else sync();
})();
