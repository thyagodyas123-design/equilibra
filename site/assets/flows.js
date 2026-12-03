/* Equilibra — fluxos interativos das telas modelo (tudo local, nada é enviado). Requer assets/app.js. */
(function () {
  const EQ = window.EQ;
  if (!EQ) return;
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => Array.from(r.querySelectorAll(s));
  const page = document.body.dataset.page;
  const firstName = () => ((EQ.session() || {}).nome || "Lívia").split(" ")[0];
  const hhmm = () => new Date().toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit" });
  const el = (tag, attrs = {}, html = "") => {
    const n = document.createElement(tag);
    Object.entries(attrs).forEach(([k, v]) => n.setAttribute(k, v));
    n.innerHTML = html;
    return n;
  };

  const flows = {
    /* ---------- PROFISSIONAL ---------- */
    "pro-plano-ia"() {
      const items = $$("main article.card").filter((a) => $(".actions", a));
      const counter = $(".review .muted");
      const checks = $$('.review input[type="checkbox"]');
      const send = $$(".review button").find((b) => /Aprovar e enviar/.test(b.textContent));
      const help = $("#approve-help");
      const state = items.map(() => null); // null | "ok" | "rm"

      const refresh = () => {
        const done = state.filter(Boolean).length;
        const ok = state.filter((s) => s === "ok").length;
        counter.textContent = `${done} de ${items.length} itens revisados · ${ok} aprovado(s)`;
        const ready = done === items.length && ok > 0 && checks.every((c) => c.checked);
        send.disabled = !ready;
        help.textContent = ready
          ? "Tudo revisado. O plano será enviado à paciente."
          : "Para enviar: decida todos os itens (ao menos um aprovado) e marque a conferência.";
      };

      items.forEach((card, i) => {
        const [approve, edit, remove] = $$(".actions > *", card);
        const badge = $(".ai-badge", card);
        const text = $("h2 + p", card);
        const editBox = $("details[id^=editar]", card);
        const area = $("textarea", editBox);
        approve.disabled = remove.disabled = false;
        approve.setAttribute("aria-label", `Aprovar item ${i + 1}`);
        remove.setAttribute("aria-label", `Remover item ${i + 1}`);
        approve.setAttribute("aria-pressed", "false");
        remove.setAttribute("aria-pressed", "false");

        const set = (s) => {
          state[i] = state[i] === s ? null : s;
          card.style.borderColor = state[i] === "ok" ? "var(--sage)" : "";
          card.style.background = state[i] === "ok" ? "var(--sage-l)" : "";
          card.style.opacity = state[i] === "rm" ? ".55" : "";
          $("h2", card).style.textDecoration = state[i] === "rm" ? "line-through" : "";
          approve.setAttribute("aria-pressed", String(state[i] === "ok"));
          remove.setAttribute("aria-pressed", String(state[i] === "rm"));
          approve.textContent = state[i] === "ok" ? "✓ Aprovado" : "Aprovar";
          remove.textContent = state[i] === "rm" ? "Desfazer remoção" : "Remover";
          badge.textContent = state[i] === "ok" ? "Sugestão da IA · Aprovada" : state[i] === "rm" ? "Sugestão da IA · Removida" : "Sugestão da IA · Pendente";
          EQ.toast(state[i] === "ok" ? `Item ${i + 1} aprovado` : state[i] === "rm" ? `Item ${i + 1} removido` : `Item ${i + 1} voltou para pendente`);
          refresh();
        };
        approve.addEventListener("click", () => set("ok"));
        remove.addEventListener("click", () => set("rm"));

        // Editar: abre a edição inline com Salvar/Cancelar.
        const note = $("p.muted", editBox);
        if (note) note.remove();
        const bar = el("div", { class: "actions" });
        const save = el("button", { type: "button", class: "btn" }, "Salvar");
        const cancel = el("button", { type: "button", class: "btn ghost" }, "Cancelar");
        bar.append(save, cancel);
        editBox.append(bar);
        edit.addEventListener("click", (e) => {
          e.preventDefault();
          editBox.open = true;
          area.value = text.textContent;
          area.focus();
        });
        save.addEventListener("click", () => {
          const v = area.value.trim();
          if (!v) return EQ.toast("O texto do item não pode ficar vazio");
          text.textContent = v;
          editBox.open = false;
          EQ.toast(`Item ${i + 1} editado`);
        });
        cancel.addEventListener("click", () => {
          area.value = text.textContent;
          editBox.open = false;
        });
      });

      checks.forEach((c) => c.addEventListener("change", refresh));
      send.addEventListener("click", () => {
        const ok = state.filter((s) => s === "ok").length;
        sessionStorage.setItem("equilibra.planoEnviado", JSON.stringify({ em: Date.now(), itens: ok }));
        const box = el(
          "div",
          { class: "card", role: "status", style: "background:var(--sage-l);border-color:var(--sage);margin-top:16px" },
          `<strong>✓ Plano enviado para Lívia às ${hhmm()}</strong><p class="muted">${ok} item(ns) aprovado(s). A paciente recebe o plano no app.</p><p style="margin-top:10px"><a class="btn" style="background:var(--sage-d);color:#fff" href="paciente-plano.html">Ver como a paciente vê →</a></p>`
        );
        send.replaceWith(box);
        help.textContent = "";
        EQ.toast("Plano aprovado e enviado à paciente");
      });
      refresh();
    },

    "pro-whatsapp"() {
      $$('input[role="switch"]').forEach((sw) => {
        const key = "equilibra.auto." + sw.getAttribute("aria-label");
        const saved = localStorage.getItem(key);
        if (saved !== null) sw.checked = saved === "1";
        sw.addEventListener("change", () => {
          localStorage.setItem(key, sw.checked ? "1" : "0");
          EQ.toast(`${sw.getAttribute("aria-label")} ${sw.checked ? "ativado" : "desativado"}`);
        });
      });
      const quiet = $("#quiet");
      if (quiet) {
        const saved = localStorage.getItem("equilibra.quiet");
        if (saved) quiet.value = saved;
        quiet.addEventListener("change", () => {
          localStorage.setItem("equilibra.quiet", quiet.value);
          EQ.toast("Horário de envio atualizado");
        });
      }
    },

    /* ---------- PACIENTE ---------- */
    "paciente-onboarding"() {
      const form = $("form");
      const saude = $("#saude");
      const err = el("p", { id: "consent-erro", role: "alert", style: "color:var(--danger);font-size:14px;font-weight:600" });
      form.insertBefore(err, $('button[type="submit"]', form));
      saude.addEventListener("change", () => saude.checked && (err.textContent = ""));
      form.noValidate = true;
      form.addEventListener("submit", (e) => {
        e.preventDefault();
        if (!saude.checked) {
          err.textContent = "Para continuar, autorize o uso dos dados de saúde. Fotos e WhatsApp são opcionais.";
          saude.focus();
          return;
        }
        sessionStorage.setItem("equilibra.consent", JSON.stringify({ saude: true, fotos: $("#fotos").checked, whatsapp: $("#whatsapp").checked, em: Date.now() }));
        location.href = "paciente-anamnese.html";
      });
    },

    "paciente-anamnese"() {
      const chat = $('section[aria-label^="Conversa"]');
      const fieldset = $("fieldset");
      const label = $('label[for="andamento"]');
      const bar = $("#andamento");
      const area = $("#resposta");
      const cont = $$("a.btn").find((a) => /fotos/.test(a.textContent));
      const skip = $$("main > a").find((a) => /Pular/.test(a.textContent));
      label.textContent = "Etapa 5 de 5 · ciclo hormonal";
      cont.hidden = skip.hidden = true;

      const send = el("button", { type: "button", class: "btn ghost" }, "Enviar mensagem");
      area.parentElement.append(send);
      const say = (who, text) => {
        const p = el("p", { class: "answer" }, `<strong>${who}</strong><br>`);
        p.append(document.createTextNode(text));
        chat.append(p);
        p.scrollIntoView({ behavior: "smooth", block: "center" });
      };
      let finished = false;
      const finish = (answer) => {
        if (finished) return;
        finished = true;
        say("Você", answer);
        fieldset.disabled = true;
        bar.value = 100;
        bar.textContent = "100%";
        label.textContent = "Anamnese concluída";
        setTimeout(() => {
          const card = el(
            "div",
            { class: "card stack", role: "status" },
            `<span class="ai-badge">Resumo da IA para a profissional</span><p>${firstName()}, obrigada! Registramos: oleosidade e textura na testa, sono curto (~6h), café da manhã pulado, estresse alto nesta semana e percepção sobre o ciclo: <strong></strong>.</p><p class="disclaimer">Sugestão para avaliação profissional — não é diagnóstico</p>`
          );
          $("strong", card).textContent = answer.toLowerCase();
          chat.append(card);
          cont.hidden = skip.hidden = false;
          cont.textContent = "Continuar para fotos →";
          cont.scrollIntoView({ behavior: "smooth", block: "center" });
          EQ.toast("Anamnese concluída");
        }, 600);
      };
      $$('input[name="ciclo"]', fieldset).forEach((r) =>
        r.addEventListener("change", () => finish(r.parentElement.textContent.trim()))
      );
      send.addEventListener("click", () => {
        const v = area.value.trim();
        if (!v) return EQ.toast("Escreva uma mensagem ou escolha uma resposta");
        area.value = "";
        if (!finished) finish(v);
        else {
          say("Você", v);
          EQ.toast("Mensagem adicionada ao resumo");
        }
      });
    },

    "paciente-analise-pele"() {
      const input = $("#foto");
      const info = $("#foto-info");
      const oval = $(".capture .oval");
      const result = $('section[aria-labelledby="result-title"]');
      const chip = $(".chip.clay", result);
      const meters = $$("meter", result);
      const consent = JSON.parse(sessionStorage.getItem("equilibra.consent") || "null");
      $('label[for="foto"]').innerHTML = '<svg class="ic" viewBox="0 0 24 24" aria-hidden="true" style="width:18px;height:18px;stroke:currentColor;fill:none;stroke-width:1.8"><path d="M4 8h3l2-3h6l2 3h3v11H4z"/><circle cx="12" cy="13" r="3.5"/></svg>Tirar ou enviar foto';
      $('label[for="foto"]').className = "btn";
      input.className = "visually-hidden";
      input.style.cssText = "position:absolute;width:1px;height:1px;opacity:0";
      if (consent && consent.fotos === false) {
        input.disabled = true;
        $('label[for="foto"]').classList.add("ghost");
        info.textContent = "Você não autorizou o uso de fotos no início. Pode continuar sem foto ou ajustar o consentimento na tela de boas-vindas.";
        return;
      }
      input.disabled = false;
      info.textContent = "A foto fica só no seu navegador nesta demonstração. Nada é enviado.";
      input.addEventListener("change", () => {
        const f = input.files && input.files[0];
        if (!f) return;
        if (!f.type.startsWith("image/")) return EQ.toast("Escolha um arquivo de imagem");
        const url = URL.createObjectURL(f);
        oval.style.cssText += `;background:url("${url}") center/cover;border-style:solid`;
        result.style.opacity = ".4";
        chip.textContent = "Analisando…";
        meters.forEach((m) => (m.value = 0));
        EQ.toast("Foto recebida. Analisando…");
        setTimeout(() => {
          meters.forEach((m) => (m.value = Number(m.textContent.match(/\d+/)[0])));
          result.style.opacity = "";
          chip.textContent = "Análise pronta · aguardando avaliação profissional";
          result.scrollIntoView({ behavior: "smooth", block: "start" });
          EQ.toast("Estimativa pronta");
        }, 1500);
      });
    },

    "paciente-plano"() {
      const today = new Date().toISOString().slice(0, 10);
      const key = "equilibra.homecare." + today;
      const saved = JSON.parse(localStorage.getItem(key) || "{}");
      const items = $$(".routine li");
      const status = el("p", { class: "chip", role: "status", style: "justify-self:start" });
      $(".routine").before(status);
      const update = () => {
        const n = items.filter((li) => $("input", li).checked).length;
        status.textContent = `Hoje: ${n} de ${items.length} cuidados feitos`;
      };
      items.forEach((li, i) => {
        const text = li.textContent.trim();
        li.innerHTML = "";
        const lab = el("label", { style: "display:flex;gap:8px;align-items:flex-start;cursor:pointer" });
        const cb = el("input", { type: "checkbox", style: "margin-top:4px" });
        cb.checked = !!saved[i];
        lab.append(cb, document.createTextNode(text));
        li.append(lab);
        cb.addEventListener("change", () => {
          saved[i] = cb.checked;
          localStorage.setItem(key, JSON.stringify(saved));
          update();
          if (items.every((x) => $("input", x).checked)) EQ.toast("Rotina do dia completa! 🌿");
        });
      });
      $$('section[aria-labelledby="habits-title"] .row').forEach((row) => {
        const chip = $(".chip", row);
        chip.style.whiteSpace = "nowrap";
        const goal = parseInt(chip.textContent, 10);
        const unit = chip.textContent.replace(/\d+\s*/, "");
        const k = "equilibra.habito." + $("p", row).textContent;
        let done = Number(localStorage.getItem(k) || 0);
        const btn = el("button", { type: "button", class: "btn ghost", style: "padding:6px 12px;font-size:12px" });
        const render = () => {
          chip.textContent = `${done}/${goal} ${unit}`;
          btn.textContent = done >= goal ? "✓ Meta da semana" : "+ Fiz hoje";
          btn.disabled = done >= goal;
        };
        btn.addEventListener("click", () => {
          done = Math.min(goal, done + 1);
          localStorage.setItem(k, done);
          render();
          EQ.toast(done >= goal ? "Meta da semana alcançada!" : "Hábito registrado");
        });
        row.append(btn);
        render();
      });
      const sent = JSON.parse(sessionStorage.getItem("equilibra.planoEnviado") || "null");
      if (sent) {
        const chip = $$("main .chip").find((c) => /Aprovado/.test(c.textContent));
        if (chip) chip.textContent = `Aprovado pela profissional hoje às ${new Date(sent.em).toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit" })}`;
      }
      update();
    },

    "paciente-evolucao"() {
      // Comparativo: alternar Antes / Depois / Lado a lado.
      const cmp = $(".comparison");
      const figs = $$("figure", cmp);
      const ctrl = el("div", { class: "actions", role: "group", "aria-label": "Modo de comparação" });
      const modes = [["Lado a lado", [1, 1]], ["Antes", [1, 0]], ["Depois", [0, 1]]];
      modes.forEach(([name, vis], i) => {
        const b = el("button", { type: "button", class: "btn " + (i ? "ghost" : ""), "aria-pressed": String(!i) }, name);
        b.addEventListener("click", () => {
          figs.forEach((f, j) => (f.hidden = !vis[j]));
          $$("button", ctrl).forEach((x) => {
            x.classList.toggle("ghost", x !== b);
            x.setAttribute("aria-pressed", String(x === b));
          });
        });
        ctrl.append(b);
      });
      cmp.before(ctrl);

      // Check-in: registra no topo da linha do tempo.
      const section = $('section[aria-labelledby="check-title"]');
      const note = $("#check-nota");
      const btn = el("button", { type: "button", class: "btn" }, "Registrar check-in");
      $("p.meta", section).replaceWith(btn);
      const timeline = $('section[aria-labelledby="timeline-title"]');
      btn.addEventListener("click", () => {
        const feitos = $$('fieldset input:checked', section).map((c) => c.nextElementSibling.textContent);
        const item = el("div", { class: "card", role: "status", style: "border-color:var(--sage)" });
        const h = el("h3", {}, `Check-in de hoje · ${hhmm()}`);
        const p = el("p", { class: "muted" });
        p.textContent = (feitos.length ? feitos.join(" · ") : "Nenhum hábito marcado hoje") + (note.value.trim() ? ` — “${note.value.trim()}”` : "");
        item.append(h, p, el("span", { class: "chip" }, "Registrado"));
        $("h2", timeline).after(item);
        note.value = "";
        EQ.toast("Check-in registrado. Sua profissional vai ver no painel.");
      });
    },
  };

  if (flows[page]) flows[page]();

  // Saudações personalizadas com o primeiro nome da sessão.
  $$("[data-first-name]").forEach((n) => (n.textContent = firstName()));
})();
