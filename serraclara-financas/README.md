# deshdemostracao

 SerraClara — Detalhamento do Dashboard
02/10/2026 · @Davi
Visão geral
O SerraClara é um dashboard de demonstração da Secretaria de Finanças de Serra Clara. Ele reúne em 14 páginas os indicadores de contribuintes, tributos, dívida ativa e cobrança.
Todos os números, nomes, CPFs e CNPJs são fictícios. São gerados no navegador por js/mock-data.js e js/mock-api.js, sem servidor. Os valores se repetem a cada F5, para a demonstração não mudar no meio da apresentação.
Estrutura de arquivos
Cada item do menu é uma página HTML própria, e todas usam o mesmo CSS e os mesmos scripts.
Arquivo	O que faz
inicio.html	Página de entrada, com um card de resumo por área
index.html	Página Contribuintes
Demais *.html (12)	Uma página por item do menu, cada uma com seu script de gráficos e tabelas
css/style.css	Cores, temas claro e escuro, menu lateral, cabeçalho, cards, tabelas e gráficos
js/app.js	Comportamento comum: relógio da faixa do topo, troca de sub-abas e cores vivas nas colunas dos gráficos
js/mock-data.js	Elenco fictício de contribuintes, operadores e valores, gerado sempre igual
js/mock-api.js	Simula a API: responde às chamadas de 9 páginas que esperavam o servidor Laravel
README.md	Descrição curta do repositório
Elementos comuns a todas as páginas
•	Menu lateral: os 14 itens, com ícone colorido. O item da página aberta fica destacado com degradê verde e azul.
•	Faixa do topo: status da API, "Secretaria de Finanças · Serra Clara", relógio ao vivo e o nome SerraClara à direita.
•	Cabeçalho: "Contribuintes & Dívida Ativa" e "Desenvolvido por Davi Linares", sobre degradê verde-claro e azul.
•	Tema: claro por padrão. A escolha fica salva no navegador, na chave serraclara_tema_v2.
•	Cards de indicadores (KPIs): cada página abre com uma fileira de números principais do exercício.
•	Filtros: exercício (ano) e, em várias páginas, mês, situação ou busca por nome e documento.
•	Exportação: botões Baixar PDF e Baixar Excel nas tabelas de 9 páginas.
•	Insights: quadro com 3 ou 4 frases que resumem o que os números mostram.
•	Gráficos: feitos com Chart.js. As colunas recebem cores vivas e cantos arredondados automaticamente.
Início e Contribuintes
As duas páginas de entrada: uma visão resumida de tudo e o retrato da base de contribuintes.
Página	O que faz	Indicadores	Gráficos e tabelas
Início	Mostra um card por área com o principal número dela. Clicar no card abre a página completa	Um KPI por área (ex.: Contribuintes, IPTU lançado)	Apenas os cards
Contribuintes	Perfil da base e de quem está em débito	Contribuintes carregados, Em débito, Valor total em aberto, Certidões ajuizadas, Pessoa Física, Pessoa Jurídica, Cadastros ativos, Excluídos	Ranking de score, Evolução da base por ano, Score de adimplência, Vínculos do contribuinte, Situação das parcelas, Maiores devedores, Débito em guias não inscrito, Sócios com casa e empresa, Vencimentos das parcelas
Tributos: Imobiliário, Mobiliário e Outros Tributos
Estas páginas comparam o que foi lançado com o que foi arrecadado em cada tributo. Imobiliário e Mobiliário têm sub-abas, uma por tributo.
Página	Sub-abas	O que mostra
Imobiliário	IPTU, ITBI, ISSCC, TCA	Total lançado, arrecadado, em aberto, isento e suspenso, inadimplência e cota única paga. Gráfico Lançado × Arrecadado por ano, imóveis por situação da guia e status de pagamento, arrecadação diária e alterações de área. Consulta de imóvel com histórico de transmissões (ITBI)
Mobiliário	Mobiliário, TFE, TFHS, ISS	Empresas cadastradas e ativas, aberturas, encerramentos e ISS arrecadado. Gráficos de ISS por ano, saúde do cadastro e empresas por segmento. Enquadramento × lançamento de MEIs, NFS-e emitidas e tomadas, ISS de prestador de fora, previsão 2027 e empresas perto do teto de faturamento (MEI e Simples)
Outros Tributos	—	Lançado × arrecadado, eficiência de arrecadação, inadimplência e isenção. Gráfico por tipo de tributo e detalhe de cada tributo ao clicar
Dívida e cobrança
Estas páginas acompanham o débito em aberto e as ações para recebê-lo, da cobrança amigável à fiscalização.
Página	O que faz	Indicadores	Gráficos e tabelas
Dívida Ativa	Estoque da dívida inscrita e quanto dela volta aos cofres	Dívida ativa total (exercício e histórico), Administrativa, Judicial, Em ajuizamento, Taxa de recuperação, Saldo passível de inscrição	Busca de devedor, dívida por tributo, administrativa × judicial, situação das parcelas, débitos passíveis de inscrição, 200 maiores devedores
Cobrança	Conversão do lançado em arrecadado e canais de pagamento	Lançado, Arrecadado, Conversão (%), Potencial a recuperar, Baixas processadas, DAMs geradas e recebidas	Canais de arrecadação (rosca), análise de conversão por tributo, período e operador, vencido × a vencer, baixas por ano, resultado mensal
Cobrança Amigável	Campanhas de notificação antes da dívida ativa	Campanhas no exercício e no histórico, Notificações enviadas, Total pago, Total em aberto, Viraram dívida ativa, Já ajuizadas	Por setor, tributo e situação, campanhas por ano, maiores campanhas por alcance, lista do exercício
Ação Fiscal	Fiscalizações abertas e finalizadas e o valor que geraram	Total de ações, Em aberto, Finalizadas, Valor lançado, Valor baixado, Taxa de recuperação	Busca de contribuinte, ações por exercício, situação, tipo de serviço e fase, maiores fiscalizados, lista completa
Registros e controles
Estas cinco páginas seguem o mesmo modelo: insights, distribuições, série por ano e a lista dos últimos registros, com exportação para PDF e Excel.
Página	O que faz	Indicadores	Gráficos e tabelas
Certidões Emitidas	Certidões emitidas e por qual canal	Certidões no exercício e no histórico, Autoatendimento (internet), Com lançamento associado	Por setor, tipo e departamento, certidões por ano, maiores emissores manuais, últimas emitidas
Compensações	Compensações de crédito registradas	Compensações no exercício e no histórico, Total em depósito, Total em resgate	Por setor e situação, usuários que mais registram, compensações por ano, últimas registradas
Recuperação de Débitos	Classifica a dívida pela chance de recebimento (rating A a D)	Certidões classificadas, Saldo total classificado, Rating A (alta recuperabilidade), Rating D (irrecuperável)	Distribuição por rating, idade × situação processual, maiores créditos por rating
Baixas Contábeis	Baixas de débito e seus motivos	Baixas no exercício e no histórico, Com CRC identificado	Por tipo ou motivo e departamento, baixas por ano, últimas registradas
Protestos	Títulos enviados a protesto em cartório	Protestos ativos, Efetivamente protestados, Com CRC identificado	Por status no cartório e por cartório, protestos por ano, últimos registrados
•	

# deshdemostracao
