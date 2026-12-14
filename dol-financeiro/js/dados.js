/* Base FICTÍCIA do Grupo DOL — dados meramente ilustrativos.
   Gera, com semente fixa, vendas (receita bruta, deduções, CMV e orçamento) por mês, empresa,
   unidade de negócio, produto e cliente; despesas por centro de custo com orçamento; depreciação,
   resultado financeiro e investimentos. Inclui de propósito algumas anomalias para o painel detectar. */
(function () {
  var r = SC.rng(2026121);
  function gauss() { return (r() + r() + r() + r() - 2) / 2; }

  var EMPRESAS = [
    { id: 'IND', nome: 'DOL Indústria' },
    { id: 'DIS', nome: 'DOL Distribuição' },
    { id: 'SER', nome: 'DOL Serviços' }
  ];
  var UNIDADES = ['Varejo', 'Atacado', 'Food Service', 'E-commerce'];
  var PRODUTOS = [
    { id: 'P01', nome: 'Café Especial 500g', emp: 'IND', cmv: .47, preco: 1.0 },
    { id: 'P02', nome: 'Café Tradicional 1kg', emp: 'IND', cmv: .61, preco: 1.4 },
    { id: 'P03', nome: 'Cápsulas Intenso (10 un.)', emp: 'IND', cmv: .39, preco: .9 },
    { id: 'P04', nome: 'Achocolatado 800g', emp: 'IND', cmv: .58, preco: .8 },
    { id: 'P05', nome: 'Biscoito Integral 200g', emp: 'IND', cmv: .60, preco: .55 },
    { id: 'P06', nome: 'Granola Premium 1kg', emp: 'DIS', cmv: .46, preco: .7 },
    { id: 'P07', nome: 'Chá Gelado 1,5L', emp: 'DIS', cmv: .55, preco: .6 },
    { id: 'P08', nome: 'Barra Proteica (12 un.)', emp: 'DIS', cmv: .50, preco: .65 },
    { id: 'P09', nome: 'Merchandising em PDV', emp: 'SER', cmv: .36, preco: .5 },
    { id: 'P10', nome: 'Logística Dedicada', emp: 'SER', cmv: .71, preco: .9 }
  ];
  var CLIENTES = [
    { id: 'C01', nome: 'Rede Mercado Bom Preço', un: 'Varejo', peso: 3.2 },
    { id: 'C02', nome: 'Atacado Horizonte', un: 'Atacado', peso: 2.4 },
    { id: 'C03', nome: 'Supermercados Estrela Nova', un: 'Varejo', peso: 1.7 },
    { id: 'C04', nome: 'Distribuidora Litoral Sul', un: 'Atacado', peso: 1.5 },
    { id: 'C05', nome: 'Cafeterias Grão Fino', un: 'Food Service', peso: 1.1 },
    { id: 'C06', nome: 'Hotéis Rede Aurora', un: 'Food Service', peso: .9 },
    { id: 'C07', nome: 'Panificadora Trigo de Ouro', un: 'Food Service', peso: .7 },
    { id: 'C08', nome: 'Empório Serra Azul', un: 'Varejo', peso: .6 },
    { id: 'C09', nome: 'Marketplace Vitrine Já', un: 'E-commerce', peso: 1.3 },
    { id: 'C10', nome: 'Loja Online DOL', un: 'E-commerce', peso: .8 },
    { id: 'C11', nome: 'Drogarias Bem Viver', un: 'Varejo', peso: .6 },
    { id: 'C12', nome: 'Conveniência Rota 24h', un: 'Varejo', peso: .5 },
    { id: 'C13', nome: 'Restaurantes Sabor & Cia', un: 'Food Service', peso: .6 },
    { id: 'C14', nome: 'Atacarejo Central', un: 'Atacado', peso: 1.2 },
    { id: 'C15', nome: 'Cooperativa Vale Verde', un: 'Atacado', peso: .7 }
  ];
  var CCS = [
    { id: 'CC01', nome: 'Comercial', tipo: 'Comercial', base: 1.0 },
    { id: 'CC02', nome: 'Marketing', tipo: 'Comercial', base: .75 },
    { id: 'CC03', nome: 'Logística', tipo: 'Comercial', base: .95 },
    { id: 'CC04', nome: 'Administrativo', tipo: 'Administrativa', base: .6 },
    { id: 'CC05', nome: 'Financeiro', tipo: 'Administrativa', base: .35 },
    { id: 'CC06', nome: 'Tecnologia (TI)', tipo: 'Administrativa', base: .4 },
    { id: 'CC07', nome: 'Recursos Humanos', tipo: 'Administrativa', base: .25 },
    { id: 'CC08', nome: 'Produção e Qualidade', tipo: 'Administrativa', base: .5 }
  ];
  var CONTAS_DESP = [['Pessoal', .55], ['Serviços de terceiros', .25], ['Ocupação e utilidades', .2]];
  var EMP_PESO = { IND: 1.0, DIS: .62, SER: .28 };

  // meses: jan/2024 até o mês anterior ao atual (último mês fechado)
  var hoje = new Date();
  var fimAno = hoje.getMonth() === 0 ? hoje.getFullYear() - 1 : hoje.getFullYear(), fimMes = hoje.getMonth() === 0 ? 12 : hoje.getMonth();
  var MESES = [];
  for (var a = 2024; a <= fimAno; a++) for (var m = 1; m <= 12; m++) { if (a === fimAno && m > fimMes) break; MESES.push({ ano: a, mes: m, k: a + '-' + String(m).padStart(2, '0') }); }
  var SAZ = [.86, .84, .97, .95, 1.0, .98, 1.02, 1.0, .99, 1.04, 1.1, 1.25];

  // mix cliente × produto (quais produtos cada cliente compra)
  var mix = {};
  CLIENTES.forEach(function (c) {
    var lista = PRODUTOS.filter(function (p) {
      if (p.emp === 'SER') return c.un === 'Varejo' || c.un === 'Atacado' ? r() < .7 : r() < .25;
      if (c.un === 'E-commerce') return ['P01', 'P03', 'P06', 'P08'].indexOf(p.id) >= 0 || r() < .3;
      if (c.un === 'Food Service') return ['P01', 'P02', 'P03', 'P05', 'P07'].indexOf(p.id) >= 0 && r() < .9;
      return r() < .75;
    });
    mix[c.id] = lista.map(function (p) { return { p: p, w: .4 + r() * 1.4 }; });
  });

  var vendas = [], despesas = [], extras = [];
  var ESCALA = 38000; // R$ base por cliente-produto-mês
  MESES.forEach(function (mm, iM) {
    var ano = mm.ano, s = SAZ[mm.mes - 1];
    var cresc = ano === 2024 ? 1 : ano === 2025 ? 1.09 : 1.13;
    var planoCresc = ano === 2024 ? 1 : ano === 2025 ? 1.08 : 1.18; // orçamento mais otimista em 2026
    CLIENTES.forEach(function (c) {
      var fc = c.peso;
      if (c.un === 'Atacado' && ano === fimAno) fc *= .9;             // atacado perde força no último ano
      if (c.un === 'E-commerce') fc *= ano === 2024 ? .8 : ano === 2025 ? 1.05 : 1.35; // e-commerce acelera
      mix[c.id].forEach(function (o) {
        var p = o.p;
        var base = ESCALA * fc * o.w * p.preco * EMP_PESO[p.emp] * s;
        var rb = base * cresc * (1 + gauss() * .12);
        var orc = base * planoCresc;
        var cmvPct = p.cmv + gauss() * .02;
        if (p.id === 'P05' && ano === fimAno) cmvPct = .66 + (mm.mes / 12) * .1; // margem do biscoito derrete no último ano
        if (p.id === 'P10' && ano >= 2025) cmvPct += .05;                       // logística dedicada encarece
        var devol = rb * (.008 + r() * .012);
        var anomalia = '';
        if (c.id === 'C06' && p.id === 'P01' && ano === fimAno && mm.mes === Math.max(1, fimMes - 3)) { devol = rb * 1.35; anomalia = 'Devolução maior que a venda (receita líquida negativa)'; }
        var ded = rb * .1725 + devol;
        vendas.push({ m: iM, emp: p.emp, un: c.un, prod: p.id, cli: c.id, rb: rb, ded: ded, cmv: rb * cmvPct, orc_rl: orc * (1 - .185), orc_cmv: orc * (1 - .185) * p.cmv, anomalia: anomalia });
      });
    });
    EMPRESAS.forEach(function (e) {
      var pe = EMP_PESO[e.id], escalaDesp = 52000 * pe * (ano === 2024 ? 1 : ano === 2025 ? 1.06 : 1.11);
      CCS.forEach(function (cc) {
        if (e.id === 'SER' && cc.id === 'CC08') return;
        CONTAS_DESP.forEach(function (ct) {
          var orc = escalaDesp * cc.base * ct[1] * (ano === fimAno ? 1.04 : 1);
          var v = orc * (1 + gauss() * .07);
          var anomalia = '';
          if (cc.id === 'CC03' && ano === fimAno) v *= 1.16;                 // logística estoura orçamento
          if (cc.id === 'CC02' && ano === fimAno) v *= .9;                   // marketing abaixo do orçado
          if (cc.id === 'CC06' && e.id === 'IND' && ano === fimAno && mm.mes === 3 && ct[0] === 'Serviços de terceiros') { v *= 3.4; anomalia = 'Gasto fora do padrão (pico isolado)'; }
          despesas.push({ m: iM, emp: e.id, cc: cc.id, tipo: cc.tipo, conta: ct[0], v: v, orc: orc, anomalia: anomalia });
        });
      });
      // lançamento duplicado proposital
      if (e.id === 'DIS' && ano === fimAno && mm.mes === Math.max(1, fimMes - 4)) {
        var dup = despesas.filter(function (d) { return d.m === iM && d.emp === 'DIS' && d.cc === 'CC04' && d.conta === 'Serviços de terceiros'; })[0];
        despesas.push({ m: iM, emp: 'DIS', cc: 'CC04', tipo: dup.tipo, conta: dup.conta, v: dup.v, orc: 0, anomalia: 'Possível lançamento duplicado' });
        dup.anomalia = 'Possível lançamento duplicado';
      }
      extras.push({ m: iM, emp: e.id, dep: 61000 * pe, fin: -(9000 + r() * 7000) * pe, capex: (mm.mes % 6 === 0 ? 420000 * pe * (.7 + r() * .6) : 25000 * pe * r()) });
    });
  });

  window.DOL = { empresas: EMPRESAS, unidades: UNIDADES, produtos: PRODUTOS, clientes: CLIENTES, ccs: CCS, meses: MESES, vendas: vendas, despesas: despesas, extras: extras, ultimo: MESES[MESES.length - 1] };
})();
