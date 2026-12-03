// Somente operações fictícias da aba. O extrato original segue como base imutável.
const categorias = {
  entrada: ['Papelaria', 'Encomendas', 'Oficinas'],
  despesa: ['Insumos', 'Produção', 'Estrutura', 'Logística']
};
const chaveDaSessao = 'dobra.operacoes.v1';

function fichasIniciais() {
  const contas = meses[2].contas.map(([data, nome, detalhe, valor], i) => ({
    id: 'conta-' + i, indice: 2, tipo: 'despesa', nome, detalhe,
    categoria: ['Insumos', 'Produção', 'Estrutura'][i], data, valor, estado: 'aberta'
  }));
  return contas.concat([
    { id: 'revisao-1', indice: 2, tipo: 'despesa', nome: 'Matriz de gravura', detalhe: 'Ateliê Limo', categoria: 'Produção', data: 28, valor: 48500, estado: 'pendente' },
    { id: 'revisao-2', indice: 2, tipo: 'entrada', nome: 'Oficina de papel marmorizado', detalhe: 'Turma de novembro', categoria: 'Oficinas', data: 24, valor: 84000, estado: 'pendente' }
  ]);
}

function fichaValida(f) {
  if (!f || !Number.isInteger(f.indice) || !meses[f.indice]) return false;
  const diaValido = d => Number.isInteger(d) && d >= 1 && d <= meses[f.indice].dias;
  return typeof f.id === 'string' && /^[a-zA-Z0-9-]{1,60}$/.test(f.id)
    && typeof f.nome === 'string' && f.nome.length > 0 && f.nome.length <= 65
    && typeof f.detalhe === 'string' && f.detalhe.length <= 100
    && Object.hasOwn(categorias, f.tipo) && categorias[f.tipo].includes(f.categoria)
    && diaValido(f.data) && Number.isSafeInteger(f.valor) && f.valor > 0 && f.valor <= 99999999
    && ['pendente','aberta','recusada','realizada'].includes(f.estado)
    && (f.estado !== 'aberta' || f.tipo === 'despesa')
    && (f.estado !== 'realizada' || diaValido(f.efetivado));
}

function carregarFichas() {
  try {
    const salvas = JSON.parse(sessionStorage.getItem(chaveDaSessao));
    if (Array.isArray(salvas) && salvas.every(fichaValida) && new Set(salvas.map(f => f.id)).size === salvas.length) return salvas;
  } catch { /* A simulação também funciona em memória. */ }
  return fichasIniciais();
}

function mudarEstado(fichas, id, acao, diaPago) {
  const ficha = fichas.find(item => item.id === id);
  if (!ficha) return false;
  if (acao === 'pagar' && ficha.estado === 'aberta') {
    if (!Number.isInteger(diaPago) || diaPago < 1 || diaPago > meses[ficha.indice].dias) return false;
    ficha.efetivado = diaPago;
    ficha.estado = 'realizada';
  } else if (acao === 'aprovar' && ficha.estado === 'pendente') {
    ficha.estado = ficha.tipo === 'despesa' ? 'aberta' : 'realizada';
    if (ficha.tipo === 'entrada') ficha.efetivado = ficha.data;
  } else if (acao === 'recusar' && ficha.estado === 'pendente') {
    ficha.estado = 'recusada';
  } else return false;
  if (acao !== 'pagar') ficha.decisao = acao;
  return true;
}

function consolidar(fichas) {
  return meses.map((base, indice) => {
    const doMes = fichas.filter(f => f.indice === indice);
    const novas = doMes.filter(f => f.estado === 'realizada').map(f => [
      f.efetivado, f.nome, f.categoria, f.tipo === 'entrada' ? f.valor : -f.valor
    ]);
    const contas = doMes.filter(f => f.estado === 'aberta').sort((a,b) => a.data-b.data)
      .map(f => [f.data, f.nome, f.detalhe || f.categoria, f.valor, f.id]);
    return { ...base, corte: Math.max(base.corte, ...novas.map(m => m[0])), contas,
      movimentos: [...base.movimentos, ...novas].sort((a,b) => a[0]-b[0]) };
  });
}

// Aceita o formato brasileiro com e sem separador de milhar.
function lerCentavos(texto) {
  const valor = texto.trim();
  if (!/^(?:\d+|\d{1,3}(?:\.\d{3})+)(?:,\d{1,2})?$/.test(valor)) return null;
  const [inteiros, fracao = ''] = valor.replaceAll('.', '').split(',');
  const centavos = Number(inteiros) * 100 + Number(fracao.padEnd(2,'0'));
  return Number.isSafeInteger(centavos) && centavos > 0 && centavos <= 99999999 ? centavos : null;
}

function selecionarMovimentos(movimentos, tipo, busca, categoria, ordem) {
  const normalizar = texto => texto.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase();
  const termos = normalizar(busca.trim()).split(/\s+/).filter(Boolean);
  const resultado = movimentos.filter(([, descricao, grupo, valor]) => {
    const texto = normalizar(descricao + ' ' + grupo);
    return (tipo === 'todos' || (tipo === 'entradas' ? valor > 0 : valor < 0))
      && (!categoria || categoria === grupo) && termos.every(termo => texto.includes(termo));
  });
  if (ordem === 'antigo') return resultado;
  resultado.reverse();
  if (ordem === 'valor') resultado.sort((a, b) => Math.abs(b[3]) - Math.abs(a[3]));
  return resultado;
}

function editarPendente(fichas, id, alteracoes) {
  const ficha = fichas.find(item => item.id === id);
  if (!ficha || ficha.estado !== 'pendente') return false;
  const { nome, valor, data, tipo, categoria } = alteracoes;
  const revisada = { ...ficha, nome, valor, data, tipo, categoria };
  if (!fichaValida(revisada)) return false;
  Object.assign(ficha, revisada);
  return true;
}
