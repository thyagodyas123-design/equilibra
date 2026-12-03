/* Equilibra — comportamento compartilhado do protótipo (sessão demo, proteção de telas, sair, toast).
   Login de DEMONSTRAÇÃO: nada é enviado a servidor; a sessão fica só no sessionStorage do navegador. */
(function () {
  const KEY = "equilibra.session";
  const inTelas = location.pathname.includes("/telas/");
  const root = inTelas ? "../" : "";

  const EQ = (window.EQ = {
    DEMO: {
      pro: { email: "marina@clinicaflor.demo", senha: "demo123", nome: "Marina Valença", home: "telas/pro-painel.html" },
      paciente: { email: "livia@exemplo.demo", senha: "demo123", nome: "Lívia Monteiro", home: "telas/paciente-onboarding.html" },
    },
    /* Contas de clientes: só o hash SHA-256 de "equilibra:<email>:<senha>" fica no código. */
    CONTAS: [
      { email: "muja@equilibra.app", hash: "8568e4ec90416ce30d31aea7631d379025ed7237c6c5350b3579d1de93c7b26f", role: "pro", nome: "Muja", clinica: "Clínica Muja", cidade: "", db: "muja", home: "telas/pro-painel.html" },
    ],
    async hash(email, senha) {
      if (!(window.crypto && crypto.subtle)) return "";
      const buf = await crypto.subtle.digest("SHA-256", new TextEncoder().encode("equilibra:" + email + ":" + senha));
      return Array.from(new Uint8Array(buf)).map((b) => b.toString(16).padStart(2, "0")).join("");
    },
    loginConta(c) {
      sessionStorage.setItem(KEY, JSON.stringify({ role: c.role, nome: c.nome, email: c.email, clinica: c.clinica, cidade: c.cidade, db: c.db, desde: Date.now() }));
    },
    session() {
      try { return JSON.parse(sessionStorage.getItem(KEY)); } catch { return null; }
    },
    login(role) {
      const u = EQ.DEMO[role];
      sessionStorage.setItem(KEY, JSON.stringify({ role, nome: u.nome, email: u.email, clinica: role === "pro" ? "Clínica Flor de Dentro" : "", cidade: "Teresina, PI", desde: Date.now() }));
    },
    logout() {
      sessionStorage.removeItem(KEY);
      location.href = root + "login.html";
    },
    url(path) { return root + path; },
    toast(msg) {
      let box = document.getElementById("eq-toast");
      if (!box) {
        box = document.createElement("div");
        box.id = "eq-toast";
        box.setAttribute("role", "status");
        box.setAttribute("aria-live", "polite");
        box.style.cssText = "position:fixed;left:50%;bottom:24px;transform:translateX(-50%);background:#2B2A28;color:#fff;padding:12px 18px;border-radius:999px;font:600 14px var(--font,sans-serif);box-shadow:0 8px 24px rgba(0,0,0,.18);z-index:9999;opacity:0;transition:opacity .2s";
        document.body.appendChild(box);
      }
      box.textContent = msg;
      box.style.opacity = "1";
      clearTimeout(box._t);
      box._t = setTimeout(() => (box.style.opacity = "0"), 2600);
    },
  });

  // Proteção: <body data-role="pro|paciente"> exige sessão com esse papel.
  const need = document.body && document.body.dataset.role;
  if (need) {
    const s = EQ.session();
    if (!s || s.role !== need) {
      const next = encodeURIComponent(location.pathname.split("/").slice(-2).join("/"));
      location.replace(root + "login.html?perfil=" + need + "&next=" + next);
      return;
    }
    document.querySelectorAll("[data-user-name]").forEach((el) => (el.textContent = s.nome));
  }

  // Qualquer elemento com data-logout encerra a sessão.
  document.addEventListener("click", (e) => {
    const el = e.target.closest("[data-logout]");
    if (el) { e.preventDefault(); EQ.logout(); }
  });
})();
