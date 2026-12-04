/* Painel Resultados da Cobrança — Serra Clara (demonstração, dados fictícios) */
(function () {
  'use strict';
  var D = window.DADOS, M = D.meses;
  var st = { aba: 'mes', mi: M.length - 1, recorte: 'direta', analista: null, modoAnDia: 'valor' };
  var $ = function (s) { return document.querySelector(s); };
  var esc = SC.esc, moeda = SC.moeda, curto = SC.curto, pct = SC.pct, n0 = SC.n0;
  var SEM = ['Dom', 'Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb'];
  var graf = {};

  try { var h = location.hash.replace('#', ''); if (['mes', 'comparativo', 'diario'].indexOf(h) >= 0) st.aba = h; } catch (e) {}

  /* ---------- agregação ---------- */
  var cache = {};
  function agg(mi) {
    var chave = mi + '|' + (st.analista || '');
    if (cache[chave]) return cache[chave];
    var m = M[mi]; if (!m) return null;
    var a = { m: m, direta: 0, indireta: 0, an: {}, ind: {}, trib: {}, dias: [], uteisPass: 0, ger: 0, emit: 0, qq: 0, vq: 0, bolInd: 0, qqInd: 0 };
    D.analistas.forEach(function (l) { a.an[l] = { ger: 0, emit: 0, qq: 0, vq: 0, pago: 0 }; });
    D.indiretos.forEach(function (l) { a.ind[l] = { bol: 0, qq: 0, pago: 0 }; });
    D.tributos.forEach(function (t) { a.trib[t] = 0; });
    m.dias.forEach(function (d) {
      var dd = { dia: d.dia, data: d.data, dsem: d.dsem, util: d.util, futuro: d.futuro, direta: 0, indireta: 0, ger: 0, qq: 0, bolInd: 0, qqInd: 0, an: {}, ind: {} };
      Object.keys(d.direta).forEach(function (l) {
        var x = d.direta[l], t = a.an[l];
        t.ger += x.ger; t.emit += x.emit; t.qq += x.qq; t.vq += x.vq; t.pago += x.pago;
        dd.an[l] = x;
        if (st.analista && l !== st.analista) return;
        dd.direta += x.pago; dd.ger += x.ger; dd.qq += x.qq;
        a.ger += x.ger; a.emit += x.emit; a.qq += x.qq; a.vq += x.vq;
      });
      Object.keys(d.indireta).forEach(function (l) {
        var x = d.indireta[l], t = a.ind[l];
        t.bol += x.bol; t.qq += x.qq; t.pago += x.pago; dd.ind[l] = x;
        dd.indireta += x.pago; dd.bolInd += x.bol; dd.qqInd += x.qq; a.bolInd += x.bol; a.qqInd += x.qq;
      });
      Object.keys(d.tributo).forEach(function (t) { a.trib[t] += d.tributo[t]; });
      a.direta += dd.direta; a.indireta += dd.indireta;
      if (d.util && !d.futuro) a.uteisPass++;
      a.dias.push(dd);
    });
    a.total = a.direta + a.indireta;
    return (cache[chave] = a);
  }
  function valRec(x, rec) { rec = rec || st.recorte; return rec === 'direta' ? x.direta : rec === 'indireta' ? x.indireta : x.direta + x.indireta; }
  function metaRec(m, rec) { rec = rec || st.recorte; return rec === 'direta' ? m.meta.direta : rec === 'indireta' ? m.meta.indireta : m.meta.total; }
  function nomeRec() { return { direta: 'Cobrança Direta', indireta: 'Cobrança Indireta', ambas: 'Direta + Indireta' }[st.recorte]; }
  function rotDia(d) { return SEM[d.dsem] + ' ' + d.data.slice(8, 10) + '/' + d.data.slice(5, 7); }
  function mesAnt(mi) { return mi > 0 ? mi - 1 : null; }
  function mesAnoAnt(mi) { return mi >= 12 ? mi - 12 : null; }
  function varPct(a, b) { if (!b) return null; return (a - b) / Math.abs(b) * 100; }
  function seta(v) { if (v == null) return '<span class="var">—</span>'; return '<span class="var ' + (v >= 0 ? 'pos' : 'neg') + '">' + (v >= 0 ? '▲ ' : '▼ ') + pct(Math.abs(v)) + '</span>'; }

  /* ---------- gráficos ---------- */
  function cor(v) { return getComputedStyle(document.documentElement).getPropertyValue(v).trim(); }
  function paleta() { return ['--c1', '--c2', '--c3', '--c4', '--c5', '--c6', '--c7', '--c8', '--c9', '--c10'].map(cor); }
  function grafico(id, cfg) {
    if (graf[id]) graf[id].destroy();
    var el = document.getElementById(id); if (!el || typeof Chart === 'undefined') return;
    Chart.defaults.color = cor('--texto-2'); Chart.defaults.borderColor = cor('--linha');
    Chart.defaults.font.family = 'Roboto, system-ui, sans-serif'; Chart.defaults.font.size = 11;
    cfg.options = cfg.options || {}; cfg.options.responsive = true; cfg.options.maintainAspectRatio = false;
    cfg.options.animation = matchMedia('(prefers-reduced-motion: reduce)').matches ? false : { duration: 350 };
    graf[id] = new Chart(el, cfg);
  }
  var tickMoeda = function (v) { return curto(v); };
  var tipMoeda = function (c) { return (c.dataset.label ? c.dataset.label + ': ' : '') + moeda(c.parsed.y != null && c.chart.options.indexAxis !== 'y' ? c.parsed.y : c.parsed.x); };

  /* ---------- filtros e abas ---------- */
  function montarFiltros() {
    var s = $('#selMes');
    s.innerHTML = M.map(function (m, i) { return '<option value="' + i + '">' + m.rotulo + '</option>'; }).reverse().join('');
    s.value = st.mi;
    s.addEventListener('change', function () { st.mi = +s.value; render(); });
    $('#selRecorte').addEventListener('change', function (e) { st.recorte = e.target.value; render(); });
    document.querySelectorAll('.aba').forEach(function (b) { b.addEventListener('click', function () { trocarAba(b.dataset.aba); }); });
    $('#tgValor').addEventListener('click', function () { st.modoAnDia = 'valor'; render(); });
    $('#tgBoletos').addEventListener('click', function () { st.modoAnDia = 'boletos'; render(); });
    window.addEventListener('hashchange', function () { var h = location.hash.replace('#', ''); if (h && h !== st.aba && ['mes', 'comparativo', 'diario'].indexOf(h) >= 0) trocarAba(h); });
  }
  function trocarAba(a) {
    st.aba = a;
    try { history.replaceState(null, '', '#' + a); } catch (e) {}
    document.querySelectorAll('.aba').forEach(function (b) { b.setAttribute('aria-selected', b.dataset.aba === a ? 'true' : 'false'); });
    document.querySelectorAll('[data-painel]').forEach(function (p) { p.classList.toggle('oculto', p.dataset.painel !== a); });
    $('#lblRecorte').classList.toggle('oculto', a === 'mes');
    render();
  }
  function filtroAnalista() {
    var el = $('#filtroAnalista');
    el.innerHTML = st.analista ? '<div style="margin-bottom:14px"><span class="chip-filtro">Analista: ' + esc(st.analista) + ' <button type="button" aria-label="Limpar filtro">×</button></span></div>' : '';
    if (st.analista) el.querySelector('button').addEventListener('click', function () { st.analista = null; cache = {}; render(); });
  }

  /* ================= ABA: ACOMPANHAMENTO DO MÊS ================= */
  function abaMes() {
    var a = agg(st.mi), m = a.m;
    var restantes = m.uteis - a.uteisPass, esperado = m.uteis ? a.uteisPass / m.uteis : 1;
    var tot = { total: a.total, direta: a.direta, indireta: a.indireta };
    var aTot = st.analista ? agg.call(null, st.mi) : a;
    $('#metaCards').innerHTML = [['total', 'Total arrecadado'], ['direta', 'Cobrança Direta'], ['indireta', 'Cobrança Indireta']].map(function (k) {
      var v = tot[k[0]], meta = m.meta[k[0]], p = v / meta * 100;
      var nec = restantes > 0 ? Math.max(0, meta - v) / restantes : 0;
      var linha2 = m.atual ? 'necessário <b>' + curto(nec) + '/dia útil</b> · faltam ' + restantes + ' dias úteis' : 'mês fechado · ' + (v >= meta ? '<b>meta batida</b>' : 'faltaram <b>' + curto(meta - v) + '</b>');
      return '<div class="card kpi meta-card"><div class="rot">' + k[1] + (st.analista && k[0] !== 'indireta' ? ' · ' + esc(st.analista) : '') + '</div><div class="val">' + moeda(v) + '</div>' +
        '<div class="barra"><i style="width:' + Math.min(100, p) + '%"></i><b style="left:' + (esperado * 100) + '%"></b></div>' +
        '<div class="det"><b>' + pct(p) + '</b> da meta de <b>' + curto(meta) + '</b> · esperado até agora ' + pct(esperado * 100, 0) + '</div><div class="det">' + linha2 + '</div></div>';
    }).join('');

    // por tributo
    var tribs = Object.keys(a.trib).map(function (t) { return [t, a.trib[t]]; }).sort(function (x, y) { return y[1] - x[1]; });
    var pal = paleta();
    grafico('gTributo', { type: 'bar', data: { labels: tribs.map(function (t) { return t[0]; }), datasets: [{ data: tribs.map(function (t) { return t[1]; }), backgroundColor: tribs.map(function (t, i) { return pal[i % pal.length]; }), borderRadius: 4, barThickness: 12 }] },
      options: { indexAxis: 'y', plugins: { legend: { display: false }, tooltip: { callbacks: { label: function (c) { return moeda(c.parsed.x); } } } }, scales: { x: { ticks: { callback: tickMoeda } }, y: { grid: { display: false } } } } });

    // acumulado × meta
    var acc = 0, accArr = [], metaArr = [], labels = [], uteisAte = 0;
    a.dias.forEach(function (d) {
      labels.push(String(d.dia).padStart(2, '0'));
      if (d.util) uteisAte++;
      metaArr.push(m.meta.total * uteisAte / m.uteis);
      acc += d.direta + d.indireta; accArr.push(d.futuro ? null : acc);
    });
    grafico('gAcumulado', { type: 'line', data: { labels: labels, datasets: [
      { label: 'Acumulado', data: accArr, borderColor: cor('--marinho'), backgroundColor: cor('--azul-suave'), fill: true, tension: .25, pointRadius: 2, borderWidth: 2.5 },
      { label: 'Meta (ritmo linear)', data: metaArr, borderColor: cor('--laranja'), borderDash: [6, 4], pointRadius: 0, borderWidth: 2 }] },
      options: { plugins: { tooltip: { callbacks: { label: tipMoeda } } }, scales: { y: { beginAtZero: true, ticks: { callback: tickMoeda } }, x: { grid: { display: false } } } } });

    // KPIs direta
    var ativos = D.analistas.filter(function (l) { return a.an[l].ger > 0 || a.an[l].pago > 0; }).length;
    $('#qtdAnalistas').textContent = st.analista ? 'filtrado: ' + st.analista : ativos + ' analistas';
    var conv = a.ger ? a.qq / a.ger * 100 : null, ticket = a.qq ? a.vq / a.qq : null;
    $('#kpisDireta').innerHTML = [
      ['Valor pago', curto(a.direta), pct(a.direta / m.meta.direta * 100) + ' da meta'],
      ['Boletos gerados', n0.format(a.ger), curto(a.emit) + ' emitidos'],
      ['Em aberto', n0.format(a.ger - a.qq), curto(a.emit - a.vq)],
      ['Quitados', n0.format(a.qq), curto(a.vq)],
      ['Conversão', pct(conv), 'quitados ÷ gerados'],
      ['Ticket médio', ticket ? moeda(ticket) : '—', 'valor quitado ÷ quitados']
    ].map(function (k) { return '<div class="card kpi"><div class="rot">' + k[0] + '</div><div class="val">' + k[1] + '</div><div class="det">' + k[2] + '</div></div>'; }).join('');

    // destaques
    var base = agg(st.mi);
    var lista = D.analistas.map(function (l) { var x = base.an[l]; return { l: l, pago: x.pago, ger: x.ger, conv: x.ger >= 10 ? x.qq / x.ger : -1, convTxt: x.qq + '/' + x.ger, ticket: x.qq >= 3 ? x.vq / x.qq : -1 }; });
    var mx = function (k) { return lista.slice().sort(function (p, q) { return q[k] - p[k]; })[0]; };
    var dias = base.dias.filter(function (d) { return !d.futuro; }), melhor = dias.slice().sort(function (p, q) { return (q.direta + q.indireta) - (p.direta + p.indireta); })[0];
    var tTop = tribs[0], totT = tribs.reduce(function (s, t) { return s + t[1]; }, 0);
    var dst = [
      ['Maior valor pago (direta)', mx('pago').l, moeda(mx('pago').pago)],
      ['Mais boletos gerados', mx('ger').l, n0.format(mx('ger').ger) + ' boletos'],
      ['Maior conversão', mx('conv').conv >= 0 ? mx('conv').l : '—', mx('conv').conv >= 0 ? pct(mx('conv').conv * 100) + ' (' + mx('conv').convTxt + ')' : 'mínimo de 10 boletos'],
      ['Maior ticket médio', mx('ticket').ticket >= 0 ? mx('ticket').l : '—', mx('ticket').ticket >= 0 ? moeda(mx('ticket').ticket) : 'mínimo de 3 quitados'],
      ['Melhor dia', melhor ? rotDia(melhor) : '—', melhor ? moeda(melhor.direta + melhor.indireta) : ''],
      ['Tributo que mais arrecadou', tTop ? tTop[0] : '—', tTop ? moeda(tTop[1]) + ' · ' + pct(tTop[1] / totT * 100) : '']
    ];
    $('#destaques').innerHTML = dst.map(function (k) { return '<div class="destaque"><div class="rot">' + k[0] + '</div><div class="val">' + esc(k[1]) + '</div><div class="det">' + k[2] + '</div></div>'; }).join('');

    // tabela analistas
    var linhas = D.analistas.map(function (l) { var x = base.an[l]; return { l: l, x: x }; }).sort(function (p, q) { return q.x.pago - p.x.pago || q.x.ger - p.x.ger; });
    var T = { ab: 0, vab: 0, qq: 0, vq: 0, ger: 0, emit: 0, pago: 0 };
    var corpo = linhas.map(function (o) {
      var x = o.x; T.ab += x.ger - x.qq; T.vab += x.emit - x.vq; T.qq += x.qq; T.vq += x.vq; T.ger += x.ger; T.emit += x.emit; T.pago += x.pago;
      return '<tr' + (st.analista === o.l ? ' class="sel"' : '') + '><td><button class="nome" data-an="' + esc(o.l) + '">' + esc(o.l) + '</button></td><td>' + n0.format(x.ger - x.qq) + '</td><td>' + moeda(x.emit - x.vq) + '</td><td>' + n0.format(x.qq) + '</td><td>' + moeda(x.vq) + '</td><td>' + n0.format(x.ger) + '</td><td>' + moeda(x.emit) + '</td><td><b>' + moeda(x.pago) + '</b></td><td>' + (x.ger ? pct(x.qq / x.ger * 100) : '—') + '</td><td>' + (x.qq ? moeda(x.vq / x.qq) : '—') + '</td><td>' + pct(base.direta ? x.pago / agg(st.mi).direta * 100 : 0) + '</td></tr>';
    }).join('');
    var totDir = D.analistas.reduce(function (s, l) { return s + base.an[l].pago; }, 0);
    $('#tabAnalistas').innerHTML = '<thead><tr><th>Analista</th><th>Qtd aberto</th><th>Valor aberto</th><th>Qtd quitado</th><th>Valor quitado</th><th>Qtd geral</th><th>Valor geral</th><th>Vlr pago total</th><th>Conversão</th><th>Ticket</th><th>% direta</th></tr></thead><tbody>' + corpo + '</tbody>' +
      '<tfoot><tr><td>Total</td><td>' + n0.format(T.ab) + '</td><td>' + moeda(T.vab) + '</td><td>' + n0.format(T.qq) + '</td><td>' + moeda(T.vq) + '</td><td>' + n0.format(T.ger) + '</td><td>' + moeda(T.emit) + '</td><td>' + moeda(T.pago) + '</td><td>' + (T.ger ? pct(T.qq / T.ger * 100) : '—') + '</td><td>' + (T.qq ? moeda(T.vq / T.qq) : '—') + '</td><td>100%</td></tr></tfoot>';
    // corrige % direta sobre o total real (sem filtro)
    $('#tabAnalistas').querySelectorAll('tbody tr').forEach(function (tr, i) { tr.lastChild.textContent = pct(totDir ? linhas[i].x.pago / totDir * 100 : 0); });
    $('#tabAnalistas').querySelectorAll('.nome').forEach(function (b) { b.addEventListener('click', function () { st.analista = st.analista === b.dataset.an ? null : b.dataset.an; cache = {}; render(); window.scrollTo({ top: 0, behavior: 'smooth' }); }); });

    // indireta
    var ind = D.indiretos.map(function (l) { return { l: l, x: base.ind[l] }; }).sort(function (p, q) { return q.x.pago - p.x.pago; });
    var TI = { pago: 0, bol: 0, qq: 0 }; ind.forEach(function (o) { TI.pago += o.x.pago; TI.bol += o.x.bol; TI.qq += o.x.qq; });
    $('#tabIndireta').innerHTML = '<thead><tr><th>Usuário</th><th>Vlr pago</th><th>% indireta</th><th>Boletos</th><th>Quitados</th></tr></thead><tbody>' +
      ind.map(function (o) { return '<tr><td><b style="color:var(--azul)">' + esc(o.l) + '</b></td><td>' + moeda(o.x.pago) + '</td><td>' + pct(TI.pago ? o.x.pago / TI.pago * 100 : 0) + '</td><td>' + n0.format(o.x.bol) + '</td><td>' + n0.format(o.x.qq) + '</td></tr>'; }).join('') +
      '</tbody><tfoot><tr><td>Total</td><td>' + moeda(TI.pago) + '</td><td>100%</td><td>' + n0.format(TI.bol) + '</td><td>' + n0.format(TI.qq) + '</td></tr></tfoot>';
    var fInd = base.total ? base.indireta / base.total : 0;
    grafico('gIndTributo', { type: 'bar', data: { labels: tribs.map(function (t) { return t[0]; }), datasets: [{ data: tribs.map(function (t, i) { return t[1] * fInd * (i === 0 ? 1.05 : .96); }), backgroundColor: tribs.map(function (t, i) { return pal[i % pal.length]; }), borderRadius: 4, barThickness: 11 }] },
      options: { indexAxis: 'y', plugins: { legend: { display: false }, tooltip: { callbacks: { label: function (c) { return moeda(c.parsed.x); } } } }, scales: { x: { ticks: { callback: tickMoeda } }, y: { grid: { display: false } } } } });

    // ano
    var ano = m.ano, doAno = [];
    M.forEach(function (mm, i) { if (mm.ano === ano) doAno.push(i); });
    var accAno = 0; doAno.forEach(function (i) { accAno += agg(i).total; });
    var falta = Math.max(0, D.metaAnual - accAno);
    var mesesRest = 12 - (M[doAno[doAno.length - 1]].mes + 1) + (M[doAno[doAno.length - 1]].atual ? 1 : 0);
    $('#titAno').textContent = 'Valor pago mês a mês em ' + ano;
    $('#subAno').textContent = 'meta anual ' + curto(D.metaAnual);
    $('#kpisAno').innerHTML = [
      ['Acumulado no ano', curto(accAno), pct(accAno / D.metaAnual * 100) + ' da meta anual'],
      ['Falta para a meta anual', curto(falta), falta ? '' : 'meta anual atingida'],
      ['Média mensal no ano', curto(accAno / doAno.length), doAno.length + ' mês(es)'],
      ['Necessário por mês', mesesRest > 0 ? curto(falta / mesesRest) : '—', mesesRest > 0 ? 'até dezembro' : 'ano encerrado']
    ].map(function (k) { return '<div class="card kpi"><div class="rot">' + k[0] + '</div><div class="val">' + k[1] + '</div><div class="det">' + k[2] + '</div></div>'; }).join('');
    var rotMes = ['Jan', 'Fev', 'Mar', 'Abr', 'Mai', 'Jun', 'Jul', 'Ago', 'Set', 'Out', 'Nov', 'Dez'];
    var dDir = [], dInd = [];
    rotMes.forEach(function (r, k) { var i = doAno.filter(function (j) { return M[j].mes === k; })[0]; dDir.push(i != null ? agg(i).direta : null); dInd.push(i != null ? agg(i).indireta : null); });
    grafico('gAno', { type: 'bar', data: { labels: rotMes, datasets: [
      { label: 'Direta', data: dDir, backgroundColor: cor('--marinho'), stack: 's', borderRadius: 2 },
      { label: 'Indireta', data: dInd, backgroundColor: 'rgba(122,140,255,.45)', stack: 's', borderRadius: 2 },
      { label: 'Meta mensal', type: 'line', data: rotMes.map(function () { return D.metaAnual / 12; }), borderColor: cor('--laranja'), borderDash: [6, 4], pointRadius: 0, borderWidth: 2 }] },
      options: { plugins: { tooltip: { callbacks: { label: tipMoeda } } }, scales: { y: { stacked: true, ticks: { callback: tickMoeda } }, x: { stacked: true, grid: { display: false } } } } });

    // últimos dias
    var aBase = agg(st.mi), accD = 0, uteisAntes = 0, regs = [];
    aBase.dias.forEach(function (d) {
      if (!d.util || d.futuro) return;
      var restDias = m.uteis - uteisAntes, nec = restDias > 0 ? Math.max(0, m.meta.total - accD) / restDias : 0;
      var v = d.direta + d.indireta; regs.push({ d: d, v: v, nec: nec }); accD += v; uteisAntes++;
    });
    regs = regs.reverse().slice(0, 10);
    $('#tabUltimos').innerHTML = '<thead><tr><th>Dia</th><th>Valor pago</th><th>Necessário no dia</th><th>Direta</th><th>Indireta</th><th class="esq">Situação</th></tr></thead><tbody>' +
      regs.map(function (o) { var ok = o.v >= o.nec; return '<tr><td>' + rotDia(o.d) + '</td><td><b>' + moeda(o.v) + '</b></td><td>' + moeda(o.nec) + '</td><td>' + moeda(o.d.direta) + '</td><td>' + moeda(o.d.indireta) + '</td><td class="esq"><span class="selo ' + (ok ? 'pos">acima' : 'neg">abaixo') + '</span></td></tr>'; }).join('') + '</tbody>';
  }

  /* ================= ABA: COMPARATIVO ================= */
  function metricas(mi) {
    var a = agg(mi); if (!a) return null;
    var rec = st.recorte;
    var pago = valRec(a), bol = rec === 'direta' ? a.ger : rec === 'indireta' ? a.bolInd : a.ger + a.bolInd;
    var qq = rec === 'direta' ? a.qq : rec === 'indireta' ? a.qqInd : a.qq + a.qqInd;
    var vq = rec === 'direta' ? a.vq : rec === 'indireta' ? a.indireta * .35 : a.vq + a.indireta * .35;
    return { pago: pago, bol: bol, conv: bol ? qq / bol * 100 : null, ticket: qq ? vq / qq : null };
  }
  function pessoasRec(a) {
    var lst = [];
    if (st.recorte !== 'indireta') D.analistas.forEach(function (l) { lst.push({ l: l, v: a.an[l].pago, ger: a.an[l].ger, dia: function (d) { return d.an[l] ? d.an[l].pago : 0; }, bol: function (d) { return d.an[l] ? d.an[l].ger : 0; } }); });
    if (st.recorte !== 'direta') D.indiretos.forEach(function (l) { lst.push({ l: l, v: a.ind[l].pago, ger: a.ind[l].bol, dia: function (d) { return d.ind[l] ? d.ind[l].pago : 0; }, bol: function (d) { return d.ind[l] ? d.ind[l].bol : 0; } }); });
    return lst;
  }
  function abaComparativo() {
    var mi = st.mi, ma = mesAnt(mi), my = mesAnoAnt(mi), m = M[mi];
    var c = metricas(mi), p = ma != null ? metricas(ma) : null, y = my != null ? metricas(my) : null;
    var def = [['pago', 'Valor pago', curto], ['bol', 'Boletos gerados', function (v) { return n0.format(v); }], ['conv', 'Conversão', function (v) { return pct(v); }], ['ticket', 'Ticket médio', function (v) { return v == null ? '—' : moeda(v); }]];
    $('#kpisComp').innerHTML = def.map(function (k) {
      var lin = function (o, mm) { if (!o) return '<div class="det">sem mês de comparação</div>'; return '<div class="det">' + seta(varPct(c[k[0]], o[k[0]])) + ' vs ' + M[mm].rotulo + ' (' + k[2](o[k[0]]) + ')</div>'; };
      return '<div class="card kpi"><div class="rot">' + k[1] + ' · ' + nomeRec() + '</div><div class="val">' + k[2](c[k[0]]) + '</div>' + lin(p, ma) + lin(y, my) + '</div>';
    }).join('');
    $('#notaParcial').textContent = m.atual ? 'Mês em andamento: as variações comparam o mês parcial com meses fechados. Para comparar no mesmo ponto do mês, veja o ritmo acumulado por dia útil.' : '';

    var rotMes = ['Jan', 'Fev', 'Mar', 'Abr', 'Mai', 'Jun', 'Jul', 'Ago', 'Set', 'Out', 'Nov', 'Dez'];
    var serie = function (ano) { return rotMes.map(function (r, k) { var i = M.findIndex(function (mm) { return mm.ano === ano && mm.mes === k; }); return i >= 0 ? valRec(agg(i)) : null; }); };
    $('#titAnoAno').textContent = m.ano + ' × ' + (m.ano - 1);
    grafico('gAnoAno', { type: 'bar', data: { labels: rotMes, datasets: [
      { label: String(m.ano - 1), data: serie(m.ano - 1), backgroundColor: 'rgba(122,140,255,.45)', borderRadius: 3 },
      { label: String(m.ano), data: serie(m.ano), backgroundColor: cor('--marinho'), borderRadius: 3 },
      { label: 'Meta', type: 'line', data: rotMes.map(function () { return metaRec(m); }), borderColor: cor('--laranja'), borderDash: [6, 4], pointRadius: 0, borderWidth: 2 }] },
      options: { plugins: { tooltip: { callbacks: { label: tipMoeda } } }, scales: { y: { ticks: { callback: tickMoeda } }, x: { grid: { display: false } } } } });

    var ritmo = function (i) { if (i == null) return []; var a = agg(i), acc = 0, out = []; a.dias.forEach(function (d) { if (!d.util) return; if (d.futuro) return; acc += valRec(d); out.push(acc); }); return out; };
    var r0 = ritmo(mi), r1 = ritmo(ma), r2 = ritmo(my), nDias = Math.max(m.uteis, r1.length, r2.length);
    $('#subRitmo').textContent = [m.rotulo, ma != null ? M[ma].rotulo : null, my != null ? M[my].rotulo : null].filter(Boolean).join(' × ');
    var lbl = []; for (var i = 1; i <= nDias; i++) lbl.push(i + 'º');
    grafico('gRitmo', { type: 'line', data: { labels: lbl, datasets: [
      { label: m.rotulo, data: r0, borderColor: cor('--marinho'), borderWidth: 3, pointRadius: 2, tension: .25 },
      { label: ma != null ? M[ma].rotulo : '', data: r1, borderColor: cor('--azul'), borderWidth: 2, pointRadius: 0, tension: .25 },
      { label: my != null ? M[my].rotulo : '', data: r2, borderColor: cor('--texto-3'), borderDash: [3, 3], borderWidth: 2, pointRadius: 0, tension: .25 },
      { label: 'Meta', data: lbl.map(function (x, k) { return metaRec(m) * (k + 1) / m.uteis; }), borderColor: cor('--laranja'), borderDash: [6, 4], borderWidth: 2, pointRadius: 0 }] },
      options: { plugins: { tooltip: { callbacks: { label: tipMoeda } } }, scales: { y: { beginAtZero: true, ticks: { callback: tickMoeda } }, x: { title: { display: true, text: 'dia útil do mês' }, grid: { display: false } } } } });

    // subiu / caiu
    var aC = agg(mi), aP = ma != null ? agg(ma) : null;
    var cmp = pessoasRec(aC).map(function (o) { var antes = aP ? pessoasRec(aP).filter(function (q) { return q.l === o.l; })[0].v : 0; return { l: o.l, antes: antes, agora: o.v, dif: o.v - antes }; });
    var rotA = ma != null ? M[ma].rotulo : '—';
    var cab = '<thead><tr><th>' + (st.recorte === 'indireta' ? 'Usuário' : 'Analista') + '</th><th>' + rotA + '</th><th>' + m.rotulo + '</th><th>Diferença</th></tr></thead>';
    var lin = function (o) { return '<tr><td><b style="color:var(--azul)">' + esc(o.l) + '</b></td><td>' + moeda(o.antes) + '</td><td>' + moeda(o.agora) + '</td><td class="var ' + (o.dif >= 0 ? 'pos' : 'neg') + '">' + (o.dif >= 0 ? '+' : '') + moeda(o.dif) + '</td></tr>'; };
    var sub = cmp.filter(function (o) { return o.dif > 0; }).sort(function (p2, q) { return q.dif - p2.dif; }).slice(0, 10);
    var cai = cmp.filter(function (o) { return o.dif < 0; }).sort(function (p2, q) { return p2.dif - q.dif; }).slice(0, 10);
    $('#subSubiu').textContent = 'vs ' + rotA; $('#subCaiu').textContent = 'vs ' + rotA;
    $('#tabSubiu').innerHTML = cab + '<tbody>' + (sub.map(lin).join('') || '<tr><td colspan="4" class="esq">Ninguém subiu em relação ao mês anterior.</td></tr>') + '</tbody>';
    $('#tabCaiu').innerHTML = cab + '<tbody>' + (cai.map(lin).join('') || '<tr><td colspan="4" class="esq">Ninguém caiu em relação ao mês anterior.</td></tr>') + '</tbody>';

    // conversão e ticket (12 meses)
    var idx = []; for (var k = Math.max(0, mi - 11); k <= mi; k++) idx.push(k);
    var mets = idx.map(metricas);
    grafico('gConv', { type: 'line', data: { labels: idx.map(function (k) { return M[k].curto + '/' + String(M[k].ano).slice(2); }), datasets: [
      { label: 'Conversão', data: mets.map(function (x) { return x.conv; }), borderColor: cor('--marinho'), yAxisID: 'y', tension: .35, borderWidth: 2.5 },
      { label: 'Ticket médio', data: mets.map(function (x) { return x.ticket; }), borderColor: cor('--laranja'), yAxisID: 'y1', tension: .35, borderWidth: 2.5 }] },
      options: { plugins: { tooltip: { callbacks: { label: function (c2) { return c2.dataset.yAxisID === 'y' ? 'Conversão: ' + pct(c2.parsed.y) : 'Ticket: ' + moeda(c2.parsed.y); } } } },
        scales: { y: { position: 'left', ticks: { callback: function (v) { return v + '%'; } }, title: { display: true, text: 'conversão' } }, y1: { position: 'right', grid: { drawOnChartArea: false }, ticks: { callback: tickMoeda } }, x: { grid: { display: false } } } } });

    // mix de tributos (6 meses)
    var idx6 = idx.slice(-6), pal = paleta();
    grafico('gMix', { type: 'bar', data: { labels: idx6.map(function (k) { return M[k].rotulo; }), datasets: D.tributos.map(function (t, i) {
      return { label: t, data: idx6.map(function (k) { var a = agg(k), s = 0; Object.keys(a.trib).forEach(function (q) { s += a.trib[q]; }); return s ? a.trib[t] / s * 100 : 0; }), backgroundColor: pal[i % pal.length], stack: 'm' }; }) },
      options: { plugins: { legend: { labels: { boxWidth: 10 } }, tooltip: { callbacks: { label: function (c2) { return c2.dataset.label + ': ' + pct(c2.parsed.y); } } } }, scales: { y: { stacked: true, max: 100, ticks: { callback: function (v) { return v + '%'; } } }, x: { stacked: true, grid: { display: false } } } } });

    // mapa de calor
    var doAno = []; M.forEach(function (mm, i2) { if (mm.ano === m.ano) doAno.push(i2); });
    var pessoas = pessoasRec(aC).map(function (o) { return o.l; });
    var mat = pessoas.map(function (l) {
      var vals = doAno.map(function (i2) { var a = agg(i2); return a.an[l] ? a.an[l].pago : a.ind[l] ? a.ind[l].pago : 0; });
      return { l: l, vals: vals, tot: vals.reduce(function (s, v) { return s + v; }, 0) };
    }).filter(function (o) { return o.tot > 0; }).sort(function (p2, q) { return q.tot - p2.tot; });
    var max = 0; mat.forEach(function (o) { o.vals.forEach(function (v) { if (v > max) max = v; }); });
    $('#tabCalor').innerHTML = '<thead><tr><th>' + (st.recorte === 'indireta' ? 'Usuário' : 'Analista') + '</th>' + doAno.map(function (i2) { return '<th>' + M[i2].rotulo + '</th>'; }).join('') + '<th>Total</th></tr></thead><tbody>' +
      mat.map(function (o) {
        return '<tr><td><b style="color:var(--azul)">' + esc(o.l) + '</b></td>' + o.vals.map(function (v) {
          if (!v) return '<td></td>';
          var t = v / max, bg = 'rgba(47,70,243,' + (0.06 + t * .8).toFixed(2) + ')';
          return '<td style="background:' + bg + ';color:' + (t > .55 ? '#fff' : 'inherit') + '">' + curto(v) + '</td>';
        }).join('') + '<td><b>' + curto(o.tot) + '</b></td></tr>';
      }).join('') + '</tbody>';
  }

  /* ================= ABA: EVOLUÇÃO DIÁRIA ================= */
  function abaDiario() {
    var mi = st.mi, a = agg(mi), m = a.m, meta = metaRec(m);
    var acc = 0, uAntes = 0, regs = [];
    a.dias.forEach(function (d) {
      if (!d.util) return;
      var rest = m.uteis - uAntes, nec = rest > 0 ? Math.max(0, meta - acc) / rest : 0;
      var v = d.futuro ? null : valRec(d);
      regs.push({ d: d, v: v, nec: nec, idx: uAntes + 1, acc: d.futuro ? null : acc + v });
      if (!d.futuro) acc += v; uAntes++;
    });
    var pass = regs.filter(function (o) { return o.v != null; });
    var melhor = pass.slice().sort(function (p, q) { return q.v - p.v; })[0];
    var acima = pass.filter(function (o) { return o.v >= o.nec; }).length;
    var esperado = meta * pass.length / m.uteis, saldo = acc - esperado;
    var rest = m.uteis - pass.length, necAgora = rest > 0 ? Math.max(0, meta - acc) / rest : 0;
    $('#kpisDia').innerHTML = [
      ['Média por dia útil', pass.length ? curto(acc / pass.length) : '—', pass.length + ' de ' + m.uteis + ' dias úteis', ''],
      ['Melhor dia', melhor ? curto(melhor.v) : '—', melhor ? rotDia(melhor.d) : '', ''],
      ['Dias acima do necessário', acima + ' de ' + pass.length, 'arrecadou ≥ o necessário na manhã do dia', ''],
      ['Saldo contra o ritmo', (saldo >= 0 ? '+' : '') + curto(saldo), (saldo >= 0 ? 'adiantado' : 'atrasado') + ' · esperado ' + curto(esperado), saldo >= 0 ? 'pos' : 'neg'],
      ['Necessário por dia útil', rest > 0 ? curto(necAgora) : '—', 'meta diária ' + curto(meta / m.uteis) + (rest > 0 ? ' · faltam ' + rest + ' dias' : ' · mês encerrado'), '']
    ].map(function (k) { return '<div class="card kpi"><div class="rot">' + k[0] + '</div><div class="val ' + k[3] + '">' + k[1] + '</div><div class="det">' + k[2] + '</div></div>'; }).join('');
    $('#subPagoDia').textContent = nomeRec() + (st.analista && st.recorte !== 'indireta' ? ' · ' + st.analista : '');
    grafico('gDia', { type: 'bar', data: { labels: regs.map(function (o) { return String(o.d.dia).padStart(2, '0'); }), datasets: [
      { label: 'Valor pago', data: regs.map(function (o) { return o.v; }), backgroundColor: cor('--marinho'), borderRadius: 3, order: 2 },
      { label: 'Necessário no dia', type: 'line', data: regs.map(function (o) { return o.nec; }), borderColor: cor('--laranja'), pointRadius: 2.5, borderWidth: 2, tension: .3, order: 1 }] },
      options: { plugins: { tooltip: { callbacks: { label: tipMoeda } } }, scales: { y: { beginAtZero: true, ticks: { callback: tickMoeda } }, x: { grid: { display: false } } } } });

    // calendário
    var primeiro = new Date(m.ano, m.mes, 1).getDay(), cel = ['Dom', 'Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb'].map(function (s) { return '<div class="dsem">' + s.toUpperCase() + '</div>'; }).join('');
    for (var i = 0; i < primeiro; i++) cel += '<div class="dia vazio"></div>';
    a.dias.forEach(function (d) {
      var o = regs.filter(function (q) { return q.d.dia === d.dia; })[0];
      var cls = !d.util ? 'fds' : (o && o.v != null ? (o.v >= o.nec ? 'acima' : 'abaixo') : '');
      cel += '<div class="dia ' + cls + '">' + d.dia + (o && o.v != null ? '<span class="v">' + curto(o.v) + '</span>' : '') + '</div>';
    });
    $('#calendario').innerHTML = cel;

    // boletos
    var emAb = regs.map(function (o) { if (o.v == null) return null; var d = o.d; return st.recorte === 'indireta' ? d.bolInd - d.qqInd : st.recorte === 'direta' ? d.ger - d.qq : d.ger - d.qq + d.bolInd - d.qqInd; });
    var quit = regs.map(function (o) { if (o.v == null) return null; var d = o.d; return st.recorte === 'indireta' ? d.qqInd : st.recorte === 'direta' ? d.qq : d.qq + d.qqInd; });
    grafico('gBoletos', { type: 'bar', data: { labels: regs.map(function (o) { return String(o.d.dia).padStart(2, '0'); }), datasets: [
      { label: 'Em aberto', data: emAb, backgroundColor: 'rgba(122,140,255,.5)', stack: 'b' }, { label: 'Já quitados', data: quit, backgroundColor: cor('--pos'), stack: 'b' }] },
      options: { scales: { y: { stacked: true, beginAtZero: true }, x: { stacked: true, grid: { display: false } } } } });

    // dia a dia
    var ma = mesAnt(mi), prev = [];
    if (ma != null) { var accP = 0; agg(ma).dias.forEach(function (d) { if (d.util && !d.futuro) prev.push(valRec(d)); }); }
    $('#subDiaDia').textContent = ma != null ? '× mês anterior compara com o mesmo dia útil de ' + M[ma].rotulo : '';
    $('#tabDiaDia').innerHTML = '<thead><tr><th>Dia</th><th>Dia útil</th><th>Valor pago</th><th>Acumulado</th><th>Necessário no dia</th><th class="esq">Situação</th><th>× mês anterior</th><th>Boletos gerados</th><th>Já quitados</th></tr></thead><tbody>' +
      pass.map(function (o, k) { var ok = o.v >= o.nec, vp = prev[k] != null ? varPct(o.v, prev[k]) : null; return '<tr><td>' + rotDia(o.d) + '</td><td>' + o.idx + 'º</td><td><b>' + moeda(o.v) + '</b></td><td>' + moeda(o.acc) + '</td><td>' + moeda(o.nec) + '</td><td class="esq"><span class="selo ' + (ok ? 'pos">acima' : 'neg">abaixo') + '</span></td><td>' + seta(vp) + '</td><td>' + n0.format(emAb[regs.indexOf(o)] + quit[regs.indexOf(o)]) + '</td><td>' + n0.format(quit[regs.indexOf(o)]) + '</td></tr>'; }).join('') + '</tbody>';

    // analistas por dia
    $('#tgValor').setAttribute('aria-pressed', st.modoAnDia === 'valor'); $('#tgBoletos').setAttribute('aria-pressed', st.modoAnDia === 'boletos');
    $('#subAnDia').textContent = nomeRec();
    var ps = pessoasRec(agg(mi)).filter(function (o) { return !st.analista || o.l === st.analista; });
    var diasP = pass.map(function (o) { return o.d; });
    var mat = ps.map(function (o) { var vals = diasP.map(function (d) { return st.modoAnDia === 'valor' ? o.dia(d) : o.bol(d); }); return { l: o.l, vals: vals, tot: vals.reduce(function (s, v) { return s + v; }, 0) }; })
      .filter(function (o) { return o.tot > 0; }).sort(function (p, q) { return q.tot - p.tot; });
    var fmt = st.modoAnDia === 'valor' ? curto : function (v) { return n0.format(v); };
    $('#tabAnDia').innerHTML = '<thead><tr><th>' + (st.recorte === 'indireta' ? 'Usuário' : 'Analista') + '</th>' + diasP.map(function (d) { return '<th>' + String(d.dia).padStart(2, '0') + '</th>'; }).join('') + '<th>Total</th></tr></thead><tbody>' +
      (mat.map(function (o) { return '<tr><td><b style="color:var(--azul)">' + esc(o.l) + '</b></td>' + o.vals.map(function (v) { return '<td>' + (v ? fmt(v) : '') + '</td>'; }).join('') + '<td><b>' + fmt(o.tot) + '</b></td></tr>'; }).join('') || '<tr><td class="esq" colspan="' + (diasP.length + 2) + '">Sem movimento no período.</td></tr>') + '</tbody>';
  }

  /* ---------- render geral ---------- */
  function render() {
    filtroAnalista();
    if (st.aba === 'mes') abaMes(); else if (st.aba === 'comparativo') abaComparativo(); else abaDiario();
    var m = M[st.mi], at = D.atualizado;
    $('#fonteDados').textContent = 'Dados de ' + m.rotulo.toLowerCase() + ' atualizados em ' + at.toLocaleDateString('pt-BR') + ', 06:06 · dados meramente ilustrativos, gerados para demonstração · dias úteis: segunda a sexta, sem feriados nacionais.';
  }

  SC.relogio($('#relogio'));
  SC.tema($('#btTema'), 'sc_cobranca_tema');
  document.addEventListener('tema', render);
  SC.ligarExportacoes();
  montarFiltros();
  trocarAba(st.aba);
})();
