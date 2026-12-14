/* Dashboard Executivo Financeiro — Grupo DOL (empresa e dados fictícios) */
(function () {
  'use strict';
  var D = window.DOL, M = D.meses, NM = M.length;
  var $ = function (s) { return document.querySelector(s); };
  var esc = SC.esc, moeda = SC.moeda, curto = SC.curto, n0 = SC.n0, n1 = SC.n1;
  var MC = ['Jan', 'Fev', 'Mar', 'Abr', 'Mai', 'Jun', 'Jul', 'Ago', 'Set', 'Out', 'Nov', 'Dez'];
  var MLONGO = ['janeiro', 'fevereiro', 'março', 'abril', 'maio', 'junho', 'julho', 'agosto', 'setembro', 'outubro', 'novembro', 'dezembro'];
  var META = { mEbitda: 18, mLiq: 9, cmv: 63 };
  var nomeEmp = {}, nomeProd = {}, nomeCli = {}, nomeCc = {};
  D.empresas.forEach(function (e) { nomeEmp[e.id] = e.nome; }); D.produtos.forEach(function (p) { nomeProd[p.id] = p.nome; });
  D.clientes.forEach(function (c) { nomeCli[c.id] = c.nome; }); D.ccs.forEach(function (c) { nomeCc[c.id] = c.nome; });
  var F = { ano: D.ultimo.ano, mes: '', emp: '', un: '', cc: '', prod: '', cli: '' };
  var graf = {};

  function pct(v, c) { return v == null || !isFinite(v) ? '—' : (c === 0 ? n0 : n1).format(v) + '%'; }
  function varTxt(a, b) { if (!b) return '<span>—</span>'; var v = (a - b) / Math.abs(b) * 100; return '<span class="' + (v >= 0 ? 'up' : 'dn') + '">' + (v >= 0 ? '▲ ' : '▼ ') + n1.format(Math.abs(v)) + '%</span>'; }
  function varN(a, b) { return b ? (a - b) / Math.abs(b) * 100 : null; }
  function sem(s) { var t = { v: 'Positivo', a: 'Atenção', r: 'Abaixo' }[s]; return '<span class="sem s-' + s + '"><i></i>' + t + '</span>'; }
  function semDot(x) { var t = { v: 'Positivo', a: 'Atenção', r: 'Abaixo do esperado' }[x]; return '<span class="sem s-' + x + '" title="' + t + '" aria-label="' + t + '"><i></i></span> '; }
  function semMaior(v, verde, amarelo) { return v == null ? 'a' : v >= verde ? 'v' : v >= amarelo ? 'a' : 'r'; }
  function semMenor(v, verde, amarelo) { return v == null ? 'a' : v <= verde ? 'v' : v <= amarelo ? 'a' : 'r'; }

  /* ---------- séries mensais para os filtros atuais ---------- */
  function zeros() { var a = []; for (var i = 0; i < NM; i++) a.push(0); return a; }
  function series() {
    var s = {}; ['rb', 'ded', 'cmv', 'orcRl', 'orcCmv', 'rlEmp', 'opexAll', 'opexCc', 'opexCom', 'opexAdm', 'orcOpexAll', 'orcOpexCc', 'dep', 'fin', 'capex'].forEach(function (k) { s[k] = zeros(); });
    var filtraVenda = !!(F.un || F.prod || F.cli);
    D.vendas.forEach(function (v) {
      if (F.emp && v.emp !== F.emp) return;
      s.rlEmp[v.m] += v.rb - v.ded;
      if (F.un && v.un !== F.un) return; if (F.prod && v.prod !== F.prod) return; if (F.cli && v.cli !== F.cli) return;
      s.rb[v.m] += v.rb; s.ded[v.m] += v.ded; s.cmv[v.m] += v.cmv; s.orcRl[v.m] += v.orc_rl; s.orcCmv[v.m] += v.orc_cmv;
    });
    s.rl = s.rb.map(function (x, i) { return x - s.ded[i]; });
    s.share = s.rl.map(function (x, i) { return filtraVenda ? (s.rlEmp[i] ? Math.max(0, x / s.rlEmp[i]) : 0) : 1; });
    D.despesas.forEach(function (d) {
      if (F.emp && d.emp !== F.emp) return;
      var f = s.share[d.m];
      s.opexAll[d.m] += d.v * f; s.orcOpexAll[d.m] += d.orc * f;
      if (F.cc && d.cc !== F.cc) return;
      s.opexCc[d.m] += d.v * f; s.orcOpexCc[d.m] += d.orc * f;
      if (d.tipo === 'Comercial') s.opexCom[d.m] += d.v * f; else s.opexAdm[d.m] += d.v * f;
    });
    D.extras.forEach(function (x) { if (F.emp && x.emp !== F.emp) return; var f = s.share[x.m]; s.dep[x.m] += x.dep * f; s.fin[x.m] += x.fin * f; s.capex[x.m] += x.capex * f; });
    s.lb = s.rl.map(function (x, i) { return x - s.cmv[i]; });
    s.ebitda = s.lb.map(function (x, i) { return x - s.opexAll[i]; });
    s.orcEbitda = s.orcRl.map(function (x, i) { return x - s.orcCmv[i] - s.orcOpexAll[i]; });
    s.lair = s.ebitda.map(function (x, i) { return x - s.dep[i] + s.fin[i]; });
    s.ir = s.lair.map(function (x) { return x > 0 ? x * .34 : 0; });
    s.ll = s.lair.map(function (x, i) { return x - s.ir[i]; });
    s.ent = s.rl.map(function (x, i) { var a = i > 0 ? s.rl[i - 1] : x, b = i > 1 ? s.rl[i - 2] : a; return .7 * a + .3 * b; });
    s.sai = s.rl.map(function (x, i) { return (i > 0 ? s.cmv[i - 1] : s.cmv[i]) + s.opexAll[i] + s.ir[i] - s.fin[i] + s.capex[i]; });
    s.ger = s.ent.map(function (x, i) { return x - s.sai[i]; });
    return s;
  }
  function soma(arr, idx) { return idx.reduce(function (t, i) { return t + arr[i]; }, 0); }
  function indices(ano) {
    return M.map(function (m, i) { return m.ano === ano && (!F.mes || m.mes === +F.mes) ? i : -1; }).filter(function (i) { return i >= 0; });
  }
  function anteriores(idx) { return idx.map(function (i) { return i - 12; }).filter(function (i) { return i >= 0; }); }
  function agg(s, idx) {
    var o = {}; ['rb', 'ded', 'rl', 'cmv', 'lb', 'opexAll', 'opexCc', 'opexCom', 'opexAdm', 'orcOpexAll', 'orcOpexCc', 'ebitda', 'orcEbitda', 'dep', 'fin', 'lair', 'ir', 'll', 'orcRl', 'orcCmv', 'ent', 'sai', 'ger', 'capex'].forEach(function (k) { o[k] = soma(s[k], idx); });
    o.mb = o.rl ? o.lb / o.rl * 100 : null; o.me = o.rl ? o.ebitda / o.rl * 100 : null; o.ml = o.rl ? o.ll / o.rl * 100 : null; o.pc = o.rl ? o.cmv / o.rl * 100 : null;
    return o;
  }

  /* ---------- dimensões (produto, cliente, centro de custo) no período ---------- */
  function porDim(idx) {
    var set = {}; idx.forEach(function (i) { set[i] = 1; });
    var prod = {}, cli = {}, cc = {}, un = {};
    D.vendas.forEach(function (v) {
      if (!set[v.m]) return; if (F.emp && v.emp !== F.emp) return; if (F.un && v.un !== F.un) return; if (F.prod && v.prod !== F.prod) return; if (F.cli && v.cli !== F.cli) return;
      var rl = v.rb - v.ded;
      [[prod, v.prod], [cli, v.cli], [un, v.un]].forEach(function (p) { var o = p[0][p[1]] || (p[0][p[1]] = { rl: 0, cmv: 0, orc: 0 }); o.rl += rl; o.cmv += v.cmv; o.orc += v.orc_rl; });
    });
    var s = series();
    D.despesas.forEach(function (d) {
      if (!set[d.m]) return; if (F.emp && d.emp !== F.emp) return; if (F.cc && d.cc !== F.cc) return;
      var o = cc[d.cc] || (cc[d.cc] = { v: 0, orc: 0 }); o.v += d.v * s.share[d.m]; o.orc += d.orc * s.share[d.m];
    });
    return { prod: prod, cli: cli, cc: cc, un: un };
  }

  /* ---------- gráficos ---------- */
  function cor(v) { return getComputedStyle(document.documentElement).getPropertyValue(v).trim(); }
  function chart(id, cfg) {
    if (graf[id]) graf[id].destroy();
    if (typeof Chart === 'undefined') return;
    Chart.defaults.color = cor('--ink2'); Chart.defaults.borderColor = cor('--linha'); Chart.defaults.font.family = '"IBM Plex Sans", system-ui, sans-serif';
    cfg.options = Object.assign({ responsive: true, maintainAspectRatio: false, animation: matchMedia('(prefers-reduced-motion: reduce)').matches ? false : { duration: 350 }, interaction: { mode: 'index', intersect: false } }, cfg.options || {});
    graf[id] = new Chart(document.getElementById(id), cfg);
  }
  var tickR = function (v) { return curto(v); };
  var tipR = function (c) { return c.dataset.label + ': ' + (c.dataset.yAxisID === 'y1' ? pct(c.parsed.y) : moeda(c.parsed.y != null ? c.parsed.y : c.parsed.x)); };

  /* ---------- filtros ---------- */
  function opcoes(sel, lista, todos) { sel.innerHTML = '<option value="">' + todos + '</option>' + lista.map(function (x) { return '<option value="' + esc(x[0]) + '">' + esc(x[1]) + '</option>'; }).join(''); }
  function montarFiltros() {
    var anos = []; M.forEach(function (m) { if (anos.indexOf(m.ano) < 0) anos.push(m.ano); });
    $('#fAno').innerHTML = anos.slice().reverse().map(function (a) { return '<option>' + a + '</option>'; }).join('');
    opcoes($('#fMes'), MC.map(function (m, i) { return [String(i + 1), m]; }), 'Todos (acumulado)');
    opcoes($('#fEmp'), D.empresas.map(function (e) { return [e.id, e.nome]; }), 'Todas');
    opcoes($('#fUn'), D.unidades.map(function (u) { return [u, u]; }), 'Todas');
    opcoes($('#fCc'), D.ccs.map(function (c) { return [c.id, c.nome]; }), 'Todos');
    opcoes($('#fProd'), D.produtos.map(function (p) { return [p.id, p.nome]; }), 'Todos');
    opcoes($('#fCli'), D.clientes.map(function (c) { return [c.id, c.nome]; }), 'Todos');
    var ids = { fAno: 'ano', fMes: 'mes', fEmp: 'emp', fUn: 'un', fCc: 'cc', fProd: 'prod', fCli: 'cli' };
    Object.keys(ids).forEach(function (id) { $('#' + id).addEventListener('change', function (e) { F[ids[id]] = id === 'fAno' ? +e.target.value : e.target.value; render(); }); });
    $('#fLimpar').addEventListener('click', function () { F = { ano: D.ultimo.ano, mes: '', emp: '', un: '', cc: '', prod: '', cli: '' }; sincronizar(); render(); });
    sincronizar();
  }
  function sincronizar() { $('#fAno').value = F.ano; $('#fMes').value = F.mes; $('#fEmp').value = F.emp; $('#fUn').value = F.un; $('#fCc').value = F.cc; $('#fProd').value = F.prod; $('#fCli').value = F.cli; }

  /* ---------- render ---------- */
  function render() {
    var s = series(), idx = indices(F.ano), idxA = anteriores(idx);
    if (!idx.length) { $('#veredito').textContent = 'Não há dados para o mês escolhido neste ano. Escolha outro mês ou "Todos".'; return; }
    var A = agg(s, idx), B = agg(s, idxA);
    var ultM = M[idx[idx.length - 1]], priM = M[idx[0]];
    var periodo = F.mes ? MLONGO[+F.mes - 1] + ' de ' + F.ano : (priM.mes === 1 && ultM.mes === 12 ? 'janeiro a dezembro de ' + F.ano : MLONGO[priM.mes - 1] + ' a ' + MLONGO[ultM.mes - 1] + ' de ' + F.ano);
    var abertura = F.mes ? 'Em ' + periodo : (priM.mes === 1 && ultM.mes === 12 ? 'Em ' + F.ano : 'De ' + periodo);
    var recorte = [F.emp && nomeEmp[F.emp], F.un && 'unidade ' + F.un, F.prod && nomeProd[F.prod], F.cli && nomeCli[F.cli], F.cc && 'centro de custo ' + nomeCc[F.cc]].filter(Boolean);
    $('#periodoTxt').textContent = 'Período: ' + periodo + (recorte.length ? ' · Recorte: ' + recorte.join(' · ') : ' · Grupo DOL consolidado');
    $('#notaFiltro').textContent = (F.un || F.prod || F.cli ? 'Com filtro de unidade, produto ou cliente, despesas, depreciação e resultado financeiro são rateados pela participação na receita líquida. ' : '') + (F.cc ? 'O filtro de centro de custo vale para as despesas e os gráficos de custos; EBITDA e lucro consideram todas as despesas.' : '');

    // KPIs
    var conv = A.ebitda > 0 ? A.ger / A.ebitda * 100 : null, rVsOrc = A.orcRl ? A.rl / A.orcRl * 100 : null, dVsOrc = A.orcOpexCc ? A.opexCc / A.orcOpexCc * 100 : null, eVsOrc = A.orcEbitda ? A.ebitda / A.orcEbitda * 100 : null;
    var crescRl = varN(A.rl, B.rl), crescLl = varN(A.ll, B.ll);
    var K = [
      ['Receita líquida', moeda(A.rl), 'Bruta ' + curto(A.rb), varTxt(A.rl, B.rl) + ' vs ano ant.', semMaior(rVsOrc, 100, 97), pct(rVsOrc) + ' do orçamento'],
      ['Lucro bruto', moeda(A.lb), 'Margem bruta ' + pct(A.mb), varTxt(A.lb, B.lb) + ' vs ano ant.', semMaior(A.mb, 37, 34), ''],
      ['Custos totais (CMV)', moeda(A.cmv), pct(A.pc) + ' da receita líquida', varTxt(A.cmv, B.cmv) + ' vs ano ant.', semMenor(A.pc, META.cmv, 65), 'limite ' + META.cmv + '%'],
      ['Despesas totais', moeda(A.opexCc), 'Comerciais ' + curto(A.opexCom) + ' · Adm. ' + curto(A.opexAdm), varTxt(A.opexCc, B.opexCc) + ' vs ano ant.', semMenor(dVsOrc, 100, 105), pct(dVsOrc) + ' do orçado'],
      ['EBITDA', moeda(A.ebitda), pct(eVsOrc) + ' do orçado', varTxt(A.ebitda, B.ebitda) + ' vs ano ant.', semMaior(eVsOrc, 100, 92), ''],
      ['Margem EBITDA', pct(A.me), 'meta ' + META.mEbitda + '%', 'ano ant. ' + pct(B.me), semMaior(A.me, META.mEbitda, 15), ''],
      ['Lucro líquido', moeda(A.ll), 'após IR/CSLL de 34%', varTxt(A.ll, B.ll) + ' vs ano ant.', semMaior(crescLl, 0, -8), ''],
      ['Margem líquida', pct(A.ml), 'meta ' + META.mLiq + '%', 'ano ant. ' + pct(B.ml), semMaior(A.ml, META.mLiq, 7), ''],
      ['Geração de caixa', moeda(A.ger), 'operacional − investimentos', varTxt(A.ger, B.ger) + ' vs ano ant.', A.ger < 0 ? 'r' : semMaior(conv, 60, 30), pct(conv) + ' do EBITDA'],
      ['Receita × orçamento', pct(rVsOrc), 'orçado ' + curto(A.orcRl), 'diferença ' + curto(A.rl - A.orcRl), semMaior(rVsOrc, 100, 97), ''],
      ['Crescimento da receita', pct(crescRl), 'vs mesmo período do ano anterior', 'ano ant. ' + curto(B.rl), semMaior(crescRl, 5, 0), ''],
      ['Investimentos (capex)', moeda(A.capex), pct(A.rl ? A.capex / A.rl * 100 : null) + ' da receita líquida', varTxt(A.capex, B.capex) + ' vs ano ant.', semMenor(A.rl ? A.capex / A.rl * 100 : null, 8, 12), '']
    ];
    var placar = { v: 0, a: 0, r: 0 }; K.forEach(function (k) { placar[k[4]]++; });
    $('#gKpis').innerHTML = K.map(function (k) { return '<div class="card kpi s' + k[4] + '"><div class="t"><span>' + k[0] + '</span>' + sem(k[4]) + '</div><div class="v">' + k[1] + '</div><div class="l"><span>' + k[2] + '</span><span>' + k[3] + '</span></div>' + (k[5] ? '<div class="l" style="margin-top:3px"><span>' + k[5] + '</span></div>' : '') + '</div>'; }).join('');
    $('#placar').innerHTML = '<div><b style="color:var(--verde)">' + placar.v + '</b><span>positivos</span></div><div><b style="color:var(--amarelo)">' + placar.a + '</b><span>em atenção</span></div><div><b style="color:var(--vermelho)">' + placar.r + '</b><span>abaixo do esperado</span></div>';

    // dimensões
    var dim = porDim(idx), dimA = porDim(idxA);
    var prods = Object.keys(dim.prod).map(function (k) { var o = dim.prod[k]; return { id: k, nome: nomeProd[k], rl: o.rl, lb: o.rl - o.cmv, mb: o.rl ? (o.rl - o.cmv) / o.rl * 100 : null, ant: dimA.prod[k] ? dimA.prod[k].rl : 0 }; }).sort(function (a, b) { return b.rl - a.rl; });
    var clis = Object.keys(dim.cli).map(function (k) { var o = dim.cli[k]; return { id: k, nome: nomeCli[k], rl: o.rl, mb: o.rl ? (o.rl - o.cmv) / o.rl * 100 : null, ant: dimA.cli[k] ? dimA.cli[k].rl : 0 }; }).sort(function (a, b) { return b.rl - a.rl; });
    var ccs = Object.keys(dim.cc).map(function (k) { var o = dim.cc[k]; return { id: k, nome: nomeCc[k], v: o.v, orc: o.orc, p: o.orc ? o.v / o.orc * 100 : null }; }).sort(function (a, b) { return b.v - a.v; });
    var uns = Object.keys(dim.un).map(function (k) { return { nome: k, rl: dim.un[k].rl, ant: dimA.un[k] ? dimA.un[k].rl : 0 }; });
    var totRl = clis.reduce(function (t, c) { return t + c.rl; }, 0);
    var semProd = function (mb) { return semMaior(mb, 38, 28); };
    $('#tCc').innerHTML = '<thead><tr><th>Centro de custo</th><th>Realizado</th><th>Orçado</th><th>% orç.</th></tr></thead><tbody>' + ccs.map(function (c) { var sm = semMenor(c.p, 100, 105); return '<tr><td>' + semDot(sm) + esc(c.nome) + '</td><td>' + curto(c.v) + '</td><td>' + curto(c.orc) + '</td><td>' + pct(c.p) + '</td></tr>'; }).join('') + '</tbody>';
    $('#tProd').innerHTML = '<thead><tr><th>Produto</th><th>Receita líq.</th><th>Marg. bruta</th></tr></thead><tbody>' + prods.map(function (p) { return '<tr><td>' + semDot(semProd(p.mb)) + esc(p.nome) + '</td><td>' + curto(p.rl) + '</td><td>' + pct(p.mb) + '</td></tr>'; }).join('') + '</tbody>';
    $('#tCli').innerHTML = '<thead><tr><th>Cliente</th><th>Receita líq.</th><th>Part.</th><th>Marg. br.</th></tr></thead><tbody>' + clis.map(function (c) { return '<tr><td>' + semDot(semProd(c.mb)) + esc(c.nome) + '</td><td>' + curto(c.rl) + '</td><td>' + pct(totRl ? c.rl / totRl * 100 : 0) + '</td><td>' + pct(c.mb) + '</td></tr>'; }).join('') + '</tbody>';

    // gráficos de evolução (ano inteiro selecionado)
    var idxAno = M.map(function (m, i) { return m.ano === F.ano ? i : -1; }).filter(function (i) { return i >= 0; });
    var lbl = idxAno.map(function (i) { return MC[M[i].mes - 1]; });
    var destaque = function (base) { return idxAno.map(function (i) { return !F.mes || M[i].mes === +F.mes ? base : base + '55'; }); };
    $('#subEvol').textContent = 'Meses de ' + F.ano + (F.mes ? ' · mês selecionado em destaque' : '');
    var verde = cor('--marca'), acento = cor('--acento'), cinza = cor('--ink3');
    chart('cRec', { type: 'bar', data: { labels: lbl, datasets: [
      { label: 'Receita líquida ' + F.ano, data: idxAno.map(function (i) { return s.rl[i]; }), backgroundColor: destaque(verde), borderRadius: 4, order: 2 },
      { label: 'Ano anterior', type: 'line', data: idxAno.map(function (i) { return i >= 12 ? s.rl[i - 12] : null; }), borderColor: cinza, pointRadius: 2, tension: .3, order: 1 },
      { label: 'Orçamento', type: 'line', data: idxAno.map(function (i) { return s.orcRl[i]; }), borderColor: acento, borderDash: [6, 4], pointRadius: 0, order: 0 }] },
      options: { plugins: { tooltip: { callbacks: { label: tipR } } }, scales: { y: { ticks: { callback: tickR } }, x: { grid: { display: false } } } } });
    chart('cCus', { type: 'bar', data: { labels: lbl, datasets: [
      { label: 'CMV', data: idxAno.map(function (i) { return s.cmv[i]; }), backgroundColor: '#5b7a6c', stack: 'c' },
      { label: 'Despesas comerciais', data: idxAno.map(function (i) { return s.opexCom[i]; }), backgroundColor: acento, stack: 'c' },
      { label: 'Despesas administrativas', data: idxAno.map(function (i) { return s.opexAdm[i]; }), backgroundColor: '#2b6cb0', stack: 'c' }] },
      options: { plugins: { tooltip: { callbacks: { label: tipR } } }, scales: { y: { stacked: true, ticks: { callback: tickR } }, x: { stacked: true, grid: { display: false } } } } });
    var barraMargem = function (id, valK, metaV, nomeV) {
      chart(id, { type: 'bar', data: { labels: lbl, datasets: [
        { label: nomeV, data: idxAno.map(function (i) { return s[valK][i]; }), backgroundColor: idxAno.map(function (i) { var mg = s.rl[i] ? s[valK][i] / s.rl[i] * 100 : 0; var c = mg >= metaV ? cor('--verde') : mg >= metaV - 3 ? cor('--amarelo') : cor('--vermelho'); return !F.mes || M[i].mes === +F.mes ? c : c + '66'; }), borderRadius: 4, yAxisID: 'y', order: 2 },
        { label: 'Margem %', type: 'line', data: idxAno.map(function (i) { return s.rl[i] ? s[valK][i] / s.rl[i] * 100 : null; }), borderColor: cor('--ink'), yAxisID: 'y1', tension: .3, pointRadius: 2, order: 1 },
        { label: 'Meta %', type: 'line', data: idxAno.map(function () { return metaV; }), borderColor: cinza, borderDash: [5, 4], yAxisID: 'y1', pointRadius: 0, order: 0 }] },
        options: { plugins: { tooltip: { callbacks: { label: tipR } } }, scales: { y: { ticks: { callback: tickR } }, y1: { position: 'right', grid: { drawOnChartArea: false }, ticks: { callback: function (v) { return v + '%'; } } }, x: { grid: { display: false } } } } });
    };
    barraMargem('cEbt', 'ebitda', META.mEbitda, 'EBITDA'); barraMargem('cLl', 'll', META.mLiq, 'Lucro líquido');
    var accG = 0;
    chart('cCx', { type: 'bar', data: { labels: lbl, datasets: [
      { label: 'Entradas', data: idxAno.map(function (i) { return s.ent[i]; }), backgroundColor: cor('--verde'), borderRadius: 3, order: 2 },
      { label: 'Saídas', data: idxAno.map(function (i) { return -s.sai[i]; }), backgroundColor: cor('--vermelho'), borderRadius: 3, order: 2 },
      { label: 'Geração do mês', type: 'line', data: idxAno.map(function (i) { return s.ger[i]; }), borderColor: cor('--ink'), pointRadius: 3, tension: .25, order: 1 },
      { label: 'Saldo acumulado', type: 'line', data: idxAno.map(function (i) { accG += s.ger[i]; return accG; }), borderColor: cor('--azul'), backgroundColor: 'rgba(43,108,176,.1)', fill: true, pointRadius: 0, tension: .25, order: 0 }] },
      options: { plugins: { tooltip: { callbacks: { label: tipR } } }, scales: { y: { ticks: { callback: tickR } }, x: { grid: { display: false } } } } });

    // rankings
    var top = clis.slice(0, 10);
    chart('rCli', { type: 'bar', data: { labels: top.map(function (c) { return c.nome; }), datasets: [{ label: 'Receita líquida', data: top.map(function (c) { return c.rl; }), backgroundColor: top.map(function (c) { return { v: cor('--verde'), a: cor('--amarelo'), r: cor('--vermelho') }[semProd(c.mb)]; }), borderRadius: 4 }] },
      options: { indexAxis: 'y', interaction: { mode: 'nearest', intersect: true }, plugins: { legend: { display: false }, tooltip: { callbacks: { label: function (c) { return moeda(c.parsed.x) + ' · margem ' + pct(top[c.dataIndex].mb); } } } }, scales: { x: { ticks: { callback: tickR } }, y: { grid: { display: false }, ticks: { callback: function (v, i) { var t = top[i].nome; return t.length > 22 ? t.slice(0, 21) + '…' : t; } } } } } });
    var pl = prods.slice().sort(function (a, b) { return b.lb - a.lb; });
    chart('rProd', { type: 'bar', data: { labels: pl.map(function (p) { return p.nome; }), datasets: [{ label: 'Lucro bruto', data: pl.map(function (p) { return p.lb; }), backgroundColor: pl.map(function (p) { return { v: cor('--verde'), a: cor('--amarelo'), r: cor('--vermelho') }[semProd(p.mb)]; }), borderRadius: 4 }] },
      options: { indexAxis: 'y', interaction: { mode: 'nearest', intersect: true }, plugins: { legend: { display: false }, tooltip: { callbacks: { label: function (c) { return moeda(c.parsed.x) + ' · margem ' + pct(pl[c.dataIndex].mb); } } } }, scales: { x: { ticks: { callback: tickR } }, y: { grid: { display: false } } } } });
    chart('rCc', { type: 'bar', data: { labels: ccs.map(function (c) { return c.nome; }), datasets: [
      { label: 'Realizado', data: ccs.map(function (c) { return c.v; }), backgroundColor: ccs.map(function (c) { return { v: cor('--verde'), a: cor('--amarelo'), r: cor('--vermelho') }[semMenor(c.p, 100, 105)]; }), borderRadius: 4 },
      { label: 'Orçado', data: ccs.map(function (c) { return c.orc; }), backgroundColor: cor('--linha'), borderRadius: 4 }] },
      options: { indexAxis: 'y', plugins: { tooltip: { callbacks: { label: function (c) { return c.dataset.label + ': ' + moeda(c.parsed.x); } } } }, scales: { x: { ticks: { callback: tickR } }, y: { grid: { display: false } } } } });

    // DRE
    var ant = idxA.length ? (M[idxA[0]].ano) : null;
    $('#subDre').textContent = 'Período atual × mesmo período de ' + (ant || '—') + ', com análise vertical (% da receita líquida) e orçamento.';
    var L = [
      ['Receita bruta', A.rb, B.rb, null, 'f'], ['(−) Deduções e devoluções', -A.ded, -B.ded, null, 's'], ['= Receita líquida', A.rl, B.rl, A.orcRl, 'f', semMaior(rVsOrc, 100, 97)],
      ['(−) Custo das mercadorias (CMV)', -A.cmv, -B.cmv, -A.orcCmv, 's', semMenor(A.pc, META.cmv, 65)], ['= Lucro bruto', A.lb, B.lb, A.orcRl - A.orcCmv, 'f', semMaior(A.mb, 37, 34)],
      ['(−) Despesas comerciais', -A.opexCom, -B.opexCom, null, 's'],
      ['(−) Despesas administrativas', -A.opexAdm, -B.opexAdm, null, 's'], ['(−) Despesas operacionais (total)', -A.opexAll, -B.opexAll, -A.orcOpexAll, 's', semMenor(A.orcOpexAll ? A.opexAll / A.orcOpexAll * 100 : null, 100, 105)],
      ['= EBITDA', A.ebitda, B.ebitda, A.orcEbitda, 'f', semMaior(eVsOrc, 100, 92)], ['(−) Depreciação e amortização', -A.dep, -B.dep, null, 's'], ['(+/−) Resultado financeiro', A.fin, B.fin, null, 's'],
      ['= Lucro antes do IR (LAIR)', A.lair, B.lair, null, 'f'], ['(−) IR e CSLL', -A.ir, -B.ir, null, 's'], ['= Lucro líquido', A.ll, B.ll, null, 'f', semMaior(crescLl, 0, -8)]
    ];
    $('#tDre').innerHTML = '<thead><tr><th>Conta</th><th>Atual</th><th>AV %</th><th>Ano anterior</th><th>Var. %</th><th>Orçamento</th><th>Real/Orç.</th><th>Semáforo</th></tr></thead><tbody>' +
      L.map(function (l) { var vr = varN(l[1], l[2]); return '<tr class="' + (l[4] === 'f' ? 'forte' : 'sub1') + '"><td>' + l[0] + '</td><td>' + moeda(l[1]) + '</td><td>' + pct(A.rl ? l[1] / A.rl * 100 : null) + '</td><td>' + moeda(l[2]) + '</td><td>' + (vr == null ? '—' : '<span class="' + ((l[1] - l[2]) >= 0 ? 'up' : 'dn') + '">' + n1.format(vr) + '%</span>') + '</td><td>' + (l[3] == null ? '—' : moeda(l[3])) + '</td><td>' + (l[3] ? pct(l[1] / l[3] * 100) : '—') + '</td><td>' + (l[5] ? sem(l[5]) : '') + '</td></tr>'; }).join('') + '</tbody>';
    $('#notaDre').textContent = 'IR e CSLL estimados em 34% sobre o lucro antes do imposto. Na coluna Var. %, verde indica efeito positivo no resultado.' + (F.cc ? ' Com filtro de centro de custo, as despesas comerciais e administrativas mostram só o centro escolhido; o total de despesas e o EBITDA consideram todos.' : '');

    // insights
    insights(A, B, rVsOrc, eVsOrc, conv, crescRl, prods, clis, ccs, uns, totRl, s, idx, abertura);
  }

  /* ---------- insights automáticos ---------- */
  function insights(A, B, rVsOrc, eVsOrc, conv, crescRl, prods, clis, ccs, uns, totRl, s, idx, abertura) {
    var conc = [], risc = [], opo = [], rec = [];
    conc.push('A receita líquida somou ' + moeda(A.rl) + (crescRl != null ? ', ' + (crescRl >= 0 ? 'alta' : 'queda') + ' de ' + pct(Math.abs(crescRl)) + ' sobre o mesmo período do ano anterior' : '') + ', e atingiu ' + pct(rVsOrc) + ' do orçamento.');
    conc.push('A margem EBITDA ficou em ' + pct(A.me) + ' (meta ' + META.mEbitda + '%; ano anterior ' + pct(B.me) + ') e a margem líquida em ' + pct(A.ml) + '.');
    if (clis[0]) conc.push(clis[0].nome + ' é o maior cliente, com ' + pct(totRl ? clis[0].rl / totRl * 100 : 0) + ' da receita; ' + (prods[0] ? prods[0].nome + ' é o produto de maior receita.' : ''));
    conc.push('A geração de caixa foi de ' + moeda(A.ger) + (conv != null ? ', ou ' + pct(conv) + ' do EBITDA' : '') + ', depois de ' + curto(A.capex) + ' em investimentos.');

    var semMargem = prods.filter(function (p) { return p.mb != null && p.mb < 28 && p.rl > 0; });
    if (A.me != null && A.me < META.mEbitda) risc.push('Margem EBITDA de ' + pct(A.me) + ', abaixo da meta de ' + META.mEbitda + '%' + (B.me ? ' e ' + (A.me < B.me ? 'pior' : 'melhor') + ' que os ' + pct(B.me) + ' do ano anterior' : '') + '.');
    semMargem.forEach(function (p) { risc.push(p.nome + ' tem margem bruta de apenas ' + pct(p.mb) + ': cada venda contribui pouco para pagar as despesas.'); });
    var acima = ccs.filter(function (c) { return c.p > 105; });
    acima.forEach(function (c) { risc.push('O centro de custo ' + c.nome + ' gastou ' + pct(c.p) + ' do orçado (' + curto(c.v - c.orc) + ' acima).'); });
    if (clis[0] && totRl && clis[0].rl / totRl > .15) risc.push('Concentração de receita: ' + clis[0].nome + ' responde por ' + pct(clis[0].rl / totRl * 100) + ' do faturamento. A perda desse cliente afetaria o resultado de forma relevante.');
    uns.forEach(function (u) { var v = varN(u.rl, u.ant); if (v != null && v < -3) risc.push('A unidade ' + u.nome + ' caiu ' + pct(Math.abs(v)) + ' em receita sobre o ano anterior.'); });
    var mesesNeg = idx.filter(function (i) { return s.ger[i] < 0; });
    if (mesesNeg.length) risc.push('Geração de caixa negativa em ' + mesesNeg.length + ' mês(es) do período (' + mesesNeg.map(function (i) { return MC[M[i].mes - 1]; }).join(', ') + '), puxada pelos investimentos.');
    if (rVsOrc != null && rVsOrc < 97) risc.push('Receita ' + pct(100 - rVsOrc) + ' abaixo do orçamento (' + curto(A.orcRl - A.rl) + ').');

    uns.forEach(function (u) { var v = varN(u.rl, u.ant); if (v != null && v > 10) opo.push('A unidade ' + u.nome + ' cresceu ' + pct(v) + ' e já representa ' + pct(totRl ? u.rl / totRl * 100 : 0) + ' da receita.'); });
    prods.filter(function (p) { return p.mb >= 50; }).slice(0, 2).forEach(function (p) { opo.push(p.nome + ' tem margem bruta de ' + pct(p.mb) + ': ganhar volume aqui melhora a margem do grupo.'); });
    ccs.filter(function (c) { return c.p != null && c.p < 95; }).forEach(function (c) { opo.push('O centro ' + c.nome + ' está ' + pct(100 - c.p) + ' abaixo do orçado: há ' + curto(c.orc - c.v) + ' de folga para realocar.'); });
    var margemAlvo = A.rl * (META.mEbitda / 100) - A.ebitda;
    if (margemAlvo > 0) opo.push('Para chegar à meta de ' + META.mEbitda + '% de margem EBITDA no período, faltam ' + curto(margemAlvo) + ' de resultado, cerca de ' + pct(margemAlvo / A.rl * 100) + ' da receita.');

    semMargem.forEach(function (p) { rec.push('Revisar preço, custo e mix de ' + p.nome + ': reajuste, renegociação com fornecedor ou saída do portfólio.'); });
    acima.forEach(function (c) { rec.push('Abrir as despesas de ' + c.nome + ' por fornecedor e renegociar contratos; definir teto mensal com aprovação acima do orçado.'); });
    if (clis[0] && totRl && clis[0].rl / totRl > .15) rec.push('Diversificar a carteira: meta de reduzir a participação do maior cliente para menos de 15% em 12 meses.');
    if (opo.some(function (o) { return /E-commerce/.test(o); })) rec.push('Direcionar parte do orçamento comercial para o E-commerce, que cresce e tem bom mix de produtos de alta margem.');
    if (rVsOrc != null && rVsOrc < 97) rec.push('Reprojetar o orçamento de receita com base no ritmo atual e ajustar as despesas ao novo patamar.');
    rec.push('Implantar rotina mensal de conciliação dos lançamentos para eliminar duplicidades e estornos fora do padrão.');

    var li = function (a) { return a.length ? a.map(function (t) { return '<li>' + esc(t) + '</li>'; }).join('') : '<li>Nada relevante neste recorte.</li>'; };
    $('#iConc').innerHTML = li(conc); $('#iRisc').innerHTML = li(risc.slice(0, 6)); $('#iOpo').innerHTML = li(opo.slice(0, 5)); $('#iRec').innerHTML = li(rec.slice(0, 6));

    var ver = abertura + ', ' + (F.emp ? nomeEmp[F.emp] : 'o Grupo DOL') + ' teve receita líquida de <b>' + moeda(A.rl) + '</b>' + (crescRl != null ? ' (' + (crescRl >= 0 ? '+' : '−') + pct(Math.abs(crescRl)) + ' sobre o ano anterior)' : '') + ', <b>' + pct(rVsOrc) + '</b> do orçamento. O EBITDA foi de <b>' + moeda(A.ebitda) + '</b>, com margem de <b>' + pct(A.me) + '</b> contra a meta de ' + META.mEbitda + '%, e o lucro líquido de <b>' + moeda(A.ll) + '</b> (margem de ' + pct(A.ml) + '). A geração de caixa ficou em <b>' + moeda(A.ger) + '</b>.';
    if (risc.length) ver += ' Principal ponto de atenção: ' + esc(risc[0].charAt(0).toLowerCase() + risc[0].slice(1));
    $('#veredito').innerHTML = ver;

    // qualidade dos dados (base inteira)
    var q = [];
    var neg = {}; D.vendas.forEach(function (v) { var k = v.m + '|' + v.cli; neg[k] = (neg[k] || 0) + v.rb - v.ded; });
    Object.keys(neg).forEach(function (k) { if (neg[k] < 0) { var p = k.split('|'); q.push('<b>Receita líquida negativa</b> de ' + esc(nomeCli[p[1]]) + ' em ' + MC[M[+p[0]].mes - 1] + '/' + M[+p[0]].ano + ' (' + moeda(neg[k]) + '): devolução maior que a venda. Confirmar estorno com o comercial.'); } });
    var vistos = {}; D.despesas.forEach(function (d) { var k = [d.m, d.emp, d.cc, d.conta, d.v.toFixed(2)].join('|'); if (vistos[k]) q.push('<b>Possível lançamento duplicado</b>: ' + esc(nomeCc[d.cc]) + ' · ' + esc(d.conta) + ' · ' + esc(nomeEmp[d.emp]) + ' em ' + MC[M[d.m].mes - 1] + '/' + M[d.m].ano + ', dois lançamentos de ' + moeda(d.v) + '.'); vistos[k] = 1; });
    var serieCc = {}; D.despesas.forEach(function (d) { if (d.orc === 0) return; var k = d.emp + '|' + d.cc + '|' + d.conta; (serieCc[k] = serieCc[k] || zeros())[d.m] += d.v; });
    Object.keys(serieCc).forEach(function (k) { var a = serieCc[k], med = a.reduce(function (t, v) { return t + v; }, 0) / a.length, dp = Math.sqrt(a.reduce(function (t, v) { return t + (v - med) * (v - med); }, 0) / a.length); a.forEach(function (v, i) { if (dp && (v - med) / dp > 3.5) { var p = k.split('|'); q.push('<b>Gasto fora do padrão</b>: ' + esc(nomeCc[p[1]]) + ' · ' + esc(p[2]) + ' · ' + esc(nomeEmp[p[0]]) + ' em ' + MC[M[i].mes - 1] + '/' + M[i].ano + ' (' + moeda(v) + ', ' + n1.format(v / med) + '× a média).'); } }); });
    var dupSemOrc = D.despesas.filter(function (d) { return d.orc === 0; }).length;
    if (dupSemOrc) q.push('<b>' + dupSemOrc + ' lançamento(s) de despesa sem orçamento vinculado</b>.');
    $('#iQual').innerHTML = q.length ? q.map(function (t) { return '<li>' + t + '</li>'; }).join('') : '<li>Nenhuma inconsistência encontrada.</li>';
  }

  /* ---------- exportação da base ---------- */
  function baixarBase() {
    var L = [['Ano', 'Mes', 'Empresa', 'Unidade de negocio', 'Centro de custo', 'Produto', 'Cliente', 'Conta', 'Valor', 'Orcamento']];
    var f = function (v) { return v.toFixed(2).replace('.', ','); };
    D.vendas.forEach(function (v) { var m = M[v.m], base = [m.ano, m.mes, nomeEmp[v.emp], v.un, '', nomeProd[v.prod], nomeCli[v.cli]]; L.push(base.concat(['Receita bruta', f(v.rb), ''])); L.push(base.concat(['Deducoes e devolucoes', f(-v.ded), ''])); L.push(base.concat(['CMV', f(-v.cmv), f(-v.orc_cmv)])); L.push(base.concat(['Receita liquida (orcamento)', '', f(v.orc_rl)])); });
    D.despesas.forEach(function (d) { var m = M[d.m]; L.push([m.ano, m.mes, nomeEmp[d.emp], '', nomeCc[d.cc], '', '', 'Despesa ' + d.tipo.toLowerCase() + ' - ' + d.conta, f(-d.v), f(-d.orc)]); });
    D.extras.forEach(function (x) { var m = M[x.m]; [['Depreciacao e amortizacao', -x.dep], ['Resultado financeiro', x.fin], ['Investimentos (capex)', -x.capex]].forEach(function (c) { L.push([m.ano, m.mes, nomeEmp[x.emp], '', '', '', '', c[0], f(c[1]), '']); }); });
    var csv = '﻿' + L.map(function (l) { return l.map(function (c) { return '"' + String(c).replace(/"/g, '""') + '"'; }).join(';'); }).join('\r\n');
    var a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([csv], { type: 'text/csv;charset=utf-8' })); a.download = 'base-ficticia-grupo-dol.csv'; document.body.appendChild(a); a.click(); setTimeout(function () { a.remove(); }, 500);
  }

  var u = D.ultimo;
  $('#atualizado').textContent = 'Dados até ' + MLONGO[u.mes - 1] + ' de ' + u.ano + ' · base fictícia com ' + n0.format(D.vendas.length + D.despesas.length + D.extras.length) + ' lançamentos';
  $('#btCsv').addEventListener('click', baixarBase);
  $('#btPdf').addEventListener('click', function () { window.print(); });
  SC.tema($('#btTema'), 'dol_tema');
  document.addEventListener('tema', render);
  montarFiltros();
  render();
})();
