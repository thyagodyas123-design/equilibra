/* Equilibra — base de dados local do protótipo (localStorage) + utilitários de UI.
   Tudo fica neste navegador. "Restaurar dados de exemplo" recria a base. */
(function () {
  const SESS = (() => { try { return JSON.parse(sessionStorage.getItem("equilibra.session")) || {}; } catch { return {}; } })();
  const KEY = "equilibra.db.v1" + (SESS.db ? "." + SESS.db : "");
  const VAZIA = !!SESS.db; // contas de clientes começam sem dados de exemplo
  const pad = (n) => String(n).padStart(2, "0");
  const iso = (d) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
  const addDays = (d, n) => { const x = new Date(d); x.setDate(x.getDate() + n); return x; };
  const uid = (p) => p + "_" + Math.random().toString(36).slice(2, 8) + Date.now().toString(36).slice(-3);

  const PROCS = [
    { id: "pr1", nome: "Avaliação integrativa", duracao: 50, preco: 180, cor: "#7C9A82" },
    { id: "pr2", nome: "Limpeza de pele", duracao: 60, preco: 160, cor: "#C98B6B" },
    { id: "pr3", nome: "Peeling suave", duracao: 45, preco: 220, cor: "#C9A86A" },
    { id: "pr4", nome: "Drenagem linfática", duracao: 60, preco: 140, cor: "#8E9FB8" },
    { id: "pr5", nome: "Retorno", duracao: 30, preco: 0, cor: "#A99BB5" },
  ];
  const PACS = [
    ["Lívia Monteiro", "(86) 99812-4410", "livia@exemplo.demo", "1993-04-12", "Pele mista, sensibilidade leve."],
    ["Camila Veras", "(86) 99901-2234", "camila@exemplo.demo", "1988-09-03", ""],
    ["Helena Freire", "(86) 98845-1170", "helena@exemplo.demo", "1979-01-22", "Prefere horários à tarde."],
    ["Bruna Sales", "(86) 99433-0098", "bruna@exemplo.demo", "1997-07-15", ""],
    ["Renata Lopes", "(86) 99120-5561", "renata@exemplo.demo", "1985-11-30", "Gestante — evitar ácidos."],
    ["Patrícia Nunes", "(86) 98777-3320", "patricia@exemplo.demo", "1990-02-08", ""],
    ["Júlia Andrade", "(86) 99654-7781", "julia@exemplo.demo", "2000-05-19", ""],
    ["Sofia Carvalho", "(86) 98102-4456", "sofia@exemplo.demo", "1982-12-01", "Sem retorno há 45 dias."],
  ];

  function vazia() {
    return { versao: 1, criadoEm: Date.now(), procedimentos: PROCS, pacientes: [], agendamentos: [], pagamentos: [], fechamentos: [] };
  }
  function seed() {
    if (VAZIA) return vazia();
    const today = new Date(); today.setHours(0, 0, 0, 0);
    const pacientes = PACS.map(([nome, telefone, email, nascimento, obs], i) => ({
      id: "pa" + (i + 1), nome, telefone, email, nascimento, obs, criadoEm: iso(addDays(today, -120 + i * 9)),
    }));
    const ag = [], pg = [];
    const horas = ["09:00", "10:00", "11:00", "14:00", "15:00", "16:00", "17:00"];
    let k = 0;
    // 8 semanas para trás e 2 para frente, dias úteis
    for (let d = -56; d <= 14; d++) {
      const day = addDays(today, d);
      const wd = day.getDay();
      if (wd === 0 || wd === 6) continue;
      const n = d === 0 ? 5 : 2 + ((d * 7 + 11) % 3);
      for (let j = 0; j < n; j++) {
        k++;
        const pac = pacientes[(k * 3 + j) % (pacientes.length - 1)]; // Sofia (última) sem atendimentos recentes
        const proc = PROCS[(k + j) % PROCS.length];
        const hora = horas[(j * 2 + (k % 2)) % horas.length];
        let status = d < 0 ? (k % 13 === 0 ? "faltou" : k % 17 === 0 ? "cancelado" : "concluido") : d === 0 ? (hora < "12:00" ? "concluido" : "confirmado") : k % 3 ? "confirmado" : "agendado";
        const a = { id: "ag" + k, pacienteId: pac.id, procId: proc.id, data: iso(day), hora, duracao: proc.duracao, valor: proc.preco, status, obs: "" };
        ag.push(a);
        if (status === "concluido" && a.valor > 0 && !(d >= -3 && k % 4 === 0)) {
          const m = ["pix", "dinheiro", "pix", "misto", "pix", "dinheiro"][k % 6];
          const partes = m === "misto" ? { dinheiro: Math.round(a.valor * 0.4), pix: a.valor - Math.round(a.valor * 0.4) } : { [m]: a.valor };
          const recebido = m === "dinheiro" ? Math.ceil(a.valor / 50) * 50 : m === "misto" ? Math.ceil(partes.dinheiro / 50) * 50 : null;
          pg.push({
            id: "pg" + k, pacienteId: pac.id, agendamentoId: a.id, descricao: proc.nome, data: a.data, valor: a.valor, metodo: m, partes,
            recebidoDinheiro: recebido, troco: recebido ? recebido - (partes.dinheiro || 0) : 0, obs: "", status: "ativo", criadoEm: a.data + "T" + a.hora, usuario: "Marina Valença",
          });
        }
      }
    }
    // Sofia: último atendimento há 50 dias
    ag.push({ id: "ag_sofia", pacienteId: "pa8", procId: "pr2", data: iso(addDays(today, -50)), hora: "10:00", duracao: 60, valor: 160, status: "concluido", obs: "" });
    pg.push({ id: "pg_sofia", pacienteId: "pa8", agendamentoId: "ag_sofia", descricao: "Limpeza de pele", data: iso(addDays(today, -50)), valor: 160, metodo: "pix", partes: { pix: 160 }, recebidoDinheiro: null, troco: 0, obs: "", status: "ativo", criadoEm: iso(addDays(today, -50)) + "T10:00", usuario: "Marina Valença" });
    return { versao: 1, criadoEm: Date.now(), procedimentos: PROCS, pacientes, agendamentos: ag, pagamentos: pg };
  }

  let cache = null;
  const DB = {
    get() {
      if (cache) return cache;
      try { cache = JSON.parse(localStorage.getItem(KEY)); } catch { cache = null; }
      if (!cache || cache.versao !== 1) { cache = seed(); DB.save(); }
      return cache;
    },
    save() { localStorage.setItem(KEY, JSON.stringify(cache)); },
    reset() { cache = seed(); DB.save(); },
    uid,
    paciente: (id) => DB.get().pacientes.find((p) => p.id === id),
    proc: (id) => DB.get().procedimentos.find((p) => p.id === id),
    ag: (id) => DB.get().agendamentos.find((a) => a.id === id),
    pagosDoAg: (agId) => DB.get().pagamentos.filter((p) => p.agendamentoId === agId && p.status === "ativo").reduce((s, p) => s + p.valor, 0),
    saldoAg(a) { return Math.max(0, (a.valor || 0) - DB.pagosDoAg(a.id)); },
    aReceber() { return DB.get().agendamentos.filter((a) => a.status === "concluido" && DB.saldoAg(a) > 0); },
  };

  /* ---------- formatação ---------- */
  const F = {
    iso, addDays, pad,
    today: () => iso(new Date()),
    brl: (n) => (Number(n) || 0).toLocaleString("pt-BR", { style: "currency", currency: "BRL" }),
    num: (v) => { if (typeof v === "number") return v; const s = String(v || "").replace(/[^\d,.-]/g, ""); return Number(s.includes(",") ? s.replace(/\./g, "").replace(",", ".") : s) || 0; },
    dataBR: (s) => { if (!s) return ""; const [y, m, d] = s.split("-"); return `${d}/${m}/${y}`; },
    dataLonga: (s) => new Date(s + "T12:00").toLocaleDateString("pt-BR", { weekday: "long", day: "numeric", month: "long" }),
    diaCurto: (s) => new Date(s + "T12:00").toLocaleDateString("pt-BR", { weekday: "short", day: "2-digit", month: "2-digit" }),
    mesNome: (ym) => new Date(ym + "-15T12:00").toLocaleDateString("pt-BR", { month: "short", year: "2-digit" }),
    esc: (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c])),
    iniciais: (n) => n.split(" ").map((p) => p[0]).slice(0, 2).join(""),
    metodo: { dinheiro: "Dinheiro", pix: "Pix", misto: "Misto (dinheiro + Pix)", cartao: "Cartão (maquininha)" },
    status: { agendado: "Agendado", confirmado: "Confirmado", concluido: "Concluído", cancelado: "Cancelado", faltou: "Faltou" },
  };

  /* ---------- modal acessível (dialog) ---------- */
  function modal({ titulo, corpo, acoes = [], largura = 560, onOpen }) {
    const dlg = document.createElement("dialog");
    dlg.className = "eq-modal";
    dlg.style.maxWidth = largura + "px";
    dlg.innerHTML = `<form method="dialog" class="eq-modal-form" novalidate><header class="eq-modal-head"><h2>${F.esc(titulo)}</h2><button type="button" class="eq-x" aria-label="Fechar">×</button></header><div class="eq-modal-body">${corpo}</div><footer class="eq-modal-foot"></footer></form>`;
    const foot = dlg.querySelector(".eq-modal-foot");
    acoes.forEach((a) => {
      const b = document.createElement("button");
      b.type = a.submit ? "submit" : "button";
      b.className = "btn " + (a.classe || "");
      b.textContent = a.label;
      b.addEventListener("click", (e) => {
        if (a.submit) e.preventDefault();
        const r = a.onClick ? a.onClick(dlg) : true;
        if (r !== false) close();
      });
      foot.append(b);
    });
    const close = () => { dlg.close(); dlg.remove(); };
    dlg.querySelector(".eq-x").addEventListener("click", close);
    dlg.addEventListener("cancel", (e) => { e.preventDefault(); close(); });
    dlg.querySelector("form").addEventListener("submit", (e) => {
      e.preventDefault();
      const s = acoes.find((a) => a.submit);
      if (s && (s.onClick ? s.onClick(dlg) : true) !== false) close();
    });
    document.body.append(dlg);
    dlg.showModal();
    if (onOpen) onOpen(dlg);
    const first = dlg.querySelector("input:not([type=hidden]),select,textarea");
    if (first) first.focus();
    return { dlg, close };
  }

  function confirmar(titulo, texto, label = "Confirmar", classe = "") {
    return new Promise((res) => {
      modal({ titulo, corpo: `<p>${texto}</p>`, largura: 440, acoes: [
        { label: "Voltar", classe: "ghost", onClick: () => res(false) },
        { label, classe, onClick: () => res(true) },
      ] });
    });
  }

  function csv(nome, linhas) {
    const body = linhas.map((l) => l.map((c) => `"${String(c ?? "").replace(/"/g, '""')}"`).join(";")).join("\r\n");
    const a = document.createElement("a");
    a.href = URL.createObjectURL(new Blob(["﻿" + body], { type: "text/csv;charset=utf-8" }));
    a.download = nome;
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 1000);
  }

  window.EQDB = DB;
  window.EQF = F;
  window.EQUI = { modal, confirmar, csv };
})();
