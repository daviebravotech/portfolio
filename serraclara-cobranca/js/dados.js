/* Gerador de dados FICTÍCIOS da Central de Recuperação de Débitos de Serra Clara.
   Mesmos números a cada carregamento (semente fixa). Substitua por uma API real
   que devolva a mesma estrutura de window.DADOS. */
(function () {
  var r = SC.rng(20261204);
  var hoje = new Date(); hoje.setHours(12, 0, 0, 0);

  var TRIBUTOS = [
    ['IPTU (TCA)', .52], ['ISSCC', .17], ['TFE', .08], ['ISSQN', .07], ['TFHS', .04],
    ['Multa', .03], ['ITBI', .03], ['Publicidade', .02], ['Auto de Infração', .02], ['Outros', .02]
  ];
  // feriados nacionais fixos + alguns móveis (2025-2026)
  var FERIADOS = ['01-01', '04-21', '05-01', '09-07', '10-12', '11-02', '11-15', '11-20', '12-25',
    '2025-03-03', '2025-03-04', '2025-04-18', '2025-06-19', '2026-02-16', '2026-02-17', '2026-04-03', '2026-06-04'];
  function iso(d) { return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); }
  function util(d) { var w = d.getDay(); if (w === 0 || w === 6) return false; var s = iso(d); return FERIADOS.indexOf(s.slice(5)) < 0 && FERIADOS.indexOf(s) < 0; }

  // equipe da cobrança direta (21 analistas) e usuários da indireta
  var nomesUsados = {};
  function novoLogin() { var l; do { l = SC.login(SC.nomeCompleto(r)); } while (nomesUsados[l]); nomesUsados[l] = 1; return l; }
  var ANALISTAS = [];
  for (var i = 0; i < 21; i++) {
    ANALISTAS.push({ login: novoLogin(), prod: i < 8 ? .6 + r() * .9 : .15 + r() * .5, ticket: 450 + r() * 1700, conv: .05 + r() * .22, inicio: i < 15 ? 0 : 6 + Math.floor(r() * 14), saida: i % 7 === 3 ? 18 + Math.floor(r() * 5) : 99 });
  }
  var INDIRETOS = [{ login: 'Código', prod: 2.2, internet: true }, { login: 'Internet', prod: 1.1, internet: true }];
  for (var j = 0; j < 22; j++) INDIRETOS.push({ login: novoLogin(), prod: Math.pow(r(), 2.2) * 2.4 });

  // 24 meses terminando no mês atual
  var meses = [];
  var base = new Date(hoje.getFullYear(), hoje.getMonth() - 23, 1);
  var NOMES_MES = ['Jan', 'Fev', 'Mar', 'Abr', 'Mai', 'Jun', 'Jul', 'Ago', 'Set', 'Out', 'Nov', 'Dez'];
  var sazon = [2.1, 2.2, 1.15, 1.0, .95, .9, .95, .88, .86, .9, .98, .75]; // IPTU forte no início do ano
  for (var k = 0; k < 24; k++) {
    var m0 = new Date(base.getFullYear(), base.getMonth() + k, 1);
    var ano = m0.getFullYear(), mes = m0.getMonth();
    var ult = new Date(ano, mes + 1, 0).getDate();
    var atual = (k === 23);
    var fator = sazon[mes] * (ano === hoje.getFullYear() ? 1.08 : 1) * (.9 + r() * .2);
    var dias = [], uteisMes = 0;
    for (var d = 1; d <= ult; d++) {
      var dt = new Date(ano, mes, d, 12);
      var u = util(dt); if (u) uteisMes++;
      var reg = { dia: d, data: iso(dt), dsem: dt.getDay(), util: u, futuro: atual && dt > hoje, direta: {}, indireta: {}, tributo: {} };
      if (u && !reg.futuro) {
        var impulso = r() < .08 ? 2.4 + r() * 1.5 : 1;
        var totDia = 0;
        ANALISTAS.forEach(function (a, ia) {
          var ativo = k >= a.inicio && k <= a.saida;
          if (!ativo || r() < .12) return;
          var ger = Math.round(a.prod * (4 + r() * 10) * (atual ? 1 : 1));
          var emit = 0; for (var b = 0; b < ger; b++) emit += a.ticket * (.25 + r() * r() * 9);
          var qq = 0; for (var c = 0; c < ger; c++) if (r() < a.conv) qq++;
          var vq = qq * a.ticket * (.35 + r() * 1.1);
          var pago = (vq * (1.3 + r() * 1.6) + a.prod * 900 * r()) * fator * impulso;
          if (pago < 1) return;
          reg.direta[a.login] = { ger: ger, emit: emit, qq: qq, vq: vq, pago: pago };
          totDia += pago;
        });
        INDIRETOS.forEach(function (u2) {
          if (!u2.internet && r() < .55) return;
          var bol = Math.round(u2.prod * (1 + r() * 6));
          var qq = Math.round(bol * (.1 + r() * .4));
          var pago = u2.prod * (5500 + r() * 30000) * fator * impulso * (u2.internet ? 1.4 : 1);
          if (r() < .1) pago = 0;
          reg.indireta[u2.login] = { bol: bol, qq: qq, pago: pago };
          totDia += pago;
        });
        var resto = totDia;
        TRIBUTOS.forEach(function (t, it) {
          var v = it === TRIBUTOS.length - 1 ? resto : totDia * t[1] * (.7 + r() * .6) * (mes < 3 && it === 0 ? 1.25 : 1);
          v = Math.max(0, Math.min(v, resto)); reg.tributo[t[0]] = v; resto -= v;
        });
      }
      dias.push(reg);
    }
    meses.push({
      chave: ano + '-' + String(mes + 1).padStart(2, '0'), ano: ano, mes: mes,
      rotulo: NOMES_MES[mes] + '/' + ano, curto: NOMES_MES[mes],
      atual: atual, uteis: uteisMes, dias: dias,
      meta: { direta: 700000, indireta: Math.round(5800000 * (mes < 2 ? 1.6 : 1)), total: 0 }
    });
  }
  meses.forEach(function (m) { m.meta.total = m.meta.direta + m.meta.indireta; });

  window.DADOS = {
    hoje: hoje, meses: meses, analistas: ANALISTAS.map(function (a) { return a.login; }),
    indiretos: INDIRETOS.map(function (a) { return a.login; }), tributos: TRIBUTOS.map(function (t) { return t[0]; }),
    metaAnual: 85000000, atualizado: new Date(hoje.getFullYear(), hoje.getMonth(), hoje.getDate(), 6, 6)
  };
})();
