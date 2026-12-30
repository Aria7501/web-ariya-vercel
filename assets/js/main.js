(() => {
  const box = document.getElementById("box");
  const big = box.querySelector("img");
  document.addEventListener("click", (e) => {
    const z = e.target.closest(".zoom");
    if (!z) return;
    const img = z.querySelector("img");
    big.src = img.src;
    big.alt = img.alt;
    box.showModal();
  });
  box.addEventListener("click", (e) => { if (e.target !== big) box.close(); });

  const links = [...document.querySelectorAll("nav a")];
  const spy = () => {
    let id = "home";
    links.forEach((a) => {
      if (document.querySelector(a.hash).getBoundingClientRect().top < innerHeight * 0.4) id = a.hash.slice(1);
    });
    if (scrollY + innerHeight >= document.documentElement.scrollHeight - 4) id = "contact";
    links.forEach((a) => a.classList.toggle("active", a.hash === "#" + id));
  };
  addEventListener("scroll", spy, { passive: true });
  spy();

  // File yang diunggah lewat admin.html (hanya terbaca saat online di Vercel)
  fetch("/api/files")
    .then((r) => (r.ok ? r.json() : []))
    .then((items) => {
      if (!items.length) return;
      const wrap = document.getElementById("uploads");
      items.forEach((item) => {
        const card = document.createElement("figure");
        card.className = "card";
        if (!item.pdf) {
          const btn = document.createElement("button");
          btn.type = "button";
          btn.className = "zoom";
          const img = document.createElement("img");
          img.src = item.url;
          img.alt = item.title;
          btn.append(img);
          card.append(btn);
        }
        const cap = document.createElement("figcaption");
        const title = document.createElement("strong");
        title.textContent = item.title;
        const link = document.createElement("a");
        link.href = item.download;
        link.textContent = "Unduh";
        cap.append(title, link);
        card.append(cap);
        wrap.querySelector(".grid").append(card);
      });
      wrap.hidden = false;
    })
    .catch(() => {});

  // Animasi muncul saat di-scroll, bergiliran dalam satu baris
  if ("IntersectionObserver" in window && !matchMedia("(prefers-reduced-motion: reduce)").matches) {
    const seen = new IntersectionObserver((entries) => entries.forEach((e) => {
      if (!e.isIntersecting) return;
      e.target.classList.add("in");
      seen.unobserve(e.target);
      // lepas kelas setelah selesai agar efek hover kembali normal
      setTimeout(() => e.target.classList.remove("reveal", "in"), 1400);
    }), { threshold: 0.1 });
    document.querySelectorAll("h2, .intro p, .services li, .photo img, .about .text, .card, .wide, .contact p").forEach((el) => {
      el.style.setProperty("--d", ([...el.parentNode.children].indexOf(el) % 4) * 120 + "ms");
      el.classList.add("reveal");
      seen.observe(el);
    });
  }
})();

// Ketuk layar pembuka untuk melewati
document.getElementById("splash")?.addEventListener("click", (e) => e.currentTarget.classList.add("skip"));
