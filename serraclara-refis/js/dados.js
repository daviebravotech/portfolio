/* Gerador de dados FICTÍCIOS do REFIS de Serra Clara (todas as edições).
   Contribuintes, CRCs, números e valores são inventados. Semente fixa: os mesmos
   números a cada carregamento. */
(function () {
  var r = SC.rng(7350226);
  var hoje = new Date(); hoje.setHours(12, 0, 0, 0);
  var DIA = 864e5;
  function dt(s) { var p = s.split('-'); return new Date(+p[0], +p[1] - 1, +p[2], 12); }
  function addD(d, n) { return new Date(d.getTime() + n * DIA); }
  function iso(d) { return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); }

  var FAIXAS = [
    { id: 'vista', nome: 'Pgto à vista (até 1x)', min: 1, max: 1, iss: 100, dem: 100, p: .07 },
    { id: '2a3', nome: 'Pagamento de 2 até 3 parcelas (até 3x)', min: 2, max: 3, iss: 95, dem: 90, p: .14 },
    { id: '4a12', nome: 'Pagamento de 4 até 12 parcelas (até 12x)', min: 4, max: 12, iss: 80, dem: 60, p: .42 },
    { id: '13a24', nome: 'Pagamento de 13 até 24 parcelas (até 24x)', min: 13, max: 24, iss: 60, dem: 50, p: .14 },
    { id: '25a36', nome: 'Pagamento de 25 até 36 parcelas (até 36x)', min: 25, max: 36, iss: 40, dem: 40, p: .23 }
  ];
  var TRIB = [['IPTU', .46], ['I.S.S.Q.N.', .2], ['(sem tributo)', .12], ['Taxas de Licença p/ Localização', .06], ['ISS Construção Civil', .06], ['Taxa de Ocupação do Solo', .03], ['Multa', .02], ['ISSQN Fixo', .015], ['Taxa de Iluminação', .01], ['Vigilância Sanitária', .006], ['Cemitério (Ossuário)', .004], ['Apreensão de Veículo', .003], ['Publicidade', .001], ['Taxas Diversas Internas', .001]];
  function sorteia(lista, campo) { var x = r(), s = 0; for (var i = 0; i < lista.length; i++) { s += campo ? lista[i][campo] : lista[i][1]; if (x <= s) return lista[i]; } return lista[lista.length - 1]; }

  // edição atual começa 44 dias antes de hoje (sempre "em andamento" na demonstração)
  var iniAtual = addD(hoje, -44);
  var EDICOES = [
    { id: '2021', nome: 'REFIS 2021', lei: 'Lei 38/2021', ini: dt('2021-10-15'), fim: dt('2021-12-30'), alvo: 1380, cor: '#0a8db0' },
    { id: '2023', nome: 'REFIS 2023', lei: 'LC 44/2023', ini: dt('2023-09-25'), fim: dt('2024-02-26'), alvo: 2210, cor: '#ee6425' },
    { id: '2024', nome: 'REFIS 2024', lei: 'LC 49/2024', ini: dt('2024-10-25'), fim: dt('2025-04-18'), alvo: 2640, cor: '#d64545' },
    { id: '2025', nome: 'REFIS 2025', lei: '—', ini: dt('2025-11-12'), fim: dt('2026-02-09'), alvo: 2530, cor: '#7b5cd6' },
    { id: '2026', nome: 'REFIS ' + iniAtual.getFullYear(), lei: 'LC 012/' + iniAtual.getFullYear(), ini: iniAtual, fim: addD(iniAtual, 89), alvo: 0, cor: '#2f46f3', atual: true }
  ];
  var atual = EDICOES[4];

  var acordos = [], numero = 40000, crcUsados = {};
  EDICOES.forEach(function (ed) {
    var dias = Math.round((Math.min(ed.fim, hoje) - ed.ini) / DIA) + 1;
    var total = ed.atual ? Math.round(dias * (16 + r() * 3)) : ed.alvo;
    // curva de adesão: pico no início e corrida no fim
    var pesos = [], soma = 0;
    var durTotal = Math.round((ed.fim - ed.ini) / DIA) + 1;
    for (var k = 0; k < dias; k++) {
      var f = k / durTotal, w = 1 + 1.6 * Math.exp(-k / 6) + 2.2 * Math.exp(-(1 - f) * 14) * (ed.atual ? 0 : 1);
      var d0 = addD(ed.ini, k).getDay(); if (d0 === 0) w *= .08; else if (d0 === 6) w *= .25;
      w *= .7 + r() * .6; pesos.push(w); soma += w;
    }
    for (var k2 = 0; k2 < dias; k2++) {
      var qtd = Math.round(pesos[k2] / soma * total);
      var dAdesao = addD(ed.ini, k2);
      for (var q = 0; q < qtd; q++) {
        var fx = sorteia(FAIXAS, 'p'), parc = fx.min + Math.floor(r() * (fx.max - fx.min + 1));
        var trib = sorteia(TRIB);
        var principal = Math.round(Math.exp(6.2 + r() * 3.4 + (r() < .03 ? 2 : 0)) * 100) / 100;
        var jm = principal * (.12 + r() * .22);
        var perc = (trib[0].indexOf('S.Q.N') > 0 || trib[0].indexOf('ISS') === 0) ? fx.iss : fx.dem;
        var disp = jm * perc / 100;
        var valorAcordo = principal + jm - disp;
        var vParc = valorAcordo / parc;
        var crc; do { crc = 10000 + Math.floor(r() * 420000); } while (crcUsados[crc]); crcUsados[crc] = 1;
        // situação
        var venc1 = addD(dAdesao, 7 + Math.floor(r() * 6));
        var parcVencidas = 0; for (var pv = 0; pv < parc; pv++) if (addD(venc1, pv * 30) <= hoje) parcVencidas++;
        var sit, pagas = 0, vencido = 0, atrasadas = 0;
        var x = r();
        if (parcVencidas === 0) { sit = 'emdia'; }
        else if (fx.id === 'vista') { if (x < .9) { sit = 'pago'; pagas = 1; } else { sit = 'revogado'; } }
        else {
          var pRev = ed.atual ? .06 : .24, pAtr = ed.id === '2026' ? .08 : ed.id === '2025' ? .09 : ed.id === '2024' ? .03 : 0;
          if (x < pRev) { sit = 'revogado'; pagas = r() < .7 ? 0 : Math.floor(r() * Math.max(1, parcVencidas - 2)); }
          else if (x < pRev + pAtr) { sit = 'atraso'; atrasadas = r() < .8 ? 1 : 2; pagas = Math.max(0, parcVencidas - atrasadas); vencido = atrasadas * vParc; }
          else { pagas = parcVencidas; sit = pagas >= parc ? 'quitado' : 'emdia'; if (r() < .02 && !ed.atual) { pagas = parc; sit = 'quitado'; } }
        }
        var pagamentos = [];
        for (var pg = 0; pg < pagas; pg++) pagamentos.push([iso(addD(venc1, pg * 30 - Math.floor(r() * 5))), vParc]);
        acordos.push({
          ed: ed.id, adesao: iso(dAdesao), num: ++numero, crc: crc, nome: SC.nomeCompleto(r), faixa: fx.id, modalidade: fx.nome,
          parcelas: parc, tributo: trib[0], principal: principal, jm: jm, disp: disp, valor: valorAcordo, vParc: vParc,
          sit: sit, pagas: pagas, recebido: pagas * vParc, vencido: vencido, atrasadas: atrasadas, pagamentos: pagamentos
        });
      }
    }
  });
  acordos.reverse(); // mais recentes primeiro

  window.REFIS = {
    hoje: hoje, edicoes: EDICOES, atual: atual, faixas: FAIXAS, acordos: acordos,
    renunciaPrevista: [['ISSQN', 640000], ['ITBI', 140000], ['IPTU', 860000], ['Taxas', 170000], ['Outros', 70000]],
    foraEdicoes: [
      ['Auto Regularização (plano 55)', 6, '14/08/2024 a 02/07/2026', 118430.55],
      ['REFIS 2025 ISSQN (planos 67–69)', 3, '05/05/2026 a 01/10/2026', 58210.4],
      ['(sem plano) (plano 54)', 9, '02/05/2025 a 06/02/2026', 61902.18]
    ]
  };
})();
