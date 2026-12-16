/* JB OS · contagem de turno, resultado do dia, turno fechado, adendo e histórico. */

/* ============================================================
   CONTAGEM
   ============================================================ */
/* O dia anterior ao turno em que o app está, para cruzar com o fechamento de ontem. */
function diaAntesDoTurno(){
  const d = new Date(diaDoTurno() + "T12:00:00Z");
  d.setUTCDate(d.getUTCDate() - 1);
  return d.toISOString().slice(0,10);
}

async function abrirContagem(momento, modo){
  MOMENTO = momento;
  VALORES = {};
  BASE = {};
  ONTEM = {};
  FREEZER = {}; FZ_REF = {}; REPOR_FZ = false;
  MODO = "contar";

  if(!PRODUTOS_OK || !PRODUTOS.length){
    /* Sem a lista de itens a contagem abriria vazia e salvaria zeros. Melhor parar aqui. */
    await recarregarProdutos();
    if(!PRODUTOS_OK || !PRODUTOS.length){
      aviso("homeMsg","Não consegui carregar a lista da geladeira. Confira o sinal e toque em atualizar.","err");
      show("scHome");
      return;
    }
  }

  const existente = CONTAGEM_HOJE[momento];
  /* A Jessica abre a loja, conta o que deixou pronto e, durante o dia, vai repondo.
     Por isso reabrir a abertura cai no modo repor: ela digita só o que está colocando
     agora e o app soma com o que já estava. Corrigir a contagem é o outro botão. */
  if(existente && momento === "abertura") MODO = modo === "contar" ? "contar" : "repor";
  const rascunho = localStorage.getItem(rascunhoKey());
  if(existente){
    const { data, error } = await sb.from("jb_contagem_item").select("produto_id,qtd,freezer").eq("contagem_id", existente.id);
    if(error){
      /* Corrigir sem enxergar o que já foi salvo gravaria zeros por cima dos números reais. */
      aviso("homeMsg","Não consegui abrir a contagem salva agora. Tente de novo quando o sinal voltar.","err");
      show("scHome");
      return;
    }
    (data || []).forEach(i => BASE[i.produto_id] = i.qtd);
    if(EU && EU.papel === "gestor") (data || []).forEach(i => { FZ_REF[i.produto_id] = i.freezer || 0; });
    if(MODO !== "repor") VALORES = { ...BASE };
    /* Se ficou um rascunho não enviado, ele vale mais que o banco. */
    if(rascunho){
      try {
        const r = JSON.parse(rascunho);
        if(r && Object.keys(r).length){ VALORES = r; lerRascunhoFreezer(); }
      } catch(e){}
    }
  } else if(rascunho){
    try { VALORES = JSON.parse(rascunho); lerRascunhoFreezer(); } catch(e){}
  }

  /* A lista desta contagem. No fechamento do gestor, um item tirado da geladeira
     no meio do dia continua aparecendo, senão a conta diria que ele saiu inteiro. */
  LISTA = PRODUTOS.slice();
  if(momento === "fechamento" && CONTAGEM_HOJE.abertura && EU.papel === "gestor"){
    try {
      const { data: ab } = await sb.from("jb_contagem_item").select("produto_id").eq("contagem_id", CONTAGEM_HOJE.abertura.id);
      const faltam = (ab || []).map(i => i.produto_id).filter(id => !PRODUTOS.some(p => p.id === id));
      if(faltam.length){
        const { data: ex } = await sb.from("jb_produto_app").select("id,nome,ordem,foto_url,congela").in("id", faltam);
        (ex || []).forEach(p => LISTA.push({ ...p, nome: p.nome + " (saiu da lista hoje)" }));
      }
    } catch(e){}
  }

  /* A geladeira não começa vazia: o que sobrou ontem continua lá dentro. O app busca
     esse saldo para a Jessica conferir item a item em vez de contar no escuro, e para
     nada virar zero por engano. Só vale quando ontem foi fechado de verdade. */
  if(momento === "abertura" && MODO === "contar"){
    try {
      const { data: on } = await sb.from("jb_saidas")
        .select("produto_id,sobrou,depois,fechado").eq("data", diaAntesDoTurno());
      (on || []).forEach(l => {
        if(l.fechado && l.sobrou !== null && l.sobrou !== undefined)
          ONTEM[l.produto_id] = Math.max(0, l.sobrou - (l.depois || 0));
      });
    } catch(e){}
  }

  /* Contagem nova da Jessica ou do Henrique: o freezer começa do último que foi contado. */
  if(veFreezer() && !existente) await carregarFreezerRef();

  /* Na abertura e no repor, a Jessica vê quanto é o ideal de cada doce para hoje. */
  if(momento === "abertura" && EU && EU.papel === "gestor") await carregarIdeal(diaDoTurno());

  $("countData").textContent = dataLonga(diaDoTurno());
  const recuperado = rascunho && Object.keys(VALORES).length;
  aviso("countMsg",
    MODO === "repor"
      ? (recuperado ? "Recuperei a reposição que você não tinha conseguido enviar."
                    : "Digite só o que você está colocando na geladeira agora. O app soma com o que já estava.")
    : existente ? (recuperado ? "Recuperei a correção que você não tinha conseguido enviar."
                              : "Você está corrigindo uma contagem já salva. O número é o total que fica na geladeira.")
    : Object.keys(ONTEM).length ? "Confira a geladeira contra o que ficou ontem. O que estiver igual você deixa em branco; digite só o que mudou."
    : (Object.keys(VALORES).length ? "Recuperei o que você já tinha digitado." : ""),
    MODO === "repor" ? "ok" : existente ? "warn" : "ok");

  EDIT_LISTA = false;
  await montarLista();
  show("scCount");
}

/* Troca entre repor e corrigir sem sair da tela. Cada modo tem o seu rascunho,
   então o que foi digitado em um não vaza para o outro. */
function trocarModo(m){
  if(MODO === m) return;
  abrirContagem(MOMENTO, m);
}

/* A Jessica arruma a lista sem sair da contagem: mesmo editor da aba Geladeira,
   dentro da tela. Só gestor vê o botão, e o banco só aceita gestor de qualquer jeito. */
let EDIT_LISTA = false;

async function alternarEdicaoLista(){
  EDIT_LISTA = !EDIT_LISTA;
  aviso("countMsg","","");
  await montarLista();
  atualizarNav();
  window.scrollTo(0,0);
}

async function montarLista(){
  const gestor = EU && EU.papel === "gestor";
  const repor = MODO === "repor";
  const bt = $("btnEditarLista");
  bt.classList.toggle("hide", !gestor);
  bt.textContent = EDIT_LISTA ? "Pronto, voltar a contar" : "Faltou item? Editar a lista";
  bt.setAttribute("aria-pressed", String(EDIT_LISTA));
  $("countProg").classList.toggle("hide", EDIT_LISTA);
  $("countBarra").classList.toggle("hide", EDIT_LISTA || repor);
  /* Os dois modos só existem quando a contagem de abertura já foi salva. */
  const temModos = MOMENTO === "abertura" && !!(CONTAGEM_HOJE && CONTAGEM_HOJE.abertura) && !EDIT_LISTA;
  $("countModos").classList.toggle("hide", !temModos);
  $("btnModoRepor").setAttribute("aria-pressed", String(repor));
  $("btnModoContar").setAttribute("aria-pressed", String(!repor));
  document.querySelector("#scCount .foot").classList.toggle("hide", EDIT_LISTA);

  if(EDIT_LISTA){
    await editorDaLista($("countList"), "countMsg", () => montarLista());
    return;
  }

  const box = $("countList");
  box.innerHTML = "";
  if(repor && EU && EU.papel === "gestor"){
    const lb = document.createElement("label"); lb.className = "repor-fz";
    const ck = document.createElement("input"); ck.type = "checkbox"; ck.id = "reporDoFreezer"; ck.checked = REPOR_FZ;
    ck.onchange = () => { REPOR_FZ = ck.checked; };
    lb.append(ck, document.createTextNode(" Saiu do freezer (desconta do freezer)"));
    box.appendChild(lb);
    if(LISTA.some(p => IDEAL[p.id] && IDEAL[p.id].ideal)){
      const bi = document.createElement("button"); bi.type = "button"; bi.className = "gd-preencher"; bi.id = "btnGdPreencher";
      bi.textContent = "Preencher o que falta para o ideal de hoje";
      bi.onclick = () => gdPreencherFalta();
      box.appendChild(bi);
    }
  }
  LISTA.forEach(p => {
    const row = document.createElement("div");
    row.className = "item";
    row.dataset.pid = p.id;

    const im = imgFoto(p.foto_url);
    if(im) row.appendChild(im);

    const nome = document.createElement("div");
    nome.className = "nome";
    nome.textContent = p.nome;
    row.appendChild(nome);

    /* Duas ajudas embaixo do nome, conforme o caso:
       repondo, quanto já tem e no que vai ficar;
       contando a abertura, quanto ficou ontem e o que a diferença significa. */
    const temNaGeladeira = BASE[p.id] || 0;
    const veioDeOntem = ONTEM[p.id];
    let base = null;
    if(repor || veioDeOntem !== undefined){
      base = document.createElement("span");
      base.className = "base";
      nome.appendChild(base);
    }
    /* ideal de hoje para este doce, com barrinha verde, âmbar ou vermelha */
    const chip = MOMENTO === "abertura" ? gdChip(p.id) : null;
    if(chip) nome.appendChild(chip);
    const temAgora = () => repor ? temNaGeladeira + (VALORES[p.id] || 0)
      : VALORES[p.id] !== undefined ? VALORES[p.id]
      : veioDeOntem !== undefined ? veioDeOntem : 0;
    const pintarBase = () => {
      if(chip) chip.pintar(temAgora());
      if(!base) return;
      if(repor){
        const add = VALORES[p.id] || 0;
        base.textContent = add > 0
          ? "tem " + temNaGeladeira + ", fica " + (temNaGeladeira + add)
          : "tem " + temNaGeladeira + " na geladeira";
        return;
      }
      const v = VALORES[p.id];
      const dif = v === undefined ? 0 : v - veioDeOntem;
      base.classList.toggle("falta", dif < 0);
      base.textContent = "ontem ficaram " + veioDeOntem
        + (dif > 0 ? ", entraram " + dif : dif < 0 ? ", faltam " + (-dif) : "");
    };

    if(veFreezer()){
      row.classList.add("dois");
      const locais = document.createElement("div"); locais.className = "locais";
      const parte = (rotulo, sufixo, ler, gravar, refTxt) => {
        const box = document.createElement("div"); box.className = "local";
        const lb = document.createElement("span"); lb.className = "rot"; lb.textContent = rotulo;
        const st = document.createElement("div"); st.className = "step";
        const m = document.createElement("button"); m.type = "button"; m.textContent = "−"; m.setAttribute("aria-label", "Menos um " + p.nome + " " + sufixo);
        const i = document.createElement("input");
        i.type = "tel"; i.inputMode = "numeric"; i.maxLength = 3; i.dataset.local = sufixo;
        i.setAttribute("aria-label", p.nome + " " + sufixo);
        if(ler() !== undefined) i.value = ler();
        else if(refTxt !== undefined) i.placeholder = String(refTxt);
        const ma = document.createElement("button"); ma.type = "button"; ma.textContent = "+"; ma.setAttribute("aria-label", "Mais um " + p.nome + " " + sufixo);
        const mudou = () => { salvarRascunho(); pintarBase(); pintar(); };
        const set = v => { v = Math.max(0, Math.min(999, v)); i.value = v; gravar(v); mudou(); };
        const atual = () => i.value === "" ? (Number(refTxt) || 0) : (parseInt(i.value, 10) || 0);
        m.onclick = () => set(atual() - 1);
        ma.onclick = () => set(atual() + 1);
        i.oninput = () => {
          i.value = i.value.replace(/\D/g, "").slice(0, 3);
          gravar(i.value === "" ? undefined : parseInt(i.value, 10));
          mudou();
        };
        i.onfocus = () => i.select();
        i.onkeydown = e => { if(e.key === "Enter"){ e.preventDefault(); proximoCampo(i); } };
        st.append(m, i, ma);
        box.append(lb, st);
        return box;
      };
      locais.append(
        parte("Expositora", "expositora", () => VALORES[p.id], v => { if(v === undefined) delete VALORES[p.id]; else VALORES[p.id] = v; }, veioDeOntem),
        parte("Freezer", "freezer", () => FREEZER[p.id], v => { if(v === undefined) delete FREEZER[p.id]; else FREEZER[p.id] = v; }, FZ_REF[p.id] !== undefined ? FZ_REF[p.id] : 0)
      );
      row.appendChild(locais);
      box.appendChild(row);
      pintarBase();
      return;
    }

    /* Repondo, a Jessica vê quanto ainda tem no freezer de cada item. */
    if(repor && EU && EU.papel === "gestor" && FZ_REF[p.id] > 0){
      const fz = document.createElement("span"); fz.className = "base fz"; fz.textContent = "no freezer: " + FZ_REF[p.id];
      nome.appendChild(fz);
    }

    const step = document.createElement("div");
    step.className = "step";

    const menos = document.createElement("button");
    menos.type = "button"; menos.textContent = "−"; menos.setAttribute("aria-label","Menos um " + p.nome);

    const inp = document.createElement("input");
    inp.type = "tel"; inp.inputMode = "numeric"; inp.maxLength = 3;
    inp.setAttribute("aria-label", p.nome);
    if(VALORES[p.id] !== undefined) inp.value = VALORES[p.id];

    const mais = document.createElement("button");
    mais.type = "button"; mais.textContent = "+"; mais.setAttribute("aria-label","Mais um " + p.nome);

    const set = v => {
      v = Math.max(0, Math.min(999, v));
      inp.value = v; VALORES[p.id] = v; salvarRascunho(); pintarBase(); pintar();
    };
    menos.onclick = () => set((parseInt(inp.value,10) || 0) - 1);
    mais.onclick  = () => set((parseInt(inp.value,10) || 0) + 1);
    inp.oninput = () => {
      inp.value = inp.value.replace(/\D/g,"").slice(0,3);
      if(inp.value === "") delete VALORES[p.id];
      else VALORES[p.id] = parseInt(inp.value,10);
      salvarRascunho(); pintarBase(); pintar();
    };
    inp.onfocus = () => inp.select();
    inp.onkeydown = e => { if(e.key === "Enter"){ e.preventDefault(); proximoCampo(inp); } };

    step.append(menos, inp, mais);
    row.appendChild(step);
    box.appendChild(row);
    pintarBase();
  });
  pintar();
}

function salvarRascunho(){
  try {
    localStorage.setItem(rascunhoKey(), JSON.stringify(VALORES));
    localStorage.setItem(rascunhoKey() + "_fz", JSON.stringify(FREEZER));
  } catch(e){}
}
function lerRascunhoFreezer(){
  try { const r = JSON.parse(localStorage.getItem(rascunhoKey() + "_fz") || "null"); if(r) FREEZER = r; } catch(e){}
}
function limparRascunho(){
  try { localStorage.removeItem(rascunhoKey()); localStorage.removeItem(rascunhoKey() + "_fz"); } catch(e){}
}

/* ---------- freezer (só gestor) ---------- */
function veFreezer(){ return !!(EU && EU.papel === "gestor" && MODO !== "repor"); }
/* em branco, o freezer fica como estava na última contagem */
function freezerDe(pid){
  if(FREEZER[pid] !== undefined) return FREEZER[pid];
  return FZ_REF[pid] || 0;
}
/* o último freezer contado antes desta contagem (hoje ou dias anteriores) */
async function carregarFreezerRef(){
  try {
    const dia = diaDoTurno();
    const { data } = await sb.from("jb_contagem").select("id,data,momento").eq("freezer_contado", true)
      .lte("data", dia).order("data", { ascending: false }).limit(4);
    const antes = (data || []).filter(c => c.data < dia || (MOMENTO === "fechamento" && c.momento === "abertura"))
      .sort((a, b) => a.data !== b.data ? (a.data < b.data ? 1 : -1) : (a.momento === "fechamento" ? -1 : 1));
    const ref = antes[0];
    if(!ref) return;
    const { data: it } = await sb.from("jb_contagem_item").select("produto_id,freezer").eq("contagem_id", ref.id);
    (it || []).forEach(i => { FZ_REF[i.produto_id] = i.freezer || 0; });
  } catch(e){}
}
/* o que vai para o banco: a expositora e, para a Jessica e o Henrique, o freezer */
function itemParaSalvar(p){
  const qtd = VALORES[p.id] || 0;
  /* sem nada digitado no freezer e sem freezer anterior, não grava freezer nenhum */
  if(!veFreezer() || (!Object.keys(FREEZER).length && !Object.keys(FZ_REF).length)) return { produto_id: p.id, qtd };
  return { produto_id: p.id, qtd, freezer: freezerDe(p.id) };
}

/* Enter no teclado numérico pula para o próximo item; no último, vai para o botão de salvar. */
function proximoCampo(inp){
  const todos = [...inp.closest("section").querySelectorAll(".item .step input")];
  const i = todos.indexOf(inp);
  if(i >= 0 && i < todos.length - 1){ todos[i+1].focus(); return; }
  inp.blur();
  const foot = inp.closest("section").querySelector(".foot button");
  if(foot) foot.scrollIntoView({ block: "center" });
}

function pintar(){
  const repor = MODO === "repor";
  let n = 0;
  document.querySelectorAll("#countList .item").forEach(row => {
    const pid = Number(row.dataset.pid);
    const ok = repor ? (VALORES[pid] > 0) : (VALORES[pid] !== undefined);
    row.classList.toggle("filled", ok);
    if(ok) n++;
  });
  const total = LISTA.length;
  if(repor){
    $("countProg").textContent = n ? (n === 1 ? "1 item reposto" : n + " itens repostos") : "nada ainda";
    $("btnSalvar").disabled = n === 0;
    $("btnSalvar").textContent = n === 0 ? "Digite o que você repôs" : "Somar à geladeira";
    return;
  }
  /* Abertura com o saldo de ontem na tela: o trabalho dela é conferir, não recontar.
     Item que bate com ontem ela deixa em branco, e o botão diz isso com todas as letras. */
  const conferindo = MOMENTO === "abertura" && Object.keys(ONTEM).length > 0;
  if(conferindo){
    const semSaldo = LISTA.filter(p => ONTEM[p.id] === undefined && VALORES[p.id] === undefined).length;
    $("countProg").textContent = n === 0 ? "tudo como ontem"
                                : (n === 1 ? "1 item diferente" : n + " itens diferentes");
    $("countBar").style.width = (total ? (n/total*100) : 0) + "%";
    $("btnSalvar").disabled = false;
    $("btnSalvar").textContent = semSaldo
      ? "Salvar (" + semSaldo + " em branco)"
      : (n === 0 ? "Confere com ontem, abrir o turno" : "Salvar abertura");
    return;
  }
  $("countProg").textContent = n + " de " + total;
  $("countBar").style.width = (total ? (n/total*100) : 0) + "%";
  $("btnSalvar").disabled = n === 0;
  $("btnSalvar").textContent = n < total ? "Salvar (" + (total-n) + " em branco)" : "Salvar contagem";
}

async function salvar(){
  const btn = $("btnSalvar");
  const rotulo = btn.textContent;
  const repor = MODO === "repor";
  btn.disabled = true; btn.textContent = "Salvando...";

  const faltam = repor ? [] : LISTA.filter(p => VALORES[p.id] === undefined);
  if(faltam.length){
    /* Na abertura, item não contado não pode virar zero: o que ficou ontem continua
       dentro da geladeira. Zero só quando o app não sabe o saldo de ontem. */
    const mantem = MOMENTO === "abertura" ? faltam.filter(p => ONTEM[p.id] !== undefined) : [];
    const zera = faltam.filter(p => mantem.indexOf(p) < 0);
    /* Deixar em branco um item que bate com ontem é o caminho normal, não uma exceção:
       não pergunta nada. Perguntar só quando o branco fosse virar zero de verdade. */
    if(zera.length){
      const ok = confirm(zera.length + " produto(s) ficaram em branco e vão contar como zero. Salvar assim?");
      if(!ok){ btn.disabled = false; btn.textContent = rotulo; return; }
    }
    mantem.forEach(p => VALORES[p.id] = ONTEM[p.id]);
    zera.forEach(p => VALORES[p.id] = 0);
  }

  /* Antes de fechar, o banco diz quais produtos ficaram ACIMA do que havia na
     geladeira hoje (abertura mais reposições). Isso não existe: ou entrou bolo sem
     reposição registrada, ou a contagem errou (15/12: 12 Nuvem Morango contados,
     6 de verdade). Quem fecha vê só os nomes, nunca os números. Se a conferência
     falhar, o fechamento segue: ela ajuda, não pode travar o turno. */
  if(!repor && MOMENTO === "fechamento"){
    try{
      const { data: acima, error: eConf } = await sb.rpc("jb_fechamento_conferir",
        { p_data: diaDoTurno(), p_itens: LISTA.map(p => ({ produto_id: p.id, qtd: VALORES[p.id] || 0 })) });
      if(!eConf && Array.isArray(acima) && acima.length){
        const nomes = acima.map(x => x.nome).join(", ");
        const ok = confirm("Antes de fechar, conte de novo: " + nomes + ".\n\n" +
          (acima.length === 1 ? "Esse produto ficou" : "Esses produtos ficaram") +
          " com mais do que havia na geladeira hoje. Se entrou bolo novo, registre a reposição antes. " +
          "Se já recontou e está certo, toque em OK para salvar.");
        if(!ok){ btn.disabled = false; btn.textContent = rotulo; return; }
      }
    } catch(_){ /* segue sem a conferência */ }
  }

  try{
    if(repor){
      /* Repondo vai só o que entrou agora; o banco soma ao que já estava e guarda
         quem repôs, quanto e a que horas. */
      const entrou = LISTA.filter(p => VALORES[p.id] > 0)
                          .map(p => ({ produto_id: p.id, qtd: Math.min(999, VALORES[p.id]), ...(REPOR_FZ ? { do_freezer: true } : {}) }));
      const { data: naGeladeira, error } = await sb.rpc("jb_repor", { p_data: diaDoTurno(), p_itens: entrou });
      if(error) throw error;
      limparRascunho();
      const quantos = entrou.length;
      await carregarHome();
      aviso("homeMsg", "Reposição somada: " + quantos + (quantos === 1 ? " item" : " itens") +
          ". A geladeira agora tem " + naGeladeira + (naGeladeira === 1 ? " item." : " itens."), "ok");
      btn.disabled = false; btn.textContent = "Salvar contagem";
      return;
    }
    /* Cabeçalho e itens vão juntos, numa transação no banco. Se a rede cair no meio,
       nada fica pela metade, e tentar de novo funciona. */
    const itens = LISTA.map(itemParaSalvar);
    const { data: id, error } = await sb.rpc("jb_salvar_contagem",
      { p_data: diaDoTurno(), p_momento: MOMENTO, p_itens: itens });
    if(error) throw error;
    CONTAGEM_HOJE[MOMENTO] = CONTAGEM_HOJE[MOMENTO] || { id, data: diaDoTurno(), momento: MOMENTO,
      registrado_por: EU.user_id, nome_responsavel: EU.nome, criado_em: new Date().toISOString() };

    limparRascunho();

    if(MOMENTO === "fechamento"){
      /* A equipe vê só a confirmação. Os números do que saiu só existem
         porque comparam com a contagem da Jessica, e são coisa de gestor. */
      if(EU.papel === "gestor") await mostrarResultado(diaDoTurno());
      else await mostrarFeito(diaDoTurno());
    }
    else {
      const conf = conferenciaComOntem();
      const dia = diaDoTurno();
      await carregarHome();
      aviso("homeMsg", conf.msg, conf.tipo);
      if(conf.faltas && Object.keys(conf.faltas).length){
        const b = document.createElement("button");
        b.type = "button"; b.className = "mais";
        b.textContent = "Registrar perda ou descarte";
        b.onclick = () => abrirPerda(diaAntesDoTurno(), conf.faltas, "scHome", true);
        $("homeMsg").firstChild.appendChild(b);
      }
    }
  } catch(err){
    btn.disabled = false; btn.textContent = rotulo;
    const semPermissao = err && (err.code === "42501" || /permission|policy|sem acesso/i.test(err.message || ""));
    aviso("countMsg", semPermissao
      ? "Essa contagem não pode ser alterada por você agora. Se precisar, fale com a Jessica."
      : "Não consegui salvar agora. O que você digitou está guardado no celular, tente de novo em instantes.", "err");
    window.scrollTo(0,0);
    return;
  }
  btn.disabled = false; btn.textContent = "Salvar contagem";
}

/* Cruza o que a Jessica acabou de contar com o que ficou na geladeira ontem.
   Diferença para mais é produção nova, e é normal. Diferença para menos é o que
   precisa de explicação: saiu sem registro, venceu, quebrou, ou a contagem errou. */
function conferenciaComOntem(){
  const comparaveis = LISTA.filter(p => ONTEM[p.id] !== undefined);
  if(!comparaveis.length) return { msg: "Contagem de abertura salva.", tipo: "ok" };

  let entraram = 0, faltando = 0;
  const nomes = [];
  const faltas = {};
  comparaveis.forEach(p => {
    const dif = (VALORES[p.id] || 0) - ONTEM[p.id];
    if(dif > 0) entraram += dif;
    if(dif < 0){ faltando += -dif; nomes.push(p.nome + " (" + -dif + ")"); faltas[p.id] = -dif; }
  });

  if(!entraram && !faltando)
    return { msg: "Conferência feita, turno aberto. A geladeira está igual ao que ficou ontem.", tipo: "ok" };

  const parte1 = entraram ? "Entraram " + entraram + (entraram === 1 ? " item novo" : " itens novos") + " em relação a ontem." : "";
  if(!faltando) return { msg: ("Turno aberto. " + parte1).trim(), tipo: "ok" };

  const lista = nomes.slice(0, 3).join(", ") + (nomes.length > 3 ? " e mais " + (nomes.length - 3) : "");
  return {
    msg: ("Turno aberto. " + parte1 + " Atenção: faltaram " + faltando +
          (faltando === 1 ? " item" : " itens") + " em relação ao fechamento de ontem (" + lista +
          "). Se foi perda ou descarte, registre abaixo.").replace("  ", " ").trim(),
    tipo: "warn",
    faltas: faltas
  };
}

/* ============================================================
   RESULTADO
   ============================================================ */
let RES_DIA = null;

/* Ranking do dia: vendeu mais primeiro. Empate desempata pelo que saiu no total
   (venda mais perda), depois pelo que ficou na geladeira, depois pelo nome, para a
   ordem nunca dançar sozinha entre duas aberturas da mesma tela. Produto que não foi
   contado no fechamento não tem número e vai para o fim. */
function ordemDoRanking(a, b){
  const n = v => (v === null || v === undefined) ? null : v;
  const semNumero = l => n(l.saiu_total) === null;
  if(semNumero(a) !== semNumero(b)) return semNumero(a) ? 1 : -1;
  const vendeu = l => n(l.vendeu) !== null ? l.vendeu : (n(l.saiu_total) || 0);
  const por = [
    vendeu(b) - vendeu(a),
    (n(b.saiu_total) || 0) - (n(a.saiu_total) || 0),
    (n(b.ficou) !== null ? b.ficou : (b.sobrou || 0)) - (n(a.ficou) !== null ? a.ficou : (a.sobrou || 0))
  ];
  for(const d of por){ if(d) return d; }
  return String(a.produto || "").localeCompare(String(b.produto || ""), "pt-BR");
}

async function mostrarResultado(dia){
  RES_DIA = dia;
  const [{ data }, adendos, perdas, entradas] = await Promise.all([
    sb.from("jb_saidas").select("*").eq("data", dia).order("ordem"),
    listarAdendos(dia),
    listarPerdas(dia),
    listarEntradas(dia)
  ]);
  const linhas = data || [];
  /* O que ficou na geladeira agora: a sobra contada no fechamento menos o que
     saiu depois dele (os adendos). O app faz essa conta, ninguém digita. */
  /* Enquanto o turno não fecha ninguém sabe o que saiu: a tabela mostra "?" em vez de
     um número inventado (a view assume saída total quando não há fechamento). */
  const fechado = linhas.length ? linhas.every(l => l.fechado) : true;
  const ficouDe = l => (!fechado || l.sobrou === null || l.sobrou === undefined) ? null
                       : (l.ficou !== null && l.ficou !== undefined ? l.ficou
                          : Math.max(0, l.sobrou - (l.depois || 0)));
  const saiuDe = l => fechado ? l.saiu_total : null;
  /* Depois que o turno fecha, a lista vira um ranking do dia: o que mais vendeu em
     cima, o que menos vendeu embaixo, e o que nem foi contado por último. Cada dia
     tem o seu ranking, então trocar de dia na tela troca a ordem junto. Com o turno
     aberto ninguém sabe o que saiu, e aí vale a ordem da geladeira. */
  if(fechado) linhas.sort(ordemDoRanking);
  const soma = (f) => linhas.reduce((s,l) => { const v = f(l); return s + (v > 0 ? v : 0); }, 0);
  const total   = soma(saiuDe);
  const ficaram = soma(ficouDe);
  const deixados = soma(l => l.deixou);
  /* A geladeira é uma conta corrente: veio de ontem, entrou hoje, saiu, ficou. */
  const temOntem = linhas.some(l => l.de_ontem !== null && l.de_ontem !== undefined);
  const vieram  = soma(l => l.de_ontem);
  const entraram = soma(l => l.entrou);
  const sumiram = linhas.filter(l => l.entrou < 0);
  const perdidos = soma(l => l.perdeu);
  const venderam = soma(l => fechado ? l.vendeu : null);
  const negativos = fechado ? linhas.filter(l => l.saiu_total < 0) : [];

  const box = $("resBox");
  box.innerHTML = "";
  const cx = document.createElement("div");
  cx.className = "res";
  cx.innerHTML =
    '<div class="hd">' +
      '<span class="script">' + (fechado ? "Um doce dia" : "Turno em andamento") + '</span>' +
      '<span class="v">' + (fechado ? total + " " + (total === 1 ? "item" : "itens") : deixados + " na geladeira") + '</span>' +
      '<span class="k">' + (fechado ? "saíram da geladeira em " : "deixados em ") + dataCurta(dia) + '</span>' +
    '</div>' +
    '<div class="resumo">' +
      '<div class="saiu"><b>' + (fechado ? (perdidos ? venderam : total) : "?") + '</b><span>' +
        (perdidos ? "vendidos" : "saíram") + '</span></div>' +
      (perdidos ? '<div class="perdido"><b>' + perdidos + '</b><span>perdidos</span></div>' : '') +
      '<div class="ficou"><b>' + (fechado ? ficaram : "?") + '</b><span>ficaram na geladeira</span></div>' +
    '</div>' +
    '<table class="tres' + (temOntem ? ' comontem' : '') + '"><thead><tr>' +
      '<th>Item</th>' + (temOntem ? '<th>Ontem</th><th>Entrou</th>' : '<th>Deixei</th>') +
      '<th>Saiu</th><th>Ficou</th>' +
    '</tr></thead><tbody></tbody><tfoot><tr>' +
      '<th>Total</th>' +
      (temOntem ? '<td>' + vieram + '</td><td>' + entraram + '</td>' : '<td>' + deixados + '</td>') +
      '<td class="q">' + (fechado ? total : "?") +
      '</td><td class="f">' + (fechado ? ficaram : "?") + '</td>' +
    '</tr></tfoot></table>';
  box.appendChild(cx);

  const corpo = cx.querySelector("tbody");
  const fotoDe = {};
  PRODUTOS.forEach(p => { if(p.foto_url) fotoDe[p.nome] = p.foto_url; });
  const num = v => (v === null || v === undefined) ? "?" : v;
  linhas.forEach(l => {
    const saiu = saiuDe(l);
    const naoContado = fechado && (saiu === null || saiu === undefined);
    const ficou = ficouDe(l);
    const tr = document.createElement("tr");
    tr.className = "ln" + (saiu === 0 || naoContado ? " zero" : "");

    const tdNome = document.createElement("td");
    const nm = document.createElement("div");
    nm.className = "nm";
    const im = imgFoto(fotoDe[l.produto]);
    if(im){ im.classList.add("mini"); nm.appendChild(im); }
    const txt = document.createElement("div");
    txt.className = "txt";
    txt.textContent = l.produto;
    if(naoContado){
      const dp = document.createElement("span");
      dp.className = "dp";
      dp.textContent = "não foi contado no fechamento";
      txt.appendChild(dp);
    }
    if(l.depois > 0){
      const dp = document.createElement("span");
      dp.className = "dp";
      dp.textContent = "sendo " + l.depois + " depois do fechamento";
      txt.appendChild(dp);
    }
    if(l.perdeu > 0){
      const dp = document.createElement("span");
      dp.className = "dp perda";
      dp.textContent = "sendo " + l.perdeu + " que não virou venda";
      txt.appendChild(dp);
    }
    if(l.perdeu_depois > 0){
      const dp = document.createElement("span");
      dp.className = "dp perda";
      dp.textContent = "mais " + l.perdeu_depois + " perdidos depois de fechar";
      txt.appendChild(dp);
    }
    nm.appendChild(txt);
    tdNome.appendChild(nm);

    const celulas = [];
    if(temOntem){
      const tdO = document.createElement("td");
      tdO.textContent = num(l.de_ontem);
      const tdE = document.createElement("td");
      tdE.textContent = num(l.entrou);
      if(l.entrou < 0) tdE.className = "falta";
      celulas.push(tdO, tdE);
    } else {
      const tdD = document.createElement("td");
      tdD.textContent = num(l.deixou);
      celulas.push(tdD);
    }
    const tdS = document.createElement("td");
    tdS.className = "q"; tdS.textContent = num(saiu);
    const tdF = document.createElement("td");
    tdF.className = "f"; tdF.textContent = num(ficou);

    tr.append(tdNome, ...celulas, tdS, tdF);
    corpo.appendChild(tr);
  });

  /* Registrar perda é do gestor, e é o que impede produto jogado fora de virar venda. */
  const bPerda = document.createElement("button");
  bPerda.type = "button"; bPerda.className = "mais";
  bPerda.textContent = "Registrar perda ou descarte deste dia";
  bPerda.onclick = () => abrirPerda(dia, null, "scRes");
  box.appendChild(bPerda);

  const leg = document.createElement("p");
  leg.className = "tip";
  leg.textContent = !fechado
    ? "O turno ainda não foi fechado. O que saiu e o que ficou aparecem aqui depois da contagem do fechamento."
    : temOntem
      ? "Ontem é o que a geladeira guardou do dia anterior. Entrou é o que a Jessica colocou hoje, "
        + "na abertura e nas reposições. Ficou é a sobra do fechamento menos o que saiu depois dele. "
        + "Ontem mais Entrou menos Saiu tem que dar Ficou."
      : "Deixei é o que entrou na geladeira no dia, contando as reposições. "
        + "Ficou é a sobra do fechamento menos o que saiu depois dele, calculada pelo app.";
  box.appendChild(leg);

  if(sumiram.length){
    const w = document.createElement("div");
    w.className = "msg warn";
    w.textContent = "Atenção: " + sumiram.length + " produto(s) apareceram na abertura com menos do que tinha ficado "
      + "no fechamento do dia anterior. Ou saiu alguma coisa depois de fechar sem ser anotada, ou foi perda, "
      + "ou uma das duas contagens errou.";
    box.prepend(w);
  }

  if(perdidos > 0){
    const bloco = document.createElement("div");
    bloco.className = "adja";
    const h = document.createElement("h3");
    h.textContent = "Perda e descarte";
    bloco.appendChild(h);
    perdas.forEach(x => bloco.appendChild(linhaPerda(x)));
    box.appendChild(bloco);
  }

  /* Os adendos: o que saiu depois que a equipe já tinha fechado o turno. */
  if(adendos.length){
    const bloco = document.createElement("div");
    bloco.className = "adja";
    const h = document.createElement("h3");
    h.textContent = "Depois do fechamento";
    bloco.appendChild(h);
    adendos.forEach(a => bloco.appendChild(linhaAdendo(a)));
    box.appendChild(bloco);
  }

  /* As reposições do dia, com hora e quem fez. A que o app somou sozinho no fechamento
     aparece separada: ninguém registrou na hora, então vale um olhar. */
  const blocoEntradas = blocoDeEntradas(entradas, linhas);
  if(blocoEntradas) box.appendChild(blocoEntradas);
  if(entradas.some(e => e.tipo === "reposicao_no_fechamento")){
    const w = document.createElement("div");
    w.className = "msg warn";
    w.textContent = "No fechamento sobrou mais do que tinha entrado em alguns itens. O app somou a diferença "
      + "como reposição para a conta fechar (veja em Reposições do dia). Se não houve reposição, "
      + "foi erro de contagem no fechamento: corrija a contagem.";
    box.prepend(w);
  }

  if(negativos.length){
    const w = document.createElement("div");
    w.className = "msg warn";
    w.textContent = "Atenção: " + negativos.length + " produto(s) com sobra maior do que foi deixado. "
      + "Costuma ser reposição que não foi somada na geladeira: abra a abertura de turno e some o que você repôs. "
      + "Se não foi isso, foi erro de contagem.";
    box.prepend(w);
  }
  show("scRes");
}

/* ============================================================
   TURNO FECHADO E ADENDO
   O que a equipe vê no fim do turno: a confirmação, sem número nenhum,
   e um lugar para anotar um pedido que saiu depois de fechar.
   O adendo nunca mexe na contagem já salva: entra linha nova.
   ============================================================ */
let AD = {};   // produto_id -> quantidade que saiu depois

/* Reposições registradas no dia (pela Jessica, pela equipe ou somadas no fechamento). */
async function listarEntradas(dia){
  if(!EU || EU.papel !== "gestor") return [];
  try {
    const { data } = await sb.from("jb_contagem_mov")
      .select("produto_id,antes,depois,tipo,nome,criado_em")
      .eq("data", dia).eq("momento", "abertura")
      .in("tipo", ["reposicao", "reposicao_no_fechamento", "acerto"])
      .order("criado_em");
    return data || [];
  } catch(e){ return []; }
}

/* Agrupa por momento: cada toque em "Somar à geladeira" vira uma linha com hora, quem e o que entrou. */
function blocoDeEntradas(entradas, linhas){
  if(!entradas || !entradas.length) return null;
  const nomeDe = {};
  (linhas || []).forEach(l => nomeDe[l.produto_id] = l.produto);
  PRODUTOS.forEach(p => { if(!nomeDe[p.id]) nomeDe[p.id] = p.nome; });
  const grupos = [];
  entradas.forEach(e => {
    const qtd = (e.depois || 0) - (e.antes || 0);
    if(qtd <= 0) return;
    const chave = e.tipo + "|" + e.nome + "|" + String(e.criado_em).slice(0,16);
    let g = grupos.find(x => x.chave === chave);
    if(!g){ g = { chave, tipo: e.tipo, nome: e.nome, em: e.criado_em, itens: [] }; grupos.push(g); }
    g.itens.push((nomeDe[e.produto_id] || "Item") + " +" + qtd);
  });
  if(!grupos.length) return null;
  const bloco = document.createElement("div");
  bloco.className = "adja";
  const h = document.createElement("h3");
  h.textContent = "Reposições do dia";
  bloco.appendChild(h);
  grupos.forEach(g => {
    const d = document.createElement("div");
    d.className = "ad-linha" + (g.tipo === "reposicao" ? "" : " auto");
    const quem = g.tipo === "reposicao" ? horaDe(g.em) + " · " + g.nome
               : g.tipo === "acerto" ? "Acerto feito depois"
               : "No fechamento · somado pelo app";
    const q = document.createElement("b");
    q.textContent = quem;
    const t = document.createElement("span");
    t.textContent = " " + g.itens.join(", ");
    d.append(q, t);
    bloco.appendChild(d);
  });
  return bloco;
}

async function listarAdendos(dia){
  try{
    const { data } = await sb.from("jb_adendo")
      .select("id,produto_id,qtd,texto,nome_responsavel,criado_em")
      .eq("data", dia).order("criado_em");
    return data || [];
  } catch(e){ return []; }
}

function linhaAdendo(a){
  const nomeDe = {};
  PRODUTOS.forEach(p => nomeDe[p.id] = p.nome);
  const l = document.createElement("div");
  l.className = "l";
  const esq = document.createElement("span");
  esq.textContent = a.produto_id ? (nomeDe[a.produto_id] || "Item") : (a.texto || "");
  if(a.produto_id && a.texto){
    const t = document.createElement("span");
    t.className = "hora"; t.textContent = a.texto;
    esq.appendChild(t);
  }
  const h = document.createElement("span");
  h.className = "hora";
  h.textContent = (a.nome_responsavel || "") + " às " + horaDe(a.criado_em);
  esq.appendChild(h);
  l.appendChild(esq);
  if(a.produto_id){
    const q = document.createElement("span");
    q.className = "q"; q.textContent = a.qtd;
    l.appendChild(q);
  }
  return l;
}

async function mostrarFeito(dia){
  FEITO_DIA = dia;
  const fe = CONTAGEM_HOJE && CONTAGEM_HOJE.fechamento;
  const box = $("feitoBox");
  box.innerHTML = "";
  const s1 = document.createElement("span");
  s1.className = "script"; s1.textContent = "Turno fechado";
  const s2 = document.createElement("span");
  s2.className = "v"; s2.textContent = fe ? horaDe(fe.criado_em) : horaSP();
  const s3 = document.createElement("span");
  s3.className = "k"; s3.textContent = dataCurta(dia);
  const p = document.createElement("p");
  p.textContent = "Prontinho, " + (EU ? EU.nome : "") +
    ". A contagem foi salva e já chegou para a Jessica. Pode ir tranquila.";
  box.append(s1, s2, s3, p);

  aviso("feitoMsg","","");
  const lista = $("feitoLista");
  lista.innerHTML = "";
  const adendos = await listarAdendos(dia);
  if(adendos.length){
    const h = document.createElement("h3");
    h.textContent = "Você anotou depois do fechamento";
    lista.appendChild(h);
    adendos.forEach(a => lista.appendChild(linhaAdendo(a)));
  }
  show("scFeito");
}

async function abrirAdendo(dia){
  FEITO_DIA = dia;
  AD = {};
  $("adData").textContent = dataLonga(dia);
  $("adTexto").value = "";
  aviso("adMsg","","");

  const box = $("adList");
  box.innerHTML = "";
  PRODUTOS.forEach(p => {
    const row = document.createElement("div");
    row.className = "item";
    row.dataset.pid = p.id;

    const im = imgFoto(p.foto_url);
    if(im) row.appendChild(im);

    const nome = document.createElement("div");
    nome.className = "nome"; nome.textContent = p.nome;
    row.appendChild(nome);

    const step = document.createElement("div");
    step.className = "step";
    const menos = document.createElement("button");
    menos.type = "button"; menos.textContent = "−"; menos.setAttribute("aria-label","Menos um " + p.nome);
    const inp = document.createElement("input");
    inp.type = "tel"; inp.inputMode = "numeric"; inp.maxLength = 3;
    inp.setAttribute("aria-label", p.nome);
    const mais = document.createElement("button");
    mais.type = "button"; mais.textContent = "+"; mais.setAttribute("aria-label","Mais um " + p.nome);

    const set = v => {
      v = Math.max(0, Math.min(999, v));
      if(v === 0){ inp.value = ""; delete AD[p.id]; }
      else { inp.value = v; AD[p.id] = v; }
      pintarAdendo();
    };
    menos.onclick = () => set((parseInt(inp.value,10) || 0) - 1);
    mais.onclick  = () => set((parseInt(inp.value,10) || 0) + 1);
    inp.oninput = () => {
      inp.value = inp.value.replace(/\D/g,"").slice(0,3);
      const v = parseInt(inp.value,10);
      if(!v) delete AD[p.id]; else AD[p.id] = v;
      pintarAdendo();
    };
    inp.onfocus = () => inp.select();
    inp.onkeydown = e => { if(e.key === "Enter"){ e.preventDefault(); proximoCampo(inp); } };

    step.append(menos, inp, mais);
    row.appendChild(step);
    box.appendChild(row);
  });

  const adendos = await listarAdendos(dia);
  const antigo = $("adJa");
  antigo.innerHTML = "";
  if(adendos.length){
    const h = document.createElement("h3");
    h.textContent = "Já anotado hoje";
    antigo.appendChild(h);
    adendos.forEach(a => antigo.appendChild(linhaAdendo(a)));
  }

  pintarAdendo();
  show("scAdendo");
  window.scrollTo(0,0);
}

function pintarAdendo(){
  let n = 0, itens = 0;
  document.querySelectorAll("#adList .item").forEach(row => {
    const pid = Number(row.dataset.pid);
    const ok = AD[pid] > 0;
    row.classList.toggle("filled", ok);
    if(ok){ n++; itens += AD[pid]; }
  });
  $("adProg").textContent = n ? (itens + (itens === 1 ? " item" : " itens")) : "";
  const texto = ($("adTexto").value || "").trim();
  $("btnAdSalvar").disabled = !n && !texto;
  $("btnAdSalvar").textContent = n ? "Salvar adendo" : (texto ? "Salvar recado" : "Salvar adendo");
}

async function salvarAdendo(){
  const btn = $("btnAdSalvar");
  const rotulo = btn.textContent;
  btn.disabled = true; btn.textContent = "Salvando...";

  const texto = ($("adTexto").value || "").trim();
  const linhas = Object.keys(AD).filter(k => AD[k] > 0).map(k => ({
    data: FEITO_DIA, produto_id: Number(k), qtd: AD[k], texto: null,
    registrado_por: EU.user_id, nome_responsavel: EU.nome
  }));
  if(texto){
    linhas.push({ data: FEITO_DIA, produto_id: null, qtd: 0, texto: texto,
                  registrado_por: EU.user_id, nome_responsavel: EU.nome });
  }
  if(!linhas.length){ btn.disabled = false; btn.textContent = rotulo; return; }

  const { error } = await sb.from("jb_adendo").insert(linhas);
  btn.disabled = false; btn.textContent = rotulo;
  if(error){
    aviso("adMsg","Não consegui salvar agora. Tente de novo em instantes.","err");
    window.scrollTo(0,0);
    return;
  }
  await mostrarFeito(FEITO_DIA);
  aviso("feitoMsg","Anotado. A contagem que você salvou continua igual.","ok");
  window.scrollTo(0,0);
}

/* ============================================================
   PERDA E DESCARTE
   Toda diferença da geladeira tem que ter destino: ou virou venda, ou virou perda.
   Aqui entra o que saiu sem vender, com o motivo. Não mexe em contagem nenhuma.
   ============================================================ */
const MOTIVOS = [
  { chave: "venceu",     rotulo: "Venceu" },
  { chave: "danificado", rotulo: "Estragou ou fora do padrão" },
  { chave: "erro",       rotulo: "Saiu errado" },
  { chave: "cortesia",   rotulo: "Cortesia ou degustação" },
  { chave: "consumo",    rotulo: "Consumo da casa" },
  { chave: "contagem",   rotulo: "Acerto de contagem" }
];
const MOTIVO_ROTULO = c => (MOTIVOS.find(m => m.chave === c) || { rotulo: c }).rotulo;

let PE = {};                 // produto_id -> quantidade perdida
let PE_MOTIVO = null;         // sem motivo marcado: quem registra escolhe sempre
let PE_SALVANDO = false;      // trava o segundo toque enquanto grava e troca de tela
let PE_FOTO = null;           // { caminho } da foto da perda, ou { subindo: true }
const PE_FOTO_ACIMA = 2;      // perda de mais de 2 doces de uma vez só grava com foto
/* o que a perda exige antes de gravar (pura, testável):
   acerto de contagem pede explicação (e não precisa de foto, não há doce para fotografar);
   consumo da casa (sócios, equipe, família) pede quem levou;
   perda de mais de 2 doces pede foto */
function peExige(itens, motivo, obs){
  return { obs: (motivo === "contagem" || motivo === "consumo") && !String(obs || "").trim(),
           foto: !!motivo && motivo !== "contagem" && itens > PE_FOTO_ACIMA };
}

async function listarPerdas(dia){
  try{
    const { data } = await sb.from("jb_perda")
      .select("*")
      .eq("data", dia).order("criado_em");
    return (data || []).filter(x => !x.anulada);
  } catch(e){ return []; }
}

function linhaPerda(x){
  const nomeDe = {};
  PRODUTOS.forEach(p => nomeDe[p.id] = p.nome);
  const l = document.createElement("div");
  l.className = "l";
  const esq = document.createElement("span");
  esq.textContent = nomeDe[x.produto_id] || "Item";
  const m = document.createElement("span");
  m.className = "hora";
  m.textContent = MOTIVO_ROTULO(x.motivo) + (x.obs ? ": " + x.obs : "") + (x.foto_path ? " · com foto" : "");
  esq.appendChild(m);
  const h = document.createElement("span");
  h.className = "hora";
  h.textContent = (x.nome_responsavel || "") + " às " + horaDe(x.criado_em);
  esq.appendChild(h);
  const q = document.createElement("span");
  q.className = "q"; q.textContent = x.qtd;
  l.append(esq, q);
  return l;
}

/* sugestao: { produto_id: quantidade } para já vir preenchido com o que faltou na conferência */
async function abrirPerda(dia, sugestao, volta, apos){
  PE_DIA = dia || diaDoTurno();
  PE_VOLTA = volta || PE_VOLTA || "scHome";
  /* Perda de dentro do dia sai da conta da venda. Perda do que já estava na sobra
     da noite sai do saldo que abre o dia seguinte, não da venda. */
  PE_APOS = !!apos;
  PE = {};
  PE_MOTIVO = null;
  PE_SALVANDO = false;
  PE_FOTO = null;
  if(sugestao) Object.keys(sugestao).forEach(k => { if(sugestao[k] > 0) PE[k] = sugestao[k]; });

  $("peData").textContent = dataLonga(PE_DIA) + (PE_APOS ? ", depois de fechar" : "");
  $("peObs").value = "";
  aviso("peMsg", sugestao && Object.keys(PE).length
    ? "Já preenchi com o que faltou em relação ao fechamento deste dia. Ajuste o que não for perda."
    : "", "warn");

  const mot = $("peMotivos");
  mot.innerHTML = "";
  MOTIVOS.forEach(m => {
    const b = document.createElement("button");
    b.type = "button";
    b.textContent = m.rotulo;
    b.dataset.motivo = m.chave;
    b.onclick = () => { PE_MOTIVO = m.chave; pintarPerda(); };
    mot.appendChild(b);
  });

  const box = $("peList");
  box.innerHTML = "";
  PRODUTOS.forEach(p => {
    const row = document.createElement("div");
    row.className = "item";
    row.dataset.pid = p.id;

    const im = imgFoto(p.foto_url);
    if(im) row.appendChild(im);

    const nome = document.createElement("div");
    nome.className = "nome"; nome.textContent = p.nome;
    row.appendChild(nome);

    const step = document.createElement("div");
    step.className = "step";
    const menos = document.createElement("button");
    menos.type = "button"; menos.textContent = "−"; menos.setAttribute("aria-label","Menos um " + p.nome);
    const inp = document.createElement("input");
    inp.type = "tel"; inp.inputMode = "numeric"; inp.maxLength = 3;
    inp.setAttribute("aria-label", p.nome);
    if(PE[p.id]) inp.value = PE[p.id];
    const mais = document.createElement("button");
    mais.type = "button"; mais.textContent = "+"; mais.setAttribute("aria-label","Mais um " + p.nome);

    const set = v => {
      v = Math.max(0, Math.min(999, v));
      if(v === 0){ inp.value = ""; delete PE[p.id]; }
      else { inp.value = v; PE[p.id] = v; }
      pintarPerda();
    };
    menos.onclick = () => set((parseInt(inp.value,10) || 0) - 1);
    mais.onclick  = () => set((parseInt(inp.value,10) || 0) + 1);
    inp.oninput = () => {
      inp.value = inp.value.replace(/\D/g,"").slice(0,3);
      const v = parseInt(inp.value,10);
      if(!v) delete PE[p.id]; else PE[p.id] = v;
      pintarPerda();
    };
    inp.onfocus = () => inp.select();
    inp.onkeydown = e => { if(e.key === "Enter"){ e.preventDefault(); proximoCampo(inp); } };

    step.append(menos, inp, mais);
    row.appendChild(step);
    box.appendChild(row);
  });

  const ja = $("peJa");
  ja.innerHTML = "";
  const perdas = await listarPerdas(PE_DIA);
  if(perdas.length){
    const h = document.createElement("h3");
    h.textContent = "Já registrado neste dia";
    ja.appendChild(h);
    perdas.forEach(x => ja.appendChild(linhaPerda(x)));
  }

  pintarPerda();
  show("scPerda");
  window.scrollTo(0,0);
}

function pintarPerda(){
  let n = 0, itens = 0;
  document.querySelectorAll("#peList .item").forEach(row => {
    const pid = Number(row.dataset.pid);
    const ok = PE[pid] > 0;
    row.classList.toggle("filled", ok);
    if(ok){ n++; itens += PE[pid]; }
  });
  document.querySelectorAll("#peMotivos button").forEach(b =>
    b.setAttribute("aria-pressed", String(b.dataset.motivo === PE_MOTIVO)));
  $("peProg").textContent = itens ? (itens + (itens === 1 ? " unidade" : " unidades")) : "";
  const ex = peExige(itens, PE_MOTIVO, $("peObs").value);
  const acerto = PE_MOTIVO === "contagem", consumo = PE_MOTIVO === "consumo";
  $("peAcertoTx").classList.toggle("hide", !acerto);
  $("peConsumoTx").classList.toggle("hide", !consumo);
  $("peObsRot").textContent = acerto ? "O que aconteceu? (obrigatório no acerto)"
                            : consumo ? "Quem levou? (obrigatório)" : "Quer explicar? (opcional)";
  $("peObs").placeholder = consumo ? "Ex.: Jessica, Henrique, mãe da Jessica, equipe" : "Ex.: caiu no chão na hora de embalar";
  const caixa = $("peFotoBox");
  caixa.classList.toggle("hide", !n || !PE_MOTIVO || acerto);
  const temFoto = !!(PE_FOTO && PE_FOTO.caminho), subindo = !!(PE_FOTO && PE_FOTO.subindo);
  $("peFotoTx").textContent = itens > PE_FOTO_ACIMA ? "Mais de " + PE_FOTO_ACIMA + " doces: a foto é obrigatória. Fotografe os doces antes de jogar fora."
                                                   : "Se puder, tire uma foto dos doces (opcional).";
  $("peFotoOk").classList.toggle("hide", !temFoto);
  $("btnPeFoto").textContent = subindo ? "Guardando a foto..." : temFoto ? "Trocar a foto" : "Tirar foto da perda";
  $("btnPeFoto").disabled = subindo;
  if(PE_SALVANDO) return;
  $("btnPeSalvar").disabled = !n || !PE_MOTIVO || ex.obs || (ex.foto && !temFoto) || subindo;
  $("btnPeSalvar").textContent = !n ? "Escolha o que se perdeu"
                               : !PE_MOTIVO ? "Escolha o motivo"
                               : ex.obs ? (consumo ? "Escreva quem levou" : "Escreva o que aconteceu")
                               : ex.foto && !temFoto ? "Tire a foto para registrar"
                               : "Registrar perda";
}

/* foto da perda: sobe reduzida para o balde privado, em perdas/, antes de gravar */
async function peAnexarFoto(file){
  if(!file) return;
  if(!/^image\//i.test(file.type || "") && !/\.(jpe?g|png|heic|heif|webp)$/i.test(file.name || "")){
    aviso("peMsg", "Esse arquivo não é foto.", "err"); return;
  }
  PE_FOTO = { subindo: true }; pintarPerda();
  try {
    const f = typeof cfReduzir === "function" ? await cfReduzir(file) : file;
    const caminho = "perdas/" + PE_DIA.replace(/-/g, "") + "-" + Date.now() + ".jpg";
    const r = await sb.storage.from("contas").upload(caminho, f, { contentType: "image/jpeg", upsert: false });
    if(r.error) throw r.error;
    PE_FOTO = { caminho };
  } catch(e){
    PE_FOTO = null;
    aviso("peMsg", "Não consegui guardar a foto. Confira a internet e tente de novo.", "err");
  }
  pintarPerda();
}

function voltarDaPerda(){
  if(PE_VOLTA === "scRes" && RES_DIA) return mostrarResultado(RES_DIA);
  return carregarHome();
}

async function salvarPerda(){
  if(PE_SALVANDO || !PE_MOTIVO) return;
  const qtdTotal = Object.keys(PE).reduce((t, k) => t + (PE[k] > 0 ? PE[k] : 0), 0);
  const ex = peExige(qtdTotal, PE_MOTIVO, $("peObs").value);
  if(ex.obs || (ex.foto && !(PE_FOTO && PE_FOTO.caminho)) || (PE_FOTO && PE_FOTO.subindo)){ pintarPerda(); return; }
  const btn = $("btnPeSalvar");
  const rotulo = btn.textContent;
  PE_SALVANDO = true;
  btn.disabled = true; btn.textContent = "Salvando...";

  const obs = ($("peObs").value || "").trim();
  const linhas = Object.keys(PE).filter(k => PE[k] > 0).map(k => ({
    data: PE_DIA, produto_id: Number(k), qtd: PE[k], motivo: PE_MOTIVO,
    apos_fechamento: PE_APOS, obs: obs || null,
    registrado_por: EU.user_id, nome_responsavel: EU.nome,
    ...(PE_FOTO && PE_FOTO.caminho && PE_MOTIVO !== "contagem" ? { foto_path: PE_FOTO.caminho } : {})
  }));
  if(!linhas.length){ PE_SALVANDO = false; btn.disabled = false; btn.textContent = rotulo; return; }

  const { error } = await sb.from("jb_perda").insert(linhas);
  if(error){
    PE_SALVANDO = false;
    btn.disabled = false; btn.textContent = rotulo;
    aviso("peMsg","Não consegui salvar a perda agora. Tente de novo em instantes.","err");
    window.scrollTo(0,0);
    return;
  }
  /* gravou: o botão continua travado até a tela trocar, para um segundo toque não gravar de novo */
  btn.textContent = "Registrado";
  PE = {};
  const total = linhas.reduce((s,l) => s + l.qtd, 0);
  const texto = total + (total === 1 ? " unidade registrada" : " unidades registradas")
              + " como " + MOTIVO_ROTULO(PE_MOTIVO).toLowerCase() + ". "
              + (PE_APOS ? "Saiu do saldo que abre o dia seguinte." : "Saiu da conta do que foi vendido.");
  if(PE_VOLTA === "scRes" && RES_DIA){ await mostrarResultado(RES_DIA); toast(texto); }
  else { await carregarHome(); aviso("homeMsg", texto, "ok"); }
  window.scrollTo(0,0);
}

/* ============================================================
   COLOQUEI NO FREEZER (só a Jessica e o Henrique)
   Soma no freezer sem mexer na expositora nem na conta de vendas.
   ============================================================ */
let FZ_IN = {};      // o que está entrando agora, por produto
let FZ_AGORA = {};   // o que já está no freezer

async function abrirFreezer(){
  if(!EU || EU.papel !== "gestor") return carregarHome();
  FZ_IN = {}; FZ_AGORA = {};
  aviso("fzMsg", "", "");
  $("fzData").textContent = dataLonga(hojeSP());
  const atual = await freezerAtual().catch(() => null);
  if(atual) atual.itens.forEach(i => { FZ_AGORA[i.produto_id] = i.freezer || 0; });

  const box = $("fzList");
  box.innerHTML = "";
  PRODUTOS.forEach(p => {
    const row = document.createElement("div");
    row.className = "item";
    row.dataset.pid = p.id;
    const im = imgFoto(p.foto_url);
    if(im) row.appendChild(im);
    const nome = document.createElement("div");
    nome.className = "nome"; nome.textContent = p.nome;
    const fz = document.createElement("span"); fz.className = "fz";
    fz.textContent = "no freezer: " + (FZ_AGORA[p.id] || 0);
    nome.appendChild(fz);
    row.appendChild(nome);

    const step = document.createElement("div");
    step.className = "step";
    const menos = document.createElement("button");
    menos.type = "button"; menos.textContent = "−"; menos.setAttribute("aria-label", "Menos um " + p.nome);
    const inp = document.createElement("input");
    inp.type = "tel"; inp.inputMode = "numeric"; inp.maxLength = 3;
    inp.setAttribute("aria-label", "Entrou no freezer: " + p.nome);
    const mais = document.createElement("button");
    mais.type = "button"; mais.textContent = "+"; mais.setAttribute("aria-label", "Mais um " + p.nome);
    const set = v => {
      v = Math.max(0, Math.min(999, v));
      if(v === 0){ inp.value = ""; delete FZ_IN[p.id]; }
      else { inp.value = v; FZ_IN[p.id] = v; }
      pintarFreezer();
    };
    menos.onclick = () => set((parseInt(inp.value, 10) || 0) - 1);
    mais.onclick  = () => set((parseInt(inp.value, 10) || 0) + 1);
    inp.oninput = () => {
      inp.value = inp.value.replace(/\D/g, "").slice(0, 3);
      const v = parseInt(inp.value, 10);
      if(!v) delete FZ_IN[p.id]; else FZ_IN[p.id] = v;
      pintarFreezer();
    };
    inp.onfocus = () => inp.select();
    inp.onkeydown = e => { if(e.key === "Enter"){ e.preventDefault(); proximoCampo(inp); } };
    step.append(menos, inp, mais);
    row.appendChild(step);
    box.appendChild(row);
  });

  /* As últimas entradas e saídas, para conferir o que já foi lançado. */
  const ja = $("fzJa");
  ja.innerHTML = "";
  const { data: movs } = await sb.from("jb_freezer_mov").select("data,produto_id,qtd,tipo,nome,criado_em")
    .order("criado_em", { ascending: false }).limit(12);
  if(movs && movs.length){
    const nomeDe = {}; PRODUTOS.forEach(p => nomeDe[p.id] = p.nome);
    const h = document.createElement("h3"); h.textContent = "Últimas entradas e saídas";
    ja.appendChild(h);
    movs.forEach(m => {
      const l = document.createElement("div"); l.className = "l";
      const esq = document.createElement("span"); esq.textContent = nomeDe[m.produto_id] || "Item";
      const hr = document.createElement("span"); hr.className = "hora";
      hr.textContent = (m.tipo === "entrada" ? "Entrou" : "Saiu para a expositora") + " · " + (m.nome || "") + ", " + dataCurta(m.data) + " às " + horaDe(m.criado_em);
      esq.appendChild(hr);
      const q = document.createElement("span"); q.className = "q"; q.textContent = (m.qtd > 0 ? "+" : "") + m.qtd;
      l.append(esq, q);
      ja.appendChild(l);
    });
  }

  pintarFreezer();
  show("scFreezer");
}

function pintarFreezer(){
  let itens = 0, n = 0;
  document.querySelectorAll("#fzList .item").forEach(row => {
    const v = FZ_IN[Number(row.dataset.pid)] || 0;
    row.classList.toggle("filled", v > 0);
    if(v > 0){ n++; itens += v; }
  });
  $("fzProg").textContent = itens ? (itens + (itens === 1 ? " unidade" : " unidades")) : "";
  $("btnFzSalvar").disabled = !n;
  $("btnFzSalvar").textContent = n ? "Guardar no freezer" : "Digite o que entrou no freezer";
}

async function salvarFreezer(){
  const itens = Object.keys(FZ_IN).filter(k => FZ_IN[k] > 0).map(k => ({ produto_id: Number(k), qtd: FZ_IN[k] }));
  if(!itens.length) return;
  const btn = $("btnFzSalvar");
  btn.disabled = true; btn.textContent = "Salvando...";
  const { data, error } = await sb.rpc("jb_freezer_entrada", { p_itens: itens });
  if(error){
    btn.disabled = false; btn.textContent = "Guardar no freezer";
    aviso("fzMsg", /conte o freezer/.test(error.message || "")
      ? "Ainda não tem freezer contado. Faça a abertura de hoje (com o freezer) e depois volte aqui."
      : "Não consegui salvar agora. Confira o sinal e tente de novo.", "err");
    window.scrollTo(0, 0);
    return;
  }
  const n = itens.reduce((s, i) => s + i.qtd, 0);
  FZ_IN = {};
  await carregarHome();
  aviso("homeMsg", n + (n === 1 ? " unidade entrou" : " unidades entraram") + " no freezer." + (typeof data === "number" ? " Agora tem " + data + " no freezer." : ""), "ok");
  window.scrollTo(0, 0);
}

/* ============================================================
   HISTÓRICO
   ============================================================ */
async function abrirHistorico(){
  const { data } = await sb.from("jb_contagem")
    .select("data,momento").order("data",{ascending:false}).limit(40);
  const porDia = {};
  (data || []).forEach(c => { (porDia[c.data] = porDia[c.data] || {})[c.momento] = true; });
  const dias = Object.keys(porDia).sort().reverse().slice(0,14);

  const box = $("histList");
  box.innerHTML = "";
  if(!dias.length){
    const p = document.createElement("p");
    p.className = "tip"; p.style.margin = "10px 0";
    p.textContent = "Ainda não há contagem registrada.";
    box.appendChild(p);
  }
  dias.forEach(d => {
    const row = document.createElement("div"); row.className = "h";
    const dt = document.createElement("span"); dt.className = "dt"; dt.textContent = dataCurta(d);
    const st = document.createElement("span");
    const completo = porDia[d].abertura && porDia[d].fechamento;
    st.className = "st" + (completo ? " ok" : "");
    st.textContent = completo ? "fechado ✓" : (porDia[d].abertura ? "sem fechamento" : "só fechamento");
    row.append(dt, st);
    /* Só gestor abre o resultado do dia: o número do que saiu nasce da
       contagem da abertura, que a equipe não vê. */
    if(completo && EU && EU.papel === "gestor"){
      row.style.cursor = "pointer";
      row.onclick = () => mostrarResultado(d);
    }
    box.appendChild(row);
  });
  show("scHist");
}
