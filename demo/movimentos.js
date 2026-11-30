// Valores fictícios em centavos. Cada mês começa com o fechamento do anterior.
const meses = [
  {
    nome: 'Setembro', sigla: 'SET', dias: 30, corte: 30,
    movimentos: [
      [2, 'Locação da oficina', 'Estrutura', -180000],
      [5, 'Coleção Horizonte', 'Papelaria', 394000],
      [10, 'Papel de algodão', 'Insumos', -125000],
      [14, 'Convites para o Estúdio Rosa', 'Encomendas', 268000],
      [19, 'Impressão em duas cores', 'Produção', -87000],
      [25, 'Cadernos da feira', 'Papelaria', 216000],
      [29, 'Envio das encomendas', 'Logística', -31000]
    ], contas: []
  },
  {
    nome: 'Outubro', sigla: 'OUT', dias: 31, corte: 31,
    movimentos: [
      [2, 'Locação da oficina', 'Estrutura', -180000],
      [4, 'Cadernos para a Livraria Sul', 'Encomendas', 285000],
      [7, 'Tintas de impressão', 'Insumos', -62000],
      [12, 'Edição Jardim', 'Papelaria', 324000],
      [17, 'Papel pólen', 'Insumos', -105000],
      [23, 'Oficina de encadernação', 'Oficinas', 195000],
      [30, 'Acabamento dos cadernos', 'Produção', -126000]
    ], contas: []
  },
  {
    nome: 'Novembro', sigla: 'NOV', dias: 30, corte: 24,
    movimentos: [
      [2, 'Locação da oficina', 'Estrutura', -180000],
      [4, 'Coleção Botânica', 'Papelaria', 295000],
      [6, 'Papéis especiais', 'Insumos', -68000],
      [8, 'Cadernos para a Livraria Maré', 'Encomendas', 340000],
      [11, 'Corte e vinco', 'Produção', -92000],
      [13, 'Convites em papel artesanal', 'Encomendas', 215000],
      [15, 'Reposição de envelopes', 'Insumos', -74500],
      [18, 'Feira de impressos', 'Papelaria', 278000],
      [20, 'Frete das encomendas', 'Logística', -43000],
      [22, 'Oficina de gravura', 'Oficinas', 168000],
      [24, 'Cadernos da edição Aurora', 'Papelaria', 134000]
    ],
    contas: [
      [25, 'Papelaria Central', 'Papel para a edição de verão', 128000],
      [27, 'Gráfica Aurora', 'Impressão de capas', 76000],
      [30, 'Galpão de Oficinas', 'Manutenção do espaço', 32000]
    ]
  }
];
const aberturaInicial = 285000;
function movimentoDoMes(mes) {
  return mes.movimentos.reduce((soma, item) => soma + item[3], 0);
}
function caixa(indice, periodos = meses) {
  const mes = periodos[indice];
  const abertura = periodos.slice(0, indice).reduce((soma, anterior) => soma + movimentoDoMes(anterior), aberturaInicial);
  const entradas = mes.movimentos.reduce((soma, item) => soma + Math.max(0, item[3]), 0);
  const saidas = entradas - movimentoDoMes(mes);
  const aPagar = mes.contas.reduce((soma, item) => soma + item[3], 0);
  return { abertura, entradas, saidas, saldo: abertura + entradas - saidas, aPagar };
}
