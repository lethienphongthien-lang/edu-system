(function () {
  var root = document.documentElement, t;
  try { t = localStorage.getItem("theme"); } catch (e) {}
  if (t !== "light" && t !== "dark") t = window.matchMedia && matchMedia("(prefers-color-scheme: light)").matches ? "light" : "dark";
  root.setAttribute("data-theme", t);
  document.addEventListener("DOMContentLoaded", function () {
    var b = document.getElementById("themeToggle");
    var meta = document.querySelector('meta[name="theme-color"]');
    function sync() { if (meta) meta.setAttribute("content", root.getAttribute("data-theme") === "light" ? "#f3f7fa" : "#0b1724"); }
    sync();
    if (b) b.addEventListener("click", function () {
      var n = root.getAttribute("data-theme") === "light" ? "dark" : "light";
      root.setAttribute("data-theme", n);
      try { localStorage.setItem("theme", n); } catch (e) {}
      sync();
    });
  });
})();
