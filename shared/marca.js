/* Marca fictícia da Prefeitura de Serra Clara + aviso de dados ilustrativos.
   Usado pelos painéis de Cobrança, REFIS e Hospitalar. */
(function () {
  var LOGO =
    '<svg viewBox="0 0 236 64" role="img" aria-label="Prefeitura Municipal de Serra Clara" xmlns="http://www.w3.org/2000/svg">' +
    '<defs><linearGradient id="scSol" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ffd36b"/><stop offset="1" stop-color="#ff9f1c"/></linearGradient>' +
    '<linearGradient id="scMonte" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#7fe3b0"/><stop offset="1" stop-color="#1f9d63"/></linearGradient></defs>' +
    '<circle cx="30" cy="24" r="10" fill="url(#scSol)"/>' +
    '<path d="M4 52 L22 28 L31 38 L42 22 L60 52 Z" fill="url(#scMonte)"/>' +
    '<path d="M36 30 L42 22 L48 31 L44 29 L41 32 Z" fill="#fff" opacity=".9"/>' +
    '<path d="M4 52 Q32 44 60 52" stroke="#9fd2ff" stroke-width="3" fill="none"/>' +
    '<text x="70" y="22" fill="#cfe0ff" font-family="Roboto,Arial,sans-serif" font-size="9.5" font-weight="700" letter-spacing="1.2">PREFEITURA MUNICIPAL DE</text>' +
    '<text x="69" y="45" fill="#ffffff" font-family="Roboto,Arial,sans-serif" font-size="22" font-weight="900" letter-spacing=".2">SERRA CLARA</text>' +
    '<text x="70" y="58" fill="#ffd36b" font-family="Roboto,Arial,sans-serif" font-size="8" font-weight="700" letter-spacing="2">CIDADE DE TODOS</text>' +
    '</svg>';

  function montar() {
    document.querySelectorAll('[data-logo-sc]').forEach(function (el) { el.innerHTML = LOGO; });
    if (!document.getElementById('aviso-ilustrativo')) {
      var d = document.createElement('div');
      d.id = 'aviso-ilustrativo';
      d.setAttribute('role', 'note');
      d.textContent = 'Dados meramente ilustrativos — nomes, documentos e valores são fictícios.';
      document.body.appendChild(d);
    }
  }
  var css = document.createElement('style');
  css.textContent = '#aviso-ilustrativo{position:fixed;left:50%;bottom:12px;transform:translateX(-50%);z-index:9999;background:#7a4b00;color:#fff;font:600 12.5px/1.3 Roboto,system-ui,sans-serif;padding:7px 14px;border-radius:999px;box-shadow:0 4px 14px rgba(0,0,0,.25);max-width:calc(100% - 24px);text-align:center;pointer-events:none}@media print{#aviso-ilustrativo{position:static;transform:none;margin:8px auto;display:block;width:max-content}}';
  document.head.appendChild(css);
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', montar); else montar();
  window.SC_LOGO = LOGO;
})();

/* Utilidades comuns: formatação, PRNG, exportação */
window.SC = (function () {
  var brl = new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' });
  var n0 = new Intl.NumberFormat('pt-BR', { maximumFractionDigits: 0 });
  var n1 = new Intl.NumberFormat('pt-BR', { minimumFractionDigits: 1, maximumFractionDigits: 1 });
  function moeda(v) { return brl.format(v || 0); }
  function curto(v) {
    v = v || 0; var a = Math.abs(v), s = v < 0 ? '-' : '';
    if (a >= 1e6) return s + 'R$ ' + n1.format(a / 1e6).replace(/,0$/, '') + ' mi';
    if (a >= 1e3) return s + 'R$ ' + n1.format(a / 1e3).replace(/,0$/, '') + ' mil';
    return s + brl.format(a);
  }
  function pct(v, casas) { if (v == null || !isFinite(v)) return '—'; return (casas === 0 ? n0 : n1).format(v) + '%'; }
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function rng(seed) {
    var t = seed >>> 0;
    return function () { t += 0x6D2B79F5; var r = Math.imul(t ^ (t >>> 15), 1 | t); r ^= r + Math.imul(r ^ (r >>> 7), 61 | r); return ((r ^ (r >>> 14)) >>> 0) / 4294967296; };
  }
  function tabelaDados(tbl) {
    var linhas = [];
    tbl.querySelectorAll('tr').forEach(function (tr) {
      if (tr.offsetParent === null && tr.closest('tbody')) return;
      var cols = []; tr.querySelectorAll('th,td').forEach(function (c) { cols.push(c.innerText.replace(/\s+/g, ' ').trim()); });
      if (cols.length) linhas.push(cols);
    });
    return linhas;
  }
  function baixarExcel(tbl, nome) {
    var csv = '﻿' + tabelaDados(tbl).map(function (l) { return l.map(function (c) { return '"' + c.replace(/"/g, '""') + '"'; }).join(';'); }).join('\r\n');
    var a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([csv], { type: 'text/csv;charset=utf-8' }));
    a.download = (nome || 'tabela') + '.csv';
    document.body.appendChild(a); a.click(); setTimeout(function () { URL.revokeObjectURL(a.href); a.remove(); }, 500);
  }
  function baixarPdf(tbl, titulo) {
    var w = window.open('', '_blank');
    if (!w) { alertaSimples('Permita pop-ups para gerar o PDF.'); return; }
    w.document.write('<!DOCTYPE html><html lang="pt-BR"><head><meta charset="utf-8"><title>' + esc(titulo) + '</title><style>body{font:12px Roboto,Arial,sans-serif;color:#222;margin:24px}h1{font-size:16px;margin:0 0 4px}p{color:#777;margin:0 0 12px}table{border-collapse:collapse;width:100%}th,td{border-bottom:1px solid #ddd;padding:5px 6px;text-align:right}th:first-child,td:first-child{text-align:left}th{background:#f2f4f8}</style></head><body><h1>' + esc(titulo) + '</h1><p>Prefeitura Municipal de Serra Clara · Dados meramente ilustrativos</p>' + tbl.outerHTML + '<script>setTimeout(function(){print()},300)<\/script></body></html>');
    w.document.close();
  }
  function copiarPlanilha(tbl, btn) {
    var tsv = tabelaDados(tbl).map(function (l) { return l.join('\t'); }).join('\n');
    var ok = function () { if (btn) { var t = btn.textContent; btn.textContent = 'Copiado!'; setTimeout(function () { btn.textContent = t; }, 1500); } };
    if (navigator.clipboard) navigator.clipboard.writeText(tsv).then(ok, function () { alertaSimples('Não foi possível copiar.'); }); else alertaSimples('Seu navegador não permite copiar.');
  }
  function alertaSimples(msg) {
    var d = document.createElement('div'); d.className = 'sc-toast'; d.textContent = msg;
    d.style.cssText = 'position:fixed;top:16px;right:16px;z-index:10000;background:#344767;color:#fff;padding:10px 14px;border-radius:8px;font:500 13px Roboto,sans-serif';
    document.body.appendChild(d); setTimeout(function () { d.remove(); }, 2600);
  }
  function ligarExportacoes(raiz) {
    (raiz || document).querySelectorAll('[data-exp]').forEach(function (b) {
      b.addEventListener('click', function () {
        var tbl = document.getElementById(b.dataset.tabela); if (!tbl) return;
        var titulo = b.dataset.titulo || 'Tabela';
        if (b.dataset.exp === 'excel') baixarExcel(tbl, titulo.toLowerCase().replace(/[^a-z0-9]+/gi, '-'));
        else if (b.dataset.exp === 'pdf') baixarPdf(tbl, titulo);
        else if (b.dataset.exp === 'copiar') copiarPlanilha(tbl, b);
      });
    });
  }
  var NOMES = ['Ana', 'Bruno', 'Camila', 'Daniel', 'Eduarda', 'Felipe', 'Gabriela', 'Henrique', 'Isabela', 'João', 'Karina', 'Lucas', 'Mariana', 'Nícolas', 'Olívia', 'Paulo', 'Rafaela', 'Samuel', 'Tatiane', 'Vinícius', 'Yasmin', 'André', 'Beatriz', 'Carlos', 'Débora', 'Fernando', 'Helena', 'Igor', 'Juliana', 'Leonardo', 'Marcos', 'Natália', 'Otávio', 'Priscila', 'Renato', 'Sabrina', 'Thiago', 'Viviane', 'Wagner', 'Aline', 'Cristiano', 'Elaine', 'Fábio', 'Gisele', 'Márcia', 'Roberto', 'Sônia', 'Valter', 'Cláudia', 'Rogério'];
  var SOBRENOMES = ['Almeida', 'Barbosa', 'Cardoso', 'Duarte', 'Esteves', 'Farias', 'Gomes', 'Holanda', 'Lacerda', 'Machado', 'Nogueira', 'Moreira', 'Pacheco', 'Queiroz', 'Rezende', 'Siqueira', 'Teixeira', 'Valente', 'Xavier', 'Andrade', 'Bastos', 'Correia', 'Dantas', 'Freitas', 'Guimarães', 'Leal', 'Monteiro', 'Prado', 'Ramos', 'Sampaio', 'Toledo', 'Vieira', 'Brandão', 'Campos', 'Fontes', 'Lima', 'Mendes', 'Neves', 'Pires', 'Rocha'];
  function nomeCompleto(r) {
    var n = NOMES[Math.floor(r() * NOMES.length)], s1 = SOBRENOMES[Math.floor(r() * SOBRENOMES.length)], s2 = SOBRENOMES[Math.floor(r() * SOBRENOMES.length)];
    return (r() < .55 ? n + ' ' + s1 + ' ' + s2 : n + ' ' + s1).toUpperCase();
  }
  function login(nome) { var p = nome.split(' '); return p[0].normalize('NFD').replace(/[̀-ͯ]/g, '') + p.slice(1).map(function (x) { return x[0]; }).join(''); }
  function relogio(el) {
    if (!el) return;
    var f = function () { var d = new Date(); el.textContent = d.toLocaleDateString('pt-BR', { weekday: 'short', day: '2-digit', month: '2-digit' }) + ', ' + d.toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' }); };
    f(); setInterval(f, 30000);
  }
  function tema(btn, chave) {
    var raiz = document.documentElement;
    try { if (localStorage.getItem(chave) === 'escuro') raiz.dataset.tema = 'escuro'; } catch (e) {}
    if (btn) btn.addEventListener('click', function () {
      var esc = raiz.dataset.tema !== 'escuro'; raiz.dataset.tema = esc ? 'escuro' : '';
      try { localStorage.setItem(chave, esc ? 'escuro' : 'claro'); } catch (e) {}
      document.dispatchEvent(new CustomEvent('tema'));
    });
  }
  return { moeda: moeda, curto: curto, pct: pct, esc: esc, rng: rng, n0: n0, n1: n1, ligarExportacoes: ligarExportacoes, nomeCompleto: nomeCompleto, login: login, relogio: relogio, tema: tema, avisar: alertaSimples };
})();
