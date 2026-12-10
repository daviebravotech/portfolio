/* Dados FICTÍCIOS do Controle de Ponto — Hospital Municipal de Serra Clara.
   Colaboradores, matrículas, documentos, escalas e batidas são inventados.
   Semente fixa: os mesmos números a cada carregamento. */
(function () {
  var r = SC.rng(10122026);
  var hoje = new Date(); hoje.setHours(12, 0, 0, 0);
  var DIA = 864e5;
  function iso(d) { return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); }
  function pick(a) { return a[Math.floor(r() * a.length)]; }

  var UNIDADES = [
    { id: 'hosp', nome: 'Hospital Municipal de Serra Clara', curto: 'Hospital', peso: .66 },
    { id: 'upa', nome: 'UPA Serra Clara Norte', curto: 'UPA', peso: .24 },
    { id: 'cdi', nome: 'CDI - Centro de Diagnóstico Serra Clara', curto: 'CDI', peso: .10 }
  ];
  var DEPTOS = {
    hosp: ['Gerência de Enfermagem', 'Terapia Intensiva', 'Farmácia', 'Fisioterapia', 'Nutrição', 'Radiologia', 'Recepção', 'Portaria', 'RH / DP', 'Faturamento', 'Manutenção', 'Hotelaria', 'Maqueiro', 'NSP, NHE, NEPS', 'SESMT'],
    upa: ['Serviço de Enfermagem', 'Recepção', 'Portaria', 'Serviço de Coleta Laboratorial', 'Serviço de Farmácia', 'Regulação'],
    cdi: ['Radiologia', 'Recepção', 'Coordenação de Exames']
  };
  var CARGOS = {
    'Gerência de Enfermagem': ['Técnico(a) de Enfermagem', 'Técnico(a) de Enfermagem', 'Técnico(a) de Enfermagem', 'Enfermeiro(a)', 'Enfermeiro(a) Obstetra'],
    'Serviço de Enfermagem': ['Técnico(a) de Enfermagem', 'Técnico(a) de Enfermagem', 'Enfermeiro(a)'],
    'Terapia Intensiva': ['Técnico(a) de Enfermagem', 'Enfermeiro(a)', 'Fisioterapeuta'],
    'Farmácia': ['Farmacêutico(a)', 'Auxiliar de Farmácia'], 'Serviço de Farmácia': ['Farmacêutico(a)', 'Auxiliar de Farmácia'],
    'Fisioterapia': ['Fisioterapeuta'], 'Nutrição': ['Nutricionista', 'Copeira', 'Cozinheiro(a)', 'Auxiliar de Cozinha'],
    'Radiologia': ['Técnico(a) em Radiologia', 'Tecnólogo(a) em Radiologia'], 'Recepção': ['Recepcionista', 'Recepcionista Fluxista'],
    'Portaria': ['Controlador de Acesso', 'Agente de Portaria'], 'RH / DP': ['Auxiliar de Pessoal', 'Supervisor(a) de RH', 'Assistente Administrativo'],
    'Faturamento': ['Assistente Administrativo', 'Auxiliar Administrativo'], 'Manutenção': ['Auxiliar de Manutenção', 'Coordenador(a) de Manutenção'],
    'Hotelaria': ['Auxiliar de Hotelaria'], 'Maqueiro': ['Maqueiro'], 'NSP, NHE, NEPS': ['Enfermeiro(a)', 'Coordenador(a) de Educação Permanente'],
    'SESMT': ['Técnico(a) de Segurança do Trabalho'], 'Serviço de Coleta Laboratorial': ['Biomédico(a)', 'Técnico(a) de Laboratório'],
    'Regulação': ['Enfermeiro(a)', 'Assistente Administrativo'], 'Coordenação de Exames': ['Supervisor(a) de Exames', 'Biomédico(a)']
  };
  var JORNADAS = [
    { id: '12x36', nome: 'Plantão 12x36 · 07:00–19:00', horas: 12, ini: '07:00', fim: '19:00', tipo: 'Rotativa' },
    { id: '12x36n', nome: 'Plantão noturno 12x36 · 19:00–07:00', horas: 12, ini: '19:00', fim: '07:00', tipo: 'Rotativa' },
    { id: '6h', nome: 'Manhã 6h · 07:00–13:00 (6x1)', horas: 6, ini: '07:00', fim: '13:00', tipo: 'Fixa' },
    { id: '8h', nome: 'Comercial 8h · 08:00–17:00 (5x2)', horas: 8, ini: '08:00', fim: '17:00', tipo: 'Fixa', almoco: true }
  ];
  var VINCULOS = ['CLT - Celetista', 'E - Efetivo', 'SP - Serviço Prestado'];

  // período de apuração: dia 19 do mês anterior a 18 do mês atual (como no sistema)
  var ref = hoje.getDate() >= 19 ? new Date(hoje.getFullYear(), hoje.getMonth() + 1, 1) : new Date(hoje.getFullYear(), hoje.getMonth(), 1);
  var pIni = new Date(ref.getFullYear(), ref.getMonth() - 1, 19, 12), pFim = new Date(ref.getFullYear(), ref.getMonth(), 18, 12);
  var competencia = String(ref.getMonth() + 1).padStart(2, '0') + '/' + ref.getFullYear();
  var diasPeriodo = []; for (var d = new Date(pIni); d <= pFim; d = new Date(d.getTime() + DIA)) diasPeriodo.push(new Date(d));

  function hm(min) { min = Math.round(min); var s = min < 0 ? '-' : ''; min = Math.abs(min); return s + String(Math.floor(min / 60)).padStart(2, '0') + ':' + String(min % 60).padStart(2, '0'); }
  function paraMin(t) { var p = t.split(':'); return +p[0] * 60 + +p[1]; }

  var nomes = {}, colabs = [], mat = 3100;
  for (var i = 0; i < 186; i++) {
    var nome; do { nome = SC.nomeCompleto(r); } while (nomes[nome]); nomes[nome] = 1;
    var u = r() < UNIDADES[0].peso ? UNIDADES[0] : r() < .7 ? UNIDADES[1] : UNIDADES[2];
    var dep = pick(DEPTOS[u.id]), cargo = pick(CARGOS[dep] || ['Assistente Administrativo']);
    var assist = /Enferm|Radiolog|Fisiot|Maqueiro|Portaria|Controlador|Recepcion|Biom|Laborat/.test(cargo) || /Recep|Portaria|Terapia/.test(dep);
    var jor = assist ? (r() < .72 ? (r() < .7 ? JORNADAS[0] : JORNADAS[1]) : JORNADAS[2]) : (r() < .8 ? JORNADAS[3] : JORNADAS[2]);
    var cpf = String(100 + Math.floor(r() * 899)) + '.' + String(100 + Math.floor(r() * 899)) + '.' + String(100 + Math.floor(r() * 899)) + '-' + String(Math.floor(r() * 99)).padStart(2, '0');
    var perfil = r(); // assiduidade
    var c = {
      id: 'c' + i, nome: nome, matricula: String(mat += 1 + Math.floor(r() * 9)), cpf: '***.' + cpf.slice(4, 11) + '-**',
      unidade: u.id, depto: dep, cargo: cargo, jornada: jor.id, vinculo: r() < .8 ? VINCULOS[0] : pick(VINCULOS),
      tipo: r() < .94 ? 'Funcionário' : 'Terceiro', ativo: r() > .012, admissao: iso(new Date(2015 + Math.floor(r() * 11), Math.floor(r() * 12), 1 + Math.floor(r() * 27))),
      dias: [], status: 'pendente'
    };
    // dias do período
    var offset = Math.floor(r() * 2), trab = 0, prev = 0, atrasoTot = 0, extra = 0, faltas = 0, atest = 0;
    diasPeriodo.forEach(function (dd, k) {
      var w = dd.getDay(), escalado;
      if (jor.id.indexOf('12x36') === 0) escalado = (k + offset) % 2 === 0;
      else if (jor.id === '8h') escalado = w !== 0 && w !== 6;
      else escalado = w !== 0;
      var reg = { data: iso(dd), dsem: w, escalado: escalado, futuro: dd > hoje, st: escalado ? 'ok' : 'folga', batidas: [], trab: 0, atraso: 0, extra: 0, manual: false };
      if (escalado && !reg.futuro) {
        var x = r();
        var pFalta = perfil < .12 ? .16 : perfil < .4 ? .05 : .015, pAt = .025, pAtr = perfil < .3 ? .2 : .07;
        if (x < pFalta) { reg.st = 'falta'; faltas++; }
        else if (x < pFalta + pAt) { reg.st = 'atestado'; atest++; }
        else {
          var atr = r() < pAtr ? 6 + Math.floor(r() * 40) : Math.floor(r() * 5);
          var ex = r() < .12 ? 15 + Math.floor(r() * 70) : 0;
          var ini = paraMin(jor.ini) - 6 + Math.floor(r() * 6) + atr, dur = jor.horas * 60 + ex - atr + (jor.almoco ? 60 : 0);
          var fim = ini + dur;
          var b = [hm(ini % 1440)];
          if (jor.almoco) { var al = paraMin('12:00') + Math.floor(r() * 20); b.push(hm(al), hm(al + 60 + Math.floor(r() * 4))); }
          b.push(hm(fim % 1440));
          reg.batidas = b; reg.trab = jor.horas * 60 + ex - atr; reg.atraso = atr > 5 ? atr : 0; reg.extra = ex;
          reg.manual = r() < .006;
          if (reg.atraso) { reg.st = 'atraso'; atrasoTot += reg.atraso; }
          extra += ex; trab += reg.trab;
        }
        prev += jor.horas * 60;
      } else if (escalado) prev += 0;
      c.dias.push(reg);
    });
    c.trab = trab; c.prev = prev; c.atrasoTot = atrasoTot; c.extra = extra; c.faltas = faltas; c.atest = atest;
    var s = r(); c.status = s < .74 ? 'pendente' : s < .93 ? 'validado' : 'fechado';
    colabs.push(c);
  }
  colabs.sort(function (a, b) { return a.nome.localeCompare(b.nome); });

  // escalas: uma por departamento × jornada principal
  var escalas = [], se = 0;
  UNIDADES.forEach(function (u) {
    DEPTOS[u.id].forEach(function (dep) {
      var membros = colabs.filter(function (c) { return c.unidade === u.id && c.depto === dep; });
      if (!membros.length) return;
      var porJ = {}; membros.forEach(function (m) { (porJ[m.jornada] = porJ[m.jornada] || []).push(m); });
      Object.keys(porJ).forEach(function (j) {
        var jj = JORNADAS.filter(function (x) { return x.id === j; })[0];
        var x = r();
        escalas.push({ id: 'e' + (++se), nome: (dep + (Object.keys(porJ).length > 1 ? ' · ' + jj.nome.split(' ·')[0] : '')).toUpperCase(), tipo: jj.tipo, unidade: u.id, depto: dep, jornada: j, membros: porJ[j].map(function (m) { return m.id; }),
          status: x < .62 ? 'Pendente' : x < .74 ? 'Pendente Aprovação Gestor' : x < .82 ? 'Pendente Aprovação RH' : x < .97 ? 'Aprovado' : 'Em Elaboração', prazoVencido: r() < .7 });
      });
    });
  });

  // ocorrências
  var TIPOS_OC = ['Justificativa de Ausência', 'Abono', 'Hora Extra', 'Troca de Jornada/Plantão', 'Acidente de Trabalho'];
  var ocorrencias = [];
  colabs.forEach(function (c) {
    c.dias.forEach(function (d) {
      if ((d.st === 'falta' && r() < .35) || d.st === 'atestado' || (d.extra > 40 && r() < .5) || (d.st === 'atraso' && d.atraso > 30 && r() < .3)) {
        var tipo = d.st === 'atestado' || d.st === 'falta' ? 'Justificativa de Ausência' : d.extra ? 'Hora Extra' : 'Abono';
        var dist = Math.round((hoje - new Date(d.data + 'T12:00')) / DIA);
        var st = r();
        ocorrencias.push({ id: 'o' + ocorrencias.length, data: d.data, tipo: tipo, area: tipo === 'Hora Extra' ? 'Gestor' : 'RH', gravidade: dist <= 3 ? 'Alta' : dist <= 10 ? 'Média' : 'Baixa', colab: c.id,
          status: st < .64 ? 'Aprovado' : st < .78 ? 'Pendente Aprovação RH' : st < .92 ? 'Pendente Aprovação Gestor' : 'Reprovado', obs: tipo === 'Justificativa de Ausência' ? (d.st === 'atestado' ? 'Atestado médico apresentado' : 'Motivo pessoal informado ao gestor') : tipo === 'Hora Extra' ? 'Cobertura de plantão' : 'Atraso justificado (transporte)' });
      }
    });
  });
  for (var t = 0; t < 6; t++) { var cc = pick(colabs); ocorrencias.push({ id: 'o' + ocorrencias.length, data: iso(new Date(hoje.getTime() - Math.floor(r() * 25) * DIA)), tipo: 'Troca de Jornada/Plantão', area: 'Gestor', gravidade: 'Média', colab: cc.id, status: r() < .5 ? 'Aprovado' : 'Pendente Aprovação Gestor', obs: 'Troca de plantão entre colegas' }); }
  ocorrencias.sort(function (a, b) { return b.data.localeCompare(a.data); });

  // série mensal de absenteísmo (12 meses) e relógios
  var mensal = [];
  for (var m = 11; m >= 0; m--) {
    var dm = new Date(hoje.getFullYear(), hoje.getMonth() - m, 1);
    mensal.push({ rot: ['Jan', 'Fev', 'Mar', 'Abr', 'Mai', 'Jun', 'Jul', 'Ago', 'Set', 'Out', 'Nov', 'Dez'][dm.getMonth()], abs: 4 + r() * 9 + (dm.getMonth() < 2 ? 3 : 0), faltas: 2.5 + r() * 6, atest: 1 + r() * 3.5 });
  }
  var relogios = [
    { nome: 'REP Portaria Principal', unidade: 'hosp', ultima: new Date(hoje.getTime() - 2.4 * 3600e3) },
    { nome: 'REP Pronto-Socorro', unidade: 'hosp', ultima: new Date(hoje.getTime() - 31 * 3600e3) },
    { nome: 'REP Administrativo', unidade: 'hosp', ultima: new Date(hoje.getTime() - 1.1 * 3600e3) },
    { nome: 'REP UPA Recepção', unidade: 'upa', ultima: new Date(hoje.getTime() - 3.2 * 3600e3) },
    { nome: 'REP CDI', unidade: 'cdi', ultima: new Date(hoje.getTime() - 27 * 3600e3) }
  ];

  window.PONTO = {
    hoje: hoje, unidades: UNIDADES, deptos: DEPTOS, jornadas: JORNADAS, colabs: colabs, escalas: escalas, ocorrencias: ocorrencias,
    mensal: mensal, relogios: relogios, periodo: { ini: iso(pIni), fim: iso(pFim), competencia: competencia, dias: diasPeriodo.map(iso) },
    hm: hm, tiposOc: TIPOS_OC
  };
})();
