(function () {
  const cfg = window.CORALIA_CONFIG;

  // Enlaces de contacto según config.js
  const waHref = `https://wa.me/${cfg.whatsapp}?text=${encodeURIComponent(cfg.whatsappText)}`;
  document.querySelectorAll("[data-wa]").forEach((a) => { a.href = waHref; });
  document.querySelectorAll("[data-mail]").forEach((a) => { a.href = `mailto:${cfg.email}`; });
  document.querySelectorAll("[data-ig]").forEach((a) => { a.href = cfg.instagram; });

  // Menú en celular
  const toggle = document.querySelector(".nav-toggle");
  const nav = document.getElementById("nav");
  if (toggle && nav) {
    toggle.addEventListener("click", () => {
      const open = nav.classList.toggle("open");
      toggle.setAttribute("aria-expanded", String(open));
      toggle.textContent = open ? "Cerrar" : "Menú";
    });
  }

  // Animación de entrada
  const els = document.querySelectorAll(".reveal");
  if ("IntersectionObserver" in window) {
    const io = new IntersectionObserver((entries) => {
      entries.forEach((e) => {
        if (e.isIntersecting) {
          e.target.classList.add("in");
          io.unobserve(e.target);
        }
      });
    }, { threshold: 0.1 });
    els.forEach((el) => io.observe(el));
  } else {
    els.forEach((el) => el.classList.add("in"));
  }
})();
