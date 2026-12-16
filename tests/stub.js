/* Banco falso do JB OS para os testes.
   Um stub só, com a semântica que o app usa: from().select().eq().in()..., rpc(), auth.
   Emula o RLS por papel do jeito que o banco de verdade faz. */

const hojeSP = (agora) => new Intl.DateTimeFormat("en-CA",
  { timeZone: "America/Sao_Paulo", year: "numeric", month: "2-digit", day: "2-digit" }).format(agora ? new Date(agora) : new Date());

function diaMais(iso, n){
  const d = new Date(iso + "T12:00:00Z"); d.setUTCDate(d.getUTCDate() + n); return d.toISOString().slice(0, 10);
}

const USUARIOS = {
  uJes: { user_id: "uJes", nome: "Jessica", papel: "gestor",   ativo: true },
  uHen: { user_id: "uHen", nome: "Henrique", papel: "gestor",  ativo: true },
  uYas: { user_id: "uYas", nome: "Yasmin",  papel: "equipe",   ativo: true },
  uEli: { user_id: "uEli", nome: "Eliana",  papel: "producao", ativo: true }
};

/* Base pequena e coerente: 3 produtos, 2 fichas, 1 sub-receita, 4 canais. */
function baseDB(agora){
  const hoje = hojeSP(agora);
  const mes = hoje.slice(0, 7) + "-01";
  return {
    jb_usuario: Object.values(USUARIOS),
    jb_produto: [
      { id: 1, nome: "Brownie Brigadeiro", ordem: 1, ativo: true,  foto_url: null },
      { id: 2, nome: "Bolo Gelado Supreme", ordem: 2, ativo: true, foto_url: null },
      { id: 3, nome: "Pudim", ordem: 3, ativo: true, foto_url: null },
      { id: 4, nome: "Torta antiga", ordem: 4, ativo: false, foto_url: null }
    ],
    jb_contagem: [],
    jb_contagem_item: [],
    jb_adendo: [],
    jb_ficha: [
      { id: 10, nome: "Brownie Brigadeiro", produto_id: 1, rendimento_un: 24, tempo_mo_min: 60, rascunho: false, modo_preparo: "Misture tudo", preparo_conferido: false, foto_url: null, ativo: true },
      { id: 11, nome: "Pudim", produto_id: 3, rendimento_un: 10, tempo_mo_min: 30, rascunho: true, modo_preparo: null, preparo_conferido: false, foto_url: null, ativo: true }
    ],
    jb_ficha_item: [
      { ficha_id: 10, ordem: 1, ingrediente: "Chocolate 50%", unidade: "g",  qtd: 500 },
      { ficha_id: 10, ordem: 2, ingrediente: "Ovos",          unidade: "un", qtd: 6 },
      { ficha_id: 10, ordem: 3, ingrediente: "Massa Brownie", unidade: "kg", qtd: 1 }
    ],
    jb_subreceita: [
      { id: 20, nome: "Massa Brownie", rendimento_kg: 2.5, custo_kg: 30, ativo: true, modo_preparo: "Bata", preparo_conferido: true, unidade_producao: "massa" },
      { id: 21, nome: "Creme de Ninho", rendimento_kg: 1.0, custo_kg: 40, ativo: true, modo_preparo: "Bata", preparo_conferido: true, unidade_producao: "panela" }
    ],
    jb_subreceita_item: [
      { subreceita_id: 20, ordem: 1, ingrediente: "Chocolate 50%", unidade: "g", qtd: 800 }
    ],
    jb_insumo: [
      { id: 100, nome: "Chocolate 50%", unidade: "kg", custo_unit: 40, fornecedor: "Distribuidora", categoria: "ingrediente", equiv_g: null, ativo: true,
        no_estoque: true, local: "secos", emb_nome: "pacote 2,05kg", emb_qtd: 2.05, cobertura_semanas: 2, consumo_semana_manual: 3,
        foto_url: "img/insumos/chocolate-blend-melken.jpg" },
      { id: 101, nome: "Ovos",          unidade: "un", custo_unit: 0.72, fornecedor: "Granja", categoria: "ingrediente", equiv_g: null, ativo: true,
        no_estoque: true, local: "secos", emb_nome: null, emb_qtd: null, cobertura_semanas: 2, consumo_semana_manual: 100 },
      { id: 102, nome: "Açúcar",        unidade: "kg", custo_unit: 2.69, fornecedor: null, categoria: "ingrediente", equiv_g: null, ativo: true,
        no_estoque: false, cobertura_semanas: 2 }
    ],
    jb_estoque_contagem: [],
    jb_bolo_opcao: [
      { id:"tam_pp", grupo:"tamanho", nome:"PP", descricao:"13cm", ordem:10, ativo:true, preco_pp:0, preco_p:0, preco_m:0, preco_g:0 },
      { id:"tam_m",  grupo:"tamanho", nome:"M",  descricao:"17cm", ordem:30, ativo:true, preco_pp:0, preco_p:0, preco_m:0, preco_g:0 },
      { id:"mod_naked", grupo:"modelo", nome:"Naked Cake", ordem:10, ativo:true, preco_pp:194, preco_p:226, preco_m:260, preco_g:320 },
      { id:"mod_chant", grupo:"modelo", nome:"Chantininho", ordem:20, ativo:true, preco_pp:240, preco_p:290, preco_m:340, preco_g:390 },
      { id:"mas_brownie", grupo:"massa", nome:"Brownie", ordem:40, ativo:true, premium:true, preco_pp:64, preco_p:64, preco_m:88, preco_g:88 },
      { id:"rec_kinder", grupo:"recheio", nome:"Kinder Bueno", ordem:50, ativo:true, premium:true, preco_pp:45, preco_p:45, preco_m:68, preco_g:68 }
    ],
    jb_reembolso: [],
    jb_pagamento_diarista: [],
    jb_parceria: [
      { id: 1, codigo:"PC1001", criado_em: new Date(Date.now() - 2 * 36e5).toISOString(), com_quem:"jessica", tipo:"publi",
        nome:"Marina Souza", marca:"Granola Boa", instagram:"granolaboa", contato:"11988887777", quando:"dezembro", formato:"permuta",
        ideia:"Queremos uma receita de pote com a nossa granola, em reels.", status:"nova", nota_interna:null },
      { id: 2, codigo:"PC1002", criado_em: new Date(Date.now() - 5 * 864e5).toISOString(), com_quem:"jb", tipo:"corporativo",
        nome:"Carlos", marca:"Agência Norte", instagram:null, contato:"rh@agencianorte.com.br", quando:"20/12", formato:"pago",
        ideia:"Kits de fim de ano para 40 pessoas da equipe.", status:"conversando", nota_interna:null,
        avaliacao: { nota: 10, veredito: "sim", corte: null, resumo: "Pedido pago e grande, com data fora do pico.",
          criterios: { dinheiro: { n: 2, porque: "40 kits pagos" }, alcance: { n: 1, porque: "empresa com equipe em SP" },
                       venda: { n: 2, porque: "venda direta" }, marca: { n: 2, porque: "presente de fim de ano" },
                       trabalho: { n: 1, porque: "um dia de produção" }, custo: { n: 2, porque: "sem custo extra" } },
          assunto: "Kits de fim de ano da JB",
          mensagens: { curta: "oi, Carlos! topamos sim :)", media: "oi, Carlos, tudo bem? os kits ficam lindos..", emocional: "Carlos, que alegria.." },
          recomendada: "media", avaliado_em: new Date().toISOString() },
        respondido_em: null, resposta_canal: null, resposta_versao: null },
      { id: 3, codigo:"PC1003", criado_em: new Date(Date.now() - 20 * 864e5).toISOString(), com_quem:"jb", tipo:"revenda",
        nome:"Paula", marca:"Café Esquina", instagram:"cafeesquina", contato:"11977776666", quando:null, formato:null,
        ideia:"Ter os potes da JB no nosso café.", status:"recusada", nota_interna:"Longe demais para entrega diária." }
    ],
    jb_encomenda: [
      { id: 1, codigo:"JB1001", cliente_nome:"Ana Paula", cliente_whats:"11988887777", status:"nova", sinal_pago:false,
        retirada_em: new Date(Date.now() + 3 * 864e5).toISOString(), forma:"uber",
        total: 712, sinal: 356, cor:"rosa bebê", escrita:"Feliz 30, Ana", ocasiao:"aniversário", obs:null, orcamento:false, nota_interna:null,
        itens: [ { grupo:"tamanho", nome:"Tamanho M, 17cm", valor:0 }, { grupo:"modelo", nome:"Chantininho", valor:340 },
                 { grupo:"massa", nome:"Massa brownie", valor:88 }, { grupo:"combinacao", nome:"Duo brownie, com ninho trufado", valor:76 },
                 { grupo:"adicional", nome:"Morangos frescos", valor:60 }, { grupo:"decoracao", nome:"Espatulado com escrita", valor:80 },
                 { grupo:"acabamento", nome:"Glitter, pérolas ou dragées", valor:68 } ] },
      { id: 2, codigo:"JB1002", cliente_nome:"Bruno", cliente_whats:"11977776666", status:"confirmada", sinal_pago:true,
        retirada_em: new Date(Date.now() + 5 * 864e5).toISOString(), forma:"retirada",
        total: 194, sinal: 97, orcamento:false, nota_interna:null,
        itens: [ { grupo:"tamanho", nome:"Tamanho PP, 13cm", valor:0 }, { grupo:"modelo", nome:"Naked Cake", valor:194 },
                 { grupo:"massa", nome:"Massa baunilha", valor:0 }, { grupo:"recheio", nome:"Recheio doce de leite", valor:0 } ] },
      { id: 3, codigo:"JB1003", cliente_nome:"Carla", cliente_whats:"11966665555", status:"entregue", sinal_pago:true,
        retirada_em: new Date(Date.now() - 2 * 864e5).toISOString(), forma:"retirada",
        total: 260, sinal: 130, orcamento:false, nota_interna:null,
        itens: [ { grupo:"modelo", nome:"Naked Cake", valor:260 } ] }
    ],
    jb_estoque_item: [],
    jb_uso_ingrediente: [{ nome: "Chocolate 50%", em_fichas: 1, em_subreceitas: 1 }, { nome: "Ovos", em_fichas: 1, em_subreceitas: 0 }],
    jb_insumo_ultimo_pago: [
      { insumo_id: 102, compra_item_id: 12, data: hoje, fornecedor: "Atacadão", custo_base: 2.89, unidade_base: "kg" }
    ],
    jb_canal: [
      { id: 1, nome: "Próprio", ordem: 1, taxa: 0,    promo: 0,    ativo: true, taxa_efetiva: null, taxa_efetiva_em: null },
      { id: 2, nome: "iFood",   ordem: 2, taxa: 0.30, promo: 0.15, ativo: true, taxa_efetiva: null, taxa_efetiva_em: null },
      { id: 3, nome: "99Food",  ordem: 3, taxa: 0.27, promo: 0.47, ativo: true, taxa_efetiva: null, taxa_efetiva_em: null, vale_fatia: 0.0455, vale_fatia_em: hoje },
      { id: 9, nome: "Vale-refeição", ordem: 50, taxa: 0, promo: 0, ativo: false, taxa_efetiva: null, taxa_efetiva_em: null, vale_fatia: 0 }
    ],
    jb_vale_taxa: [
      { operadora: "Pluxee", taxa: 0.1516, taxa_contrato: 0.053, medido_em: hoje, antecipacao: true, modalidades: 2 }
    ],
    jb_config: [
      { chave: "custo_fixo_mes", valor: 8846.98 }, { chave: "volume_mes", valor: 1700 },
      { chave: "custo_hora", valor: 17.5 }, { chave: "perdas_pct", valor: 0.05 },
      { chave: "margem_alvo", valor: 0.2 }, { chave: "pro_labore_mes", valor: 2500 },
      { chave: "imposto_pct", valor: 0.05 }, { chave: "volume_min_dias", valor: 7 }
    ],
    jb_custo_fixo_item: [{ id: 1, nome: "Aluguel do ateliê (metade)", valor: 1916.11, ordem: 10, ativo: true, obs: null }],
    jb_custo_fixo_calculado: [
      { origem: "item", nome: "Aluguel do ateliê (metade)", valor: 1916.11, ordem: 10, obs: null, item_id: 1 },
      { origem: "folha", nome: "Folha: Yasmin", valor: 3683.33, ordem: 900, obs: "Acordo semanal de R$ 850.00", item_id: null },
      { origem: "pro_labore", nome: "Pró-labore da Jessica", valor: 2500, ordem: 950, obs: null, item_id: null }
    ],
    jb_custo_fixo_total: [{ total: 8099.44, folha: 3683.33, contas: 1916.11, pro_labore: 2500 }],
    jb_volume_calculado: [{ volume: 1700, dias_de_contagem: 1, origem: "cadastro", media_dia: 32,
      min_dias: 7, volume_real: 960, volume_cadastro: 1700, dias_fora: 0 }],
    jb_giro_produto: [
      { ficha_id: 10, produto: "Brownie Brigadeiro", nome_na_contagem: "Brownie Classico",
        vendeu: 60, perdeu: 2, dias: 12,
        inconsistente: false, por_dia: 5, por_mes: 150, fatia: 0.4, perda_pct: 0.032 }
    ],
    jb_preco: [
      { ficha_id: 10, canal_id: 1, preco: 18 }, { ficha_id: 10, canal_id: 2, preco: 22 }
    ],
    jb_margem: [
      { ficha_id: 10, produto: "Brownie Brigadeiro", rascunho: false, canal_id: 1, preco: 18, custo_total: 12, custo_fixo_un: 5.43, cmv: 6, fatia_app: 0 },
      { ficha_id: 10, produto: "Brownie Brigadeiro", rascunho: false, canal_id: 2, preco: 22, custo_total: 12, custo_fixo_un: 5.43, cmv: 6, fatia_app: 0.334 },
      { ficha_id: 10, produto: "Brownie Brigadeiro", rascunho: false, canal_id: 3, preco: 24, custo_total: 12, custo_fixo_un: 5.43, cmv: 6, fatia_app: 0.528 },
      { ficha_id: 11, produto: "Pudim", rascunho: true, canal_id: 1, preco: null, custo_total: 9, custo_fixo_un: 5.43, cmv: 4, fatia_app: 0 },
      { ficha_id: 27, produto: "Bolo chocolate com brigadeiro Naked PP", rascunho: false, canal_id: 1, preco: 170, custo_total: 44.42, custo_fixo_un: 5.43, cmv: 37.61, fatia_app: 0, encomenda: true }
    ],
    jb_promo_teto: [
      { produto: "Bolo Gelado Supreme", canal: "99Food", canal_ordem: 30, preco: 26.98, cmv: 5.07, custo_fixo_un: 4.94,
        teto: 0.3298, lucro_20: 3.51, lucro_25: 2.16, lucro_30: 0.81, lucro_40: -1.89 },
      { produto: "Cookie Nutella", canal: "99Food", canal_ordem: 30, preco: 22.90, cmv: 5.20, custo_fixo_un: 4.94,
        teto: 0.2576, lucro_20: 1.33, lucro_25: 0.19, lucro_30: -0.96, lucro_40: -3.25 },
      { produto: "Potinho Brigadeiro Cremoso", canal: "99Food", canal_ordem: 30, preco: 10.99, cmv: 4.08, custo_fixo_un: 4.94,
        teto: -0.1802, lucro_20: -4.25, lucro_25: -4.79, lucro_30: -5.34, lucro_40: -6.44 },
      { produto: "Bolo Gelado Supreme", canal: "iFood", canal_ordem: 20, preco: 27.80, cmv: 5.07, custo_fixo_un: 4.94,
        teto: 0.4111, lucro_20: 5.32, lucro_25: 3.93, lucro_30: 2.54, lucro_40: -0.24 }
    ],
    jb_pendencias: [
      { grupo: "taxa", ordem: 10, texto: "Medir a taxa efetiva do iFood", dica: "Pegue um repasse", qtd: 1 },
      { grupo: "contagem", ordem: 20, texto: "6 dias sem nenhuma contagem nos últimos 7", dica: "Dias: 01/09", qtd: 6 },
      { grupo: "receita", ordem: 30, texto: "23 receitas sem passo a passo conferido", dica: "", qtd: 23 }
    ],
    jb_producao_item: [
      { id: 1, data: hoje, tipo: "ficha", ref_id: 10, qtd: 48, feito: false, feito_em: null, obs: null, para: "todos", criado_em: hoje + "T10:00:00Z" },
      { id: 2, data: hoje, tipo: "subreceita", ref_id: 20, qtd: 3, feito: false, feito_em: null, obs: null, para: "producao", criado_em: hoje + "T10:05:00Z" },
      { id: 3, data: hoje, tipo: "ficha", ref_id: 11, qtd: 5, feito: false, feito_em: null, obs: null, para: "equipe", criado_em: hoje + "T10:06:00Z" }
    ],
    jb_perda: [],
    jb_freezer_mov: [],
    jb_conta: [
      { id: 1, tipo: "imposto", descricao: "DAS do Simples, setembro/2026", competencia: "2026-09-01", vencimento: diaMais(hoje, -2), valor: 1240.00,
        codigo_barras: "858000000127400003282622930720262754978640606311", documento: "07.20.26275.9786406-0", boleto_path: "1/boleto-1.pdf",
        comprovante_path: null, pago_em: null, valor_pago: null, pago_por: null, nf_conta_fixa_id: null, obs: null, arquivada: false },
      { id: 2, tipo: "fixa", descricao: "Contabilidade", competencia: hoje.slice(0, 7) + "-01", vencimento: diaMais(hoje, 2), valor: 200.00,
        codigo_barras: null, documento: null, boleto_path: null, comprovante_path: null, pago_em: null, valor_pago: null, pago_por: null,
        nf_conta_fixa_id: 27, obs: null, arquivada: false },
      { id: 3, tipo: "fixa", descricao: "Aluguel do ateliê (metade)", competencia: hoje.slice(0, 7) + "-01", vencimento: diaMais(hoje, -4), valor: 1916.11,
        codigo_barras: null, documento: null, boleto_path: null, comprovante_path: null, pago_em: diaMais(hoje, -6), valor_pago: 1916.11, pago_por: "financeiro",
        nf_conta_fixa_id: 9, obs: null, arquivada: false },
      { id: 4, tipo: "imposto", descricao: "Multa por atraso da declaração", competencia: "2026-07-01", vencimento: diaMais(hoje, 20), valor: 25.00,
        codigo_barras: null, documento: null, boleto_path: null, comprovante_path: null, pago_em: null, valor_pago: null, pago_por: null,
        nf_conta_fixa_id: null, obs: "DARF código 4406.", arquivada: false },
      { id: 5, tipo: "fornecedor", descricao: "Boleto antigo arquivado", competencia: null, vencimento: diaMais(hoje, 1), valor: 10.00,
        codigo_barras: null, documento: null, boleto_path: null, comprovante_path: null, pago_em: null, valor_pago: null, pago_por: null,
        nf_conta_fixa_id: null, obs: null, arquivada: true }
    ],
    jb_tarefa: [],
    jb_acordo: [
      { id: 1, user_id: "uEli", inicio: "2026-01-01", fim: null, regime: "diaria", valor: 140, dias_semana: [4, 5], turno: "dia", obs: null, a_confirmar: false },
      { id: 3, user_id: "uYas", inicio: "2026-09-01", fim: null, regime: "semanal", valor: 850, dias_semana: [0, 1, 2, 3, 4, 5, 6], turno: "noite", obs: null, a_confirmar: false }
    ],
    jb_dia_trabalhado: [],
    jb_ocorrencia: [],
    jb_escala: [
      { id: 1, user_id: "uEli", dia_semana: 4, entrada: "09:00:00", saida: null, inicio: "2026-01-01", fim: null },
      { id: 2, user_id: "uEli", dia_semana: 5, entrada: "09:00:00", saida: null, inicio: "2026-01-01", fim: null },
      ...[["0","14:00"],["1","18:00"],["2","16:30"],["3","18:40"],["4","16:30"],["5","18:40"],["6","17:30"]].map(([d,h], i) =>
        ({ id: 10 + i, user_id: "uYas", dia_semana: Number(d), entrada: h + ":00", saida: d === "0" ? "22:00:00" : "23:00:00", inicio: "2026-09-01", fim: d === "0" ? "2026-10-03" : null })),
      { id: 20, user_id: "uYas", dia_semana: 0, entrada: "15:00:00", saida: "23:00:00", inicio: "2026-10-04", fim: null }
    ],
    jb_pessoal_mes: [],
    jb_mes: [{ mes, saidas: 8687.25, saidas_manual: false, obs: "Contas fixas mais gastos", atualizado_em: new Date(Date.now() - 2 * 86400000).toISOString() }],
    jb_faturamento: [
      { mes, canal_id: 2, valor: 317.02, manual: false },
      { mes, canal_id: 3, valor: 3011.12, manual: false }
    ]
  };
}

/* O código do stub roda dentro da página. Recebe o DB e o usuário logado. */
function stubSource(uid, db, agora){
  return `
window.__UID=${JSON.stringify(uid)}; window.__DB=${JSON.stringify(db)}; window.__LOG=[];
${agora ? "window.__AGORA=" + JSON.stringify(agora) + ";" : ""}
(function(){
  const DB = window.__DB;
  const eu = () => DB.jb_usuario.find(u => u.user_id === window.__UID) || null;
  const gestor = () => { const u = eu(); return !!(u && u.ativo && u.papel === "gestor"); };
  const membro = () => { const u = eu(); return !!(u && u.ativo); };
  /* o freezer mora na última contagem com freezer contado até o dia */
  const refFreezer = dia => DB.jb_contagem.filter(c => c.freezer_contado && c.data <= dia)
    .sort((a, b) => a.data !== b.data ? (a.data < b.data ? 1 : -1) : (a.momento === "fechamento" ? -1 : 1))[0] || null;
  /* freela: entra por código, recebe um token, e só fala com as funções jb_freela_* */
  const agoraMs = () => window.__AGORA ? Date.parse(window.__AGORA) : Date.now();
  const frAbertas = () => (DB.jb_freela_acesso || []).filter(a => !a.encerrado_em && Date.parse(a.valido_de) <= agoraMs() && agoraMs() < Date.parse(a.valido_ate))
                                                     .sort((a, b) => b.id - a.id);
  const frAberta = () => frAbertas()[0] || null;
  const frPorToken = tk => tk ? (frAbertas().find(a => a.token === tk) || null) : null;
  /* igual a public.jb_item_visivel do banco */
  const itemVisivel = (p, papel, freela) => {
    if(p.quem){
      const q = p.quem.map(x => String(x).trim().toLowerCase());
      return q.includes("todos") || (!!papel && q.includes(papel))
        || (!!freela && (q.includes("freelas") || q.includes("fr:" + String(freela).trim().toLowerCase())));
    }
    if(freela) return (!p.para_freela && p.para === "todos") || p.para_freela === "*" || String(p.para_freela || "").trim().toLowerCase() === String(freela).trim().toLowerCase();
    return !p.para_freela && (!p.para || p.para === "todos" || p.para === papel);
  };
  const registrosDe = id => (DB.jb_producao_registro || []).filter(r => r.item_id === id);
  const comFeitos = p => { const rs = registrosDe(p.id);
    return { feito_qtd: rs.length ? rs.reduce((t, r) => t + Number(r.qtd), 0) : null, feitos: rs.length ? rs.map(r => ({ nome: r.nome, qtd: r.qtd, em: r.atualizado_em })) : null }; };
  /* igual a interno.jb_registrar_feito */
  const registrarFeito = (it, nome, qtd) => {
    DB.jb_producao_registro = DB.jb_producao_registro || [];
    const ex = DB.jb_producao_registro.find(r => r.item_id === it.id && r.nome.trim().toLowerCase() === nome.trim().toLowerCase());
    const em = new Date(agoraMs()).toISOString();
    if(ex){ ex.qtd = qtd; ex.atualizado_em = em; } else DB.jb_producao_registro.push({ id: nextId("jb_producao_registro"), item_id: it.id, nome: nome.trim(), qtd, criado_em: em, atualizado_em: em });
    const rs = registrosDe(it.id);
    const total = rs.reduce((t, r) => t + Number(r.qtd), 0);
    let todos = false;
    if(it.quem && !it.quem.includes("todos") && !it.quem.includes("freelas")){
      const esp = new Set();
      it.quem.forEach(q => { if(q.startsWith("fr:")) esp.add(q.slice(3).trim().toLowerCase()); });
      (DB.jb_usuario || []).filter(u => u.ativo && (u.papel === "producao" || u.papel === "equipe") && it.quem.includes(u.papel)).forEach(u => esp.add(u.nome.toLowerCase()));
      todos = esp.size > 0 && [...esp].every(n => rs.some(r => r.nome.trim().toLowerCase() === n));
    }
    const feito = total >= Number(it.qtd) || todos;
    it.feito = feito; it.feito_em = feito ? (it.feito_em || em) : null; it.feito_por = rs.map(r => r.nome).join(", ");
    return { feito, total, pedido: Number(it.qtd) };
  };
  const hojeSP = () => new Intl.DateTimeFormat("en-CA",{timeZone:"America/Sao_Paulo",year:"numeric",month:"2-digit",day:"2-digit"}).format(window.__AGORA ? new Date(window.__AGORA) : new Date());
  const nextId = t => Math.max(0, ...(DB[t]||[]).map(r => Number(r.id)||0)) + 1;
  const diaMais = (iso, n) => { const d = new Date(iso + "T12:00:00Z"); d.setUTCDate(d.getUTCDate() + n); return d.toISOString().slice(0,10); };

  /* views calculadas a partir das tabelas */
  function viewProdutoApp(){
    return DB.jb_produto.map(p => {
      const f = DB.jb_ficha.find(x => x.produto_id === p.id);
      return { id:p.id, nome:p.nome, ordem:p.ordem, ativo:p.ativo, foto_url: p.foto_url || (f && f.foto_url) || null, congela: !!p.congela };
    });
  }
  function itensVisiveis(){
    return DB.jb_contagem_item.filter(i => {
      const c = DB.jb_contagem.find(x => x.id === i.contagem_id);
      return c && (gestor() || c.registrado_por === window.__UID);
    });
  }
  function viewSaidas(){
    const vis = itensVisiveis(); const out = [];
    DB.jb_contagem.filter(c => c.momento === "abertura").forEach(a => {
      const f = DB.jb_contagem.find(x => x.data === a.data && x.momento === "fechamento");
      vis.filter(i => i.contagem_id === a.id).forEach(ia => {
        const p = DB.jb_produto.find(x => x.id === ia.produto_id); if(!p) return;
        const isf = f ? vis.find(i => i.contagem_id === f.id && i.produto_id === p.id) : null;
        const sobrou = f ? (isf ? isf.qtd : null) : 0;
        const saiu = f ? (isf ? ia.qtd - isf.qtd : null) : ia.qtd;
        const dep = DB.jb_adendo.filter(x => x.data === a.data && x.produto_id === p.id).reduce((s,x) => s + (x.qtd||0), 0);
        // o que a geladeira guardou do dia anterior, ja descontado o que saiu depois de fechar
        const somaPerda = (dia, pid, apos) => (DB.jb_perda||[])
          .filter(x => x.data === dia && x.produto_id === pid && !!x.apos_fechamento === apos && !x.anulada)
          .reduce((s,x) => s + (x.qtd||0), 0);
        const ontem = diaMais(a.data, -1);
        const fo = DB.jb_contagem.find(x => x.data === ontem && x.momento === "fechamento");
        const ito = fo ? vis.find(i => i.contagem_id === fo.id && i.produto_id === p.id) : null;
        const depO = DB.jb_adendo.filter(x => x.data === ontem && x.produto_id === p.id).reduce((s,x) => s + (x.qtd||0), 0);
        const deOntem = (fo && ito) ? Math.max(0, ito.qtd - depO - somaPerda(ontem, p.id, true)) : null;
        const per = somaPerda(a.data, p.id, false);
        const perDep = somaPerda(a.data, p.id, true);
        const total = saiu === null ? null : saiu + dep;
        out.push({ data:a.data, produto_id:p.id, produto:p.nome, ordem:p.ordem, deixou:ia.qtd, sobrou, saiu, depois:dep,
                   saiu_total: total, fechado: !!f,
                   de_ontem: deOntem, entrou: deOntem === null ? null : ia.qtd - deOntem,
                   perdeu: per, vendeu: total === null ? null : total - per,
                   perdeu_depois: perDep,
                   ficou: f ? Math.max(0, (isf ? isf.qtd : 0) - dep - perDep) : null });
      });
    });
    return out;
  }
  function viewReceitaFicha(){ return DB.jb_ficha.filter(f => f.ativo).map(f => ({ ficha_id:f.id, nome:f.nome, rendimento_un:f.rendimento_un, tempo_mo_min:f.tempo_mo_min, modo_preparo:f.modo_preparo, preparo_conferido:f.preparo_conferido, rascunho:f.rascunho, foto_url:f.foto_url })); }
  function viewReceitaFichaItem(){ return DB.jb_ficha_item.map(i => { const s = DB.jb_subreceita.find(x => x.nome === i.ingrediente && x.ativo); return { ...i, e_subreceita: !!s, subreceita_id: s ? s.id : null }; }); }
  function viewReceitaSub(){ return DB.jb_subreceita.filter(s => s.ativo).map(s => ({ subreceita_id:s.id, nome:s.nome, rendimento_kg:s.rendimento_kg, modo_preparo:s.modo_preparo, preparo_conferido:s.preparo_conferido, unidade_producao:s.unidade_producao || "receita" })); }
  function viewReceitaSubItem(){ return DB.jb_subreceita_item.map(i => ({ ...i, e_subreceita:false, subreceita_id_link:null })); }
  function viewProducaoDia(){
    /* igual à view do banco: gestor vê tudo, os outros só o que é deles ou de todos */
    const meu = (eu() || {}).papel;
    return DB.jb_producao_item.filter(p => gestor() || itemVisivel(p, meu, null)).map(p => {
      const f = p.tipo === "ficha" ? DB.jb_ficha.find(x => x.id === p.ref_id) : null;
      const s = p.tipo === "subreceita" ? DB.jb_subreceita.find(x => x.id === p.ref_id) : null;
      const r = f || s || {};
      return { ...p, nome: r.nome, rendimento: f ? f.rendimento_un : (s ? s.rendimento_kg : null), unidade: f ? "un" : "kg",
               preparo_conferido: !!r.preparo_conferido, modo_preparo: r.modo_preparo || null, foto_url: f ? f.foto_url : null,
               unidade_producao: s ? (s.unidade_producao || "receita") : null, ...comFeitos(p) };
    });
  }
  function viewFichaCusto(){ return DB.jb_ficha.map(f => ({ id:f.id, nome:f.nome, produto_id:f.produto_id, rendimento_un:f.rendimento_un, tempo_mo_min:f.tempo_mo_min, custo_unit: 6, itens: DB.jb_ficha_item.filter(i => i.ficha_id === f.id).length, itens_sem_preco:0, itens_sem_quantidade:0, rascunho:f.rascunho, cmv_ingrediente_un:5, cmv_embalagem_un:1 })); }
  function viewSubCusto(){ return DB.jb_subreceita.map(s => ({ id:s.id, nome:s.nome, rendimento_kg:s.rendimento_kg, custo_kg_planilha:s.custo_kg, custo_total:32, custo_kg_calculado:12.8, ingredientes_sem_preco:0 })); }

  function viewFichaItemCusto(){
    return DB.jb_ficha_item.map(fi => {
      const i = DB.jb_insumo.find(x => x.nome === fi.ingrediente);
      const s = DB.jb_subreceita.find(x => x.nome === fi.ingrediente);
      const custo = i ? i.custo_unit : (s ? 12.8 : null);
      return { ...fi, unidade_custo: i ? i.unidade : "kg", custo_referencia: custo,
               origem: i ? "insumo" : (s ? "sub-receita" : "sem cadastro"),
               custo_linha: custo == null ? null : fi.qtd * custo, categoria: i ? i.categoria : "ingrediente" };
    });
  }
  function viewResultadoMes(){
    return DB.jb_mes.map(m => {
      const entradas = DB.jb_faturamento.filter(f => f.mes === m.mes).reduce((s,f) => s + Number(f.valor), 0);
      return { ...m, entradas, resultado: entradas - Number(m.saidas), margem: entradas > 0 ? (entradas - Number(m.saidas)) / entradas : null,
               custo_fixo_referencia: (DB.jb_custo_fixo_total[0] || {}).total || null };
    });
  }
  /* espelho de jb_dia_vendas */
  function viewDiaVendas(){
    const m = {};
    viewSaidas().forEach(r => {
      const d = m[r.data] || (m[r.data] = { data: r.data, vendeu: 0, perdeu: 0, fechado: true });
      d.vendeu += Number(r.vendeu || 0);
      d.perdeu += Number(r.perdeu || 0);
      if(!r.fechado) d.fechado = false;
    });
    return Object.values(m).map(d => ({ ...d, confiavel: d.fechado && d.vendeu >= 0 }));
  }
  /* espelho de jb_kpi_destino: para onde vai cada R$1 do preco de tabela */
  function pesosDoMes(mes){
    const cfgN = c => { const r = DB.jb_config.find(x => x.chave === c); return r ? Number(r.valor) : 0; };
    const mix = DB.jb_giro_produto.filter(g => Number(g.fatia || 0) > 0 && !g.inconsistente);
    const linhas = [];
    DB.jb_faturamento.filter(f => f.mes === mes && Number(f.valor) > 0).forEach(f => {
      const cn = DB.jb_canal.find(c => c.id === f.canal_id); if(!cn) return;
      const fatia = cn.taxa_efetiva != null ? Number(cn.taxa_efetiva) : Number(cn.taxa||0) + Number(cn.promo||0);
      if(!(fatia < 1)) return;
      const bruto = Number(f.valor) / (1 - fatia);
      /* o peso de cada doce: a fatia dele sobre a soma das fatias que têm preço neste canal */
      const comPreco = mix.filter(g => { const m = DB.jb_margem.find(x => x.canal_id === f.canal_id && x.ficha_id === g.ficha_id); return m && !m.rascunho && Number(m.preco) > 0; });
      const somaF = comPreco.reduce((s, g) => s + Number(g.fatia), 0) || 1;
      mix.forEach(g => {
        const m = DB.jb_margem.find(x => x.canal_id === f.canal_id && x.ficha_id === g.ficha_id);
        if(!m || m.rascunho || !(Number(m.preco) > 0)) return;
        linhas.push({
          peso: bruto * Number(g.fatia) / somaF,
          p_app: Number(m.fatia_app || 0),
          p_imp: cfgN("imposto_pct"),
          p_ingr: Number(m.cmv) * (1 + cfgN("perdas_pct")) / Number(m.preco),
          p_fixo: Number(m.custo_fixo_un) * (1 + cfgN("perdas_pct")) / Number(m.preco),
          preco: Number(m.preco),
          contrib: Number(m.preco) * (1 - Number(m.fatia_app || 0) - cfgN("imposto_pct")) - Number(m.cmv) * (1 + cfgN("perdas_pct"))
        });
      });
    });
    return linhas;
  }
  const r4 = v => Math.round(v * 10000) / 10000;
  function viewKpiDestino(){
    const meses = [...new Set(DB.jb_faturamento.map(f => f.mes))];
    return meses.map(mes => {
      const L = pesosDoMes(mes), P = L.reduce((s,l) => s + l.peso, 0);
      if(!P) return null;
      const md = k => L.reduce((s,l) => s + l.peso * l[k], 0) / P;
      return { mes, app: r4(md("p_app")), imposto: r4(md("p_imp")), ingrediente: r4(md("p_ingr")),
               custo_fixo: r4(md("p_fixo")),
               sobra: r4(1 - md("p_app") - md("p_imp") - md("p_ingr") - md("p_fixo")),
               bruto_estimado: Math.round(P * 100) / 100 };
    }).filter(Boolean);
  }
  /* espelho de jb_kpi_mes */
  function viewKpiMes(){
    const fixo = DB.jb_custo_fixo_total[0] || {};
    const vol = DB.jb_volume_calculado[0] || {};
    return viewResultadoMes().map(r => {
      const L = pesosDoMes(r.mes), P = L.reduce((s,l) => s + l.peso, 0);
      const md = k => P ? L.reduce((s,l) => s + l.peso * l[k], 0) / P : null;
      const contrib = P ? md("contrib") : null;
      return {
        mes: r.mes, entradas: r.entradas, saidas: r.saidas, resultado: r.resultado, margem: r.margem,
        atualizado_em: r.atualizado_em,
        custo_fixo_mes: fixo.total ?? null, pro_labore: fixo.pro_labore ?? null,
        unidades_dia: vol.media_dia ?? null, unidades_mes: vol.volume ?? null,
        dias_contados: vol.dias_de_contagem ?? null, dias_fora: vol.dias_fora ?? 0,
        volume_origem: vol.origem ?? null,
        custo_fixo_un: vol.volume ? r4(Number(fixo.total) / Number(vol.volume)) : null,
        preco_medio: P ? Math.round(md("preco") * 100) / 100 : null,
        contrib_un: contrib == null ? null : Math.round(contrib * 100) / 100,
        equilibrio_dia: contrib > 0 ? Math.ceil(Number(fixo.total) / contrib / 30) : null
      };
    });
  }

  /* espelho de jb_estoque_saldo + jb_estoque_compras + jb_estoque_sugestao */
  function viewEstoqueSugestao(){
    const fechadas = (DB.jb_estoque_contagem||[]).filter(c => c.fechada)
                       .sort((a,b) => String(b.data).localeCompare(String(a.data)));
    const atual = fechadas[0] || null;
    const ant   = fechadas[1] || null;
    const itensDe = c => c ? (DB.jb_estoque_item||[]).filter(i => String(i.contagem_id) === String(c.id)) : [];
    const ia = itensDe(atual), ib = itensDe(ant);
    const compras = (de, ate) => {
      const m = {};
      (DB.jb_compra_item||[]).forEach(ci => {
        const c = (DB.jb_compra||[]).find(x => String(x.id) === String(ci.compra_id));
        if(!c || ci.insumo_id == null) return;
        if(de && !(String(c.data) > String(de))) return;
        if(ate && !(String(c.data) <= String(ate))) return;
        m[ci.insumo_id] = (m[ci.insumo_id] || 0) + Number(ci.qtd_base || 0);
      });
      return m;
    };
    const cPeriodo = atual && ant ? compras(ant.data, atual.data) : {};
    const cDepois  = atual ? compras(atual.data, null) : {};
    const dias = (atual && ant)
      ? Math.max(Math.round((new Date(atual.data) - new Date(ant.data)) / 86400000), 1) : null;

    return (DB.jb_insumo||[]).filter(i => i.ativo && i.no_estoque).map(i => {
      const ea = ia.find(x => String(x.insumo_id) === String(i.id));
      const eb = ib.find(x => String(x.insumo_id) === String(i.id));
      const saldoContado = ea ? Number(ea.qtd_base) : null;
      const saldo = (saldoContado || 0) + (cDepois[i.id] || 0);
      const consumoPeriodo = (ea && eb)
        ? Number(eb.qtd_base) + (cPeriodo[i.id] || 0) - Number(ea.qtd_base) : null;
      const porContagem = (consumoPeriodo != null && dias && consumoPeriodo > 0)
        ? consumoPeriodo / dias * 7 : null;
      const consumo = porContagem != null ? porContagem
                    : (i.consumo_semana_manual != null ? Number(i.consumo_semana_manual) : null);
      const cob = i.cobertura_semanas == null ? 2 : Number(i.cobertura_semanas);
      const falta = Math.round(Math.max((consumo || 0) * cob - saldo, 0) * 10000) / 10000;
      return {
        insumo_id: i.id, nome: i.nome, unidade: i.unidade, categoria: i.categoria,
        local: i.local || "sem prateleira", emb_nome: i.emb_nome, emb_qtd: i.emb_qtd, foto_url: i.foto_url || null,
        custo_unit: i.custo_unit, fornecedor: i.fornecedor, cobertura_semanas: cob,
        consumo_semana_manual: i.consumo_semana_manual,
        contado_em: atual ? atual.data : null,
        saldo_contado: saldoContado, validade: ea ? ea.validade : null,
        comprado_depois: cDepois[i.id] || 0, saldo,
        saldo_anterior: eb ? Number(eb.qtd_base) : null,
        comprado_no_periodo: cPeriodo[i.id] || 0,
        periodo_de: ant ? ant.data : null,
        consumo_periodo: consumoPeriodo, dias_periodo: dias,
        consumo_semana: consumo == null ? null : Math.round(consumo * 10000) / 10000,
        origem_consumo: consumoPeriodo != null ? "contagem"
                      : (i.consumo_semana_manual != null ? "estimado" : "sem base"),
        dura_semanas: consumo > 0 ? Math.round(saldo / consumo * 100) / 100 : null,
        falta,
        comprar_emb: (i.emb_qtd > 0 && consumo > 0)
          ? Math.ceil(Math.round(falta / Number(i.emb_qtd) * 1e6) / 1e6) : null,
        custo_da_compra: Math.round(falta * Number(i.custo_unit || 0) * 100) / 100,
        valor_parado: Math.round(saldo * Number(i.custo_unit || 0) * 100) / 100
      };
    });
  }

  /* jb_atraso_dia: chegada contra a entrada da escala do dia da semana (fuso de São Paulo) */
  function viewAtrasoDia(){
    const horaSP = ts => new Intl.DateTimeFormat("en-GB",{timeZone:"America/Sao_Paulo",hour:"2-digit",minute:"2-digit",hourCycle:"h23"}).format(new Date(ts));
    const dataSP = ts => new Intl.DateTimeFormat("en-CA",{timeZone:"America/Sao_Paulo",year:"numeric",month:"2-digit",day:"2-digit"}).format(new Date(ts));
    const visiveis = (DB.jb_dia_trabalhado||[]).filter(r => gestor() || r.user_id === window.__UID);
    return visiveis.map(d => {
      const dow = new Date(d.data + "T12:00:00Z").getUTCDay();
      const e = (DB.jb_escala||[]).filter(x => x.user_id === d.user_id && x.dia_semana === dow && x.inicio <= d.data && (!x.fim || x.fim >= d.data))
                                   .sort((a,b) => a.inicio < b.inicio ? 1 : -1)[0];
      let atraso = null;
      if(d.chegada && e){
        const [hc, mc] = horaSP(d.chegada).split(":").map(Number);
        const [he, me] = e.entrada.split(":").map(Number);
        const diasDif = (Date.parse(dataSP(d.chegada)) - Date.parse(d.data)) / 864e5;
        atraso = Math.max(0, diasDif * 1440 + hc * 60 + mc - (he * 60 + me));
      }
      const u = DB.jb_usuario.find(x => x.user_id === d.user_id) || {};
      return { id: d.id, user_id: d.user_id, nome: u.nome, data: d.data, status: d.status, chegada: d.chegada || null,
               chegada_origem: d.chegada_origem || null, hora_chegada: d.chegada ? horaSP(d.chegada) : null,
               entrada_prevista: e ? e.entrada.slice(0,5) : null, atraso_min: atraso,
               saida: d.saida || null, saida_origem: d.saida_origem || null, hora_saida: d.saida ? horaSP(d.saida) : null,
               saida_prevista: e && e.saida ? e.saida.slice(0,5) : null,
               saiu_antes_min: (d.saida && e && e.saida) ? Math.max(0, Math.floor((Date.parse(d.data + "T" + e.saida + "-03:00") - Date.parse(d.saida)) / 60000)) : null,
               minutos_no_atelie: (d.chegada && d.saida && Date.parse(d.saida) > Date.parse(d.chegada)) ? Math.floor((Date.parse(d.saida) - Date.parse(d.chegada)) / 60000) : null };
    });
  }

  function tabela(t){
    // resultado pronto de uma view, para o teste controlar o número (só gestor lê)
    if(DB["__" + t]) return gestor() ? DB["__" + t].map(x => ({ ...x })) : [];
    if(t === "jb_imposto_estimado" && DB.jb_imposto_regra){
      if(!gestor()) return [];
      const r = DB.jb_imposto_regra[0];
      const ef = r.anexo === "II" ? 0.0682 : 0.0633;
      const fixa = Number((DB.jb_config.find(c => c.chave === "imposto_pct") || {}).valor || 0);
      return [{ modo: r.modo, anexo: r.anexo, meses_com_dado: 9, rbt12: 437190.74, faixa: 3, aliquota_efetiva: ef, aliquota_fixa: fixa,
                pago_sobre_bruto: 0.0183, aliquota_usada: r.modo === "auto" ? ef : fixa }];
    }
    if(t === "jb_estoque_sugestao") return gestor() ? viewEstoqueSugestao() : [];
    if(t === "jb_produto_app") return viewProdutoApp();
    if(t === "jb_ficha_item_custo") return gestor() ? viewFichaItemCusto() : [];
    if(t === "jb_resultado_mes") return gestor() ? viewResultadoMes() : [];
    if(t === "jb_kpi_mes")     return gestor() ? viewKpiMes() : [];
    if(t === "jb_kpi_destino") return gestor() ? viewKpiDestino() : [];
    if(t === "jb_dia_vendas")  return gestor() ? viewDiaVendas() : [];
    if(t === "jb_saidas") return viewSaidas();
    if(t === "jb_atraso_dia") return gestor() ? viewAtrasoDia() : [];   // atraso é só do gestor (como no banco)
    if(t === "jb_dia_pago") return gestor() ? (DB.jb_dia_trabalhado||[]).filter(r => r.pago_em).map(r => ({ id:r.id, user_id:r.user_id, data:r.data, pago_em:r.pago_em, pago_por:r.pago_por })) : [];
    if(t === "jb_escala" && !gestor()) return (DB[t]||[]).filter(r => r.user_id === window.__UID);
    if(t === "jb_contagem_item") return itensVisiveis();
    if(t === "jb_receita_ficha") return viewReceitaFicha();
    if(t === "jb_receita_ficha_item") return viewReceitaFichaItem();
    if(t === "jb_receita_sub") return viewReceitaSub();
    if(t === "jb_receita_sub_item") return viewReceitaSubItem();
    if(t === "jb_producao_dia") return viewProducaoDia();
    if(t === "jb_tarefa_equipe"){ const u = eu(); return (DB.jb_tarefa_equipe || []).filter(r => gestor() || (u && membro() && itemVisivel(r, u.papel, null))).map(r => ({ ...r })); }
    if(t === "jb_ficha_custo") return viewFichaCusto();
    if(t === "jb_subreceita_custo") return viewSubCusto();
    // RLS de mentira: o que so gestor le
    const soGestor = ["jb_perda","jb_tarefa","jb_acordo","jb_pessoal_mes","jb_pendencias","jb_custo_fixo_item","jb_custo_fixo_calculado",
                      "jb_custo_fixo_total","jb_volume_calculado","jb_giro_produto","jb_insumo","jb_preco","jb_margem","jb_promo_teto","jb_canal","jb_config","jb_vale_taxa","jb_meio_pagamento",
                      "jb_mes","jb_faturamento","jb_ficha","jb_ficha_item","jb_subreceita","jb_subreceita_item","jb_uso_ingrediente",
                      "jb_insumo_ultimo_pago","jb_insumo_historico","jb_ficha_alertas","jb_compra","jb_compra_item","jb_estoque_contagem","jb_estoque_item","jb_estoque_sugestao",
                      "jb_kpi_mes","jb_kpi_destino","jb_dia_vendas","jb_encomenda","jb_parceria","jb_pagamento_diarista","jb_bolo_opcao","jb_ocorrencia","jb_conta","jb_falta","jb_freela","jb_banco_horas","jb_imposto_regra","jb_parametro","jb_contador_mes","jb_cartao_fatura","jb_freela_acesso","jb_quanto_param","jb_quanto_meta","jb_freela_pessoa"];
    if(soGestor.includes(t) && !gestor()) return [];
    if(t === "jb_dia_trabalhado" && !gestor()) return (DB[t]||[]).filter(r => r.user_id === window.__UID);
    if(t === "jb_reembolso" && !gestor()) return (DB[t]||[]).filter(r => r.user_id === window.__UID);
    if(t === "jb_contagem_mov" && !gestor()) return [];
    if(t === "jb_adendo" && !gestor()) return (DB[t]||[]).filter(r => r.registrado_por === window.__UID);
    if(t === "jb_usuario" && !gestor()) return (DB[t]||[]).filter(r => r.user_id === window.__UID);
    return (DB[t] || []).slice();
  }

  function query(t){
    const filtros = []; let ordem = null; let limite = null;
    const api = {
      select(cols){ window.__LOG.push(["select", t, cols || "*"]); return api; },
      order(c, o){ ordem = { c, asc: !(o && o.ascending === false) }; return api; },
      limit(n){ limite = n; return api; },
      eq(c, v){ filtros.push(r => String(r[c]) === String(v)); return api; },
      neq(c, v){ filtros.push(r => String(r[c]) !== String(v)); return api; },
      in(c, vals){ const s = vals.map(String); filtros.push(r => s.includes(String(r[c]))); return api; },
      gte(c, v){ filtros.push(r => r[c] != null && String(r[c]) >= String(v)); return api; },
      lte(c, v){ filtros.push(r => r[c] != null && String(r[c]) <= String(v)); return api; },
      lt(c, v){ filtros.push(r => r[c] != null && String(r[c]) < String(v)); return api; },
      gt(c, v){ filtros.push(r => r[c] != null && String(r[c]) > String(v)); return api; },
      is(c, v){ filtros.push(r => r[c] == v); return api; },
      or(expr){ filtros.push(r => expr.split(",").some(part => { const [col, op, val] = part.split("."); if(op === "is") return r[col] == null; if(op === "gte") return r[col] != null && String(r[col]) >= String(val); if(op === "eq") return String(r[col]) === String(val); return false; })); return api; },
      maybeSingle(){ return Promise.resolve(pick(true)); },
      single(){ const r = pick(true); return Promise.resolve(r.data ? r : { data:null, error:{ message:"no rows" } }); },
      insert(v){
        const arr = Array.isArray(v) ? v : [v];
        if(!membro()) return Promise.resolve({ data:null, error:{ message:"permission denied", code:"42501" } });
        // unique de nome em jb_produto e jb_insumo
        for(const x of arr){
          if((t === "jb_produto" || t === "jb_insumo") && (DB[t]||[]).some(r => r.nome === x.nome)){
            window.__LOG.push(["insert-erro", t, x]);
            return Promise.resolve({ data:null, error:{ message:"duplicate key value violates unique constraint", code:"23505" } });
          }
        }
        const feitas = arr.map(x => { const row = { ...x }; if(!("id" in row) && t !== "jb_contagem_item" && t !== "jb_preco" && t !== "jb_faturamento" && t !== "jb_ficha_item" && t !== "jb_subreceita_item") row.id = nextId(t); if(!row.criado_em) row.criado_em = new Date().toISOString(); (DB[t] = DB[t] || []).push(row); return row; });
        window.__LOG.push(["insert", t, arr]);
        const p = Promise.resolve({ data:feitas, error:null });
        p.select = () => ({ single: async () => ({ data:feitas[0], error:null }), maybeSingle: async () => ({ data:feitas[0], error:null }) });
        return p;
      },
      update(v){
        window.__LOG.push(["update", t, v]);
        const u = { eqs: [], ins: [] };
        const exec = async () => { let rows = DB[t] || []; u.eqs.forEach(([c,val]) => { rows = rows.filter(r => String(r[c]) === String(val)); }); u.ins.forEach(([c,vals]) => { rows = rows.filter(r => vals.map(String).includes(String(r[c]))); }); rows.forEach(r => Object.assign(r, v)); return { data:rows, error:null }; };
        const ch = { eq(c, val){ u.eqs.push([c, val]); return ch; }, in(c, vals){ u.ins.push([c, vals]); return ch; }, then(res, rej){ return exec().then(res, rej); }, select(){ return { single: exec, maybeSingle: exec }; } };
        return ch;
      },
      upsert(v, opts){
        window.__LOG.push(["upsert", t, v, opts]);
        const arr = Array.isArray(v) ? v : [v];
        const chaves = (opts && opts.onConflict ? opts.onConflict.split(",") : ["id"]).map(s => s.trim());
        arr.forEach(x => { const ex = (DB[t]||[]).find(r => chaves.every(k => String(r[k]) === String(x[k]))); if(ex) Object.assign(ex, x); else (DB[t] = DB[t] || []).push({ ...x }); });
        const p = Promise.resolve({ data:arr, error:null }); p.select = () => ({ single: async () => ({ data:arr[0], error:null }) }); return p;
      },
      delete(){
        window.__LOG.push(["delete", t]);
        const eqs = [];
        const exec = async () => { DB[t] = (DB[t]||[]).filter(r => !eqs.every(([c,val]) => String(r[c]) === String(val))); return { error:null }; };
        const ch = { eq(c, val){ eqs.push([c, val]); return ch; }, then(res, rej){ return exec().then(res, rej); } };
        return ch;
      },
      then(res, rej){ return Promise.resolve(pick(false)).then(res, rej); }
    };
    function pick(single){
      if(window.__FALHA && window.__FALHA[t]) return { data:null, error:{ message:"rede caiu (teste)" } };
      let rows = tabela(t);
      filtros.forEach(f => { rows = rows.filter(f); });
      if(ordem) rows.sort((a,b) => (a[ordem.c] > b[ordem.c] ? 1 : a[ordem.c] < b[ordem.c] ? -1 : 0) * (ordem.asc ? 1 : -1));
      if(limite) rows = rows.slice(0, limite);
      return { data: single ? (rows[0] || null) : rows, error:null };
    }
    return api;
  }

  async function rpc(nome, args){
    window.__LOG.push(["rpc", nome, args]);
    if(window.__FALHA && window.__FALHA["rpc:" + nome]) return { data:null, error:{ message:"rede caiu (teste)" } };
    if(nome === "jb_conferencia_geladeira"){
      if(!gestor()) return { data:null, error:{ message:"so gestor", code:"42501" } };
      const lista = (DB.__conf || []).filter(d => d.data >= args.p_de && d.data <= args.p_ate);
      return { data: JSON.parse(JSON.stringify(lista)), error:null };
    }
    if(nome === "jb_quanto_fazer"){
      if(!gestor()) return { data:null, error:{ message:"so gestor", code:"42501" } };
      const prm = (DB.jb_quanto_param || [])[0] || { dias: 7, margem_pct: 15 };
      const base = DB.__quanto ? JSON.parse(JSON.stringify(DB.__quanto))
        : { hoje: hojeSP(), dias_base: 0, itens: [], bases: [], total_fazer: 0 };
      base.dias = args && args.p_dias != null ? args.p_dias : (base.dias || prm.dias);
      base.margem_pct = args && args.p_margem_pct != null ? args.p_margem_pct : (base.margem_pct != null ? base.margem_pct : prm.margem_pct);
      return { data: base, error:null };
    }
    if(nome === "jb_quanto_insumos"){
      if(!gestor()) return { data:null, error:{ message:"so gestor", code:"42501" } };
      return { data: DB.__insumos ? JSON.parse(JSON.stringify(DB.__insumos)) : { insumos: [], preparos: [], sem_cadastro: [] }, error:null };
    }
    if(nome === "jb_freela_soltar_celular"){
      if(!gestor()) return { data:null, error:{ message:"so gestor", code:"42501" } };
      (DB.jb_freela_acesso || []).filter(a => !a.encerrado_em && a.id === args.p_id).forEach(a => { a.token = null; a.token_em = null; a.erros = 0; });
      return { data:null, error:null };
    }
    if(nome === "jb_tarefa_marcar"){
      const u = eu(); const t = (DB.jb_tarefa_equipe || []).find(x => x.id === args.p_id);
      if(!t) return { data:null, error:{ message:"tarefa nao encontrada" } };
      if(!(gestor() || (u && membro() && itemVisivel(t, u.papel, null)))) return { data:null, error:{ message:"tarefa de outra pessoa", code:"42501" } };
      t.feito = args.p_feito !== false; t.feito_em = t.feito ? new Date(agoraMs()).toISOString() : null; t.feito_por = t.feito ? u.nome : null;
      if(t.feito) t.nao_deu = false;
      return { data:{ ok:true, feito:t.feito }, error:null };
    }
    if(nome === "jb_tarefa_retorno" || nome === "jb_freela_retorno"){
      const fr = nome === "jb_freela_retorno" ? frPorToken(args.p_token) : null;
      const u = eu();
      if(nome === "jb_freela_retorno" ? !fr : !(u && membro())) return { data:null, error:{ message:"sem acesso", code:"42501" } };
      const tab = args.p_tipo === "tarefa" ? (DB.jb_tarefa_equipe || []) : args.p_tipo === "producao" ? DB.jb_producao_item : null;
      if(!tab) return { data:null, error:{ message:"tipo invalido" } };
      const x = tab.find(r => r.id === args.p_id);
      const ve = x && (fr ? (x.data === hojeSP() && itemVisivel(x, null, fr.nome)) : (gestor() || itemVisivel(x, u.papel, null)));
      if(!ve) return { data:null, error:{ message:"tarefa de outra pessoa", code:"42501" } };
      const nota = String(args.p_nota || "").trim().slice(0, 200) || null;
      const nao = !!args.p_nao_deu;
      x.nao_deu = nao && !x.feito; x.nota = nota;
      x.nota_por = (nota || nao) ? (fr ? fr.nome : u.nome) : null;
      x.nota_em = (nota || nao) ? new Date(agoraMs()).toISOString() : null;
      return { data:{ ok:true }, error:null };
    }
    if(nome === "jb_freela_tarefa"){
      const a = frPorToken(args.p_token); const t = (DB.jb_tarefa_equipe || []).find(x => x.id === args.p_id);
      if(!a || !t || t.data !== hojeSP() || !itemVisivel(t, null, a.nome)) return { data:null, error:{ message:"tarefa de outra pessoa", code:"42501" } };
      t.feito = args.p_feito !== false; t.feito_em = t.feito ? new Date(agoraMs()).toISOString() : null; t.feito_por = t.feito ? a.nome : null;
      if(t.feito) t.nao_deu = false;
      return { data:{ ok:true, feito:t.feito }, error:null };
    }
    if(nome === "jb_freela_producao" || nome === "jb_freela_marcar" || nome === "jb_freela_registrar" || nome === "jb_freela_espiar"){
      if(nome === "jb_freela_espiar" && !gestor()) return { data:null, error:{ message:"so gestor", code:"42501" } };
      const a = nome === "jb_freela_espiar" ? { nome: String(args.p_nome || "").trim() } : frPorToken(args.p_token);
      if(!a){ return nome === "jb_freela_producao" ? { data:{ ok:false }, error:null } : { data:null, error:{ message:"sem acesso", code:"42501" } }; }
      const hoje = hojeSP();
      const ve = p => itemVisivel(p, null, a.nome);
      const meus = DB.jb_producao_item.filter(p => p.data === hoje && ve(p));
      if(nome === "jb_freela_registrar"){
        const r = meus.find(p => p.id === args.p_id);
        if(!r) return { data:null, error:{ message:"item fora do seu dia", code:"42501" } };
        return { data: registrarFeito(r, a.nome, Number(args.p_qtd)), error:null };
      }
      if(nome === "jb_freela_marcar"){
        const r = meus.find(p => p.id === args.p_id);
        if(!r) return { data:null, error:{ message:"item fora do seu dia", code:"42501" } };
        r.feito = args.p_feito; r.feito_em = args.p_feito ? new Date(agoraMs()).toISOString() : null; r.feito_por = args.p_feito ? a.nome + " (freela)" : null;
        return { data:true, error:null };
      }
      const fichas = meus.filter(p => p.tipo === "ficha").map(p => p.ref_id);
      const subsDasFichas = DB.jb_ficha_item.filter(i => fichas.includes(i.ficha_id))
        .map(i => (DB.jb_subreceita.find(s => s.nome === i.ingrediente && s.ativo) || {}).id).filter(Boolean);
      const subs = [...meus.filter(p => p.tipo === "subreceita").map(p => p.ref_id), ...subsDasFichas];
      const itens = meus.map(p => {
        const f = p.tipo === "ficha" ? DB.jb_ficha.find(x => x.id === p.ref_id) : null;
        const s2 = p.tipo === "subreceita" ? DB.jb_subreceita.find(x => x.id === p.ref_id) : null;
        const r = f || s2 || {};
        return { ...p, nome: r.nome, rendimento: f ? f.rendimento_un : (s2 ? s2.rendimento_kg : null), unidade: f ? "un" : "kg",
                 preparo_conferido: !!r.preparo_conferido, modo_preparo: r.modo_preparo || null, foto_url: f ? f.foto_url : null,
                 unidade_producao: s2 ? (s2.unidade_producao || "receita") : null, ...comFeitos(p) };
      });
      return { data:{ ok:true, itens,
        fichas: DB.jb_ficha.filter(f => f.ativo && fichas.includes(f.id)).map(f => ({ ficha_id:f.id, nome:f.nome, rendimento_un:f.rendimento_un, tempo_mo_min:f.tempo_mo_min, modo_preparo:f.modo_preparo, preparo_conferido:f.preparo_conferido, rascunho:f.rascunho, foto_url:f.foto_url })),
        ficha_itens: DB.jb_ficha_item.filter(i => fichas.includes(i.ficha_id)).map(i => { const s3 = DB.jb_subreceita.find(s => s.nome === i.ingrediente && s.ativo); return { ...i, e_subreceita: !!s3, subreceita_id: s3 ? s3.id : null }; }),
        subs: DB.jb_subreceita.filter(s => s.ativo && subs.includes(s.id)).map(s => ({ subreceita_id:s.id, nome:s.nome, rendimento_kg:s.rendimento_kg, modo_preparo:s.modo_preparo, preparo_conferido:s.preparo_conferido, unidade_producao:s.unidade_producao })),
        sub_itens: (DB.jb_subreceita_item || []).filter(i => subs.includes(i.subreceita_id)).map(i => ({ ...i })),
        tarefas: (DB.jb_tarefa_equipe || []).filter(t => t.data === hoje && itemVisivel(t, null, a.nome)).map(t => ({ ...t })) }, error:null };
    }
    if(nome === "jb_freela_entrar"){
      /* igual ao banco: o código é procurado entre as liberações abertas */
      const abertas = frAbertas();
      if(!abertas.length) return { data:{ ok:false, motivo:"fechado" }, error:null };
      const a = abertas.find(x => String(args.p_codigo) === x.codigo);
      const livres = () => abertas.filter(x => !x.token && (x.erros || 0) < 5);
      if(!a){
        if(!livres().length) return { data:{ ok:false, motivo: abertas.some(x => !x.token) ? "bloqueado" : "fechado" }, error:null };
        livres().forEach(x => { x.erros = (x.erros || 0) + 1; });
        return { data:{ ok:false, motivo: livres().length ? "codigo" : "bloqueado" }, error:null };
      }
      if(a.erros >= 5) return { data:{ ok:false, motivo:"bloqueado" }, error:null };
      if(a.token) return { data:{ ok:false, motivo:"em_uso" }, error:null };
      a.token = "tok" + "x".repeat(40) + a.id; a.token_em = new Date(agoraMs()).toISOString();
      return { data:{ ok:true, token:a.token, nome:a.nome, valido_ate:a.valido_ate }, error:null };
    }
    if(nome === "jb_freela_dados"){
      const a = frPorToken(args.p_token);
      if(!a) return { data:{ ok:false }, error:null };
      const hoje = hojeSP(), ontem = diaMais(hoje, -1);
      const cs = DB.jb_contagem.filter(c => c.data === hoje || c.data === ontem);
      return { data:{ ok:true, id:a.id, nome:a.nome, valido_ate:a.valido_ate,
        produtos: DB.jb_produto.filter(p => p.ativo).sort((x, y) => x.ordem - y.ordem).map(p => ({ id:p.id, nome:p.nome, ordem:p.ordem, ativo:p.ativo, foto_url:p.foto_url || null, congela: !!p.congela })),
        contagens: cs.map(c => ({ id:c.id, data:c.data, momento:c.momento, registrado_por: c.freela_id === a.id ? "freela:" + a.id : null, nome_responsavel:c.nome_responsavel, criado_em:c.criado_em })),
        itens: DB.jb_contagem_item.filter(i => cs.some(c => c.id === i.contagem_id && c.freela_id === a.id)).map(i => ({ ...i })),
        adendos: (DB.jb_adendo || []).filter(d => d.freela_id === a.id).map(d => ({ ...d, registrado_por: "freela:" + a.id }))
      }, error:null };
    }
    if(nome === "jb_freela_salvar"){
      const a = frPorToken(args.p_token);
      if(!a) return { data:null, error:{ message:"sem acesso", code:"42501" } };
      if(args.p_momento !== "fechamento") return { data:null, error:{ message:"so fechamento", code:"42501" } };
      const hoje = hojeSP();
      if(args.p_data !== hoje && args.p_data !== diaMais(hoje, -1)) return { data:null, error:{ message:"fora do dia", code:"42501" } };
      const ab = DB.jb_contagem.find(x => x.data === args.p_data && x.momento === "abertura");
      if(!ab) return { data:null, error:{ message:"turno ainda nao aberto" } };
      let c = DB.jb_contagem.find(x => x.data === args.p_data && x.momento === "fechamento");
      if(c && c.freela_id !== a.id) return { data:null, error:{ message:"turno ja fechado", code:"42501" } };
      const nomeF = a.nome + " (freela)";
      if(!c){ c = { id: nextId("jb_contagem"), data: args.p_data, momento: "fechamento", registrado_por: a.criado_por, nome_responsavel: nomeF, freela_id: a.id,
                    criado_em: new Date(agoraMs()).toISOString(), atualizado_em: new Date(agoraMs()).toISOString() }; DB.jb_contagem.push(c); }
      (args.p_itens || []).forEach(it => {
        const ex = DB.jb_contagem_item.find(x => x.contagem_id === c.id && x.produto_id === it.produto_id);
        if(ex) ex.qtd = it.qtd; else DB.jb_contagem_item.push({ contagem_id:c.id, produto_id:it.produto_id, qtd:it.qtd, freezer: 0 });
      });
      return { data:c.id, error:null };
    }
    if(nome === "jb_freela_adendo"){
      const a = frPorToken(args.p_token);
      if(!a) return { data:null, error:{ message:"sem acesso", code:"42501" } };
      DB.jb_adendo = DB.jb_adendo || [];
      (args.p_linhas || []).forEach(l => DB.jb_adendo.push({ id: nextId("jb_adendo"), data:l.data, produto_id:l.produto_id ?? null, qtd:l.qtd || 0, texto:l.texto || null,
        registrado_por: a.criado_por, nome_responsavel: a.nome + " (freela)", freela_id: a.id, criado_em: new Date(agoraMs()).toISOString() }));
      return { data:(args.p_linhas || []).length, error:null };
    }
    if(nome === "jb_freela_liberar"){
      if(!gestor()) return { data:null, error:{ message:"so gestor", code:"42501" } };
      const n = String(args.p_nome || "").trim();
      const ate = Date.parse(args.p_ate);
      if(!n || n.length > 40) return { data:null, error:{ message:"nome invalido" } };
      if(!(ate > agoraMs() + 15 * 60000) || ate > agoraMs() + 4 * 86400000) return { data:null, error:{ message:"validade invalida" } };
      DB.jb_freela_acesso = DB.jb_freela_acesso || [];
      DB.jb_freela_acesso.filter(a => !a.encerrado_em && String(a.nome).trim().toLowerCase() === n.replace(/\s+/g, " ").toLowerCase())
        .forEach(a => { a.encerrado_em = new Date(agoraMs()).toISOString(); a.encerrado_por = window.__UID; });
      const id = nextId("jb_freela_acesso");
      const codigo = String(100000 + id * 7919 % 900000);
      DB.jb_freela_acesso.push({ id, nome: n, valido_de: new Date(agoraMs()).toISOString(), valido_ate: new Date(ate).toISOString(), codigo, erros: 0, token: null, token_em: null,
                                 criado_por: window.__UID, criado_em: new Date(agoraMs()).toISOString(), encerrado_em: null, encerrado_por: null });
      return { data:{ id, codigo }, error:null };
    }
    if(nome === "jb_freela_encerrar_um"){
      if(!gestor()) return { data:null, error:{ message:"so gestor", code:"42501" } };
      (DB.jb_freela_acesso || []).filter(a => !a.encerrado_em && a.id === args.p_id).forEach(a => { a.encerrado_em = new Date(agoraMs()).toISOString(); a.encerrado_por = window.__UID; });
      return { data:null, error:null };
    }
    if(nome === "jb_producao_registrar"){
      const u = eu(); if(!u || !membro()) return { data:null, error:{ message:"sem acesso", code:"42501" } };
      const it = DB.jb_producao_item.find(x => x.id === args.p_id);
      if(!it) return { data:null, error:{ message:"item nao encontrado" } };
      if(!gestor() && (!itemVisivel(it, u.papel, null) || ![hojeSP(), diaMais(hojeSP(), -1)].includes(it.data))) return { data:null, error:{ message:"item fora do seu dia", code:"42501" } };
      return { data: registrarFeito(it, u.nome, Number(args.p_qtd)), error:null };
    }
    if(nome === "jb_freela_encerrar"){
      if(!gestor()) return { data:null, error:{ message:"so gestor", code:"42501" } };
      (DB.jb_freela_acesso || []).filter(a => !a.encerrado_em).forEach(a => { a.encerrado_em = new Date(agoraMs()).toISOString(); a.encerrado_por = window.__UID; });
      return { data:null, error:null };
    }
    if(nome === "jb_fechamento_conferir" || nome === "jb_freela_fechamento_conferir"){
      if(nome === "jb_freela_fechamento_conferir"){ if(!frPorToken(args.p_token)) return { data:null, error:{ message:"sem acesso", code:"42501" } }; }
      else { const u = eu(); if(!u || !membro()) return { data:null, error:{ message:"sem acesso", code:"42501" } }; }
      const ab = DB.jb_contagem.find(x => x.data === args.p_data && x.momento === "abertura");
      if(!ab) return { data: [], error:null };
      const acima = (args.p_itens || []).filter(it => {
        const ia = DB.jb_contagem_item.find(x => x.contagem_id === ab.id && x.produto_id === it.produto_id);
        return (it.qtd || 0) > (ia ? ia.qtd : 0);
      }).map(it => ({ produto_id: it.produto_id, nome: ((DB.jb_produto || []).find(p => p.id === it.produto_id) || {}).nome }));
      return { data: acima, error:null };
    }
    if(nome === "jb_salvar_contagem"){
      const u = eu(); if(!u || !membro()) return { data:null, error:{ message:"sem acesso", code:"42501" } };
      let c = DB.jb_contagem.find(x => x.data === args.p_data && x.momento === args.p_momento);
      if(c){
        const podeEditar = gestor() || (c.registrado_por === window.__UID && c.data === hojeSP());
        if(!podeEditar) return { data:null, error:{ message:"new row violates row-level security policy", code:"42501" } };
        c.atualizado_em = new Date().toISOString(); c.nome_responsavel = u.nome;
      } else {
        c = { id: nextId("jb_contagem"), data: args.p_data, momento: args.p_momento, registrado_por: window.__UID, nome_responsavel: u.nome, criado_em: new Date().toISOString(), atualizado_em: new Date().toISOString() };
        DB.jb_contagem.push(c);
      }
      (args.p_itens || []).forEach(it => {
        let ex = DB.jb_contagem_item.find(x => x.contagem_id === c.id && x.produto_id === it.produto_id);
        if(ex) ex.qtd = it.qtd; else { ex = { contagem_id:c.id, produto_id:it.produto_id, qtd:it.qtd, freezer: 0 }; DB.jb_contagem_item.push(ex); }
        if(gestor() && "freezer" in it){ ex.freezer = it.freezer; c.freezer_contado = true; }
      });
      /* No fechamento, sobra maior que a abertura vira reposição somada pelo banco. */
      if(args.p_momento === "fechamento"){
        const ab = DB.jb_contagem.find(x => x.data === args.p_data && x.momento === "abertura");
        if(ab){
          DB.jb_contagem_item.filter(x => x.contagem_id === c.id).forEach(f => {
            const ia = DB.jb_contagem_item.find(x => x.contagem_id === ab.id && x.produto_id === f.produto_id);
            const antes = ia ? ia.qtd : 0;
            if(f.qtd > antes){
              if(ia) ia.qtd = f.qtd; else DB.jb_contagem_item.push({ contagem_id:ab.id, produto_id:f.produto_id, qtd:f.qtd });
              (DB.jb_contagem_mov = DB.jb_contagem_mov || []).push({ id: nextId("jb_contagem_mov"), data:args.p_data, momento:"abertura",
                produto_id:f.produto_id, antes, depois:f.qtd, tipo:"reposicao_no_fechamento", nome:u.nome, criado_em:new Date().toISOString() });
            }
          });
        }
      }
      return { data:c.id, error:null };
    }
    if(nome === "jb_freezer_entrada"){
      if(!gestor()) return { data:null, error:{ message:"so gestor", code:"42501" } };
      const hoje = hojeSP();
      let ref = refFreezer(hoje);
      if(!ref){
        ref = DB.jb_contagem.find(x => x.data === hoje && x.momento === "abertura");
        if(!ref) return { data:null, error:{ message:"conte o freezer primeiro" } };
        ref.freezer_contado = true;
      }
      const soma = {};
      (args.p_itens || []).forEach(it => { const n = Math.max(0, Math.min(999, it.qtd || 0)); if(n > 0 && DB.jb_produto.some(p => p.id === it.produto_id)) soma[it.produto_id] = Math.min(999, (soma[it.produto_id] || 0) + n); });
      Object.keys(soma).forEach(k => {
        const pid = Number(k);
        let r = DB.jb_contagem_item.find(x => x.contagem_id === ref.id && x.produto_id === pid);
        if(!r){ r = { contagem_id: ref.id, produto_id: pid, qtd: 0, freezer: 0 }; DB.jb_contagem_item.push(r); }
        r.freezer = Math.min(9999, (r.freezer || 0) + soma[k]);
        DB.jb_freezer_mov.push({ id: nextId("jb_freezer_mov"), data: hoje, produto_id: pid, qtd: soma[k], tipo: "entrada", contagem_id: ref.id, nome: eu().nome, criado_em: new Date().toISOString() });
      });
      return { data: DB.jb_contagem_item.filter(x => x.contagem_id === ref.id).reduce((s, x) => s + (x.freezer || 0), 0), error:null };
    }
    if(nome === "jb_repor"){
      const u = eu(); if(!u || !membro()) return { data:null, error:{ message:"sem acesso", code:"42501" } };
      const ab = DB.jb_contagem.find(x => x.data === args.p_data && x.momento === "abertura");
      if(!ab) return { data:null, error:{ message:"turno ainda nao aberto" } };
      (args.p_itens || []).forEach(it => {
        if(!(it.qtd > 0)) return;
        const ex = DB.jb_contagem_item.find(x => x.contagem_id === ab.id && x.produto_id === it.produto_id);
        const antes = ex ? ex.qtd : 0;
        if(ex) ex.qtd = Math.min(999, ex.qtd + it.qtd); else DB.jb_contagem_item.push({ contagem_id:ab.id, produto_id:it.produto_id, qtd:it.qtd, freezer: 0 });
        if(it.do_freezer && gestor()){
          const ref = refFreezer(args.p_data) || ab;
          const r = DB.jb_contagem_item.find(x => x.contagem_id === ref.id && x.produto_id === it.produto_id);
          if(r && r.freezer > 0){
            const sai = Math.min(r.freezer, it.qtd); r.freezer -= sai;
            DB.jb_freezer_mov.push({ id: nextId("jb_freezer_mov"), data: args.p_data, produto_id: it.produto_id, qtd: -sai, tipo: "saida", contagem_id: ref.id, nome: u.nome, criado_em: new Date().toISOString() });
          }
        }
        (DB.jb_contagem_mov = DB.jb_contagem_mov || []).push({ id: nextId("jb_contagem_mov"), data:args.p_data, momento:"abertura",
          produto_id:it.produto_id, antes, depois:Math.min(999, antes + it.qtd), tipo:"reposicao", nome:u.nome, criado_em:new Date().toISOString() });
      });
      ab.atualizado_em = new Date().toISOString();
      return { data: DB.jb_contagem_item.filter(x => x.contagem_id === ab.id).reduce((s,x) => s + x.qtd, 0), error:null };
    }
    if(nome === "jb_salvar_ficha"){
      if(!gestor()) return { data:null, error:{ message:"so gestor", code:"42501" } };
      const tab = args.p_tipo === "sub" ? "jb_subreceita" : "jb_ficha";
      const itab = args.p_tipo === "sub" ? "jb_subreceita_item" : "jb_ficha_item";
      const fk = args.p_tipo === "sub" ? "subreceita_id" : "ficha_id";
      let id = args.p_id;
      if(id == null){ id = nextId(tab); DB[tab].push({ id, ativo:true, ...args.p_campos }); }
      else { const r = DB[tab].find(x => x.id === id); if(!r) return { data:null, error:{ message:"nao encontrada" } }; Object.assign(r, args.p_campos); }
      DB[itab] = DB[itab].filter(x => x[fk] !== id);
      (args.p_itens || []).forEach((it, i) => DB[itab].push({ [fk]: id, ordem: i + 1, ingrediente: it.ingrediente, unidade: it.unidade, qtd: it.qtd }));
      return { data:id, error:null };
    }
    if(nome === "jb_aplicar_preco_compra"){
      const pg = DB.jb_insumo_ultimo_pago.find(x => x.compra_item_id === args.p_item_id);
      if(!pg) return { data:null, error:{ message:"item sem insumo ligado" } };
      const i = DB.jb_insumo.find(x => x.id === pg.insumo_id); i.custo_unit = pg.custo_base;
      return { data:pg.custo_base, error:null };
    }
    if(nome === "jb_minha_chegada_hoje"){
      const u = eu(); if(!u) return { data:null, error:null };
      const d = DB.jb_dia_trabalhado.find(x => x.user_id === u.user_id && x.data === hojeSP());
      return { data: (d && d.chegada) || null, error:null };
    }
    /* dia do turno: de madrugada (antes das 6h) ainda é o turno de ontem */
    const diaDoTurno = () => {
      const ag = window.__AGORA ? new Date(window.__AGORA) : new Date();
      const h = Number(new Intl.DateTimeFormat("en-US",{timeZone:"America/Sao_Paulo",hour:"numeric",hourCycle:"h23"}).format(ag));
      return new Intl.DateTimeFormat("en-CA",{timeZone:"America/Sao_Paulo",year:"numeric",month:"2-digit",day:"2-digit"}).format(h < 6 ? new Date(ag.getTime() - 86400000) : ag);
    };
    if(nome === "jb_meu_ponto"){
      const u = eu(); if(!u) return { data:[], error:null };
      const d = DB.jb_dia_trabalhado.find(x => x.user_id === u.user_id && x.data === diaDoTurno());
      return { data: d ? [{ data:d.data, chegada:d.chegada || null, saida:d.saida || null }] : [], error:null };
    }
    if(nome === "jb_sai"){
      const u = eu(); if(!u || u.papel === "gestor") return { data:null, error:null };
      const dia = diaDoTurno();
      let d = DB.jb_dia_trabalhado.find(x => x.user_id === u.user_id && x.data === dia);
      if(!d){ d = { id: nextId("jb_dia_trabalhado"), user_id:u.user_id, data:dia, turno:"noite", status:"sugerido", origem:"auto" }; DB.jb_dia_trabalhado.push(d); }
      if(!d.saida){ d.saida = (window.__AGORA ? new Date(window.__AGORA) : new Date()).toISOString(); d.saida_origem = "app"; d.saida_por = u.user_id; }
      return { data:d.saida, error:null };
    }
    if(nome === "jb_cheguei"){
      const u = eu(); if(!u || u.papel === "gestor") return { data:null, error:null };
      const hoje = hojeSP();
      let d = DB.jb_dia_trabalhado.find(x => x.user_id === u.user_id && x.data === hoje);
      if(!d){ d = { id: nextId("jb_dia_trabalhado"), user_id:u.user_id, data:hoje, turno:"noite", status:"sugerido", origem:"auto" }; DB.jb_dia_trabalhado.push(d); }
      if(!d.chegada){ d.chegada = (window.__AGORA ? new Date(window.__AGORA) : new Date()).toISOString(); d.chegada_origem = "app"; d.chegada_por = u.user_id; }
      return { data:d.chegada, error:null };
    }
    if(nome === "jb_marcar_presenca"){
      const u = eu(); if(!u || u.papel === "gestor") return { data:"nada a fazer", error:null };
      const hoje = hojeSP();
      if(!DB.jb_dia_trabalhado.some(d => d.user_id === u.user_id && d.data === hoje))
        DB.jb_dia_trabalhado.push({ id: nextId("jb_dia_trabalhado"), user_id:u.user_id, data:hoje, turno:"noite", status:"sugerido", origem:"auto" });
      return { data:"ok", error:null };
    }
    if(nome === "jb_marcar_producao"){
      const r = DB.jb_producao_item.find(x => x.id === args.p_id);
      if(r){ r.feito = args.p_feito; r.feito_em = args.p_feito ? new Date().toISOString() : null; r.feito_por = args.p_feito ? (eu() || {}).nome : null; }
      return { data:null, error:null };
    }
    if(nome === "jb_compra_foto_gravar"){
      if(!gestor()) return { data:null, error:{ message:"so gestor", code:"42501" } };
      const p = args.p;
      DB.jb_compra = DB.jb_compra || []; DB.jb_compra_item = DB.jb_compra_item || [];
      const dup = DB.jb_compra.find(c => c.data === p.data && String(c.fornecedor).toLowerCase() === String(p.fornecedor).toLowerCase() && Number(c.valor_pago) === Number(p.valor_pago));
      if(dup && !p.forcar) return { data:{ ok:false, duplicada: dup.id }, error:null };
      const id = nextId("jb_compra");
      DB.jb_compra.push({ id, data:p.data, fornecedor:p.fornecedor, cnpj:p.cnpj, valor_pago:p.valor_pago, forma:p.forma, cartao:p.cartao, parcelas:p.parcelas, fin_categoria:p.fin_categoria, origem:"foto" });
      const aplicados = [], nao = [];
      p.itens.forEach((it, k) => {
        const custo = it.qtd_base > 0 ? Math.round(it.valor_total / it.qtd_base * 10000) / 10000 : null;
        DB.jb_compra_item.push({ id: nextId("jb_compra_item"), compra_id:id, ordem:k+1, codigo_forn:it.codigo, descricao:it.descricao, qtd:it.qtd, qtd_base:it.qtd_base, insumo_id:it.insumo_id, destino:it.destino, custo_base:custo, valor_total:it.valor_total });
        if(!it.aplicar || !it.insumo_id || custo == null) return;
        const ins = DB.jb_insumo.find(i => i.id === it.insumo_id);
        const v = ins.custo_unit > 0 ? custo / ins.custo_unit - 1 : null;
        if(Math.abs(v || 0) > 0.15 && !it.confirmou_variacao){ nao.push({ insumo: ins.nome, motivo:"variação acima de 15% sem confirmação" }); return; }
        if(custo === Number(ins.custo_unit)) return;
        aplicados.push({ insumo_id: ins.id, insumo: ins.nome, unidade: ins.unidade, de: ins.custo_unit, para: custo, var: v == null ? null : Math.round(v * 10000) / 10000 });
        ins.custo_unit = custo;
      });
      return { data:{ ok:true, compra_id:id, aplicados, nao_aplicados:nao, margem_abaixo: DB.__margemAbaixo || [], alvo: 0.2 }, error:null };
    }
    if(nome === "jb_renomear_ingrediente"){ return { data:null, error:null }; }
    /* compras da diarista para o ateliê (18/11/2026) */
    if(nome === "jb_reembolso_conferir"){
      if(!gestor()) return { data:null, error:{ message:"so gestor", code:"42501" } };
      const c = (DB.jb_compra || []).find(x => x.id === args.p_compra);
      if(!c) return { data:null, error:{ message:"compra" } };
      const u = (DB.jb_usuario || []).find(x => x.user_id === args.p_user) || {};
      const d = new Date(c.data + "T12:00:00Z"); const venc = new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth() + 1, 10)).toISOString().slice(0, 10);
      const id = nextId("jb_conta");
      DB.jb_conta = DB.jb_conta || [];
      DB.jb_conta.push({ id, tipo:"equipe", descricao: u.nome + ": reembolso de " + c.fornecedor + " de " + c.data.slice(8,10) + "/" + c.data.slice(5,7),
        competencia: c.data.slice(0,8) + "01", vencimento: venc, valor: Number(c.valor_pago), compra_id: c.id, equipe_user_id: args.p_user,
        pago_em:null, valor_pago:null, pago_por:null, arquivada:false, abatimentos:[] });
      c.fin_status = "no_pagamento";
      if(args.p_reembolso){ const r = DB.jb_reembolso.find(x => x.id === args.p_reembolso); if(r){ r.status = "conferido"; r.compra_id = c.id; r.conta_id = id; } }
      return { data:{ conta_id:id, valor:Number(c.valor_pago), vencimento:venc, nome:u.nome }, error:null };
    }
    if(nome === "jb_reembolso_recusar"){
      if(!gestor()) return { data:null, error:{ message:"so gestor", code:"42501" } };
      const r = DB.jb_reembolso.find(x => x.id === args.p_id && x.status === "enviado");
      if(r){ r.status = "recusado"; r.motivo = args.p_motivo || null; }
      return { data:null, error:null };
    }
    if(nome === "jb_pagar_diarista"){
      if(!gestor()) return { data:null, error:{ message:"so gestor", code:"42501" } };
      const ac = (DB.jb_acordo || []).find(a => a.user_id === args.p_user && a.regime === "diaria");
      if(!ac) return { data:null, error:{ message:"nao e diarista" } };
      const dias = (DB.jb_dia_trabalhado || []).filter(d => d.user_id === args.p_user && d.status === "confirmado" && !d.pago_em && d.data <= args.p_data);
      const contas = (DB.jb_conta || []).filter(c => c.equipe_user_id === args.p_user && c.tipo === "equipe" && !c.pago_em && !c.arquivada && Number(c.valor) > 0);
      const total = Math.round((dias.length * Number(ac.valor) + contas.reduce((t, c) => t + Number(c.valor), 0)) * 100) / 100;
      if(Math.abs(total - Number(args.p_valor)) > 0.02) return { data:null, error:{ message:"valor: o total em aberto é " + total } };
      const id = nextId("jb_pagamento_diarista");
      DB.jb_pagamento_diarista.push({ id, user_id:args.p_user, data:args.p_data, valor:total, diarias: dias.length * Number(ac.valor), dias: dias.map(d => d.data), contas: contas.map(c => c.id) });
      dias.forEach(d => { d.pago_em = args.p_data + "T15:00:00Z"; d.pago_por = window.__UID; });
      contas.forEach(c => { c.pago_em = args.p_data; c.valor_pago = c.valor; c.pago_por = "manual"; });
      (DB.jb_reembolso || []).forEach(r => { if(contas.some(c => c.id === r.conta_id) && r.status === "conferido") r.status = "pago"; });
      return { data:{ pagamento_id:id, total, diarias: dias.length * Number(ac.valor), dias: dias.map(d => d.data), contas: contas.map(c => c.id) }, error:null };
    }
    return { data:null, error:{ message:"rpc desconhecida " + nome } };
  }

  window.supabase = { createClient: () => ({
    auth: {
      getSession: async () => ({ data: { session: window.__UID ? { user: { id: window.__UID } } : null } }),
      signInWithPassword: async ({ email, password }) => { window.__LOG.push(["login", email]); return password === "123456" ? { data:{}, error:null } : { data:null, error:{ message:"Invalid login credentials" } }; },
      signOut: async () => { window.__LOG.push(["signOut"]); window.__UID = null; return {}; },
      onAuthStateChange: (cb) => { window.__authCb = cb; return { data: { subscription: { unsubscribe(){} } } }; }
    },
    rpc,
    /* Edge Functions de mentira: o teste diz o que cada ação devolve em DB.__fn. */
    functions: {
      invoke: async (nome, opts) => {
        const body = (opts || {}).body || {};
        window.__LOG.push(["fn", nome, body]);
        if(window.__FALHA && window.__FALHA["fn:" + body.acao]) return { data:null, error:{ message:"Edge Function returned a non-2xx status code", context:{ json: async () => ({ erro: window.__FALHA["fn:" + body.acao] }) } } };
        /* uma lista vira respostas em sequência: a primeira chamada leva a primeira */
        let r = (DB.__fn || {})[body.acao];
        if(Array.isArray(r)) r = r.length > 1 ? r.shift() : r[0];
        return { data: r ? JSON.parse(JSON.stringify(r)) : { erro: "sem resposta de teste" }, error:null };
      }
    },
    from: query,
    /* Storage de mentira: guarda o que subiu e devolve um link estável,
       do mesmo formato que o Supabase devolve. */
    storage: {
      from: (balde) => ({
        upload: async (caminho, blob, opts) => {
          const propria = membro() && String(caminho).startsWith("reembolso/" + window.__UID + "/");
          if(!gestor() && !propria) return { data:null, error:{ message:"new row violates row-level security policy" } };
          if(window.__FALHA && window.__FALHA.upload) return { data:null, error:{ message:"Failed to fetch" } };
          window.__LOG.push(["upload", balde, caminho, blob ? blob.size : 0, (opts||{}).contentType]);
          return { data:{ path: caminho }, error:null };
        },
        createSignedUrl: async (caminho, segundos) => {
          if(!gestor()) return { data:null, error:{ message:"not found" } };
          window.__LOG.push(["signed", balde, caminho, segundos]);
          return { data:{ signedUrl: "https://stub.local/storage/v1/object/sign/" + balde + "/" + caminho + "?token=t" }, error:null };
        },
        getPublicUrl: (caminho) => ({
          data: { publicUrl: "https://stub.local/storage/v1/object/public/" + balde + "/" + caminho }
        })
      })
    }
  })};
})();`;
}

module.exports = { baseDB, stubSource, hojeSP, diaMais, USUARIOS };
