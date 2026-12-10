/* Controle de Ponto · Gestão de RH — demonstração com dados fictícios */
(function () {
  'use strict';
  var P = window.PONTO, C = P.colabs, hoje = P.hoje;
  var $ = function (s, el) { return (el || document).querySelector(s); };
  var esc = SC.esc, n0 = SC.n0, n1 = SC.n1;
  var tela = $('#tela'), graf = [];
  var SEM = ['DOM', 'SEG', 'TER', 'QUA', 'QUI', 'SEX', 'SÁB'];
  var porId = {}; C.forEach(function (c) { porId[c.id] = c; });
  var unid = {}; P.unidades.forEach(function (u) { unid[u.id] = u; });
  var jorn = {}; P.jornadas.forEach(function (j) { jorn[j.id] = j; });
  var hojeIso = hoje.getFullYear() + '-' + String(hoje.getMonth() + 1).padStart(2, '0') + '-' + String(hoje.getDate()).padStart(2, '0');
  function br(s) { var p = s.split('-'); return p[2] + '/' + p[1] + '/' + p[0]; }
  function ini(n) { var p = n.split(' '); return (p[0][0] + (p[p.length - 1] || '')[0]).toUpperCase(); }
  function toast(m) { var d = document.createElement('div'); d.className = 'toast'; d.textContent = m; document.body.appendChild(d); setTimeout(function () { d.remove(); }, 2600); }
  function tagSt(s) { return { pendente: '<span class="tag pend">Pendente</span>', validado: '<span class="tag ok">Validado</span>', fechado: '<span class="tag fech">Fechado</span>' }[s]; }
  function corSt(s) { return { pendente: '#f2b632', validado: '#1f9d63', fechado: '#2f6fde' }[s]; }
  function limparGraf() { graf.forEach(function (g) { g.destroy(); }); graf = []; }
  function chart(el, cfg) {
    if (typeof Chart === 'undefined' || !el) return;
    var cs = getComputedStyle(document.documentElement);
    Chart.defaults.color = cs.getPropertyValue('--texto-2').trim(); Chart.defaults.borderColor = cs.getPropertyValue('--linha').trim();
    Chart.defaults.font.family = 'Geist, system-ui, sans-serif';
    cfg.options = Object.assign({ responsive: true, maintainAspectRatio: false, animation: matchMedia('(prefers-reduced-motion: reduce)').matches ? false : { duration: 350 } }, cfg.options || {});
    graf.push(new Chart(el, cfg));
  }
  function paginar(lista, pag, por, alvo, rot, cb) {
    var tot = lista.length, pags = Math.max(1, Math.ceil(tot / por));
    var nums = []; for (var i = 0; i < pags; i++) if (i < 2 || i > pags - 2 || Math.abs(i - pag) <= 1) nums.push(i);
    var h = '<span>Mostrando ' + Math.min(por, Math.max(0, tot - pag * por)) + ' de ' + n0.format(tot) + ' ' + rot + '</span><span class="bts"><button data-p="' + (pag - 1) + '"' + (pag === 0 ? ' disabled' : '') + ' aria-label="Anterior">‹</button>';
    var last = -1; nums.forEach(function (i) { if (i - last > 1) h += '<span style="align-self:center">…</span>'; h += '<button data-p="' + i + '" aria-current="' + (i === pag) + '">' + (i + 1) + '</button>'; last = i; });
    h += '<button data-p="' + (pag + 1) + '"' + (pag >= pags - 1 ? ' disabled' : '') + ' aria-label="Próxima">›</button></span>';
    alvo.innerHTML = h;
    alvo.querySelectorAll('[data-p]').forEach(function (b) { b.addEventListener('click', function () { cb(+b.dataset.p); }); });
  }
  function opts(lista, todos) { return '<option value="">' + todos + '</option>' + lista.map(function (x) { return '<option value="' + esc(x[0]) + '">' + esc(x[1]) + '</option>'; }).join(''); }
  var deptosTodos = []; Object.keys(P.deptos).forEach(function (u) { P.deptos[u].forEach(function (d) { if (deptosTodos.indexOf(d) < 0) deptosTodos.push(d); }); }); deptosTodos.sort();
  function exportar(linhas, nome) {
    var csv = '﻿' + linhas.map(function (l) { return l.map(function (c) { return '"' + String(c).replace(/"/g, '""') + '"'; }).join(';'); }).join('\r\n');
    var a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([csv], { type: 'text/csv' })); a.download = nome + '.csv'; document.body.appendChild(a); a.click(); setTimeout(function () { a.remove(); }, 400);
  }

  /* ================= VISÃO GERAL ================= */
  var fV = { u: '', d: '', de: P.periodo.ini, ate: P.periodo.fim };
  function visao() {
    tela.innerHTML = '<div class="cab"><div><h1>Controle de Ponto · Visão geral</h1><p>Apuração do período, absenteísmo, faltas, atestados e colaboradores ativos e inativos. Meta dos percentuais: abaixo de 10%.</p></div><div class="acoes"><button class="bt pri" id="btPdf">⬇ Exportar PDF</button></div></div>' +
      '<div class="card"><div class="filtros"><label>Unidade<select id="vU">' + opts(P.unidades.map(function (u) { return [u.id, u.nome]; }), 'Todas') + '</select></label><label>Setor / departamento<select id="vD">' + opts(deptosTodos.map(function (d) { return [d, d]; }), 'Todos') + '</select></label><label>Período (de)<input type="date" id="vDe"></label><label>Período (até)<input type="date" id="vAte"></label><button class="limpar" id="vLimpar">Limpar filtros</button></div></div>' +
      '<div id="vCorpo"></div>';
    $('#vU').value = fV.u; $('#vD').value = fV.d; $('#vDe').value = fV.de; $('#vAte').value = fV.ate;
    ['vU', 'vD', 'vDe', 'vAte'].forEach(function (id) { $('#' + id).addEventListener('change', function () { fV = { u: $('#vU').value, d: $('#vD').value, de: $('#vDe').value || P.periodo.ini, ate: $('#vAte').value || P.periodo.fim }; corpoVisao(); }); });
    $('#vLimpar').addEventListener('click', function () { fV = { u: '', d: '', de: P.periodo.ini, ate: P.periodo.fim }; visao(); });
    $('#btPdf').addEventListener('click', function () { window.print(); });
    corpoVisao();
  }
  function tile(t, val, cor, meta, menorMelhor, link) {
    var dentro = meta == null ? null : (menorMelhor === false ? val >= meta : val <= meta);
    var c = cor || (dentro === null ? 'var(--marinho)' : dentro ? 'var(--verde)' : 'var(--vermelho)');
    return '<div class="tile' + (link ? ' click' : '') + '" style="--c:' + c + '"' + (link ? ' data-link="' + link + '"' : '') + '><div class="t"><span>' + t + '</span>' + (dentro === null ? '' : '<span class="selo">' + (dentro ? 'DENTRO DO DESVIO' : 'FORA DO DESVIO') + '</span>') + '</div><div class="v"><b>' + (typeof val === 'number' ? (Number.isInteger(val) ? n0.format(val) : n1.format(val)) : val) + '</b>' + (meta != null ? '<small>Meta: ' + meta + '</small>' : '') + '</div></div>';
  }
  function corpoVisao() {
    limparGraf();
    var L = C.filter(function (c) { return (!fV.u || c.unidade === fV.u) && (!fV.d || c.depto === fV.d); });
    var ativos = L.filter(function (c) { return c.ativo; });
    var noP = function (d) { return d.data >= fV.de && d.data <= fV.ate && !d.futuro; };
    var cont = function (lst, f) { var esc2 = 0, fal = 0, at = 0, man = 0, bat = 0; lst.forEach(function (c) { c.dias.forEach(function (d) { if (!noP(d) || !d.escalado) return; esc2++; if (d.st === 'falta') fal++; if (d.st === 'atestado') at++; if (d.batidas.length) { bat += d.batidas.length; if (d.manual) man += 1; } }); }); return { esc: esc2, fal: fal, at: at, man: man, bat: bat }; };
    var k = cont(ativos);
    var pFal = k.esc ? k.fal / k.esc * 100 : 0, pAt = k.esc ? k.at / k.esc * 100 : 0, absMes = pFal + pAt;
    var absAno = P.mensal.reduce(function (s, m) { return s + m.abs; }, 0) / P.mensal.length;
    var fAno = P.mensal.reduce(function (s, m) { return s + m.faltas; }, 0) / P.mensal.length, aAno = P.mensal.reduce(function (s, m) { return s + m.atest; }, 0) / P.mensal.length;
    var faltasDia = function (iso) { return ativos.filter(function (c) { return c.dias.some(function (d) { return d.data === iso && d.st === 'falta'; }); }).length; };
    var ontem = new Date(hoje.getTime() - 864e5), ontemIso = ontem.getFullYear() + '-' + String(ontem.getMonth() + 1).padStart(2, '0') + '-' + String(ontem.getDate()).padStart(2, '0');
    var f15 = 0; ativos.forEach(function (c) { c.dias.forEach(function (d) { var dist = (hoje - new Date(d.data + 'T12:00')) / 864e5; if (d.st === 'falta' && dist >= 0 && dist < 15) f15++; }); });
    var horasSem = Math.max.apply(null, P.relogios.filter(function (r) { return !fV.u || r.unidade === fV.u; }).map(function (r) { return (hoje - r.ultima) / 36e5; }).concat([0]));
    var pend = L.filter(function (c) { return c.status === 'pendente'; }).length, val = L.filter(function (c) { return c.status !== 'pendente'; }).length;
    var relSem = P.relogios.filter(function (r) { return (!fV.u || r.unidade === fV.u) && (hoje - r.ultima) / 36e5 > 24; }).length, relTot = P.relogios.filter(function (r) { return !fV.u || r.unidade === fV.u; }).length;
    var escNaoAp = P.escalas.filter(function (e) { return (!fV.u || e.unidade === fV.u) && e.status !== 'Aprovado'; }).length, escTot = P.escalas.filter(function (e) { return !fV.u || e.unidade === fV.u; }).length;
    var ocs = P.ocorrencias.filter(function (o) { var c = porId[o.colab]; return (!fV.u || c.unidade === fV.u) && (!fV.d || c.depto === fV.d); });
    var grav = ocs.length ? ocs.filter(function (o) { return o.gravidade === 'Alta'; }).length / ocs.length * 100 : 0;

    var h = '<div class="grade g4 mt">' +
      tile('Faltas do dia', faltasDia(hojeIso), 'var(--vermelho)', null, null, 'apuracao') + tile('Faltas de ontem', faltasDia(ontemIso), 'var(--vermelho)', null, null, 'apuracao') +
      tile('Faltas (15 dias)', f15, 'var(--marinho)', null, null, 'ocorrencias') + tile('Horas sem receber batidas', +horasSem.toFixed(1), null, 3) + '</div>' +
      '<div class="grade g4" style="margin-top:8px"><a class="atalho" href="#apuracao">👤 Ver quem faltou hoje</a><a class="atalho" href="#apuracao">👤 Ver quem faltou ontem</a><a class="atalho" href="#ocorrencias">🗓 Ver histórico de faltas</a><a class="atalho" href="#" id="atRel">⌚ Ver batidas e relógios</a></div>' +
      '<div class="grade g4 mt">' + tile('Colaboradores', L.length, 'var(--marinho)') + tile('Pendentes', pend, 'var(--laranja)') + tile('Validados', val, 'var(--verde)') + tile('% validados', L.length ? +(val / L.length * 100).toFixed(2) : 0, 'var(--teal)', 100, false) + '</div>' +
      '<div class="grade g4 mt">' + tile('Absenteísmo (ano)', +absAno.toFixed(2), null, 10) + tile('Absenteísmo (mês)', +absMes.toFixed(2), null, 10) + tile('% faltas (ano)', +fAno.toFixed(2), null, 10) + tile('% atestado (ano)', +aAno.toFixed(2), 'var(--azulc)', 10) +
      tile('% faltas no mês', +pFal.toFixed(2), null, 10) + tile('% atestados no mês', +pAt.toFixed(2), 'var(--azulc)', 10) + tile('Ativos', ativos.length, 'var(--verde)') + tile('Inativos', L.length - ativos.length, 'var(--cinza)') + '</div>' +
      '<div class="grade g4 mt">' + tile('% batidas manuais', k.bat ? +(k.man / (k.bat / 2) * 100).toFixed(2) : 0, null, 10) + tile('% relógios sem sincronizar 24h', relTot ? +(relSem / relTot * 100).toFixed(2) : 0, null, 10) +
      tile('% escalas não aprovadas', escTot ? +(escNaoAp / escTot * 100).toFixed(2) : 0, null, 10) + tile('% gravidade alta', +grav.toFixed(2), null, 10) + '</div>' +
      '<div class="grade g2 mt"><div class="card"><h3>% absenteísmo mensal × meta</h3><div class="grafico"><canvas id="gAbs"></canvas></div></div><div class="card"><h3>Status da apuração</h3><div class="grafico"><canvas id="gSt"></canvas></div></div>' +
      '<div class="card"><h3>% faltas por departamento · período</h3><div class="grafico"><canvas id="gDep"></canvas></div></div><div class="card"><h3>Ativos e inativos por unidade</h3><div class="grafico"><canvas id="gUn"></canvas></div></div></div>';
    // por unidade
    P.unidades.filter(function (u) { return !fV.u || u.id === fV.u; }).forEach(function (u) {
      var lu = ativos.filter(function (c) { return c.unidade === u.id; }), ku = cont(lu);
      var esc3 = lu.filter(function (c) { return c.dias.some(function (d) { return d.escalado && noP(d); }); }).length;
      h += '<div class="grade g4 mt">' + tile(u.curto + ' · absenteísmo (mês)', ku.esc ? +((ku.fal + ku.at) / ku.esc * 100).toFixed(2) : 0, null, 10) + tile(u.curto + ' · % faltas (mês)', ku.esc ? +(ku.fal / ku.esc * 100).toFixed(2) : 0, null, 10) +
        tile(u.curto + ' · escalados', esc3, 'var(--teal)') + tile(u.curto + ' · ativos', lu.length, 'var(--verde)') + '</div>';
    });
    $('#vCorpo').innerHTML = h;
    $('#vCorpo').querySelectorAll('[data-link]').forEach(function (t) { t.addEventListener('click', function () { location.hash = t.dataset.link; }); });
    $('#atRel').addEventListener('click', function (e) { e.preventDefault(); toast(P.relogios.map(function (r) { return r.nome + ': ' + Math.round((hoje - r.ultima) / 36e5) + 'h'; }).join(' · ')); });
    var cs = getComputedStyle(document.documentElement), cor = function (v) { return cs.getPropertyValue(v).trim(); };
    chart($('#gAbs'), { type: 'bar', data: { labels: P.mensal.map(function (m) { return m.rot; }), datasets: [{ label: 'Absenteísmo %', data: P.mensal.map(function (m) { return +m.abs.toFixed(2); }), backgroundColor: P.mensal.map(function (m) { return m.abs > 10 ? cor('--vermelho') : cor('--verde'); }), borderRadius: 4 }, { type: 'line', label: 'Meta', data: P.mensal.map(function () { return 10; }), borderColor: cor('--marinho'), borderDash: [6, 4], pointRadius: 0 }] }, options: { scales: { y: { beginAtZero: true, ticks: { callback: function (v) { return v + '%'; } } }, x: { grid: { display: false } } } } });
    chart($('#gSt'), { type: 'doughnut', data: { labels: ['Pendentes', 'Validados', 'Fechados'], datasets: [{ data: ['pendente', 'validado', 'fechado'].map(function (s) { return L.filter(function (c) { return c.status === s; }).length; }), backgroundColor: [cor('--azulc'), cor('--verde'), cor('--marinho')], borderWidth: 0 }] }, options: { cutout: '62%', plugins: { legend: { position: 'bottom' } } } });
    var dep = {}; ativos.forEach(function (c) { var o = dep[c.depto] || (dep[c.depto] = { e: 0, f: 0 }); c.dias.forEach(function (d) { if (!noP(d) || !d.escalado) return; o.e++; if (d.st === 'falta') o.f++; }); });
    var dl = Object.keys(dep).map(function (d) { return [d, dep[d].e ? dep[d].f / dep[d].e * 100 : 0]; }).sort(function (a, b) { return b[1] - a[1]; }).slice(0, 8);
    chart($('#gDep'), { type: 'bar', data: { labels: dl.map(function (x) { return x[0]; }), datasets: [{ data: dl.map(function (x) { return +x[1].toFixed(2); }), backgroundColor: dl.map(function (x) { return x[1] > 10 ? cor('--vermelho') : cor('--azulc'); }), borderRadius: 4, barThickness: 14 }] }, options: { indexAxis: 'y', plugins: { legend: { display: false } }, scales: { x: { ticks: { callback: function (v) { return v + '%'; } } }, y: { grid: { display: false } } } } });
    chart($('#gUn'), { type: 'bar', data: { labels: P.unidades.map(function (u) { return u.curto; }), datasets: [{ label: 'Ativos', data: P.unidades.map(function (u) { return L.filter(function (c) { return c.unidade === u.id && c.ativo; }).length; }), backgroundColor: cor('--azulc'), borderRadius: 4 }, { label: 'Inativos', data: P.unidades.map(function (u) { return L.filter(function (c) { return c.unidade === u.id && !c.ativo; }).length; }), backgroundColor: cor('--vermelho'), borderRadius: 4 }] }, options: { scales: { x: { grid: { display: false } } } } });
  }

  /* ================= COLABORADORES ================= */
  var fC = { q: '', sit: '', u: '', cargo: '', pag: 0 };
  function colaboradores() {
    var cargos = []; C.forEach(function (c) { if (cargos.indexOf(c.cargo) < 0) cargos.push(c.cargo); }); cargos.sort();
    var ativos = C.filter(function (c) { return c.ativo; }).length, terc = C.filter(function (c) { return c.tipo === 'Terceiro'; }).length;
    tela.innerHTML = '<div class="cab"><div><h1>Colaboradores</h1><p>Gerencie funcionários, terceiros e credenciais de acesso.</p></div><div class="acoes"><button class="bt" data-demo>⬆ Importar</button><button class="bt" id="cExp">⬇ Exportar</button><button class="bt pri" data-demo>+ Novo</button></div></div>' +
      '<div class="grade g5">' + [['👥', 'Total', C.length], ['✓', 'Ativos', ativos], ['✕', 'Inativos', C.length - ativos], ['🪪', 'Funcionários', C.length - terc], ['⌁', 'Terceiros', terc]].map(function (s) { return '<div class="card stat"><span class="ic">' + s[0] + '</span><div><div class="rot">' + s[1] + '</div><div class="val">' + n0.format(s[2]) + '</div></div></div>'; }).join('') + '</div>' +
      '<div class="card mt"><div class="filtros"><label>Nome<input id="cQ" placeholder="Nome, CPF, matrícula…"></label><label>Situação<select id="cSit"><option value="">Todas as situações</option><option value="1">Ativo</option><option value="0">Inativo</option></select></label><label>Unidade<select id="cU">' + opts(P.unidades.map(function (u) { return [u.id, u.nome]; }), 'Todas as unidades') + '</select></label><label>Cargo<select id="cC">' + opts(cargos.map(function (x) { return [x, x]; }), 'Todos os cargos') + '</select></label><button class="limpar" id="cLimpar">Limpar filtros</button></div></div>' +
      '<div class="card mt" style="padding:0"><div class="tab-wrap"><table class="tab" id="cTab"></table></div><div class="pag" id="cPag" style="padding:0 16px 14px"></div></div>';
    $('#cQ').value = fC.q; $('#cSit').value = fC.sit; $('#cU').value = fC.u; $('#cC').value = fC.cargo;
    ['cQ', 'cSit', 'cU', 'cC'].forEach(function (id) { $('#' + id).addEventListener('input', function () { fC = { q: $('#cQ').value, sit: $('#cSit').value, u: $('#cU').value, cargo: $('#cC').value, pag: 0 }; tabColab(); }); });
    $('#cLimpar').addEventListener('click', function () { fC = { q: '', sit: '', u: '', cargo: '', pag: 0 }; colaboradores(); });
    $('#cExp').addEventListener('click', function () { exportar([['Nome', 'Matrícula', 'CPF', 'Unidade', 'Departamento', 'Cargo', 'Situação']].concat(filtraC().map(function (c) { return [c.nome, c.matricula, c.cpf, unid[c.unidade].nome, c.depto, c.cargo, c.ativo ? 'Ativo' : 'Inativo']; })), 'colaboradores'); });
    tabColab();
  }
  function norm(s) { return String(s).toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, ''); }
  function filtraC() { var q = norm(fC.q.trim()); return C.filter(function (c) { return (!q || norm(c.nome).indexOf(q) >= 0 || c.matricula.indexOf(q) >= 0 || c.cpf.indexOf(q) >= 0) && (fC.sit === '' || String(+c.ativo) === fC.sit) && (!fC.u || c.unidade === fC.u) && (!fC.cargo || c.cargo === fC.cargo); }); }
  function tabColab() {
    var L = filtraC(), fat = L.slice(fC.pag * 10, fC.pag * 10 + 10);
    $('#cTab').innerHTML = '<thead><tr><th>Colaborador</th><th>Unidade e departamento</th><th>Cargo</th><th>Situação</th><th style="text-align:right">Ações</th></tr></thead><tbody>' +
      (fat.map(function (c) { return '<tr><td><div class="pessoa"><span class="av c">' + ini(c.nome) + '</span><div><b>' + esc(c.nome) + '</b><small>' + esc(c.cpf) + ' · Mat. ' + c.matricula + '</small></div></div></td><td>' + esc(unid[c.unidade].curto) + '<small style="display:block;color:var(--texto-3)">' + esc(c.depto) + '</small></td><td>' + esc(c.cargo) + '</td><td>' + (c.ativo ? '<span class="tag ok">Ativo</span>' : '<span class="tag ruim">Inativo</span>') + '</td><td style="text-align:right;white-space:nowrap"><a class="bt ic" href="#espelho-' + c.id + '" title="Ver espelho de ponto">🧾</a><a class="bt ic" href="#apuracao-' + c.id + '" title="Ver apuração">✔</a></td></tr>'; }).join('') || '<tr><td colspan="5" class="vazio">Nenhum colaborador com esses filtros.</td></tr>') + '</tbody>';
    paginar(L, fC.pag, 10, $('#cPag'), 'colaboradores', function (p) { fC.pag = p; tabColab(); });
  }

  /* ================= ESCALAS ================= */
  var fE = { q: '', st: '', tipo: '', u: '', pag: 0 };
  function escalas() {
    var E = P.escalas;
    tela.innerHTML = '<div class="cab"><div><h1>Gestão de Escalas</h1><p>Administre as escalas operacionais de todas as unidades.</p></div><div class="acoes"><button class="bt" data-demo>⚙ Parâmetro data de envio</button><button class="bt" data-demo>◷ Jornada</button><button class="bt pri" data-demo>+ Nova escala</button></div></div>' +
      '<div class="grade g4">' + [['☰', 'Total', E.length], ['✓', 'Aprovadas', E.filter(function (e) { return e.status === 'Aprovado'; }).length], ['◷', 'Pendentes', E.filter(function (e) { return /Pendente/.test(e.status); }).length], ['✎', 'Em elaboração', E.filter(function (e) { return e.status === 'Em Elaboração'; }).length]].map(function (s) { return '<div class="card stat"><span class="ic">' + s[0] + '</span><div><div class="rot">' + s[1] + '</div><div class="val">' + s[2] + '</div></div></div>'; }).join('') + '</div>' +
      '<div class="card mt"><div class="filtros"><label>Nome<input id="eQ" placeholder="Pesquisar por nome da escala…"></label><label>Status<select id="eSt">' + opts(['Pendente', 'Em Elaboração', 'Pendente Aprovação Gestor', 'Pendente Aprovação RH', 'Aprovado'].map(function (x) { return [x, x]; }), 'Todos os status') + '</select></label><label>Tipo<select id="eT"><option value="">Todos os tipos</option><option>Fixa</option><option>Rotativa</option></select></label><label>Unidade<select id="eU">' + opts(P.unidades.map(function (u) { return [u.id, u.nome]; }), 'Todas as unidades') + '</select></label><label>Competência<input value="' + P.periodo.competencia + '" readonly></label><button class="limpar" id="eLimpar">Limpar filtros</button></div></div>' +
      '<div class="card mt" style="padding:0"><div class="tab-wrap"><table class="tab" id="eTab"></table></div><div class="pag" id="ePag" style="padding:0 16px 14px"></div></div>';
    $('#eQ').value = fE.q; $('#eSt').value = fE.st; $('#eT').value = fE.tipo; $('#eU').value = fE.u;
    ['eQ', 'eSt', 'eT', 'eU'].forEach(function (id) { $('#' + id).addEventListener('input', function () { fE = { q: $('#eQ').value, st: $('#eSt').value, tipo: $('#eT').value, u: $('#eU').value, pag: 0 }; tabEsc(); }); });
    $('#eLimpar').addEventListener('click', function () { fE = { q: '', st: '', tipo: '', u: '', pag: 0 }; escalas(); });
    tabEsc();
  }
  function tabEsc() {
    var q = norm(fE.q);
    var L = P.escalas.filter(function (e) { return (!q || norm(e.nome).indexOf(q) >= 0) && (!fE.st || e.status === fE.st) && (!fE.tipo || e.tipo === fE.tipo) && (!fE.u || e.unidade === fE.u); });
    var fat = L.slice(fE.pag * 10, fE.pag * 10 + 10);
    var tg = function (s) { return s === 'Aprovado' ? '<span class="tag ok">Aprovado</span>' : s === 'Em Elaboração' ? '<span class="tag neutra">Em elaboração</span>' : '<span class="tag pend">' + esc(s) + '</span>'; };
    $('#eTab').innerHTML = '<thead><tr><th>Escala</th><th>Tipo</th><th>Unidade / departamento</th><th>Competência</th><th>Membros</th><th>Status</th><th style="text-align:right">Ações</th></tr></thead><tbody>' +
      (fat.map(function (e) { var venc = e.prazoVencido && e.status !== 'Aprovado'; return '<tr class="' + (venc ? 'linha-alerta' : '') + '"><td><a href="#escala-' + e.id + '" style="font-weight:700;text-decoration:none">' + esc(e.nome) + '</a></td><td>' + e.tipo + '</td><td><b>' + esc(unid[e.unidade].curto) + '</b><small style="display:block;color:var(--texto-3)">' + esc(e.depto) + '</small></td><td>🗓 ' + P.periodo.competencia + (venc ? '<span class="prazo">⚠ PRAZO DE ENVIO VENCIDO</span>' : '') + '</td><td class="num">' + e.membros.length + '</td><td>' + tg(e.status) + '</td><td style="text-align:right"><a class="bt ic" href="#escala-' + e.id + '" title="Visualizar">👁</a></td></tr>'; }).join('') || '<tr><td colspan="7" class="vazio">Nenhuma escala com esses filtros.</td></tr>') + '</tbody>';
    paginar(L, fE.pag, 10, $('#ePag'), 'escalas', function (p) { fE.pag = p; tabEsc(); });
  }
  function escalaDet(id) {
    var e = P.escalas.filter(function (x) { return x.id === id; })[0]; if (!e) { location.hash = 'escalas'; return; }
    var j = jorn[e.jornada], cod = { '12x36': ['D', 'SD/A'], '12x36n': ['N', 'SN/A'], '6h': ['M', 'M/E'], '8h': ['C', 'COM'] }[e.jornada];
    var dias = P.periodo.dias;
    var cab = dias.map(function (d) { var dt = new Date(d + 'T12:00'); return '<th class="' + (dt.getDay() === 0 ? 'dom' : '') + '">' + SEM[dt.getDay()] + '<br>' + dt.getDate() + '</th>'; }).join('');
    var linhas = e.membros.map(function (mid, i) { var c = porId[mid]; return '<tr><td>' + (i + 1) + '</td><td style="text-align:left;white-space:nowrap"><b style="color:var(--azul-2)">' + esc(c.nome) + '</b></td><td>' + esc(c.vinculo.split(' ')[0]) + '</td><td>' + Math.round(c.prev / 60) + '</td>' + c.dias.map(function (d) { return '<td>' + (d.escalado ? '<span class="turno ' + cod[0] + '">' + cod[1] + '</span>' : '<span class="turno FO">FO</span>') + '</td>'; }).join('') + '</tr>'; }).join('');
    tela.innerHTML = '<div class="cab"><div><p style="margin:0;font-size:11px;letter-spacing:.08em">ESCALAS › VISUALIZAR</p><h1>' + esc(e.nome) + '</h1></div><div class="acoes"><a class="bt" href="#escalas">← Voltar</a><button class="bt" id="eImp">⎙ Imprimir</button></div></div>' +
      '<div class="card"><div class="filtros">' + [['Nome da escala', e.nome], ['Unidade', unid[e.unidade].nome], ['Departamento', e.depto], ['Tipo', e.tipo], ['Competência', P.periodo.competencia], ['Status', e.status], ['Jornada', j.nome]].map(function (f) { return '<label>' + f[0] + '<input value="' + esc(f[1]) + '" readonly></label>'; }).join('') + '</div></div>' +
      '<div class="card mt"><h3 style="text-align:center;color:var(--azul-2)">Escala de ' + P.periodo.competencia + ' · período ' + br(P.periodo.ini) + ' a ' + br(P.periodo.fim) + '</h3><div class="tab-wrap"><table class="tab escala-grid"><thead><tr><th>Nº</th><th style="text-align:left">Funcionário</th><th>NV</th><th>CH</th>' + cab + '</tr></thead><tbody>' + linhas + '</tbody></table></div>' +
      '<div class="legenda"><b>Legenda de turnos:</b><span><span class="turno ' + cod[0] + '">' + cod[1] + '</span> ' + esc(j.nome) + '</span><span><span class="turno FO">FO</span> Folga</span><span><b>NV</b> natureza do vínculo</span><span><b>CH</b> carga horária no período</span></div></div>';
    $('#eImp').addEventListener('click', function () { window.print(); });
  }

  /* ================= APURAÇÃO ================= */
  var fA = { q: '', st: '', sel: null, pag: 0 };
  function apuracao(selId) {
    if (selId) fA.sel = selId;
    if (!fA.sel) fA.sel = C[0].id;
    tela.innerHTML = '<div class="cab"><div><h1>Apuração de Ponto</h1><p>Visão geral — todos os colaboradores</p></div><div class="acoes"><b style="color:var(--azul-2);align-self:center">' + P.periodo.competencia + '</b><span class="periodo">◷ Período aberto: ' + br(P.periodo.ini) + ' a ' + br(P.periodo.fim) + '</span></div></div>' +
      '<div class="grade g4" id="aStats"></div>' +
      '<div class="card mt"><h3>Colaboradores</h3><div style="display:flex;gap:8px;flex-wrap:wrap;margin-bottom:10px"><button class="bt sm sec" data-demo>⚡ Gerar apuração</button><button class="bt sm" id="aFecharTodos">🔒 Fechar período</button><button class="bt sm" data-demo>↺ Reabrir período</button><button class="bt sm" id="aRel">⬇ Gerar relatório</button><input id="aQ" placeholder="Nome, matrícula ou cargo…" style="flex:1;min-width:180px;border:1px solid var(--linha);border-radius:9px;padding:6px 10px;background:var(--card)"><select id="aSt" style="border:1px solid var(--linha);border-radius:9px;padding:6px 10px;background:var(--card)"><option value="">Todos os status</option><option value="pendente">Pendente</option><option value="validado">Validado</option><option value="fechado">Fechado</option><option value="falta">Com falta no período</option><option value="extra">Com hora extra</option></select></div><div class="colab-grid" id="aGrid"></div><div class="pag" id="aPag"></div></div>' +
      '<div class="card mt" id="aDet"></div>';
    $('#aQ').value = fA.q; $('#aSt').value = fA.st;
    ['aQ', 'aSt'].forEach(function (id) { $('#' + id).addEventListener('input', function () { fA.q = $('#aQ').value; fA.st = $('#aSt').value; fA.pag = 0; gridA(); }); });
    $('#aFecharTodos').addEventListener('click', function () { var n = 0; C.forEach(function (c) { if (c.status === 'validado') { c.status = 'fechado'; n++; } }); toast(n + ' apuração(ões) validada(s) fechada(s).'); apuracao(); });
    $('#aRel').addEventListener('click', function () { exportar([['Nome', 'Matrícula', 'Cargo', 'Horas previstas', 'Horas trabalhadas', 'Extras', 'Atrasos', 'Faltas', 'Atestados', 'Status']].concat(C.map(function (c) { return [c.nome, c.matricula, c.cargo, P.hm(c.prev), P.hm(c.trab), P.hm(c.extra), P.hm(c.atrasoTot), c.faltas, c.atest, c.status]; })), 'apuracao-' + P.periodo.competencia.replace('/', '-')); });
    statsA(); gridA(); detA();
  }
  function statsA() {
    $('#aStats').innerHTML = [['Total', C.length, ''], ['Pendente', C.filter(function (c) { return c.status === 'pendente'; }).length, 'var(--amarelo)'], ['Validado', C.filter(function (c) { return c.status === 'validado'; }).length, 'var(--verde)'], ['Fechado', C.filter(function (c) { return c.status === 'fechado'; }).length, 'var(--azulc)']].map(function (s) { return '<div class="card stat" style="' + (s[2] ? 'box-shadow:inset 0 3px 0 ' + s[2] + ',var(--sombra)' : '') + '"><div><div class="rot">' + s[0] + '</div><div class="val">' + s[1] + '</div></div></div>'; }).join('');
  }
  function gridA() {
    var q = norm(fA.q);
    var L = C.filter(function (c) { return (!q || norm(c.nome + ' ' + c.matricula + ' ' + c.cargo).indexOf(q) >= 0) && (!fA.st || (fA.st === 'falta' ? c.faltas > 0 : fA.st === 'extra' ? c.extra > 0 : c.status === fA.st)); });
    var fat = L.slice(fA.pag * 40, fA.pag * 40 + 40);
    $('#aGrid').innerHTML = fat.map(function (c) { return '<button type="button" class="colab-it" data-id="' + c.id + '" aria-pressed="' + (c.id === fA.sel) + '"><span class="av c">' + ini(c.nome) + '<i style="background:' + corSt(c.status) + '"></i></span><span><b>' + esc(c.nome) + '</b><small>' + esc(c.cargo) + '</small></span></button>'; }).join('') || '<p class="vazio">Ninguém com esses filtros.</p>';
    $('#aGrid').querySelectorAll('.colab-it').forEach(function (b) { b.addEventListener('click', function () { fA.sel = b.dataset.id; $('#aGrid').querySelectorAll('.colab-it').forEach(function (x) { x.setAttribute('aria-pressed', x === b); }); detA(); }); });
    paginar(L, fA.pag, 40, $('#aPag'), 'colaboradores', function (p) { fA.pag = p; gridA(); });
  }
  function detA() {
    var c = porId[fA.sel];
    var pend = c.dias.filter(function (d) { return d.st === 'falta' || d.st === 'atraso'; }).length;
    var pri = new Date(P.periodo.ini + 'T12:00').getDay();
    var cal = SEM.map(function (s) { return '<div class="ds">' + s + '</div>'; }).join('');
    for (var i = 0; i < pri; i++) cal += '<div class="fora"></div>';
    c.dias.forEach(function (d) {
      var dt = new Date(d.data + 'T12:00'), cls = d.futuro ? 'fora' : (d.st === 'falta' || d.st === 'atraso' || d.st === 'atestado' ? d.st : '');
      var pill = d.futuro ? (d.escalado ? '<span class="pill folga">escalado</span>' : '') : d.st === 'folga' ? '<span class="pill folga">FOLGA</span>' : d.st === 'ok' ? '<span class="pill ok">OK</span>' : d.st === 'falta' ? '<span class="pill falta">FALTA</span>' : d.st === 'atestado' ? '<span class="pill atestado">ATESTADO</span>' : '<span class="pill atraso">ATRASO ' + d.atraso + 'min</span>';
      cal += '<div class="' + cls + (d.data === hojeIso ? ' hoje' : '') + '"><span class="n">' + dt.getDate() + '</span><br>' + pill + (d.batidas.length ? '<span class="bat">' + d.batidas.join(' · ') + '</span>' : '') + (d.extra ? '<span class="bat" style="color:var(--verde)">+' + P.hm(d.extra) + ' extra</span>' : '') + '</div>';
    });
    $('#aDet').innerHTML = '<div style="display:flex;gap:14px;align-items:center;flex-wrap:wrap"><span class="av" style="width:46px;height:46px;border-radius:50%">' + ini(c.nome) + '</span><div><b style="font-size:16px;color:var(--azul-2)">' + esc(c.nome) + '</b> ' + tagSt(c.status) + '<div style="font-size:12px;color:var(--texto-2)">' + esc(c.cargo) + ' · #' + c.matricula + ' · ' + esc(unid[c.unidade].curto + ' / ' + c.depto) + '</div><span class="tag roxa" style="margin-top:4px">' + esc(c.vinculo) + '</span></div>' +
      '<div style="text-align:center;margin:0 auto"><div style="font-size:10.5px;font-weight:700;letter-spacing:.08em;color:var(--texto-2)">HORAS TRABALHADAS</div><div style="font-size:22px;font-weight:800">' + P.hm(c.trab) + ' <span style="font-size:13px;color:var(--texto-3)">/ ' + P.hm(c.prev) + '</span></div></div>' +
      '<div style="display:flex;gap:8px;flex-wrap:wrap"><span class="periodo">◷ ' + esc(jorn[c.jornada].nome) + '</span><button class="bt sm" id="aJust">⚑ Justificar pendências <span class="tag pend">' + pend + '</span></button><button class="bt sm sec" id="aVal"' + (c.status !== 'pendente' ? ' disabled' : '') + '>✓ Validar</button><button class="bt sm pri" id="aFech"' + (c.status === 'fechado' ? ' disabled' : '') + '>🔒 Fechar período</button><a class="bt sm" href="#espelho-' + c.id + '">🧾 Espelho</a></div></div>' +
      '<div class="leg"><span><i style="background:var(--verde)"></i>OK</span><span><i style="background:var(--amarelo)"></i>Atraso</span><span><i style="background:var(--vermelho)"></i>Falta</span><span><i style="background:var(--azulc)"></i>Atestado</span><span><i style="background:var(--texto-3)"></i>Folga</span><span>Extras: <b>' + P.hm(c.extra) + '</b> · Atrasos: <b>' + P.hm(c.atrasoTot) + '</b> · Faltas: <b>' + c.faltas + '</b> · Atestados: <b>' + c.atest + '</b></span></div>' +
      '<div class="cal">' + cal + '</div>';
    $('#aVal').addEventListener('click', function () { c.status = 'validado'; toast('Apuração de ' + c.nome + ' validada.'); statsA(); gridA(); detA(); });
    $('#aFech').addEventListener('click', function () { c.status = 'fechado'; toast('Período de ' + c.nome + ' fechado.'); statsA(); gridA(); detA(); });
    $('#aJust').addEventListener('click', function () { var d = c.dias.filter(function (x) { return x.st === 'falta' || x.st === 'atraso'; })[0]; novaOc(c.id, d ? d.data : hojeIso, d && d.st === 'falta' ? 'Justificativa de Ausência' : 'Abono'); });
  }

  /* ================= ESPELHO ================= */
  var fP = { q: '', st: '1', tipo: '', ap: '', pag: 0 };
  function espelho() {
    tela.innerHTML = '<div class="cab"><div><h1>Espelho de Ponto</h1><p>Selecione um colaborador para visualizar o histórico de marcações.</p></div><div class="acoes"><span class="periodo">◷ Período aberto: ' + br(P.periodo.ini) + ' a ' + br(P.periodo.fim) + '</span></div></div>' +
      '<div class="grade g2" id="pStats"></div>' +
      '<div class="card mt"><div class="filtros"><label>Nome<input id="pQ" placeholder="Nome, CPF, matrícula…"></label><label>Status<select id="pSt"><option value="">Todos os status</option><option value="1">Ativo</option><option value="0">Inativo</option></select></label><label>Tipo<select id="pT"><option value="">Todos os tipos</option><option>Funcionário</option><option>Terceiro</option></select></label><label>Status apuração no período<select id="pAp"><option value="">Todos</option><option value="pendente">Pendente</option><option value="validado">Validado</option><option value="fechado">Fechado</option></select></label><button class="limpar" id="pLimpar">Limpar filtros</button></div></div>' +
      '<div class="card mt" style="padding:0"><div class="tab-wrap"><table class="tab" id="pTab"></table></div><div class="pag" id="pPag" style="padding:0 16px 14px"></div></div>';
    $('#pQ').value = fP.q; $('#pSt').value = fP.st; $('#pT').value = fP.tipo; $('#pAp').value = fP.ap;
    ['pQ', 'pSt', 'pT', 'pAp'].forEach(function (id) { $('#' + id).addEventListener('input', function () { fP = { q: $('#pQ').value, st: $('#pSt').value, tipo: $('#pT').value, ap: $('#pAp').value, pag: 0 }; tabEsp(); }); });
    $('#pLimpar').addEventListener('click', function () { fP = { q: '', st: '', tipo: '', ap: '', pag: 0 }; espelho(); });
    tabEsp();
  }
  function tabEsp() {
    var q = norm(fP.q);
    var L = C.filter(function (c) { return (!q || norm(c.nome).indexOf(q) >= 0 || c.matricula.indexOf(q) >= 0) && (fP.st === '' || String(+c.ativo) === fP.st) && (!fP.tipo || c.tipo === fP.tipo) && (!fP.ap || c.status === fP.ap); });
    $('#pStats').innerHTML = '<div class="card stat"><span class="ic">👥</span><div><div class="rot">Total filtrados</div><div class="val">' + L.length + '</div></div></div><div class="card stat"><span class="ic" style="color:var(--verde)">✓</span><div><div class="rot">Ativos</div><div class="val">' + L.filter(function (c) { return c.ativo; }).length + '</div></div></div>';
    var fat = L.slice(fP.pag * 10, fP.pag * 10 + 10);
    $('#pTab').innerHTML = '<thead><tr><th>Colaborador</th><th>Tipo</th><th>Status</th><th>Apuração no período</th><th style="text-align:right">Ação</th></tr></thead><tbody>' +
      (fat.map(function (c) { return '<tr><td><div class="pessoa"><span class="av c">' + ini(c.nome) + '</span><div><b>' + esc(c.nome) + '</b><small>' + esc(c.cpf) + ' • Mat: ' + c.matricula + '</small></div></div></td><td>' + c.tipo + '</td><td>' + (c.ativo ? '<span class="tag ok">Ativo</span>' : '<span class="tag ruim">Inativo</span>') + '</td><td>' + tagSt(c.status) + '</td><td style="text-align:right"><a class="bt sm sec" href="#espelho-' + c.id + '">Ver espelho</a></td></tr>'; }).join('') || '<tr><td colspan="5" class="vazio">Nenhum colaborador com esses filtros.</td></tr>') + '</tbody>';
    paginar(L, fP.pag, 10, $('#pPag'), 'colaboradores', function (p) { fP.pag = p; tabEsp(); });
  }
  function espelhoDet(id) {
    var c = porId[id]; if (!c) { location.hash = 'espelho'; return; }
    var j = jorn[c.jornada];
    var linhas = c.dias.map(function (d) {
      var b = d.batidas, e1 = b[0] || '', s1 = j.almoco ? b[1] || '' : b[1] || '', e2 = j.almoco ? b[2] || '' : '', s2 = j.almoco ? b[3] || '' : '';
      var sit = d.futuro ? '—' : { ok: '<span class="tag ok">Normal</span>', folga: '<span class="tag neutra">Folga</span>', falta: '<span class="tag ruim">Falta</span>', atestado: '<span class="tag fech">Atestado</span>', atraso: '<span class="tag pend">Atraso</span>' }[d.st];
      return '<tr><td>' + br(d.data).slice(0, 5) + '</td><td>' + SEM[d.dsem] + '</td><td>' + (d.escalado ? esc(j.ini + '–' + j.fim) : 'Folga') + '</td><td class="num">' + e1 + (d.manual ? ' ✎' : '') + '</td><td class="num">' + s1 + '</td><td class="num">' + e2 + '</td><td class="num">' + s2 + '</td><td class="num"><b>' + (d.trab ? P.hm(d.trab) : '') + '</b></td><td class="num" style="color:var(--verde)">' + (d.extra ? P.hm(d.extra) : '') + '</td><td class="num" style="color:var(--vermelho)">' + (d.atraso ? P.hm(d.atraso) : '') + '</td><td>' + sit + '</td></tr>';
    }).join('');
    tela.innerHTML = '<div class="cab"><div><a class="bt sm" href="#espelho">← Voltar para lista</a><h1 style="margin-top:12px">Espelho de Ponto</h1><p>Registros de ' + esc(c.nome) + '</p></div><div class="acoes"><button class="bt" id="eImp">⎙ Imprimir</button><button class="bt pri" id="eCsv">⬇ Exportar</button></div></div>' +
      '<div class="card" style="display:flex;gap:14px;align-items:center;flex-wrap:wrap"><span class="av c" style="width:46px;height:46px">' + ini(c.nome) + '</span><div><b style="font-size:17px;color:var(--azul-2)">' + esc(c.nome) + '</b><div style="font-size:12px;color:var(--texto-2)">Matrícula: ' + c.matricula + ' · CPF: ' + esc(c.cpf) + ' · Cargo: ' + esc(c.cargo) + ' · ' + esc(j.nome) + '</div></div><span class="periodo" style="margin-left:auto">◷ Período: ' + br(P.periodo.ini) + ' a ' + br(P.periodo.fim) + '</span></div>' +
      '<div class="grade g5 mt">' + [['Previstas', P.hm(c.prev)], ['Trabalhadas', P.hm(c.trab)], ['Extras', P.hm(c.extra)], ['Atrasos', P.hm(c.atrasoTot)], ['Faltas / atestados', c.faltas + ' / ' + c.atest]].map(function (s) { return '<div class="card stat"><div><div class="rot">' + s[0] + '</div><div class="val">' + s[1] + '</div></div></div>'; }).join('') + '</div>' +
      '<div class="card mt" style="padding:0"><div class="tab-wrap"><table class="tab" id="espTab"><thead><tr><th>Data</th><th>Dia</th><th>Jornada</th><th class="num">Entrada</th><th class="num">Saída</th><th class="num">Entrada</th><th class="num">Saída</th><th class="num">Trabalhadas</th><th class="num">Extra</th><th class="num">Atraso</th><th>Situação</th></tr></thead><tbody>' + linhas + '</tbody></table></div></div>' +
      '<p style="font-size:11.5px;color:var(--texto-3)">✎ batida incluída manualmente. Espelho gerado para demonstração, com dados fictícios.</p>';
    $('#eImp').addEventListener('click', function () { window.print(); });
    $('#eCsv').addEventListener('click', function () { var t = $('#espTab'), l = []; t.querySelectorAll('tr').forEach(function (tr) { var cols = []; tr.querySelectorAll('th,td').forEach(function (x) { cols.push(x.innerText.trim()); }); l.push(cols); }); exportar(l, 'espelho-' + c.matricula); });
  }

  /* ================= OCORRÊNCIAS ================= */
  var fO = { q: '', data: '', u: '', tipo: '', grav: '', pag: 0 };
  function ocorrencias() {
    var O = P.ocorrencias, mesIso = hojeIso.slice(0, 7);
    tela.innerHTML = '<div class="cab"><div><h1>Gestão de Ocorrências</h1><p>Monitore e registre eventos operacionais em tempo real.</p></div><div class="acoes"><button class="bt pri" id="oNova">+ Nova ocorrência</button></div></div>' +
      '<div class="grade g3">' + [['Pendentes aprovação RH', O.filter(function (o) { return o.status === 'Pendente Aprovação RH'; }).length, 'Requer ação imediata', 'var(--vermelho)'], ['Pendentes aprovação gestor', O.filter(function (o) { return o.status === 'Pendente Aprovação Gestor'; }).length, 'Em fila de espera', 'var(--amarelo)'], ['Aprovações concluídas (mês)', O.filter(function (o) { return o.status === 'Aprovado' && o.data.slice(0, 7) === mesIso; }).length, 'no mês atual', 'var(--verde)']].map(function (s) { return '<div class="card" style="box-shadow:inset 0 -3px 0 ' + s[3] + ',var(--sombra)"><div class="stat"><div><div class="rot">' + s[0] + '</div><div class="val">' + s[1] + '</div><div class="sub">' + s[2] + '</div></div></div></div>'; }).join('') + '</div>' +
      '<div class="card mt"><div class="filtros"><label>Busca por nome<input id="oQ" placeholder="Filtrar nome…"></label><label>Data<input type="date" id="oD"></label><label>Unidade<select id="oU">' + opts(P.unidades.map(function (u) { return [u.id, u.curto]; }), 'Todas') + '</select></label><label>Tipo de ocorrência<select id="oT">' + opts(P.tiposOc.map(function (t) { return [t, t]; }), 'Todos') + '</select></label><label>Gravidade<select id="oG"><option value="">Todas</option><option>Baixa</option><option>Média</option><option>Alta</option></select></label><button class="limpar" id="oLimpar">Limpar filtros</button></div>' +
      '<p style="font-size:12px;color:var(--texto-2);margin:12px 0 0">ⓘ A gravidade é calculada pela proximidade da data da ocorrência: quanto mais perto da data atual, maior a gravidade.</p></div>' +
      '<div class="card mt" style="padding:0"><div class="tab-wrap"><table class="tab" id="oTab"></table></div><div class="pag" id="oPag" style="padding:0 16px 14px"></div></div>';
    $('#oQ').value = fO.q; $('#oD').value = fO.data; $('#oU').value = fO.u; $('#oT').value = fO.tipo; $('#oG').value = fO.grav;
    ['oQ', 'oD', 'oU', 'oT', 'oG'].forEach(function (id) { $('#' + id).addEventListener('input', function () { fO = { q: $('#oQ').value, data: $('#oD').value, u: $('#oU').value, tipo: $('#oT').value, grav: $('#oG').value, pag: 0 }; tabOc(); }); });
    $('#oLimpar').addEventListener('click', function () { fO = { q: '', data: '', u: '', tipo: '', grav: '', pag: 0 }; ocorrencias(); });
    $('#oNova').addEventListener('click', function () { novaOc(); });
    tabOc();
  }
  function tabOc() {
    var q = norm(fO.q);
    var L = P.ocorrencias.filter(function (o) { var c = porId[o.colab]; return (!q || norm(c.nome).indexOf(q) >= 0) && (!fO.data || o.data === fO.data) && (!fO.u || c.unidade === fO.u) && (!fO.tipo || o.tipo === fO.tipo) && (!fO.grav || o.gravidade === fO.grav); });
    var fat = L.slice(fO.pag * 15, fO.pag * 15 + 15);
    var gt = function (g) { return '<span class="tag ' + (g === 'Alta' ? 'ruim' : g === 'Média' ? 'fech' : 'neutra') + '">' + g + '</span>'; };
    var st = function (s) { return s === 'Aprovado' ? '<span style="color:var(--verde);font-weight:600">● Aprovado</span>' : s === 'Reprovado' ? '<span style="color:var(--vermelho);font-weight:600">● Reprovado</span>' : '<span style="color:#b58500;font-weight:600">● ' + esc(s) + '</span>'; };
    $('#oTab').innerHTML = '<thead><tr><th>Data</th><th>Tipo de ocorrência</th><th>Gravidade</th><th>Envolvido(s)</th><th>Status</th><th style="text-align:right">Ações</th></tr></thead><tbody>' +
      (fat.map(function (o) { var c = porId[o.colab]; return '<tr><td>' + br(o.data) + '</td><td><b style="color:var(--azul-2)">' + esc(o.tipo) + '</b> <span class="tag roxa">' + o.area + '</span><small style="display:block;color:var(--texto-3)">' + esc(o.obs) + '</small></td><td>' + gt(o.gravidade) + '</td><td>' + esc(c.nome) + '<small style="display:block;color:var(--texto-3)">' + esc(unid[c.unidade].curto + ' · ' + c.depto) + '</small></td><td>' + st(o.status) + '</td><td style="text-align:right;white-space:nowrap">' + (/Pendente/.test(o.status) ? '<button class="bt ic" data-ap="' + o.id + '" title="Aprovar">✔</button><button class="bt ic" data-rp="' + o.id + '" title="Reprovar">✕</button>' : '') + '<a class="bt ic" href="#espelho-' + c.id + '" title="Ver espelho">🧾</a></td></tr>'; }).join('') || '<tr><td colspan="6" class="vazio">Nenhuma ocorrência com esses filtros.</td></tr>') + '</tbody>';
    $('#oTab').querySelectorAll('[data-ap],[data-rp]').forEach(function (b) { b.addEventListener('click', function () { var o = P.ocorrencias.filter(function (x) { return x.id === (b.dataset.ap || b.dataset.rp); })[0]; o.status = b.dataset.ap ? 'Aprovado' : 'Reprovado'; toast('Ocorrência ' + o.status.toLowerCase() + '.'); ocorrencias(); }); });
    paginar(L, fO.pag, 15, $('#oPag'), 'ocorrências', function (p) { fO.pag = p; tabOc(); });
  }
  function novaOc(colab, data, tipo) {
    var d = $('#dlgOc'), f = $('#fOc');
    f.colab.innerHTML = C.map(function (c) { return '<option value="' + c.id + '">' + esc(c.nome) + ' · ' + c.matricula + '</option>'; }).join('');
    f.tipo.innerHTML = P.tiposOc.map(function (t) { return '<option>' + t + '</option>'; }).join('');
    f.reset(); if (colab) f.colab.value = colab; f.data.value = data || hojeIso; if (tipo) f.tipo.value = tipo;
    if (typeof d.showModal !== 'function') { toast('Seu navegador não abre a janela de cadastro.'); return; }
    d.showModal();
    d.onclose = function () {
      if (d.returnValue !== 'ok') return;
      var dist = Math.round((hoje - new Date(f.data.value + 'T12:00')) / 864e5);
      P.ocorrencias.unshift({ id: 'o' + Date.now(), data: f.data.value, tipo: f.tipo.value, area: f.tipo.value === 'Hora Extra' || /Troca/.test(f.tipo.value) ? 'Gestor' : 'RH', gravidade: dist <= 3 ? 'Alta' : dist <= 10 ? 'Média' : 'Baixa', colab: f.colab.value, status: f.tipo.value === 'Hora Extra' || /Troca/.test(f.tipo.value) ? 'Pendente Aprovação Gestor' : 'Pendente Aprovação RH', obs: f.obs.value || 'Registrada na demonstração' });
      toast('Ocorrência registrada (somente nesta sessão).');
      if (location.hash !== '#ocorrencias') location.hash = 'ocorrencias'; else ocorrencias();
    };
  }

  /* ================= ROTEADOR ================= */
  function rota() {
    limparGraf();
    var h = (location.hash || '#visao').slice(1), m;
    var base = h.split('-')[0];
    document.querySelectorAll('.menu a.item[data-r]').forEach(function (a) { a.setAttribute('aria-current', a.dataset.r === base || (base === 'escala' && a.dataset.r === 'escalas') ? 'page' : 'false'); });
    document.body.classList.remove('menu-aberto');
    if ((m = h.match(/^escala-(.+)$/))) escalaDet(m[1]);
    else if ((m = h.match(/^espelho-(.+)$/))) espelhoDet(m[1]);
    else if ((m = h.match(/^apuracao-(.+)$/))) apuracao(m[1]);
    else ({ visao: visao, colaboradores: colaboradores, escalas: escalas, apuracao: function () { apuracao(); }, espelho: espelho, ocorrencias: ocorrencias }[h] || visao)();
    tela.querySelectorAll('[data-demo]').forEach(function (b) { b.addEventListener('click', function () { toast('Função disponível no sistema completo. Nesta demonstração, só leitura.'); }); });
    window.scrollTo(0, 0);
  }
  window.addEventListener('hashchange', rota);
  $('#btMenu').addEventListener('click', function () { document.body.classList.toggle('menu-aberto'); });
  SC.tema($('#btTema'), 'sc_ponto_tema');
  document.addEventListener('tema', rota);
  rota();
})();
