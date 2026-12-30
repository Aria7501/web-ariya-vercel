(() => {
  const $ = (id) => document.getElementById(id);
  let password = "";
  const say = (t) => ($("msg").textContent = t);

  async function call(query, options = {}) {
    const res = await fetch("/api/files" + query, {
      ...options,
      headers: { "x-admin-password": encodeURIComponent(password) },
    });
    const data = await res.json().catch(() => null);
    if (!res.ok || !data) throw new Error(data?.error || "Server tidak merespons. Upload hanya jalan di Vercel.");
    return data;
  }

  async function refresh() {
    const items = await call("");
    $("list").replaceChildren(...items.map((item) => {
      const li = document.createElement("li");
      const name = document.createElement("span");
      name.textContent = item.title;
      const btn = document.createElement("button");
      btn.type = "button";
      btn.textContent = "Hapus";
      btn.onclick = () => run(btn, async () => {
        await call("?url=" + encodeURIComponent(item.url), { method: "DELETE" });
        say("File dihapus.");
        await refresh();
      });
      li.append(name, btn);
      return li;
    }));
  }

  async function run(button, task) {
    button.disabled = true;
    say("Memproses…");
    try { await task(); } catch (e) { say(e.message); }
    button.disabled = false;
  }

  $("login").onsubmit = (e) => {
    e.preventDefault();
    password = $("pw").value;
    run(e.submitter, async () => {
      await call("?check=1", { method: "POST" });
      $("login").hidden = true;
      $("panel").hidden = false;
      say("");
      await refresh();
    });
  };

  $("up").onsubmit = (e) => {
    e.preventDefault();
    const file = $("file").files[0];
    if (file.size > 4 * 1024 * 1024) return say("Ukuran file maksimal 4 MB.");
    run(e.submitter, async () => {
      await call("?title=" + encodeURIComponent($("title").value), { method: "POST", body: file });
      e.target.reset();
      say("Berhasil diunggah.");
      await refresh();
    });
  };
})();
