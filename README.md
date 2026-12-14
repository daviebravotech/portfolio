# Portfólio — Davi Linares

Portfólio de painéis de dados para a gestão pública. Os painéis foram recriados
para a **Prefeitura de Serra Clara, uma cidade fictícia**: nomes, documentos e valores
são **meramente ilustrativos**.

| Painel | Pasta | Entrada |
|---|---|---|
| Contribuintes & Dívida Ativa (Finanças) | repositório próprio | https://davi3103.github.io/dashdesmostracao/ |
| Resultados da Cobrança | `serraclara-cobranca/` | `index.html` |
| REFIS · Regularização Fiscal | `serraclara-refis/` | `login.html` |
| Indicadores Hospitalares | `serraclara-hospital/` | `index.html` |
| Controle de Ponto · Gestão de RH | `controle-ponto/` | `index.html` |
| Dashboard Executivo Financeiro · Grupo DOL (empresa fictícia) | `dol-financeiro/` | `index.html` |

`shared/` guarda a marca fictícia de Serra Clara, o aviso de dados ilustrativos e o
estilo comum dos painéis de Cobrança, REFIS e Hospitalar.

Os dados de Cobrança e REFIS são gerados no navegador (`js/dados.js`) com semente
fixa, então os números se repetem a cada carregamento. Para usar dados reais, troque
esse arquivo por uma chamada à API que devolva a mesma estrutura.

Site publicado pelo GitHub Pages a partir da branch `main`, pasta raiz.
