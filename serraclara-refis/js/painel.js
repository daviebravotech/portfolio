/* Painel REFIS — Serra Clara (demonstração, dados fictícios) */
(function () {
  'use strict';
  var R = window.REFIS, A = R.acordos, ED = R.edicoes, at = R.atual, hoje = R.hoje;
  var $ = function (s) { return document.querySelector(s); };
  var esc = SC.esc, moeda = SC.moeda, curto = SC.curto, pct = SC.pct, n0 = SC.n0;
  var DIA = 864e5;
  var MESES = ['Janeiro', 'Fevereiro', 'Março', 'Abril', 'Maio', 'Junho', 'Julho', 'Agosto', 'Setembro', 'Outubro', 'Novembro', 'Dezembro'];
  var MC = ['jan', 'fev', 'mar', 'abr', 'mai', 'jun', 'jul', 'ago', 'set', 'out', 'nov', 'dez'];
  function br(d) { if (typeof d === 'string') { var p = d.split('-'); return p[2] + '/' + p[1] + '/' + p[0]; } return d.toLocaleDateString('pt-BR'); }
  function dataDe(s) { var p = s.split('-'); return new Date(+p[0], +p[1] - 1, +p[2], 12); }
  var SIT = { pago: ['Pago à vista', '#1d8f4e', 'pos'], atraso: ['Em atraso', '#c93c3c', 'neg'], revogado: ['Revogado', '#7b1f45', 'revog'], emdia: ['Em dia', '#0a8db0', 'azul'], quitado: ['Quitado', '#2f46f3', 'azul'] };
  var graf = null;

  var doAtual = A.filter(function (a) { return a.ed === at.id; });
  var porEd = {}; ED.forEach(function (e) { porEd[e.id] = A.filter(function (a) { return a.ed === e.id; }); });
  function soma(l, k) { return l.reduce(function (s, a) { return s + (typeof k === 'function' ? k(a) : a[k]); }, 0); }
  var diasProg = Math.round((hoje - at.ini) / DIA) + 1, diasRest = Math.max(0, Math.round((at.fim - hoje) / DIA));

  /* ---------- painel ---------- */
  function painel() {
    var agora = new Date();
    $('#calculado').textContent = 'Dados calculados em ' + agora.toLocaleDateString('pt-BR') + ', ' + agora.toLocaleTimeString('pt-BR') + ' · recalculado a cada 10 min';
    $('#edicao').innerHTML = '<div><div class="sup">EDIÇÃO EM ANDAMENTO</div><h2>' + esc(at.nome) + ' · ' + esc(at.lei) + '</h2><p>primeira adesão em ' + br(at.ini) + ' · texto legal: PLC nº 03/' + at.ini.getFullYear() + ' (fictício) · prazo de 90 dias da publicação</p></div>' +
      '<div class="num"><span>Dias de programa</span><b>' + diasProg + '</b></div><div class="num"><span>Dias restantes</span><b>' + diasRest + '</b><span>até ' + br(at.fim) + ' (estimado)</span></div>' +
      '<div class="prog"><i style="width:' + Math.min(100, diasProg / (diasProg + diasRest) * 100) + '%"></i></div>';
    var principal = soma(doAtual, 'principal'), jm = soma(doAtual, 'jm'), disp = soma(doAtual, 'disp');
    var quit = doAtual.filter(function (a) { return a.sit === 'pago' || a.sit === 'quitado'; }).length;
    var venc = doAtual.filter(function (a) { return a.sit === 'atraso'; }).length;
    var ritmo = doAtual.length / diasProg;
    var antes = ED.filter(function (e) { return !e.atual; }).map(function (e) { var lim = new Date(e.ini.getTime() + (diasProg - 1) * DIA); return porEd[e.id].filter(function (a) { return dataDe(a.adesao) <= lim; }).length / diasProg; });
    var mediaAntes = antes.reduce(function (s, v) { return s + v; }, 0) / antes.length, vr = (ritmo - mediaAntes) / mediaAntes * 100;
    $('#kpis').innerHTML =
      '<div class="card kpi bordas" style="--c:var(--azul)"><div class="rot">Arrecadação potencial</div><div class="val mono">' + moeda(principal + jm - disp) + '</div><div class="det">' + curto(principal) + ' de principal + ' + curto(jm - disp) + ' de juros e multa</div></div>' +
      '<div class="card kpi bordas" style="--c:var(--laranja)"><div class="rot">Dispensado (juros e multa)</div><div class="val mono">' + moeda(disp) + '</div><div class="det">equivale a ' + pct(disp / jm * 100) + ' dos juros e multas do débito</div></div>' +
      '<div class="card kpi bordas" style="--c:var(--marinho)"><div class="rot">Adesões</div><div class="val mono">' + n0.format(doAtual.length) + '</div><div class="det">' + quit + ' já quitado(s) · ' + venc + ' com parcela vencida</div></div>' +
      '<div class="card kpi verde"><div class="rot">Ritmo de adesão</div><div class="val mono">' + SC.n1.format(ritmo) + '/dia</div><div class="det">' + (vr >= 0 ? '+' : '') + pct(vr) + ' vs. ' + SC.n1.format(mediaAntes) + '/dia das edições anteriores no mesmo ponto</div></div>';
    return { principal: principal, jm: jm, disp: disp, ritmo: ritmo, mediaAntes: mediaAntes, vr: vr, quit: quit, venc: venc };
  }

  /* ---------- situação ---------- */
  function situacao(P) {
    var g = {}; Object.keys(SIT).forEach(function (k) { g[k] = doAtual.filter(function (a) { return a.sit === k; }); });
    var tot = doAtual.length;
    var card = function (k, valor, linha) { return '<button type="button" class="card sit" data-sit="' + k + '" style="--c:' + SIT[k][1] + '"><div class="cab"><span>' + SIT[k][0] + '</span><span class="qtd">' + g[k].length + ' acordos</span></div><div class="val">' + moeda(valor) + '</div><div class="det" style="font-size:11.5px;color:var(--texto-2)">' + linha + '</div></button>'; };
    var vistaPend = g.emdia.filter(function (a) { return a.faixa === 'vista'; }).length;
    var receb = soma(doAtual, 'recebido'), pagosEm = doAtual.filter(function (a) { return a.pagas > 0; }).length, parcPagas = soma(doAtual, 'pagas');
    var rv = soma(g.pago, 'recebido'), rd = soma(g.emdia, 'recebido') + soma(g.quitado, 'recebido'), ra = soma(g.atraso, 'recebido'), rr = soma(g.revogado, 'recebido');
    $('#cardsSit').innerHTML =
      card('pago', soma(g.pago, 'recebido'), 'recebido à vista, já quitado · ' + pct(g.pago.length / tot * 100) + ' dos acordos · ' + curto(soma(g.pago, 'disp')) + ' dispensados') +
      card('atraso', soma(g.atraso, 'vencido'), 'vencido e não pago · ' + soma(g.atraso, 'atrasadas') + ' parcela(s) · ' + pct(g.atraso.length / tot * 100) + ' dos acordos') +
      card('revogado', soma(g.revogado, 'valor'), 'em acordos · ' + g.revogado.filter(function (a) { return a.pagas === 0; }).length + ' sem a 1ª parcela · ' + pct(g.revogado.length / tot * 100) + ' dos acordos') +
      card('emdia', soma(g.emdia, function (a) { return a.valor - a.recebido; }), 'a receber nos acordos · ' + pct(g.emdia.length / tot * 100) + ' dos acordos' + (vistaPend ? ' · inclui ' + vistaPend + ' à vista com guia no prazo' : '')) +
      '<div class="card sit receb" style="--c:var(--azul);cursor:default"><div class="cab"><span>Recebido até agora</span><span class="qtd">' + n0.format(parcPagas) + ' parcela(s)</span></div><div class="val">' + moeda(receb) + '</div><div class="det" style="font-size:11.5px;color:var(--texto-2)">pago em ' + pagosEm + ' acordo(s) · ' + pct(receb / (P.principal + P.jm - P.disp) * 100) + ' do potencial</div>' +
      '<dl><dt>À vista quitados</dt><dd>' + moeda(rv) + '</dd><dt>Parcelados em dia</dt><dd>' + moeda(rd) + '</dd><dt>Parcelados em atraso</dt><dd>' + moeda(ra) + '</dd><dt>Revogados (pago antes)</dt><dd>' + moeda(rr) + '</dd></dl></div>';
    $('#faixaSit').innerHTML = ['pago', 'atraso', 'revogado', 'emdia', 'quitado'].map(function (k) { return '<i title="' + SIT[k][0] + '" style="flex:' + g[k].length + ';background:' + SIT[k][1] + '"></i>'; }).join('');
    $('#notaSit').textContent = tot + ' acordos na edição atual = ' + g.pago.length + ' pagos à vista + ' + g.atraso.length + ' em atraso + ' + g.revogado.length + ' revogados + ' + g.emdia.length + ' em dia + ' + g.quitado.length + ' parcelados já quitados. Revogado = 1ª parcela não paga ou 3+ parcelas vencidas; "em atraso" prevalece sobre "quitado".';
    document.querySelectorAll('[data-sit]').forEach(function (b) { b.addEventListener('click', function () {
      var f = $('#fLista'); f.sit.value = b.dataset.sit; f.ed.value = at.id; filtrar(); document.getElementById('aderiu').scrollIntoView({ behavior: 'smooth' });
    }); });

    var prevTot = R.renunciaPrevista.reduce(function (s, x) { return s + x[1]; }, 0);
    var emAberto = soma(g.atraso, 'vencido');
    $('#insights').innerHTML = [
      n0.format(tot) + ' adesões em ' + diasProg + ' dia(s) de programa — ' + SC.n1.format(P.ritmo) + ' por dia.',
      'No mesmo ponto do calendário, as edições anteriores faziam ' + SC.n1.format(P.mediaAntes) + ' acordos/dia em média. A atual está ' + (P.vr >= 0 ? 'acima' : 'abaixo') + ' em ' + pct(Math.abs(P.vr)) + '.',
      moeda(P.principal + P.jm - P.disp) + ' negociado em acordo e ' + moeda(P.disp) + ' dispensado em juros, multa e encargos.',
      'A lei estimou ' + moeda(prevTot) + ' de renúncia de receita no ano (Anexo I, art. 14 da LRF). O dispensado até aqui é ' + moeda(P.disp) + ' — ' + pct(P.disp / prevTot * 100) + ' da previsão.',
      P.quit + ' acordo(s) já quitado(s) e ' + P.venc + ' em atraso (' + moeda(emAberto) + ' em aberto). Pela lei, o atraso de 3 parcelas exclui do programa e faz perder as reduções.',
      'O prazo de ' + br(at.fim) + ' é estimado: a lei dá 90 dias da publicação. Confirmar a data do Diário Oficial com a Secretaria de Finanças.'
    ].map(function (t) { return '<li>' + esc(t) + '</li>'; }).join('');
  }

  /* ---------- lei e renúncia ---------- */
  function barras(el, itens, fmt, cores) {
    var max = Math.max.apply(null, itens.map(function (x) { return x[1]; })) || 1;
    el.innerHTML = itens.map(function (x, i) { return '<div class="item"><div class="lin"><span>' + x[0] + '</span><span>' + fmt(x[1]) + '</span></div><div class="tr"><i style="width:' + (x[1] / max * 100) + '%;background:' + (cores ? cores[i % cores.length] : 'var(--azul)') + '"></i></div></div>'; }).join('');
  }
  var PAL = ['#0a8db0', '#2f46f3', '#ee6425', '#d64545', '#7b5cd6', '#17c1e8', '#cf5a9a', '#0c527c'];
  function lei(P) {
    var prevTot = R.renunciaPrevista.reduce(function (s, x) { return s + x[1]; }, 0);
    $('#dispAgora').textContent = moeda(P.disp); $('#previsto').textContent = moeda(prevTot);
    $('#barRen').style.width = Math.min(100, P.disp / prevTot * 100) + '%';
    $('#pctRen').textContent = pct(P.disp / prevTot * 100) + ' da renúncia prevista para o ano';
    $('#tabPrev').innerHTML = '<tbody>' + R.renunciaPrevista.map(function (x) { return '<tr><td>' + x[0] + '</td><td class="mono">' + moeda(x[1]) + '</td></tr>'; }).join('') + '</tbody>';
    var t = {}; doAtual.forEach(function (a) { t[a.tributo] = (t[a.tributo] || 0) + a.disp; });
    barras($('#dispTrib'), Object.keys(t).map(function (k) { return [esc(k), t[k]]; }).sort(function (a, b) { return b[1] - a[1]; }), moeda, PAL);
    $('#descRitmo').textContent = 'Adesões de cada edição nos primeiros ' + diasProg + ' dia(s), contados da primeira adesão de cada uma.';
    barras($('#ritmo'), ED.slice().reverse().map(function (e) {
      var lim = new Date(e.ini.getTime() + (diasProg - 1) * DIA);
      return ['<span>' + esc(e.nome) + ' (desde ' + br(e.ini) + ')' + (e.atual ? ' · <b style="color:var(--azul)">atual</b>' : '') + '</span>', porEd[e.id].filter(function (a) { return dataDe(a.adesao) <= lim; }).length];
    }), function (v) { return n0.format(v) + ' acordos'; }, ED.slice().reverse().map(function (e) { return e.cor; }));
    var fx = R.faixas.map(function (f) { return [f.nome, doAtual.filter(function (a) { return a.faixa === f.id; }).length]; }).sort(function (a, b) { return b[1] - a[1]; });
    barras($('#modal'), fx, function (v) { return n0.format(v) + ' acordos'; }, PAL);
    $('#tabRegra').innerHTML = '<thead><tr><th>Faixa</th><th>ISSQN</th><th>Demais débitos</th><th>Adesões nesta faixa</th></tr></thead><tbody>' +
      R.faixas.map(function (f) { return '<tr><td><b>' + (f.id === 'vista' ? 'À vista' : f.min + ' a ' + f.max + ' parcelas') + '</b></td><td>' + f.iss + '%</td><td>' + f.dem + '%</td><td>' + n0.format(doAtual.filter(function (a) { return a.faixa === f.id; }).length) + '</td></tr>'; }).join('') + '</tbody>';
  }

  /* ---------- calendários ---------- */
  var calRef = new Date(hoje.getFullYear(), hoje.getMonth(), 1);
  function calendarios() {
    var y = calRef.getFullYear(), m = calRef.getMonth(), ult = new Date(y, m + 1, 0).getDate(), pri = new Date(y, m, 1).getDay();
    $('#calMes').textContent = MESES[m] + ' ' + y;
    var minM = new Date(at.ini.getFullYear(), at.ini.getMonth(), 1);
    $('#calAnt').disabled = calRef <= minM; $('#calProx').disabled = calRef >= new Date(hoje.getFullYear(), hoje.getMonth(), 1);
    var ac = {}, arr = {};
    doAtual.forEach(function (a) {
      var d = dataDe(a.adesao); if (d.getFullYear() === y && d.getMonth() === m) ac[d.getDate()] = (ac[d.getDate()] || 0) + 1;
      a.pagamentos.forEach(function (p) { var dp = dataDe(p[0]); if (dp <= hoje && dp.getFullYear() === y && dp.getMonth() === m) arr[dp.getDate()] = (arr[dp.getDate()] || 0) + p[1]; });
    });
    var desenha = function (mapa, base, fmt) {
      var max = Math.max.apply(null, Object.values(mapa).concat([1]));
      var h = ['DOM', 'SEG', 'TER', 'QUA', 'QUI', 'SEX', 'SÁB'].map(function (s) { return '<div class="dsem">' + s + '</div>'; }).join('');
      for (var i = 0; i < pri; i++) h += '<div class="dia vazio"></div>';
      for (var d = 1; d <= ult; d++) {
        var v = mapa[d], dd = new Date(y, m, d, 12), fut = dd > hoje, t = v ? v / max : 0;
        var st = v ? 'background:rgba(' + base + ',' + (.18 + t * .82).toFixed(2) + ');border-color:transparent' : '';
        h += '<div class="dia' + (t > .5 ? ' forte' : '') + (fut ? '' : '') + '" style="' + st + '">' + d + (v != null && !fut ? '<span class="v">' + fmt(v) + '</span>' : '') + '</div>';
      }
      return h;
    };
    $('#calAc').innerHTML = desenha(ac, '47,70,243', function (v) { return n0.format(v); });
    $('#calArr').innerHTML = desenha(arr, '29,143,78', function (v) { return curto(v).replace('R$ ', ''); });
    var totA = Object.values(ac).reduce(function (s, v) { return s + v; }, 0), melA = Object.keys(ac).sort(function (a, b) { return ac[b] - ac[a]; })[0];
    var totR = Object.values(arr).reduce(function (s, v) { return s + v; }, 0), melR = Object.keys(arr).sort(function (a, b) { return arr[b] - arr[a]; })[0];
    $('#totAc').textContent = 'Total no mês: ' + n0.format(totA) + ' acordos' + (melA ? ' · melhor dia: ' + String(melA).padStart(2, '0') + ' (' + ac[melA] + ' acordos)' : '');
    $('#totArr').textContent = 'Total no mês: ' + moeda(totR) + (melR ? ' · melhor dia: ' + String(melR).padStart(2, '0') + ' (' + moeda(arr[melR]) + ')' : '');
  }

  /* ---------- adesão mês a mês ---------- */
  function adesao() {
    if (typeof Chart === 'undefined') return;
    var cs = getComputedStyle(document.documentElement);
    Chart.defaults.color = cs.getPropertyValue('--texto-2').trim(); Chart.defaults.borderColor = cs.getPropertyValue('--linha').trim();
    Chart.defaults.font.family = 'Roboto, system-ui, sans-serif';
    var labels = [], datasets = ED.map(function (e) { return { label: e.nome, data: [], backgroundColor: e.cor, borderRadius: 3 }; });
    ED.forEach(function (e, ie) {
      var cont = {}; porEd[e.id].forEach(function (a) { var k = a.adesao.slice(0, 7); cont[k] = (cont[k] || 0) + 1; });
      Object.keys(cont).sort().forEach(function (k) {
        labels.push(MC[+k.slice(5, 7) - 1] + '/' + k.slice(2, 4));
        datasets.forEach(function (ds, j) { ds.data.push(j === ie ? cont[k] : null); });
      });
    });
    if (graf) graf.destroy();
    graf = new Chart($('#gAdesao'), { type: 'bar', data: { labels: labels, datasets: datasets }, options: { responsive: true, maintainAspectRatio: false, animation: matchMedia('(prefers-reduced-motion: reduce)').matches ? false : { duration: 350 },
      plugins: { legend: { position: 'bottom', labels: { boxWidth: 10 } } }, scales: { x: { stacked: true, grid: { display: false } }, y: { stacked: true, title: { display: true, text: 'adesões no mês' } } } } });
  }

  /* ---------- histórico ---------- */
  function historico() {
    $('#tabHist').innerHTML = '<thead><tr><th>Edição</th><th class="esq">Base legal</th><th class="esq">Adesões de / até</th><th>Adesões</th><th>Quitados</th><th>Principal</th><th>Juros + multa</th><th>Dispensado</th></tr></thead><tbody>' +
      ED.slice().reverse().map(function (e) {
        var l = porEd[e.id], ult = l.reduce(function (m, a) { return a.adesao > m ? a.adesao : m; }, '');
        return '<tr' + (e.atual ? ' class="destaque-linha"' : '') + '><td><b>' + esc(e.nome) + '</b>' + (e.atual ? ' <span class="selo azul">EM ANDAMENTO</span>' : '') + '</td><td class="esq">' + esc(e.lei) + '</td><td class="esq">' + br(e.ini) + ' a ' + br(e.atual ? hoje : ult) + '</td><td>' + n0.format(l.length) + '</td><td>' + n0.format(l.filter(function (a) { return a.sit === 'pago' || a.sit === 'quitado'; }).length) + '</td><td class="mono">' + moeda(soma(l, 'principal')) + '</td><td class="mono">' + moeda(soma(l, 'jm')) + '</td><td class="mono">' + moeda(soma(l, 'disp')) + '</td></tr>';
      }).join('') + '</tbody>';
    var totF = R.foraEdicoes.reduce(function (s, x) { return s + x[3]; }, 0), qF = R.foraEdicoes.reduce(function (s, x) { return s + x[1]; }, 0);
    $('#fora').innerHTML = '<b>' + qF + ' acordo(s) em planos de REFIS ficaram fora das edições oficiais</b> (' + moeda(totF) + ' de principal) e não entram nos números acima:<ul>' +
      R.foraEdicoes.map(function (x) { return '<li>' + esc(x[0]) + ': ' + x[1] + ' acordo(s), adesão fora do período oficial, de ' + x[2] + ' · ' + moeda(x[3]) + '</li>'; }).join('') + '</ul>';
    $('#tabInad').innerHTML = '<thead><tr><th>Edição</th><th>Acordos em atraso</th><th>% dos acordos</th><th>Parcelas vencidas</th><th>Em aberto</th></tr></thead><tbody>' +
      ED.slice().reverse().filter(function (e) { return porEd[e.id].some(function (a) { return a.sit === 'atraso'; }); }).map(function (e) {
        var l = porEd[e.id], at2 = l.filter(function (a) { return a.sit === 'atraso'; });
        return '<tr' + (e.atual ? ' class="destaque-linha"' : '') + '><td><b>' + esc(e.nome) + '</b></td><td class="mono">' + at2.length + ' de ' + n0.format(l.length) + '</td><td>' + pct(at2.length / l.length * 100) + '</td><td>' + soma(at2, 'atrasadas') + '</td><td class="mono">' + moeda(soma(at2, 'vencido')) + '</td></tr>';
      }).join('') + '</tbody>';
  }

  /* ---------- quem aderiu ---------- */
  var lista = [], pagina = 0, POR = 10, pausado = false;
  function montarFiltros() {
    var f = $('#fLista');
    f.faixa.innerHTML = '<option value="">Todas</option>' + R.faixas.map(function (x) { return '<option value="' + x.id + '">' + (x.id === 'vista' ? 'À vista' : x.min + ' a ' + x.max + ' parcelas') + '</option>'; }).join('');
    f.ed.innerHTML = ED.slice().reverse().map(function (e) { return '<option value="' + e.id + '">' + (e.atual ? 'Edição em andamento' : esc(e.nome) + ' (' + n0.format(porEd[e.id].length) + ')') + '</option>'; }).join('') + '<option value="">Todas as edições</option>';
    f.ed.value = at.id;
    f.addEventListener('submit', function (e) { e.preventDefault(); filtrar(); });
    $('#btLimpar').addEventListener('click', function () { f.reset(); f.ed.value = at.id; filtrar(); });
  }
  function filtrar() {
    var f = $('#fLista'), num = f.num.value.trim(), crc = f.crc.value.trim(), nome = f.nome.value.trim().toUpperCase().normalize('NFD').replace(/[̀-ͯ]/g, '');
    lista = A.filter(function (a) {
      return (!f.ed.value || a.ed === f.ed.value) && (!f.sit.value || a.sit === f.sit.value) && (!f.faixa.value || a.faixa === f.faixa.value) &&
        (!num || String(a.num).indexOf(num) === 0) && (!crc || String(a.crc).indexOf(crc) === 0) &&
        (!nome || a.nome.normalize('NFD').replace(/[̀-ͯ]/g, '').indexOf(nome) >= 0);
    });
    pagina = 0; desenharLista();
  }
  function desenharLista() {
    var tot = lista.length, pags = Math.max(1, Math.ceil(tot / POR)), ini = pagina * POR, fat = lista.slice(ini, ini + POR);
    $('#tabLista').innerHTML = '<thead><tr><th>Adesão</th><th>Nº parcelamento</th><th>CRC</th><th class="esq">Contribuinte</th><th class="esq">Modalidade</th><th>Principal</th><th>Dispensado</th><th class="esq">Situação</th><th>Vencido</th></tr></thead><tbody>' +
      (fat.map(function (a) { var s = SIT[a.sit]; return '<tr><td>' + br(a.adesao) + '</td><td class="mono">' + a.num + '</td><td class="mono">' + a.crc + '</td><td class="esq">' + esc(a.nome) + '</td><td class="esq">' + esc(a.modalidade) + '</td><td class="mono">' + moeda(a.principal) + '</td><td class="mono">' + moeda(a.disp) + '</td><td class="esq"><span class="selo ' + s[2] + '">● ' + s[0] + '</span></td><td class="mono">' + (a.vencido ? moeda(a.vencido) : '—') + '</td></tr>'; }).join('') ||
        '<tr><td colspan="9" class="esq">Nenhuma adesão com esses filtros.</td></tr>') + '</tbody>';
    var p = '<span>Mostrando ' + (tot ? ini + 1 : 0) + '–' + Math.min(tot, ini + POR) + ' de ' + n0.format(tot) + ' adesão(ões)</span><button class="bt" data-p="' + (pagina - 1) + '"' + (pagina === 0 ? ' disabled' : '') + '>Anterior</button>';
    var nums = []; for (var i = 0; i < pags; i++) if (i < 2 || i > pags - 3 || Math.abs(i - pagina) <= 1) nums.push(i);
    var lastN = -1; nums.forEach(function (i) { if (i - lastN > 1) p += '<span>…</span>'; p += '<button class="bt" data-p="' + i + '" aria-pressed="' + (i === pagina) + '">' + (i + 1) + '</button>'; lastN = i; });
    p += '<button class="bt" data-p="' + (pagina + 1) + '"' + (pagina >= pags - 1 ? ' disabled' : '') + '>Próxima</button>';
    $('#pag').innerHTML = p;
    $('#pag').querySelectorAll('[data-p]').forEach(function (b) { b.addEventListener('click', function () { pagina = +b.dataset.p; desenharLista(); }); });
    $('#totLista').textContent = n0.format(tot) + ' adesão(ões) · ' + moeda(soma(lista, 'principal')) + ' de principal, ' + moeda(soma(lista, 'disp')) + ' dispensado, ' + moeda(soma(lista, 'vencido')) + ' vencido. Totais das linhas filtradas. O Excel e o PDF levam a página exibida.';
  }
  function vivo() {
    var t = function () { if (!pausado) $('#vivoHora').textContent = 'atualizado às ' + new Date().toLocaleTimeString('pt-BR'); };
    t(); setInterval(t, 30000);
    $('#btPausar').addEventListener('click', function () {
      pausado = !pausado; $('#vivo').classList.toggle('pausado', pausado);
      $('#vivo').lastChild.textContent = pausado ? 'PAUSADO' : 'AO VIVO'; this.textContent = pausado ? '▶ Retomar' : '⏸ Pausar'; t();
    });
  }

  /* ---------- navegação ---------- */
  function navegacao() {
    var abas = [].slice.call(document.querySelectorAll('.aba'));
    var secs = abas.map(function (a) { return document.getElementById(a.getAttribute('href').slice(1)); });
    var marcar = function () {
      var y = window.scrollY + 140, atual2 = 0;
      secs.forEach(function (s, i) { if (s && s.offsetTop <= y) atual2 = i; });
      abas.forEach(function (a, i) { a.setAttribute('aria-selected', i === atual2 ? 'true' : 'false'); });
    };
    window.addEventListener('scroll', marcar, { passive: true }); marcar();
  }

  function tudo() { var P = painel(); situacao(P); lei(P); calendarios(); adesao(); historico(); }
  SC.relogio($('#relogio'));
  SC.tema($('#btTema'), 'sc_refis_tema');
  document.addEventListener('tema', adesao);
  SC.ligarExportacoes();
  $('#calAnt').addEventListener('click', function () { calRef = new Date(calRef.getFullYear(), calRef.getMonth() - 1, 1); calendarios(); });
  $('#calProx').addEventListener('click', function () { calRef = new Date(calRef.getFullYear(), calRef.getMonth() + 1, 1); calendarios(); });
  $('#btAtualizar').addEventListener('click', function () { tudo(); SC.avisar('Painel recalculado.'); });
  montarFiltros(); tudo(); filtrar(); vivo(); navegacao();
})();
