/* Equilibra — painel profissional: shell, formulários e telas (agenda, pacientes, ficha, financeiro, relatórios).
   Dados: window.EQDB (store.js). Tudo local no navegador. */
(function () {
  if (!window.EQ || !window.EQDB || !EQ.session()) return;
  const DB = EQDB, F = EQF, UI = EQUI, esc = F.esc;
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => Array.from(r.querySelectorAll(s));
  const page = document.body.dataset.page;
  const CLIN = () => { const s = EQ.session(); return { nome: s.clinica || "Clínica Flor de Dentro", cidade: s.db ? (s.cidade || "") : (s.cidade || "Teresina, PI") }; };
  const db = () => DB.get();
  const qs = new URLSearchParams(location.search);

  /* ---------- ícones (SVG, traço 1.6) ---------- */
  const P = {
    painel: '<rect x="3" y="3" width="7" height="9" rx="1.5"/><rect x="14" y="3" width="7" height="5" rx="1.5"/><rect x="14" y="12" width="7" height="9" rx="1.5"/><rect x="3" y="16" width="7" height="5" rx="1.5"/>',
    agenda: '<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M3 10h18M8 3v4M16 3v4"/>',
    pacientes: '<circle cx="9" cy="8" r="3.5"/><path d="M2.5 20c.8-3.6 3.4-5.5 6.5-5.5s5.7 1.9 6.5 5.5"/><path d="M16 4.6a3.5 3.5 0 0 1 0 6.8M18 14.8c1.8.7 3 2.4 3.5 5.2"/>',
    ia: '<path d="M12 3l1.8 4.7L18.5 9.5l-4.7 1.8L12 16l-1.8-4.7L5.5 9.5l4.7-1.8z"/><path d="M19 15l.8 2.2L22 18l-2.2.8L19 21l-.8-2.2L16 18l2.2-.8z"/>',
    financeiro: '<path d="M4 7.5A2.5 2.5 0 0 1 6.5 5H19v4"/><rect x="3" y="7" width="18" height="13" rx="2"/><path d="M16 13.5h2"/>',
    whatsapp: '<path d="M4 20l1.3-3.9A8 8 0 1 1 8 19z"/><path d="M9 10c.3 2 1.8 3.6 4 4"/>',
    relatorios: '<path d="M4 20V10M10 20V4M16 20v-7M22 20H2"/>',
    sair: '<path d="M15 4h3a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2h-3M10 16l-4-4 4-4M6 12h10"/>',
    mais: '<path d="M12 5v14M5 12h14"/>',
    recibo: '<path d="M6 3h12v18l-3-2-3 2-3-2-3 2z"/><path d="M9 8h6M9 12h6"/>',
    baixar: '<path d="M12 4v11M7 10l5 5 5-5M5 20h14"/>',
    caixa: '<rect x="3" y="6" width="18" height="12" rx="2"/><circle cx="12" cy="12" r="2.5"/>',
  };
  const ic = (n) => `<svg class="ic" viewBox="0 0 24 24" aria-hidden="true">${P[n]}</svg>`;

  /* ---------- shell: menu lateral único ---------- */
  function shell() {
    const sb = $(".sidebar");
    if (!sb) return;
    const nAberto = DB.aReceber().length;
    const items = [
      ["pro-painel", "Painel", "painel"], ["pro-agenda", "Agenda", "agenda"], ["pro-pacientes", "Pacientes", "pacientes", ["pro-paciente"]],
      ["pro-plano-ia", "Planos IA", "ia"], ["pro-financeiro", "Financeiro", "financeiro", [], nAberto], ["pro-whatsapp", "Assistente WhatsApp", "whatsapp"], ["pro-relatorios", "Relatórios", "relatorios"],
    ];
    const s = EQ.session();
    sb.innerHTML = `<p class="brand">equilibra<span aria-hidden="true">.</span></p>
      <nav aria-label="Navegação da clínica">${items.map(([id, label, i, alias = [], count]) => {
        const on = id === page || alias.includes(page);
        return `<a href="${id}.html"${on ? ' class="active" aria-current="page"' : ""}><svg viewBox="0 0 24 24" aria-hidden="true">${P[i]}</svg>${label}${count ? `<span class="count" title="${count} atendimento(s) a receber">${count}</span>` : ""}</a>`;
      }).join("")}<span class="sep" aria-hidden="true"></span><a href="../login.html" data-logout><svg viewBox="0 0 24 24" aria-hidden="true">${P.sair}</svg>Sair</a></nav>
      <div class="meta"><strong>${esc(s.nome)}</strong><br>${esc(CLIN().nome)}${CLIN().cidade ? " · " + esc(CLIN().cidade) : ""}<br>Plano Pro</div>`;
    if (innerWidth <= 760) { const a = $(".sidebar a.active"); if (a) a.scrollIntoView({ inline: "center", block: "nearest" }); }
  }

  /* ---------- helpers de UI ---------- */
  const statusBadge = (st) => `<span class="badge ${{ agendado: "info", confirmado: "ok", concluido: "mute", cancelado: "bad", faltou: "warn" }[st]}">${F.status[st]}</span>`;
  const metodoBadge = (m) => `<span class="badge ${{ dinheiro: "cash", pix: "pix", misto: "mix" }[m] || "mute"}">${{ dinheiro: "Dinheiro", pix: "Pix", misto: "Misto" }[m] || m}</span>`;
  const pagamentoBadge = (a) => {
    if (a.valor <= 0) return '<span class="badge mute">Sem cobrança</span>';
    const pago = DB.pagosDoAg(a.id);
    if (pago >= a.valor) return '<span class="badge ok">Pago</span>';
    if (pago > 0) return `<span class="badge warn">Parcial · falta ${F.brl(a.valor - pago)}</span>`;
    return a.status === "concluido" ? '<span class="badge bad">Em aberto</span>' : '<span class="badge mute">A cobrar</span>';
  };
  const field = (label, html, hint = "") => `<label class="field"><span>${label}</span>${html}${hint ? `<small>${hint}</small>` : ""}<em class="msg" aria-live="polite"></em></label>`;
  const setErr = (input, msg) => {
    const f = input.closest(".field");
    if (!f) return;
    f.classList.toggle("err", !!msg);
    $(".msg", f).textContent = msg || "";
    input.setAttribute("aria-invalid", msg ? "true" : "false");
  };
  const view = () => $("#view");
  const cap = (t) => t.charAt(0).toUpperCase() + t.slice(1);
  const rerender = () => { shell(); (PAGES[page] || (() => {}))(); };
  const pacOptions = (sel) => db().pacientes.slice().sort((a, b) => a.nome.localeCompare(b.nome)).map((p) => `<option value="${p.id}"${p.id === sel ? " selected" : ""}>${esc(p.nome)}</option>`).join("");
  const ultimoAt = (pid) => db().agendamentos.filter((a) => a.pacienteId === pid && a.status === "concluido").map((a) => a.data).sort().pop();
  const proximoAt = (pid) => db().agendamentos.filter((a) => a.pacienteId === pid && ["agendado", "confirmado"].includes(a.status) && a.data >= F.today()).map((a) => a.data + " " + a.hora).sort()[0];
  const saldoPac = (pid) => db().agendamentos.filter((a) => a.pacienteId === pid && a.status === "concluido").reduce((s, a) => s + DB.saldoAg(a), 0);
  const diasDesde = (isoDate) => Math.round((new Date(F.today()) - new Date(isoDate)) / 864e5);
  const haDias = (d) => { const n = diasDesde(d); return n <= 0 ? "hoje" : n === 1 ? "ontem" : `há ${n} dias`; };
  const pagamentosAtivos = () => db().pagamentos.filter((p) => p.status === "ativo");
  const partes = (p) => ({ dinheiro: p.partes.dinheiro || 0, pix: p.partes.pix || 0 });

  /* ---------- tooltip compartilhado ---------- */
  const tip = document.createElement("div");
  tip.className = "tip";
  tip.setAttribute("role", "tooltip");
  document.body.append(tip);
  document.addEventListener("pointermove", (e) => {
    const t = e.target.closest("[data-tip]");
    if (!t) { tip.style.opacity = 0; return; }
    tip.innerHTML = t.dataset.tip;
    tip.style.opacity = 1;
    tip.style.left = Math.min(e.clientX + 14, innerWidth - tip.offsetWidth - 8) + "px";
    tip.style.top = e.clientY - tip.offsetHeight - 12 + "px";
  });
  document.addEventListener("focusin", (e) => {
    const t = e.target.closest("[data-tip]");
    if (!t) return;
    const r = t.getBoundingClientRect();
    tip.innerHTML = t.dataset.tip;
    tip.style.opacity = 1;
    tip.style.left = r.left + "px";
    tip.style.top = r.top - tip.offsetHeight - 8 + "px";
  });
  document.addEventListener("focusout", () => (tip.style.opacity = 0));

  /* =================================================================
     FORMULÁRIO: PACIENTE
     ================================================================= */
  function pacienteForm(p, after) {
    const novo = !p;
    p = p || { nome: "", telefone: "", email: "", nascimento: "", obs: "" };
    UI.modal({
      titulo: novo ? "Nova paciente" : "Editar paciente",
      corpo: `${field("Nome completo *", `<input class="input" name="nome" autocomplete="name" value="${esc(p.nome)}">`)}
        <div class="grid-2">${field("Telefone (WhatsApp) *", `<input class="input" name="telefone" inputmode="tel" placeholder="(86) 99999-9999" value="${esc(p.telefone)}">`)}
        ${field("Data de nascimento", `<input class="input" name="nascimento" type="date" value="${esc(p.nascimento)}">`)}</div>
        ${field("E-mail", `<input class="input" name="email" type="email" value="${esc(p.email)}">`)}
        ${field("Observações", `<textarea class="input" name="obs" rows="3">${esc(p.obs)}</textarea>`, "Visível apenas para a equipe da clínica.")}`,
      acoes: [{ label: "Cancelar", classe: "ghost" }, { label: novo ? "Cadastrar paciente" : "Salvar alterações", submit: true, onClick: (d) => {
        const v = (n) => d.querySelector(`[name=${n}]`);
        let ok = true;
        const nome = v("nome").value.trim();
        setErr(v("nome"), nome.length < 3 ? "Informe o nome completo." : ""); if (nome.length < 3) ok = false;
        const tel = v("telefone").value.replace(/\D/g, "");
        setErr(v("telefone"), tel.length < 10 ? "Telefone com DDD, só números (10 ou 11 dígitos)." : ""); if (tel.length < 10) ok = false;
        const em = v("email").value.trim();
        const emOk = !em || /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(em);
        setErr(v("email"), emOk ? "" : "E-mail inválido."); if (!emOk) ok = false;
        if (!ok) return false;
        const fmtTel = tel.length === 11 ? `(${tel.slice(0, 2)}) ${tel.slice(2, 7)}-${tel.slice(7)}` : `(${tel.slice(0, 2)}) ${tel.slice(2, 6)}-${tel.slice(6)}`;
        Object.assign(p, { nome, telefone: fmtTel, email: em, nascimento: v("nascimento").value, obs: v("obs").value.trim() });
        if (novo) { p.id = DB.uid("pa"); p.criadoEm = F.today(); db().pacientes.push(p); }
        DB.save();
        EQ.toast(novo ? "Paciente cadastrada" : "Dados atualizados");
        after ? after(p) : rerender();
      } }],
    });
  }

  /* =================================================================
     FORMULÁRIO: AGENDAMENTO
     ================================================================= */
  function agForm(a, preset = {}) {
    const novo = !a;
    a = a || { pacienteId: preset.pacienteId || "", procId: "pr1", data: preset.data || F.today(), hora: preset.hora || "09:00", duracao: 50, valor: 180, status: "agendado", obs: "" };
    UI.modal({
      titulo: novo ? "Novo agendamento" : "Editar agendamento",
      corpo: `${field("Paciente *", `<select class="input" name="pac"><option value="">Selecione…</option>${pacOptions(a.pacienteId)}</select>`)}
        ${field("Procedimento *", `<select class="input" name="proc">${db().procedimentos.map((p) => `<option value="${p.id}"${p.id === a.procId ? " selected" : ""}>${esc(p.nome)} · ${p.duracao} min · ${F.brl(p.preco)}</option>`).join("")}</select>`)}
        <div class="grid-3">${field("Data *", `<input class="input" name="data" type="date" value="${a.data}">`)}
        ${field("Horário *", `<input class="input" name="hora" type="time" step="900" min="07:00" max="20:00" value="${a.hora}">`)}
        ${field("Duração (min)", `<input class="input" name="dur" type="number" min="15" step="5" value="${a.duracao}">`)}</div>
        ${field("Valor a cobrar", `<input class="input" name="valor" inputmode="decimal" value="${String(a.valor).replace(".", ",")}">`, "Preenchido pelo procedimento. Ajuste se houver desconto ou pacote.")}
        ${field("Observação", `<textarea class="input" name="obs" rows="2">${esc(a.obs)}</textarea>`)}
        <p class="form-error" aria-live="assertive"></p>`,
      onOpen: (d) => {
        d.querySelector("[name=proc]").addEventListener("change", (e) => {
          const p = DB.proc(e.target.value);
          d.querySelector("[name=dur]").value = p.duracao;
          d.querySelector("[name=valor]").value = String(p.preco).replace(".", ",");
        });
      },
      acoes: [{ label: "Cancelar", classe: "ghost" }, { label: novo ? "Agendar" : "Salvar", submit: true, onClick: (d) => {
        const v = (n) => d.querySelector(`[name=${n}]`);
        let ok = true;
        if (!v("pac").value) { setErr(v("pac"), "Escolha a paciente."); ok = false; } else setErr(v("pac"), "");
        if (!v("data").value) { setErr(v("data"), "Informe a data."); ok = false; } else setErr(v("data"), "");
        const h = v("hora").value;
        if (!h || h < "07:00" || h > "20:00") { setErr(v("hora"), "Entre 07:00 e 20:00."); ok = false; } else setErr(v("hora"), "");
        const dur = Number(v("dur").value);
        if (!(dur >= 15)) { setErr(v("dur"), "Mínimo 15 min."); ok = false; } else setErr(v("dur"), "");
        if (!ok) return false;
        const toMin = (t) => +t.slice(0, 2) * 60 + +t.slice(3);
        const ini = toMin(h), fim = ini + dur;
        const choque = db().agendamentos.find((x) => x !== a && x.data === v("data").value && !["cancelado", "faltou"].includes(x.status) && ini < toMin(x.hora) + x.duracao && toMin(x.hora) < fim);
        if (choque) { $(".form-error", d).textContent = `Conflito: ${DB.paciente(choque.pacienteId).nome} já está às ${choque.hora} (${choque.duracao} min). Escolha outro horário.`; return false; }
        Object.assign(a, { pacienteId: v("pac").value, procId: v("proc").value, data: v("data").value, hora: h, duracao: dur, valor: F.num(v("valor").value), obs: v("obs").value.trim() });
        if (novo) { a.id = DB.uid("ag"); db().agendamentos.push(a); }
        DB.save();
        EQ.toast(novo ? `Agendado: ${F.dataBR(a.data)} às ${a.hora}` : "Agendamento atualizado");
        rerender();
      } }],
    });
  }

  function agDetalhe(a) {
    const p = DB.paciente(a.pacienteId), pr = DB.proc(a.procId);
    const ativo = ["agendado", "confirmado"].includes(a.status);
    const saldo = DB.saldoAg(a);
    const setStatus = (st, msg) => { a.status = st; DB.save(); EQ.toast(msg); rerender(); };
    const acoes = [];
    if (a.status === "agendado") acoes.push({ label: "Confirmar presença", classe: "ghost", onClick: () => setStatus("confirmado", "Presença confirmada") });
    if (ativo) acoes.push({ label: "Marcar falta", classe: "ghost", onClick: () => setStatus("faltou", "Falta registrada") });
    if (ativo) acoes.push({ label: "Cancelar", classe: "ghost danger", onClick: () => { UI.confirmar("Cancelar agendamento?", `${esc(p.nome)} · ${F.dataBR(a.data)} às ${a.hora}. O horário fica livre na agenda.`, "Cancelar agendamento", "danger").then((ok) => ok && setStatus("cancelado", "Agendamento cancelado")); } });
    if (ativo) acoes.push({ label: "Editar", classe: "ghost", onClick: () => setTimeout(() => agForm(a), 0) });
    if (ativo) acoes.push({ label: "Concluir atendimento", onClick: () => { a.status = "concluido"; DB.save(); rerender(); if (DB.saldoAg(a) > 0) setTimeout(() => pagForm({ pacienteId: a.pacienteId, agendamentoId: a.id }), 0); else EQ.toast("Atendimento concluído"); } });
    if (a.status === "concluido" && saldo > 0) acoes.push({ label: `Registrar pagamento · ${F.brl(saldo)}`, onClick: () => setTimeout(() => pagForm({ pacienteId: a.pacienteId, agendamentoId: a.id }), 0) });
    if (["cancelado", "faltou"].includes(a.status)) acoes.push({ label: "Reabrir", classe: "ghost", onClick: () => setStatus("agendado", "Agendamento reaberto") });
    if (!acoes.length) acoes.push({ label: "Fechar", classe: "ghost" });
    UI.modal({
      titulo: `${a.hora} · ${pr.nome}`,
      largura: 520,
      corpo: `<div class="list-row" style="padding-top:0"><span class="avatar">${F.iniciais(p.nome)}</span><div class="grow"><strong>${esc(p.nome)}</strong><p>${esc(p.telefone)}</p></div><a class="btn ghost sm" href="pro-paciente.html?id=${p.id}">Abrir ficha</a></div>
        <div class="summary-box">
          <div class="row2"><span>Data</span><strong>${cap(F.dataLonga(a.data))}</strong></div>
          <div class="row2"><span>Horário</span><strong>${a.hora} · ${a.duracao} min</strong></div>
          <div class="row2"><span>Status</span>${statusBadge(a.status)}</div>
          <div class="row2"><span>Valor</span><strong>${F.brl(a.valor)}</strong></div>
          <div class="row2"><span>Pagamento</span>${pagamentoBadge(a)}</div>
        </div>${a.obs ? `<p class="muted">${esc(a.obs)}</p>` : ""}`,
      acoes,
    });
  }

  /* =================================================================
     FORMULÁRIO: PAGAMENTO (dinheiro · Pix · misto)
     ================================================================= */
  function pagForm(preset = {}) {
    const abertosDe = (pid) => db().agendamentos.filter((a) => a.pacienteId === pid && a.status !== "cancelado" && a.status !== "faltou" && DB.saldoAg(a) > 0)
      .sort((x, y) => (x.data + x.hora).localeCompare(y.data + y.hora));
    UI.modal({
      titulo: "Registrar pagamento",
      largura: 620,
      corpo: `<div class="grid-2">${field("Paciente *", `<select class="input" name="pac"><option value="">Selecione…</option>${pacOptions(preset.pacienteId)}</select>`)}
        ${field("Referente a", `<select class="input" name="ag"></select>`)}</div>
        <div class="grid-3">${field("Descrição *", `<input class="input" name="desc" placeholder="Ex.: Limpeza de pele">`)}
        ${field("Valor total *", `<input class="input" name="valor" inputmode="decimal" placeholder="0,00">`)}
        ${field("Data do recebimento *", `<input class="input" name="data" type="date" value="${F.today()}" max="${F.today()}">`)}</div>
        <fieldset class="field" style="border:0;padding:0;margin:0"><span>Forma de pagamento *</span>
          <div class="pay-methods">
            <label><input type="radio" name="metodo" value="dinheiro" checked>Dinheiro<small>Em espécie, com troco</small></label>
            <label><input type="radio" name="metodo" value="pix">Pix<small>Recebido fora da plataforma</small></label>
            <label><input type="radio" name="metodo" value="misto">Misto<small>Parte dinheiro, parte Pix</small></label>
          </div></fieldset>
        <div data-sec="misto" class="grid-2" hidden>${field("Parte em dinheiro *", `<input class="input" name="pDin" inputmode="decimal" placeholder="0,00">`)}
          ${field("Parte em Pix *", `<input class="input" name="pPix" inputmode="decimal" placeholder="0,00">`, "Calculada automaticamente; ajuste se precisar.")}</div>
        <div data-sec="cash" class="grid-2">${field("Valor entregue em espécie", `<input class="input" name="recebido" inputmode="decimal" placeholder="Opcional, para calcular o troco">`)}
          <div class="field"><span>Troco</span><output class="input" name="troco" style="background:var(--bg)">R$ 0,00</output></div></div>
        <div data-sec="pix">${field("Identificação do Pix", `<input class="input" name="pixId" placeholder="ID da transação ou nome de quem pagou (opcional)">`)}</div>
        ${field("Observação", `<input class="input" name="obs" placeholder="Opcional">`)}
        <div class="summary-box" aria-live="polite" data-resumo></div>
        <label style="display:flex;gap:8px;align-items:center;font-size:14px"><input type="checkbox" name="recibo"> Abrir recibo para impressão após salvar</label>
        <p class="form-error" aria-live="assertive"></p>`,
      onOpen: (d) => {
        const v = (n) => d.querySelector(`[name=${n}]`);
        const fillAg = () => {
          const pid = v("pac").value;
          const opts = pid ? abertosDe(pid) : [];
          v("ag").innerHTML = `<option value="">Avulso (sem atendimento)</option>` + opts.map((a) => `<option value="${a.id}"${a.id === preset.agendamentoId ? " selected" : ""}>${F.dataBR(a.data)} · ${esc(DB.proc(a.procId).nome)} · saldo ${F.brl(DB.saldoAg(a))}</option>`).join("");
          v("ag").disabled = !pid;
          onAg();
        };
        const onAg = () => {
          const a = DB.ag(v("ag").value);
          if (a) { v("desc").value = DB.proc(a.procId).nome; v("valor").value = DB.saldoAg(a).toFixed(2).replace(".", ","); }
          calc();
        };
        const metodo = () => d.querySelector("[name=metodo]:checked").value;
        let pixManual = false;
        const calc = () => {
          const m = metodo(), total = F.num(v("valor").value);
          d.querySelector('[data-sec="misto"]').hidden = m !== "misto";
          d.querySelector('[data-sec="cash"]').hidden = m === "pix";
          d.querySelector('[data-sec="pix"]').hidden = m === "dinheiro";
          let din = m === "dinheiro" ? total : m === "pix" ? 0 : F.num(v("pDin").value);
          if (m === "misto" && !pixManual) v("pPix").value = total - din > 0 ? (total - din).toFixed(2).replace(".", ",") : "";
          const pix = m === "pix" ? total : m === "misto" ? F.num(v("pPix").value) : 0;
          const rec = F.num(v("recebido").value);
          const troco = rec > din ? rec - din : 0;
          v("troco").value = F.brl(troco);
          const a = DB.ag(v("ag").value);
          const restante = a ? Math.max(0, DB.saldoAg(a) - total) : null;
          d.querySelector("[data-resumo]").innerHTML = `<div class="row2"><span>Total</span><strong>${F.brl(total)}</strong></div>
            ${din ? `<div class="row2"><span>Em dinheiro</span><strong>${F.brl(din)}</strong></div>` : ""}
            ${pix ? `<div class="row2"><span>Em Pix</span><strong>${F.brl(pix)}</strong></div>` : ""}
            ${troco ? `<div class="row2"><span>Troco a devolver</span><strong>${F.brl(troco)}</strong></div>` : ""}
            ${a ? `<div class="row2"><span>Saldo do atendimento após este pagamento</span><strong>${F.brl(restante)}</strong></div>` : ""}`;
        };
        v("pac").addEventListener("change", fillAg);
        v("ag").addEventListener("change", onAg);
        $$("[name=metodo]", d).forEach((r) => r.addEventListener("change", () => { pixManual = false; calc(); }));
        ["valor", "pDin", "recebido"].forEach((n) => v(n).addEventListener("input", calc));
        v("pPix").addEventListener("input", () => { pixManual = true; calc(); });
        fillAg();
        if (preset.pacienteId) setTimeout(() => (preset.agendamentoId ? d.querySelector("[name=metodo]") : v("ag")).focus(), 0);
      },
      acoes: [{ label: "Cancelar", classe: "ghost" }, { label: "Registrar pagamento", submit: true, onClick: (d) => {
        const v = (n) => d.querySelector(`[name=${n}]`);
        const errBox = $(".form-error", d);
        errBox.textContent = "";
        let ok = true;
        const req = (input, cond, msg) => { setErr(input, cond ? "" : msg); if (!cond) ok = false; };
        const m = d.querySelector("[name=metodo]:checked").value;
        const total = Math.round(F.num(v("valor").value) * 100) / 100;
        req(v("pac"), !!v("pac").value, "Escolha a paciente.");
        req(v("desc"), v("desc").value.trim().length > 1, "Descreva o pagamento.");
        req(v("valor"), total > 0, "Informe um valor maior que zero.");
        req(v("data"), !!v("data").value && v("data").value <= F.today(), "Data inválida (não pode ser futura).");
        const a = DB.ag(v("ag").value);
        if (a && total > DB.saldoAg(a) + 0.001) req(v("valor"), false, `Maior que o saldo do atendimento (${F.brl(DB.saldoAg(a))}).`);
        let din = 0, pix = 0;
        if (m === "dinheiro") din = total;
        if (m === "pix") pix = total;
        if (m === "misto") {
          din = Math.round(F.num(v("pDin").value) * 100) / 100;
          pix = Math.round(F.num(v("pPix").value) * 100) / 100;
          req(v("pDin"), din > 0, "Informe a parte em dinheiro.");
          req(v("pPix"), pix > 0, "Informe a parte em Pix.");
          if (din > 0 && pix > 0 && Math.abs(din + pix - total) > 0.009) { ok = false; errBox.textContent = `Dinheiro (${F.brl(din)}) + Pix (${F.brl(pix)}) = ${F.brl(din + pix)}, diferente do total ${F.brl(total)}.`; }
        }
        const rec = F.num(v("recebido").value);
        if (m !== "pix" && v("recebido").value.trim() && rec < din) req(v("recebido"), false, `Menor que a parte em dinheiro (${F.brl(din)}).`);
        if (!ok) return false;
        const pg = {
          id: DB.uid("pg"), pacienteId: v("pac").value, agendamentoId: a ? a.id : null, descricao: v("desc").value.trim(), data: v("data").value, valor: total, metodo: m,
          partes: m === "misto" ? { dinheiro: din, pix } : { [m]: total }, recebidoDinheiro: m !== "pix" && v("recebido").value.trim() ? rec : null, troco: m !== "pix" && rec > din ? rec - din : 0,
          pixId: m !== "dinheiro" ? v("pixId").value.trim() : "", obs: v("obs").value.trim(), status: "ativo", criadoEm: new Date().toISOString(), usuario: EQ.session().nome,
        };
        db().pagamentos.push(pg);
        DB.save();
        EQ.toast(`Pagamento de ${F.brl(total)} registrado (${{ dinheiro: "dinheiro", pix: "Pix", misto: "misto" }[m]})`);
        if (v("recibo").checked) recibo(pg);
        rerender();
      } }],
    });
  }

  function recibo(pg) {
    const p = DB.paciente(pg.pacienteId);
    const w = window.open("", "_blank", "width=520,height=720");
    if (!w) return EQ.toast("Permita pop-ups para abrir o recibo");
    const linhas = [["Paciente", p.nome], ["Referente a", pg.descricao], ["Data", F.dataBR(pg.data)], ["Forma", F.metodo[pg.metodo]]];
    if (pg.metodo === "misto") linhas.push(["Em dinheiro", F.brl(pg.partes.dinheiro)], ["Em Pix", F.brl(pg.partes.pix)]);
    if (pg.troco) linhas.push(["Troco", F.brl(pg.troco)]);
    if (pg.pixId) linhas.push(["Identificação Pix", pg.pixId]);
    w.document.write(`<!DOCTYPE html><html lang="pt-BR"><head><meta charset="utf-8"><title>Recibo ${esc(pg.id)}</title>
      <style>body{font:14px/1.5 Inter,system-ui,sans-serif;color:#2B2A28;padding:32px;max-width:440px;margin:auto}h1{font:500 26px Georgia,serif;margin:0}table{width:100%;border-collapse:collapse;margin:20px 0}td{padding:8px 0;border-bottom:1px solid #ECE5DC}td+td{text-align:right;font-weight:600}.total{font-size:22px;font-weight:700;text-align:right;margin:8px 0 24px}.muted{color:#6b655e;font-size:12px}.sig{margin-top:56px;border-top:1px solid #2B2A28;padding-top:6px;text-align:center}button{margin-top:24px;padding:10px 18px;border:0;border-radius:999px;background:#5E7D65;color:#fff;font-weight:600;cursor:pointer}@media print{button{display:none}}</style></head>
      <body><h1>equilibra.</h1><p class="muted">${esc(CLIN().nome)}${CLIN().cidade ? " · " + esc(CLIN().cidade) : ""}</p><h2 style="font-size:16px;margin-top:24px">Recibo de pagamento</h2>
      <p class="muted">Nº ${esc(pg.id.toUpperCase())} · emitido em ${new Date().toLocaleString("pt-BR")}</p>
      <table>${linhas.map(([k, v]) => `<tr><td>${esc(k)}</td><td>${esc(v)}</td></tr>`).join("")}</table>
      <p class="total">${F.brl(pg.valor)}</p>
      <p>Recebi de <strong>${esc(p.nome)}</strong> a importância acima referente a ${esc(pg.descricao.toLowerCase())}.</p>
      <p class="sig">${esc(pg.usuario)}<br><span class="muted">${esc(CLIN().nome)}</span></p>
      <p class="muted">Documento de demonstração gerado pelo protótipo Equilibra. Sem valor fiscal.</p>
      <button onclick="print()">Imprimir</button></body></html>`);
    w.document.close();
  }

  function estornar(pg) {
    UI.modal({
      titulo: "Estornar pagamento",
      largura: 480,
      corpo: `<p>${F.brl(pg.valor)} · ${esc(DB.paciente(pg.pacienteId).nome)} · ${F.dataBR(pg.data)}</p>
        <p class="muted">O lançamento continua no histórico, marcado como estornado. O atendimento volta a ficar em aberto.</p>
        ${field("Motivo do estorno *", `<input class="input" name="motivo" placeholder="Ex.: valor lançado em duplicidade">`)}`,
      acoes: [{ label: "Voltar", classe: "ghost" }, { label: "Estornar", classe: "danger", submit: true, onClick: (d) => {
        const m = d.querySelector("[name=motivo]");
        if (m.value.trim().length < 4) { setErr(m, "Descreva o motivo (mín. 4 caracteres)."); return false; }
        Object.assign(pg, { status: "estornado", motivoEstorno: m.value.trim(), estornadoEm: new Date().toISOString(), estornadoPor: EQ.session().nome });
        DB.save();
        EQ.toast("Pagamento estornado");
        rerender();
      } }],
    });
  }

  function fecharCaixa() {
    const hoje = F.today();
    const pgs = pagamentosAtivos().filter((p) => p.data === hoje);
    const din = pgs.reduce((s, p) => s + partes(p).dinheiro, 0), pix = pgs.reduce((s, p) => s + partes(p).pix, 0);
    const ult = (db().fechamentos || []).filter((f) => f.data === hoje).pop();
    UI.modal({
      titulo: "Fechar caixa de hoje",
      largura: 480,
      corpo: `<div class="summary-box"><div class="row2"><span>Lançamentos de hoje</span><strong>${pgs.length}</strong></div>
        <div class="row2"><span>Esperado em dinheiro</span><strong>${F.brl(din)}</strong></div><div class="row2"><span>Recebido em Pix</span><strong>${F.brl(pix)}</strong></div></div>
        ${ult ? `<p class="muted">Último fechamento hoje às ${ult.hora}: contado ${F.brl(ult.contado)} (diferença ${F.brl(ult.diferenca)}).</p>` : ""}
        ${field("Dinheiro contado na gaveta *", `<input class="input" name="contado" inputmode="decimal" placeholder="0,00">`, "Some notas e moedas, sem o fundo de troco.")}
        <div class="summary-box" data-dif aria-live="polite"><div class="row2"><span>Diferença</span><strong>—</strong></div></div>
        ${field("Observação", `<input class="input" name="obs" placeholder="Opcional">`)}`,
      onOpen: (d) => d.querySelector("[name=contado]").addEventListener("input", (e) => {
        const dif = F.num(e.target.value) - din;
        d.querySelector("[data-dif]").innerHTML = `<div class="row2"><span>Diferença</span><strong style="color:${Math.abs(dif) < 0.01 ? "var(--sage-d)" : "var(--danger)"}">${Math.abs(dif) < 0.01 ? "Caixa confere" : (dif > 0 ? "Sobra de " : "Falta de ") + F.brl(Math.abs(dif))}</strong></div>`;
      }),
      acoes: [{ label: "Cancelar", classe: "ghost" }, { label: "Registrar fechamento", submit: true, onClick: (d) => {
        const c = d.querySelector("[name=contado]");
        if (!c.value.trim()) { setErr(c, "Informe o valor contado."); return false; }
        const contado = F.num(c.value);
        (db().fechamentos = db().fechamentos || []).push({ id: DB.uid("fc"), data: hoje, hora: new Date().toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit" }), esperado: din, pix, contado, diferenca: contado - din, obs: d.querySelector("[name=obs]").value.trim(), usuario: EQ.session().nome });
        DB.save();
        EQ.toast(Math.abs(contado - din) < 0.01 ? "Caixa fechado: confere" : `Caixa fechado com diferença de ${F.brl(contado - din)}`);
        rerender();
      } }],
    });
  }

  /* ---------- delegação de cliques comuns ---------- */
  document.addEventListener("click", (e) => {
    const t = e.target.closest("[data-act]");
    if (!t) return;
    const { act, id, pac, data, hora } = t.dataset;
    if (act === "novo-pag") pagForm({ pacienteId: pac, agendamentoId: id });
    if (act === "novo-ag") agForm(null, { pacienteId: pac, data, hora });
    if (act === "ver-ag") agDetalhe(DB.ag(id));
    if (act === "nova-pac") pacienteForm(null, (p) => (location.href = "pro-paciente.html?id=" + p.id));
    if (act === "recibo") recibo(db().pagamentos.find((p) => p.id === id));
    if (act === "estornar") estornar(db().pagamentos.find((p) => p.id === id));
    if (act === "caixa") fecharCaixa();
    if (act === "concluir") { const a = DB.ag(id); a.status = "concluido"; DB.save(); rerender(); if (DB.saldoAg(a) > 0) pagForm({ pacienteId: a.pacienteId, agendamentoId: a.id }); }
    if (act === "reset") UI.confirmar("Restaurar dados de exemplo?", "Agendamentos, pacientes e pagamentos criados neste navegador serão apagados.", "Restaurar", "danger").then((ok) => { if (ok) { DB.reset(); EQ.toast("Dados de exemplo restaurados"); rerender(); } });
  });

  /* =================================================================
     TELAS
     ================================================================= */
  const head = (titulo, sub, acoes = "") => `<header class="page-head"><div><h1>${titulo}</h1>${sub ? `<p>${sub}</p>` : ""}</div><div class="toolbar">${acoes}</div></header>`;
  const kpis = (arr) => `<section class="kpis" aria-label="Indicadores">${arr.map(([l, v, s, cls]) => `<div class="kpi ${cls || ""}"><span>${l}</span><strong>${v}</strong><small>${s || ""}</small></div>`).join("")}</section>`;

  const PAGES = {
    "pro-painel"() {
      const hoje = F.today(), mes = hoje.slice(0, 7);
      const ags = db().agendamentos.filter((a) => a.data === hoje && a.status !== "cancelado").sort((a, b) => a.hora.localeCompare(b.hora));
      const concl = ags.filter((a) => a.status === "concluido").length;
      const pgHoje = pagamentosAtivos().filter((p) => p.data === hoje);
      const sum = (l, k) => l.reduce((s, p) => s + (k ? partes(p)[k] : p.valor), 0);
      const pgMes = pagamentosAtivos().filter((p) => p.data.startsWith(mes));
      const abertos = DB.aReceber();
      const h = new Date().getHours();
      const saud = h < 12 ? "Bom dia" : h < 18 ? "Boa tarde" : "Boa noite";
      const semRetorno = db().pacientes.map((p) => ({ p, u: ultimoAt(p.id), n: proximoAt(p.id) })).filter((x) => x.u && !x.n && diasDesde(x.u) >= 45);
      view().innerHTML = head(`${saud}, ${esc(EQ.session().nome.split(" ")[0])}.`, `${cap(F.dataLonga(hoje))} · ${esc(CLIN().nome)}`,
        `<button class="btn ghost" data-act="novo-ag" data-data="${hoje}">${ic("agenda")}Novo agendamento</button><button class="btn" data-act="novo-pag">${ic("financeiro")}Registrar pagamento</button>`)
        + kpis([
          ["Atendimentos hoje", `${concl}/${ags.length}`, `${ags.length - concl} ainda previstos`],
          ["Recebido hoje", F.brl(sum(pgHoje)), `Dinheiro ${F.brl(sum(pgHoje, "dinheiro"))} · Pix ${F.brl(sum(pgHoje, "pix"))}`],
          ["Recebido no mês", F.brl(sum(pgMes)), `${pgMes.length} pagamentos`],
          ["A receber", F.brl(abertos.reduce((s, a) => s + DB.saldoAg(a), 0)), `${abertos.length} atendimento(s) concluído(s)`, abertos.length ? "alert" : ""],
        ])
        + `<div class="cols-2"><section class="card"><div class="card-head"><h2>Agenda de hoje</h2><a href="pro-agenda.html">Ver semana</a></div>
          ${ags.length ? ags.map((a) => {
            const p = DB.paciente(a.pacienteId), pr = DB.proc(a.procId), saldo = DB.saldoAg(a);
            const act = ["agendado", "confirmado"].includes(a.status) ? `<button class="btn ghost sm" data-act="concluir" data-id="${a.id}">Concluir</button>`
              : a.status === "concluido" && saldo > 0 ? `<button class="btn sm" data-act="novo-pag" data-id="${a.id}" data-pac="${p.id}">Receber ${F.brl(saldo)}</button>` : pagamentoBadge(a);
            return `<div class="list-row"><span class="time">${a.hora}</span><span class="avatar">${F.iniciais(p.nome)}</span><div class="grow"><a href="pro-paciente.html?id=${p.id}"><strong>${esc(p.nome)}</strong></a><p><span class="dot" style="background:${pr.cor}"></span> ${esc(pr.nome)} · ${a.duracao} min</p></div>${statusBadge(a.status)}${act}<button class="btn ghost sm" data-act="ver-ag" data-id="${a.id}" aria-label="Detalhes do atendimento das ${a.hora}">Detalhes</button></div>`;
          }).join("") : `<div class="empty">Nenhum atendimento hoje. <button class="btn ghost sm" data-act="novo-ag" data-data="${hoje}">Agendar</button></div>`}</section>
          <div class="stack" style="display:grid;gap:20px">
          <section class="card"><div class="card-head"><h2>Caixa de hoje</h2><button class="btn ghost sm" data-act="caixa">${ic("caixa")}Fechar caixa</button></div>
            <div class="summary-box"><div class="row2"><span>Dinheiro em espécie</span><strong>${F.brl(sum(pgHoje, "dinheiro"))}</strong></div><div class="row2"><span>Pix</span><strong>${F.brl(sum(pgHoje, "pix"))}</strong></div><div class="row2"><span>Total (${pgHoje.length} lançamentos)</span><strong>${F.brl(sum(pgHoje))}</strong></div></div>
            <p style="margin-top:12px"><a href="pro-financeiro.html">Abrir financeiro</a></p></section>
          <section class="card"><span class="ai-badge">Sugestões da IA</span><h2 style="margin-top:6px">Pacientes sem retorno</h2>
            ${semRetorno.length ? semRetorno.map(({ p, u }) => `<div class="list-row"><span class="avatar">${F.iniciais(p.nome)}</span><div class="grow"><a href="pro-paciente.html?id=${p.id}"><strong>${esc(p.nome)}</strong></a><p>Último atendimento há ${diasDesde(u)} dias</p></div><a class="btn ghost sm" href="pro-whatsapp.html">Convidar</a></div>`).join("") : '<p class="muted">Todas as pacientes ativas têm retorno marcado.</p>'}
            <p class="disclaimer" style="margin-top:12px">Sugestão para avaliação profissional — não é diagnóstico</p></section></div></div>`;
    },

    "pro-agenda"() {
      const base = qs.get("semana") || F.today();
      const d0 = new Date(base + "T12:00");
      const seg = F.addDays(d0, -((d0.getDay() + 6) % 7));
      const dias = [0, 1, 2, 3, 4, 5].map((i) => F.iso(F.addDays(seg, i)));
      const filtro = qs.get("proc") || "";
      const nav = (n) => `pro-agenda.html?semana=${F.iso(F.addDays(seg, n * 7))}${filtro ? "&proc=" + filtro : ""}`;
      const fmt = (s) => new Date(s + "T12:00").toLocaleDateString("pt-BR", { day: "numeric", month: "short" });
      const ags = db().agendamentos.filter((a) => dias.includes(a.data) && (!filtro || a.procId === filtro));
      const total = ags.filter((a) => a.status !== "cancelado").length;
      view().innerHTML = head("Agenda", `Semana de ${fmt(dias[0])} a ${fmt(dias[5])} · ${total} atendimento(s)`,
        `<a class="btn ghost sm" href="${nav(-1)}" aria-label="Semana anterior">‹ Anterior</a><a class="btn ghost sm" href="pro-agenda.html">Hoje</a><a class="btn ghost sm" href="${nav(1)}" aria-label="Próxima semana">Próxima ›</a><button class="btn" data-act="novo-ag">${ic("mais")}Novo agendamento</button>`)
        + `<div class="filters"><label>Procedimento<select class="input" id="f-proc"><option value="">Todos</option>${db().procedimentos.map((p) => `<option value="${p.id}"${p.id === filtro ? " selected" : ""}>${esc(p.nome)}</option>`).join("")}</select></label></div>
        <div class="week">${dias.map((d) => {
          const l = ags.filter((a) => a.data === d).sort((a, b) => a.hora.localeCompare(b.hora));
          const wd = new Date(d + "T12:00").toLocaleDateString("pt-BR", { weekday: "long" });
          return `<section class="day${d === F.today() ? " today" : ""}" aria-label="${wd}, ${F.dataBR(d)}"><div class="day-head"><strong>${wd.replace("-feira", "")}</strong><small>${F.dataBR(d).slice(0, 5)} · ${l.filter((a) => a.status !== "cancelado").length}</small></div>
            <div class="day-body">${l.map((a) => {
              const p = DB.paciente(a.pacienteId), pr = DB.proc(a.procId);
              return `<button type="button" class="appt ${a.status}" data-act="ver-ag" data-id="${a.id}"><b>${a.hora} · ${a.duracao} min</b><span class="who"><span class="dot" style="background:${pr.cor}"></span>${esc(p.nome)}</span><span class="st">${esc(pr.nome)} · ${F.status[a.status]}</span></button>`;
            }).join("")}${d >= F.today() ? `<button type="button" class="add-slot" data-act="novo-ag" data-data="${d}">+ Agendar</button>` : (l.length ? "" : '<p class="muted" style="font-size:12px;padding:6px">Sem atendimentos</p>')}</div></section>`;
        }).join("")}</div>
        <div class="legend" aria-label="Legenda de procedimentos">${db().procedimentos.map((p) => `<span><i class="dot" style="background:${p.cor}"></i>${esc(p.nome)}</span>`).join("")}</div>`;
      $("#f-proc").addEventListener("change", (e) => { const u = new URL(location.href); e.target.value ? u.searchParams.set("proc", e.target.value) : u.searchParams.delete("proc"); location.href = u; });
    },

    "pro-pacientes"() {
      const q = (qs.get("q") || "").toLowerCase(), f = qs.get("f") || "todas";
      let lista = db().pacientes.map((p) => ({ p, u: ultimoAt(p.id), n: proximoAt(p.id), s: saldoPac(p.id) }));
      if (q) lista = lista.filter((x) => (x.p.nome + x.p.telefone + x.p.email).toLowerCase().includes(q));
      if (f === "saldo") lista = lista.filter((x) => x.s > 0);
      if (f === "retorno") lista = lista.filter((x) => x.u && !x.n && diasDesde(x.u) >= 45);
      lista.sort((a, b) => a.p.nome.localeCompare(b.p.nome));
      const seg = [["todas", "Todas"], ["saldo", "Com saldo em aberto"], ["retorno", "Sem retorno há 45+ dias"]];
      view().innerHTML = head("Pacientes", `${db().pacientes.length} cadastradas`, `<button class="btn" data-act="nova-pac">${ic("mais")}Nova paciente</button>`)
        + `<div class="filters"><label>Buscar<input class="input" id="busca" type="search" placeholder="Nome, telefone ou e-mail" value="${esc(qs.get("q") || "")}"></label>
          <div class="seg" role="group" aria-label="Filtro">${seg.map(([k, l]) => `<button type="button" data-f="${k}" aria-pressed="${k === f}">${l}</button>`).join("")}</div></div>
        <div class="table-wrap"><table class="data"><thead><tr><th>Paciente</th><th>Telefone</th><th>Último atendimento</th><th>Próximo</th><th class="num">Saldo em aberto</th><th class="acts"><span class="visually-hidden">Ações</span></th></tr></thead><tbody>
        ${lista.length ? lista.map(({ p, u, n, s }) => `<tr><td><a href="pro-paciente.html?id=${p.id}" style="display:flex;gap:10px;align-items:center;color:inherit;text-decoration:none"><span class="avatar">${F.iniciais(p.nome)}</span><span><strong>${esc(p.nome)}</strong><br><small class="muted">${esc(p.email || "sem e-mail")}</small></span></a></td>
          <td>${esc(p.telefone)}</td><td>${u ? `${F.dataBR(u)} <small class="muted">· ${haDias(u)}</small>` : '<span class="muted">—</span>'}</td><td>${n ? F.dataBR(n.slice(0, 10)) + " " + n.slice(11) : '<span class="muted">Sem retorno</span>'}</td>
          <td class="num">${s ? `<span class="badge bad">${F.brl(s)}</span>` : '<span class="muted">—</span>'}</td>
          <td class="acts"><button class="btn ghost sm" data-act="novo-ag" data-pac="${p.id}">Agendar</button><a class="btn ghost sm" href="pro-paciente.html?id=${p.id}">Ficha</a></td></tr>`).join("")
          : `<tr><td colspan="6" class="empty">Nenhuma paciente encontrada${q ? ` para “${esc(q)}”` : ""}. <button class="btn ghost sm" data-act="nova-pac">Cadastrar nova</button></td></tr>`}
        </tbody></table></div>`;
      const go = (k, v) => { const u = new URL(location.href); v ? u.searchParams.set(k, v) : u.searchParams.delete(k); history.replaceState(null, "", u); qs.set(k, v); if (!v) qs.delete(k); PAGES["pro-pacientes"](); };
      let t; $("#busca").addEventListener("input", (e) => { clearTimeout(t); t = setTimeout(() => { go("q", e.target.value.trim()); const b = $("#busca"); b.focus(); b.setSelectionRange(b.value.length, b.value.length); }, 250); });
      $$("[data-f]").forEach((b) => b.addEventListener("click", () => go("f", b.dataset.f === "todas" ? "" : b.dataset.f)));
    },

    "pro-paciente"() {
      const p = DB.paciente(qs.get("id") || "pa1");
      if (!p) { view().innerHTML = head("Paciente não encontrada", "O link pode estar desatualizado.", '<a class="btn" href="pro-pacientes.html">Ver pacientes</a>'); return; }
      const ags = db().agendamentos.filter((a) => a.pacienteId === p.id).sort((a, b) => (b.data + b.hora).localeCompare(a.data + a.hora));
      const pgs = db().pagamentos.filter((x) => x.pacienteId === p.id).sort((a, b) => b.data.localeCompare(a.data));
      const concl = ags.filter((a) => a.status === "concluido");
      const pago = pgs.filter((x) => x.status === "ativo").reduce((s, x) => s + x.valor, 0);
      const saldo = saldoPac(p.id), prox = proximoAt(p.id);
      const idade = p.nascimento ? Math.floor((new Date() - new Date(p.nascimento)) / 31557600000) : null;
      const isLivia = p.id === "pa1";
      const topBack = $("main > p:first-child"); if (topBack) topBack.hidden = true;
      view().innerHTML = `<p style="margin-top:16px"><a class="back-link" href="pro-pacientes.html">← Pacientes</a></p>`
        + `<header class="page-head"><div style="display:flex;gap:16px;align-items:center"><span class="avatar lg">${F.iniciais(p.nome)}</span><div><h1>${esc(p.nome)}</h1><p>${idade ? idade + " anos · " : ""}${esc(p.telefone)}${p.email ? " · " + esc(p.email) : ""}</p></div></div>
          <div class="toolbar"><button class="btn ghost" id="editar">Editar dados</button><button class="btn ghost" data-act="novo-ag" data-pac="${p.id}">${ic("agenda")}Agendar</button><button class="btn" data-act="novo-pag" data-pac="${p.id}">${ic("financeiro")}Registrar pagamento</button></div></header>`
        + kpis([["Atendimentos concluídos", concl.length, `${ags.filter((a) => a.status === "faltou").length} falta(s)`], ["Total pago", F.brl(pago), `${pgs.filter((x) => x.status === "ativo").length} pagamento(s)`], ["Saldo em aberto", F.brl(saldo), saldo ? "Há atendimentos a receber" : "Em dia", saldo ? "alert" : ""], ["Próximo atendimento", prox ? F.dataBR(prox.slice(0, 10)) : "—", prox ? prox.slice(11) : "Sem retorno marcado"]])
        + `<div class="cols-2"><div style="display:grid;gap:20px;min-width:0">
          <section class="card"><div class="card-head"><h2>Atendimentos</h2></div><div class="table-wrap"><table class="data"><thead><tr><th>Data</th><th>Procedimento</th><th>Status</th><th class="num">Valor</th><th>Pagamento</th><th class="acts"></th></tr></thead><tbody>
            ${ags.length ? ags.map((a) => `<tr><td>${F.dataBR(a.data)} <small class="muted">${a.hora}</small></td><td>${esc(DB.proc(a.procId).nome)}</td><td>${statusBadge(a.status)}</td><td class="num">${F.brl(a.valor)}</td><td>${pagamentoBadge(a)}</td>
              <td class="acts">${a.status === "concluido" && DB.saldoAg(a) > 0 ? `<button class="btn sm" data-act="novo-pag" data-id="${a.id}" data-pac="${p.id}">Receber</button>` : `<button class="btn ghost sm" data-act="ver-ag" data-id="${a.id}">Detalhes</button>`}</td></tr>`).join("") : '<tr><td colspan="6" class="empty">Nenhum atendimento ainda.</td></tr>'}
          </tbody></table></div></section>
          <section class="card"><div class="card-head"><h2>Pagamentos</h2></div><div class="table-wrap"><table class="data"><thead><tr><th>Data</th><th>Descrição</th><th>Forma</th><th class="num">Valor</th><th class="acts"></th></tr></thead><tbody>
            ${pgs.length ? pgs.map((x) => `<tr class="${x.status === "estornado" ? "void" : ""}"><td>${F.dataBR(x.data)}</td><td>${esc(x.descricao)}${x.status === "estornado" ? ` <span class="badge bad">Estornado</span>` : ""}</td><td>${metodoBadge(x.metodo)}</td><td class="num">${F.brl(x.valor)}</td><td class="acts"><button class="btn ghost sm" data-act="recibo" data-id="${x.id}">Recibo</button></td></tr>`).join("") : '<tr><td colspan="5" class="empty">Nenhum pagamento registrado.</td></tr>'}
          </tbody></table></div></section></div>
          <div style="display:grid;gap:20px">
          <section class="card"><span class="ai-badge">Resumo da anamnese · IA</span>
            ${isLivia ? `<p style="margin-top:8px">Queixa principal: oleosidade na testa e textura irregular. Sono curto (~6 h), café da manhã pulado, estresse alto nesta semana; percebe variação da pele ao longo do ciclo.</p><p class="disclaimer" style="margin-top:10px">Sugestão para avaliação profissional — não é diagnóstico</p><p style="margin-top:12px"><a class="btn ghost sm" href="pro-plano-ia.html">Revisar plano sugerido</a></p>`
              : `<p style="margin-top:8px" class="muted">Anamnese ainda não respondida.</p><p style="margin-top:12px"><button class="btn ghost sm" id="convite">Enviar link da anamnese</button></p>`}</section>
          <section class="card"><h2>Observações internas</h2><label class="field"><span class="visually-hidden">Observações</span><textarea class="input" id="obs" rows="4">${esc(p.obs)}</textarea></label><button class="btn ghost sm" id="salvar-obs" style="margin-top:8px">Salvar observação</button></section></div></div>`;
      $("#editar").addEventListener("click", () => pacienteForm(p));
      $("#salvar-obs").addEventListener("click", () => { p.obs = $("#obs").value.trim(); DB.save(); EQ.toast("Observação salva"); });
      const cv = $("#convite"); if (cv) cv.addEventListener("click", () => EQ.toast(`Demonstração: link da anamnese enviado para ${p.telefone}`));
    },

    "pro-financeiro"() {
      const per = qs.get("p") || "mes", met = qs.get("m") || "", q = (qs.get("q") || "").toLowerCase();
      const hoje = F.today(), mes = hoje.slice(0, 7);
      const dAnt = new Date(); dAnt.setDate(1); dAnt.setMonth(dAnt.getMonth() - 1);
      const mesAnt = F.iso(dAnt).slice(0, 7);
      const inPer = (d) => per === "hoje" ? d === hoje : per === "7d" ? diasDesde(d) <= 6 && d <= hoje : per === "mes" ? d.startsWith(mes) : per === "ant" ? d.startsWith(mesAnt) : true;
      let lista = db().pagamentos.filter((x) => inPer(x.data) && (!met || x.metodo === met) && (!q || DB.paciente(x.pacienteId).nome.toLowerCase().includes(q) || x.descricao.toLowerCase().includes(q)))
        .sort((a, b) => (b.data + b.criadoEm).localeCompare(a.data + a.criadoEm));
      const at = lista.filter((x) => x.status === "ativo");
      const tot = at.reduce((s, x) => s + x.valor, 0), din = at.reduce((s, x) => s + partes(x).dinheiro, 0), pix = at.reduce((s, x) => s + partes(x).pix, 0);
      const abertos = DB.aReceber().sort((a, b) => a.data.localeCompare(b.data));
      const fech = (db().fechamentos || []).slice(-5).reverse();
      const perL = [["hoje", "Hoje"], ["7d", "7 dias"], ["mes", "Este mês"], ["ant", "Mês anterior"], ["tudo", "Tudo"]];
      view().innerHTML = head("Financeiro", "Pagamentos recebidos fora da plataforma: dinheiro, Pix ou misto.",
        `<button class="btn ghost" id="csv">${ic("baixar")}Exportar CSV</button><button class="btn ghost" data-act="caixa">${ic("caixa")}Fechar caixa</button><button class="btn" data-act="novo-pag">${ic("mais")}Registrar pagamento</button>`)
        + `<div class="filters"><div class="seg" role="group" aria-label="Período">${perL.map(([k, l]) => `<button type="button" data-p="${k}" aria-pressed="${k === per}">${l}</button>`).join("")}</div>
          <label>Forma<select class="input" id="f-met"><option value="">Todas</option><option value="dinheiro"${met === "dinheiro" ? " selected" : ""}>Dinheiro</option><option value="pix"${met === "pix" ? " selected" : ""}>Pix</option><option value="misto"${met === "misto" ? " selected" : ""}>Misto</option></select></label>
          <label>Buscar<input class="input" id="f-q" type="search" placeholder="Paciente ou descrição" value="${esc(qs.get("q") || "")}"></label></div>`
        + kpis([["Recebido no período", F.brl(tot), `${at.length} pagamento(s)`], ["Em dinheiro", F.brl(din), tot ? Math.round((din / tot) * 100) + "% do total" : "—"], ["Em Pix", F.brl(pix), tot ? Math.round((pix / tot) * 100) + "% do total" : "—"],
          ["A receber", F.brl(abertos.reduce((s, a) => s + DB.saldoAg(a), 0)), `${abertos.length} atendimento(s) concluído(s)`, abertos.length ? "alert" : ""]])
        + `<div class="cols-2"><section class="card" style="min-width:0"><div class="card-head"><h2>Lançamentos</h2><small class="muted">${lista.length} no período</small></div>
          <div class="table-wrap"><table class="data"><thead><tr><th>Data</th><th>Paciente</th><th>Descrição</th><th>Forma</th><th class="num">Valor</th><th class="acts"></th></tr></thead><tbody>
          ${lista.length ? lista.map((x) => {
            const p = DB.paciente(x.pacienteId);
            const det = x.metodo === "misto" ? `Dinheiro ${F.brl(x.partes.dinheiro)} + Pix ${F.brl(x.partes.pix)}` : x.troco ? `Recebido ${F.brl(x.recebidoDinheiro)} · troco ${F.brl(x.troco)}` : x.pixId ? esc(x.pixId) : "";
            return `<tr class="${x.status === "estornado" ? "void" : ""}"><td>${F.dataBR(x.data)}</td><td><a href="pro-paciente.html?id=${p.id}">${esc(p.nome)}</a></td><td>${esc(x.descricao)}${det ? `<br><small class="muted">${det}</small>` : ""}${x.status === "estornado" ? `<br><span class="badge bad" title="${esc(x.motivoEstorno)}">Estornado · ${esc(x.motivoEstorno)}</span>` : ""}</td>
              <td>${metodoBadge(x.metodo)}</td><td class="num"><strong>${F.brl(x.valor)}</strong></td><td class="acts"><button class="btn ghost sm" data-act="recibo" data-id="${x.id}" aria-label="Recibo de ${esc(p.nome)}">${ic("recibo")}</button>${x.status === "ativo" ? `<button class="btn ghost danger sm" data-act="estornar" data-id="${x.id}">Estornar</button>` : ""}</td></tr>`;
          }).join("") : `<tr><td colspan="6" class="empty">Nenhum pagamento neste filtro. <button class="btn ghost sm" data-act="novo-pag">Registrar pagamento</button></td></tr>`}
          </tbody></table></div></section>
          <div style="display:grid;gap:20px"><section class="card"><div class="card-head"><h2>A receber</h2><small class="muted">${abertos.length}</small></div>
            ${abertos.length ? abertos.slice(0, 8).map((a) => { const p = DB.paciente(a.pacienteId); return `<div class="list-row"><div class="grow"><a href="pro-paciente.html?id=${p.id}"><strong>${esc(p.nome)}</strong></a><p>${F.dataBR(a.data)} · ${esc(DB.proc(a.procId).nome)}</p></div><button class="btn sm" data-act="novo-pag" data-id="${a.id}" data-pac="${p.id}">Receber ${F.brl(DB.saldoAg(a))}</button></div>`; }).join("") + (abertos.length > 8 ? `<p class="muted" style="margin-top:8px">+ ${abertos.length - 8} outros</p>` : "")
              : '<p class="muted">Nenhum atendimento concluído com saldo em aberto.</p>'}</section>
          <section class="card"><div class="card-head"><h2>Fechamentos de caixa</h2><button class="btn ghost sm" data-act="caixa">Fechar agora</button></div>
            ${fech.length ? fech.map((f) => `<div class="list-row"><div class="grow"><strong>${F.dataBR(f.data)} · ${f.hora}</strong><p>Esperado ${F.brl(f.esperado)} · contado ${F.brl(f.contado)}</p></div><span class="badge ${Math.abs(f.diferenca) < 0.01 ? "ok" : "bad"}">${Math.abs(f.diferenca) < 0.01 ? "Confere" : (f.diferenca > 0 ? "+" : "−") + F.brl(Math.abs(f.diferenca))}</span></div>`).join("")
              : '<p class="muted">Ao fim do dia, conte o dinheiro da gaveta e registre o fechamento para conferir com os lançamentos.</p>'}</section>
          <p class="muted" style="font-size:12px">Dados de demonstração salvos neste navegador. <button class="linkish" data-act="reset" style="border:0;background:none;color:var(--sage-d);text-decoration:underline;cursor:pointer;font:inherit">Restaurar dados de exemplo</button></p></div></div>`;
      const go = (k, v) => { const u = new URL(location.href); v ? u.searchParams.set(k, v) : u.searchParams.delete(k); history.replaceState(null, "", u); v ? qs.set(k, v) : qs.delete(k); PAGES["pro-financeiro"](); };
      $$("[data-p]").forEach((b) => b.addEventListener("click", () => go("p", b.dataset.p)));
      $("#f-met").addEventListener("change", (e) => go("m", e.target.value));
      let t; $("#f-q").addEventListener("input", (e) => { clearTimeout(t); t = setTimeout(() => { go("q", e.target.value.trim()); const b = $("#f-q"); b.focus(); b.setSelectionRange(b.value.length, b.value.length); }, 250); });
      $("#csv").addEventListener("click", () => {
        UI.csv(`equilibra-pagamentos-${per}-${hoje}.csv`, [["Data", "Paciente", "Descrição", "Forma", "Dinheiro", "Pix", "Total", "Troco", "Identificação Pix", "Status", "Motivo estorno", "Registrado por"],
          ...lista.map((x) => [F.dataBR(x.data), DB.paciente(x.pacienteId).nome, x.descricao, F.metodo[x.metodo], partes(x).dinheiro.toFixed(2).replace(".", ","), partes(x).pix.toFixed(2).replace(".", ","), x.valor.toFixed(2).replace(".", ","), (x.troco || 0).toFixed(2).replace(".", ","), x.pixId || "", x.status, x.motivoEstorno || "", x.usuario])]);
        EQ.toast(`${lista.length} lançamento(s) exportado(s)`);
      });
    },

    "pro-relatorios"() {
      const meses = Number(qs.get("n") || 3);
      const hoje = new Date();
      const lista = [];
      for (let i = meses - 1; i >= 0; i--) { const d = new Date(hoje.getFullYear(), hoje.getMonth() - i, 15); lista.push(F.iso(d).slice(0, 7)); }
      const ini = lista[0] + "-01";
      const pgs = pagamentosAtivos().filter((p) => p.data >= ini);
      const ags = db().agendamentos.filter((a) => a.data >= ini && a.data <= F.today());
      const concl = ags.filter((a) => a.status === "concluido"), faltas = ags.filter((a) => a.status === "faltou");
      const rec = pgs.reduce((s, p) => s + p.valor, 0);
      const porMes = lista.map((m) => ({ m, v: pgs.filter((p) => p.data.startsWith(m)).reduce((s, p) => s + p.valor, 0), n: pgs.filter((p) => p.data.startsWith(m)).length }));
      const max = Math.max(...porMes.map((x) => x.v), 1);
      const din = pgs.reduce((s, p) => s + partes(p).dinheiro, 0), pix = pgs.reduce((s, p) => s + partes(p).pix, 0);
      const forma = [["Pix", pix, pgs.filter((p) => p.metodo === "pix").length + " só Pix"], ["Dinheiro", din, pgs.filter((p) => p.metodo === "dinheiro").length + " só dinheiro"]];
      const nMisto = pgs.filter((p) => p.metodo === "misto").length;
      const porProc = db().procedimentos.map((p) => ({ p, n: concl.filter((a) => a.procId === p.id).length, v: pgs.filter((x) => x.agendamentoId && DB.ag(x.agendamentoId)?.procId === p.id).reduce((s, x) => s + x.valor, 0) })).sort((a, b) => b.n - a.n);
      const maxN = Math.max(...porProc.map((x) => x.n), 1);
      const top = db().pacientes.map((p) => ({ p, v: pgs.filter((x) => x.pacienteId === p.id).reduce((s, x) => s + x.valor, 0), n: concl.filter((a) => a.pacienteId === p.id).length })).filter((x) => x.v).sort((a, b) => b.v - a.v).slice(0, 5);
      const hbars = (rows, maxV, fmt) => `<div class="bars">${rows.map(([l, v, extra]) => `<div class="bar-row"><span>${esc(l)}</span><div class="bar-track" tabindex="0" data-tip="<strong>${esc(l)}</strong><br>${fmt(v)}${extra ? "<br>" + esc(extra) : ""}" aria-label="${esc(l)}: ${fmt(v)}"><div class="bar-fill" style="width:${(v / maxV) * 100}%"></div></div><span class="v">${fmt(v)}</span></div>`).join("")}</div>`;
      view().innerHTML = head("Relatórios", `Últimos ${meses} meses · pagamentos ativos e atendimentos até hoje`,
        `<div class="seg" role="group" aria-label="Período">${[3, 6, 12].map((n) => `<button type="button" data-n="${n}" aria-pressed="${n === meses}">${n} meses</button>`).join("")}</div><button class="btn ghost" onclick="print()">Imprimir</button>`)
        + kpis([["Receita", F.brl(rec), `${pgs.length} pagamentos`], ["Atendimentos concluídos", concl.length, `${(concl.length / meses).toFixed(0)} por mês em média`], ["Ticket médio", F.brl(pgs.length ? rec / pgs.length : 0), "por pagamento"], ["Taxa de faltas", ags.length ? ((faltas.length / ags.length) * 100).toFixed(1).replace(".", ",") + "%" : "—", `${faltas.length} falta(s)`, faltas.length / (ags.length || 1) > 0.08 ? "alert" : ""]])
        + `<section class="card" style="margin-bottom:20px"><h2>Receita por mês</h2>
          <div class="vbars" role="img" aria-label="Receita por mês: ${porMes.map((x) => F.mesNome(x.m) + " " + F.brl(x.v)).join(", ")}">${porMes.map((x) => `<div class="vbar" tabindex="0" data-tip="<strong>${cap(F.mesNome(x.m))}</strong><br>${F.brl(x.v)} · ${x.n} pagamentos"><em>${x.v >= max * 0.999 || meses <= 6 ? F.brl(x.v).replace(",00", "") : ""}</em><i style="height:${(x.v / max) * 85}%"></i></div>`).join("")}</div>
          <div class="vlabels">${porMes.map((x) => `<span>${cap(F.mesNome(x.m))}${x.m === F.today().slice(0, 7) ? " · parcial" : ""}</span>`).join("")}</div>
          <details class="table-view"><summary>Ver tabela</summary><div class="table-wrap" style="margin-top:8px"><table class="data"><thead><tr><th>Mês</th><th class="num">Pagamentos</th><th class="num">Receita</th></tr></thead><tbody>${porMes.map((x) => `<tr><td>${cap(F.mesNome(x.m))}</td><td class="num">${x.n}</td><td class="num">${F.brl(x.v)}</td></tr>`).join("")}</tbody></table></div></details></section>
        <div class="cols-even"><section class="card"><h2>Receita por forma de pagamento</h2>${hbars(forma, Math.max(din, pix, 1), F.brl)}
            <p class="muted" style="font-size:13px;margin-top:12px">${nMisto} pagamento(s) misto(s) foram divididos entre dinheiro e Pix.</p></section>
          <section class="card"><h2>Atendimentos por procedimento</h2>${hbars(porProc.map((x) => [x.p.nome, x.n, F.brl(x.v) + " recebidos"]), maxN, (v) => v + " atend.")}</section></div>
        <section class="card" style="margin-top:20px"><h2>Pacientes com maior receita</h2><div class="table-wrap"><table class="data"><thead><tr><th>Paciente</th><th class="num">Atendimentos</th><th class="num">Receita</th></tr></thead><tbody>
          ${top.map((x) => `<tr><td><a href="pro-paciente.html?id=${x.p.id}">${esc(x.p.nome)}</a></td><td class="num">${x.n}</td><td class="num">${F.brl(x.v)}</td></tr>`).join("") || '<tr><td colspan="3" class="empty">Sem dados no período.</td></tr>'}</tbody></table></div></section>`;
      $$("[data-n]").forEach((b) => b.addEventListener("click", () => { const u = new URL(location.href); u.searchParams.set("n", b.dataset.n); location.href = u; }));
    },
  };

  shell();
  if (PAGES[page] && $("#view")) PAGES[page]();
})();
