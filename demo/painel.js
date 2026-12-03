const get = id => document.getElementById(id);
const moeda = new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' });
const reais = centavos => moeda.format(centavos / 100);
const dia = numero => String(numero).padStart(2, '0');
const titulos = { visao: 'Visão geral', extrato: 'Extrato do mês', vencimentos: 'Vencimentos', aprovacoes: 'Aprovações', relatorios: 'Relatórios' };
let filtro = 'todos';
let fichas = carregarFichas();
let emEdicao = null;
const categoriaFiltro = get('categoria-filtro');
for (const nome of [...new Set(Object.values(categorias).flat())].sort((a,b) => a.localeCompare(b,'pt-BR'))) {
  categoriaFiltro.add(new Option(nome, nome));
}
function movimentosDoExtrato(mes) {
  return selecionarMovimentos(mes.movimentos, filtro, get('busca').value, categoriaFiltro.value, get('ordem').value);
}
function limparFiltros() {
  filtro = 'todos';
  get('busca').value = '';
  categoriaFiltro.value = '';
  get('ordem').value = 'recente';
}
get('busca').addEventListener('input', renderizar);
categoriaFiltro.addEventListener('change', renderizar);
get('ordem').addEventListener('change', renderizar);
get('limpar').addEventListener('click', () => { limparFiltros(); renderizar(); get('busca').focus(); });
const escapar = texto => String(texto).replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;');
const mesAtual = () => Number(get('period').value);


function tabela(itens, mes) {
  const linhas = itens.map(([data, descricao, categoria, valor]) => {
    const entrada = valor > 0;
    return `<tr><td class="when">${dia(data)} ${mes.sigla.toLowerCase()}</td>
      <td class="desc">${escapar(descricao)}</td><td class="category">${escapar(categoria)}</td>
      <td class="value ${entrada ? 'positive' : ''}">${entrada ? '+' : '−'} ${reais(Math.abs(valor))}</td></tr>`;
  }).join('');
  return `<table><caption class="sr">Movimentos de ${mes.nome} de 2026</caption>
    <thead><tr><th scope="col">Data</th><th scope="col">Descrição</th><th scope="col" class="category">Categoria</th><th scope="col">Valor</th></tr></thead>
    <tbody>${linhas}</tbody></table>`;
}

function listaDeContas(mes, detalhada = false) {
  if (!mes.contas.length) return '<p class="empty">Todas as contas deste mês foram pagas.</p>';
  return (detalhada ? mes.contas : mes.contas.slice(0, 3)).map(([data, nome, descricao, valor, id]) => `
    <div class="bill"><span class="ticket-date"><b>${dia(data)}</b><small>${mes.sigla}</small></span>
    <span class="bill-name"><strong>${escapar(nome)}</strong><small>${escapar(descricao)}</small></span>
    <span class="bill-amount">${reais(valor)}</span>
    ${detalhada ? '<button class="secondary pay" data-acao="pagar" data-ficha="' + id + '">Registrar pagamento</button>' : ''}</div>`).join('');
}

function grafico(mes, valores) {
  let saldo = valores.abertura;
  const serie = mes.movimentos.map(([data, , , valor]) => [data, saldo += valor]);
  const pontos = [[1, valores.abertura], ...serie, [mes.corte, valores.saldo]];
  const minimo = Math.min(...pontos.map(p => p[1]));
  const amplitude = Math.max(...pontos.map(p => p[1])) - minimo || 1;
  const x = data => (3 + (data - 1) / (mes.corte - 1) * 594).toFixed(2);
  const y = valor => (82 - (valor - minimo) / amplitude * 74).toFixed(2);
  const trajeto = 'M3 ' + y(valores.abertura) + pontos.slice(1).map(([data, valor]) => ' H' + x(data) + ' V' + y(valor)).join('');
  get('chart').innerHTML = `<svg viewBox="0 0 600 90" preserveAspectRatio="none" role="img" aria-label="O saldo passou de ${reais(valores.abertura)} para ${reais(valores.saldo)}. Consulte os valores no extrato.">
    <defs><linearGradient id="area" x2="0" y2="1" gradientUnits="objectBoundingBox"><stop stop-color="#ffac71" stop-opacity=".28"/><stop offset="1" stop-color="#ffac71" stop-opacity=".01"/></linearGradient></defs>
    <path d="M3 22H597 M3 52H597 M3 82H597" stroke="#434b42" stroke-width=".8" stroke-dasharray="4 6"/>
    <path d="${trajeto} V89 H3 Z" fill="url(#area)"/>
    <path d="${trajeto}" fill="none" stroke="#ff9a5a" stroke-width="2.7" stroke-linejoin="round" vector-effect="non-scaling-stroke"/>
    <circle cx="597" cy="${y(valores.saldo)}" r="3.2" fill="#ffdfba"/></svg>
    <div class="axis" aria-hidden="true"><span>01 ${mes.sigla}</span><span>${dia(Math.round(mes.corte / 2))}</span><span>${dia(mes.corte)} ${mes.sigla}</span></div>`;
}

function renderizar() {
  const indice = Number(get('period').value);
  const periodos = consolidar(fichas);
  const mes = periodos[indice];
  const valores = caixa(indice, periodos);
  const doMes = fichas.filter(f => f.indice === indice);
  const pendentes = doMes.filter(f => f.estado === 'pendente');
  get('pending-nav').textContent = pendentes.length || '';
  const destino = location.hash.slice(1);
  const pagina = Object.hasOwn(titulos, destino) ? destino : 'visao';
  get('title').textContent = titulos[pagina];
  document.title = titulos[pagina] + ' · Sistema Financeiro MATRIZ';
  Object.keys(titulos).forEach(id => { get(id).hidden = pagina !== id; });
  document.querySelectorAll('nav a').forEach(link => {
    if (link.hash === '#' + pagina) link.setAttribute('aria-current', 'page');
    else link.removeAttribute('aria-current');
  });
  const movimentos = [...mes.movimentos].reverse();
  if (pagina === 'visao') {
    get('saldo').innerHTML = (valores.saldo < 0 ? '−' : '') + '<small>R$</small> ' + reais(Math.abs(valores.saldo)).replace(/^R\$\s*/, '');
    get('entradas').textContent = reais(valores.entradas);
    get('saidas').textContent = reais(valores.saidas);
    get('payable').textContent = reais(valores.aPagar);
    get('projecao').textContent = reais(valores.saldo - valores.aPagar);
    get('count').textContent = mes.contas.length + ' em aberto';
    get('bills').innerHTML = listaDeContas(mes);
    get('intervalo').textContent = 'até ' + dia(mes.corte) + '/' + dia(indice + 9);
    grafico(mes, valores);
    get('recent').innerHTML = tabela(movimentos.slice(0, 4), mes);
  } else if (pagina === 'extrato') {
    const filtrados = movimentosDoExtrato(mes);
    const subtotal = filtrados.reduce((soma, item) => soma + item[3], 0);
    get('rows').textContent = filtrados.length === 1 ? '1 movimento' : filtrados.length + ' movimentos';
    get('subtotal').textContent = 'Total líquido: ' + reais(subtotal);
    get('export').disabled = !filtrados.length;
    get('limpar').hidden = !get('busca').value && !categoriaFiltro.value && filtro === 'todos' && get('ordem').value === 'recente';
    get('ledger').innerHTML = filtrados.length ? tabela(filtrados, mes) : '<p class="empty">Nenhum movimento encontrado. Experimente outra descrição ou categoria.</p>';
    document.querySelectorAll('[data-filter]').forEach(botao => botao.setAttribute('aria-pressed', String(botao.dataset.filter === filtro)));
  } else if (pagina === 'vencimentos') {
    get('due-total').textContent = reais(valores.aPagar);
    get('due-date').textContent = 'Posição em ' + dia(mes.corte) + ' de ' + mes.nome.toLowerCase() + ' de 2026';
    get('due-details').innerHTML = listaDeContas(mes, true);
  } else if (pagina === 'relatorios') {
    const botoes = get('comparativo').querySelectorAll('button');
    periodos.forEach((periodo, i) => {
      const caixaDoMes = caixa(i, periodos);
      botoes[i].setAttribute('aria-pressed', String(i === indice));
      botoes[i].querySelector('strong').textContent = reais(caixaDoMes.entradas - caixaDoMes.saidas);
    });
    resumoMensal(mes, valores);
  } else {
    mostrarRevisao(doMes, pendentes);
  }
  get('announcement').textContent = [titulos[pagina], mes.nome, pagina === 'extrato' ? get('rows').textContent : ''].filter(Boolean).join(', ');
}

for (const [i, mes] of meses.entries()) {
  const botao = document.createElement('button');
  botao.className = 'compare-card';
  botao.innerHTML = '<span>' + mes.nome + '</span><strong></strong><small>Resultado do mês</small>';
  botao.addEventListener('click', () => {
    get('period').value = String(i);
    get('feedback').hidden = true;
    renderizar();
  });
  get('comparativo').append(botao);
}
get('period').addEventListener('change', () => { get('feedback').hidden = true; renderizar(); });
document.querySelectorAll('[data-filter]').forEach(botao => botao.addEventListener('click', () => {
  filtro = botao.dataset.filter;
  renderizar();
}));
window.addEventListener('hashchange', () => {
  renderizar();
  if (Object.hasOwn(titulos, location.hash.slice(1))) {
    get('conteudo').focus({ preventScroll: true });
    window.scrollTo(0, 0);
  }
});

function resumoMensal(mes, valores) {
  const contas = [['Saldo inicial', valores.abertura], ['Entradas', valores.entradas], ['Saídas', -valores.saidas], ['Saldo final', valores.saldo]];
  get('reconcile').innerHTML = contas.map(([nome, valor]) => '<div><dt>' + nome + '</dt><dd>' + reais(valor) + '</dd></div>').join('');
  const gastos = new Map();
  for (const [, , categoria, valor] of mes.movimentos) {
    if (valor < 0) gastos.set(categoria, (gastos.get(categoria) || 0) - valor);
  }
  get('breakdown').innerHTML = [...gastos].sort((a,b) => b[1]-a[1]).map(([nome, valor]) =>
    '<li><span>' + escapar(nome) + '</span><b>' + reais(valor) + '</b><progress aria-label="' + escapar(nome) + '" max="' + valores.saidas + '" value="' + valor + '"></progress></li>').join('');
}

function mostrarRevisao(doMes, pendentes) {
  get('review-total').textContent = reais(pendentes.reduce((soma,f) => soma + f.valor, 0));
  get('review-count').textContent = pendentes.length === 1 ? '1 lançamento para revisar' : pendentes.length + ' lançamentos para revisar';
  get('queue').innerHTML = pendentes.length ? pendentes.map(f => {
    const tipo = f.tipo === 'entrada' ? 'Entrada' : 'Despesa';
    const data = dia(f.data) + '/' + dia(f.indice + 9);
    return '<article class="slip"><div class="slip-top"><span>' + tipo + ' · ' + escapar(f.categoria) + '</span><span>' +
      (f.tipo === 'entrada' ? 'Recebimento ' : 'Vence em ') + data + '</span></div><h3>' + escapar(f.nome) +
      '</h3><strong class="slip-value">' + reais(f.valor) + '</strong><div class="slip-tools"><button class="primary" data-acao="aprovar" data-ficha="' +
      f.id + '">Aprovar</button><button class="secondary" data-acao="editar" data-ficha="' + f.id + '">Editar</button><button class="secondary" data-acao="recusar" data-ficha="' + f.id + '">Recusar</button></div></article>';
  }).join('') : '<p class="empty">Nenhum lançamento aguardando revisão neste mês.</p>';
  const decisoes = doMes.filter(f => f.decisao);
  get('history').innerHTML = decisoes.length ? decisoes.map(f =>
    '<p class="history-line"><strong>' + escapar(f.nome) + '</strong><span>' + reais(f.valor) + ' · ' +
    (f.decisao === 'recusar' ? 'Recusado' : 'Aprovado') + '</span></p>').join('') : '<p class="empty">Nenhuma decisão registrada neste mês.</p>';
}

function salvar(mensagem) {
  try { sessionStorage.setItem(chaveDaSessao, JSON.stringify(fichas)); }
  catch { mensagem += ' Alterações disponíveis até recarregar a página.'; }
  renderizar();
  get('feedback').textContent = mensagem;
  get('feedback').hidden = false;
}

function configurarData(campo, data) {
  const indice = mesAtual();
  const prefixo = '2026-' + dia(indice + 9) + '-';
  campo.min = prefixo + '01';
  campo.max = prefixo + meses[indice].dias;
  campo.value = prefixo + dia(data);
}

const form = get('entry-form');
function opcoesDoTipo() {
  const tipo = form.elements.tipo.value;
  form.elements.categoria.replaceChildren(...categorias[tipo].map(nome => new Option(nome, nome)));
  get('date-label').textContent = tipo === 'entrada' ? 'Recebimento' : 'Vencimento';
}
function abrirEditor(ficha = null) {
  emEdicao = ficha?.id ?? null;
  form.reset();
  const campos = form.elements;
  get('entry-error').textContent = '';
  if (ficha) campos.tipo.value = ficha.tipo;
  opcoesDoTipo();
  const mes = consolidar(fichas)[mesAtual()];
  configurarData(campos.data, ficha?.data ?? mes.corte);
  if (ficha) {
    campos.descricao.value = ficha.nome;
    campos.valor.value = (ficha.valor / 100).toFixed(2).replace('.', ',');
    campos.categoria.value = ficha.categoria;
  }
  get('editor-title').textContent = ficha ? 'Editar lançamento' : 'Novo lançamento';
  get('entry-submit').textContent = ficha ? 'Salvar alterações' : 'Enviar para aprovação';
  get('entry-month').textContent = mes.nome.toLowerCase();
  get('editor').showModal();
  campos.descricao.focus();
}
get('novo').addEventListener('click', () => abrirEditor());
form.querySelectorAll('[name=tipo]').forEach(input => input.addEventListener('change', opcoesDoTipo));
document.querySelectorAll('.dismiss').forEach(botao => botao.addEventListener('click', () => botao.closest('dialog').close()));
form.addEventListener('submit', event => {
  event.preventDefault();
  const campos = form.elements;
  const valor = lerCentavos(campos.valor.value);
  const nome = campos.descricao.value.trim();
  if (valor === null || !nome) {
    get('entry-error').textContent = !nome ? 'Descreva o lançamento.' : 'Informe um valor entre R$ 0,01 e R$ 999.999,99. Use vírgula para os centavos.';
    (!nome ? campos.descricao : campos.valor).focus();
    return;
  }
  const alteracoes = { tipo: campos.tipo.value, nome, categoria: campos.categoria.value, valor, data: Number(campos.data.value.slice(-2)) };
  const editando = emEdicao !== null;
  if (editando) {
    if (!editarPendente(fichas, emEdicao, alteracoes)) return;
  } else {
    const nova = { ...alteracoes, id: crypto.randomUUID(), indice: mesAtual(), detalhe: '', estado: 'pendente' };
    if (!fichaValida(nova)) return;
    fichas.push(nova);
  }
  get('editor').close();
  location.hash = 'aprovacoes';
  salvar(editando ? 'Alterações salvas. O lançamento continua aguardando aprovação.' : 'Lançamento enviado para aprovação.');
});

let confirmacao = null;
function confirmar(acao, ficha) {
  const pagamento = acao === 'pagar';
  const textos = {
    pagar: ['Registrar pagamento', 'Registrar'],
    recusar: ['Recusar lançamento?', 'Recusar'],
    reiniciar: ['Reiniciar a demonstração?', 'Reiniciar']
  };
  get('confirm-title').textContent = textos[acao][0];
  get('confirm-ok').textContent = textos[acao][1];
  get('confirm-message').textContent = ficha ? ficha.nome + ' · ' + reais(ficha.valor) :
    'Volte aos exemplos iniciais. Os lançamentos e decisões que você simulou nesta aba serão descartados.';
  const data = get('confirm-form').elements.pagamento;
  get('payment-field').hidden = !pagamento;
  data.disabled = !pagamento;
  data.required = pagamento;
  if (pagamento) configurarData(data, consolidar(fichas)[mesAtual()].corte);
  confirmacao = { acao, id: ficha?.id };
  get('confirm').showModal();
}
get('reset').addEventListener('click', () => confirmar('reiniciar'));
get('confirm-form').addEventListener('submit', event => {
  event.preventDefault();
  if (!confirmacao) return;
  const { acao, id } = confirmacao;
  confirmacao = null;
  get('confirm').close();
  if (acao === 'reiniciar') {
    fichas = fichasIniciais();
    get('period').value = '2';
    limparFiltros();
    get('decisions').open = false;
    location.hash = 'visao';
    salvar('Simulação reiniciada.');
  } else if (mudarEstado(fichas, id, acao, Number(get('confirm-form').elements.pagamento.value.slice(-2)))) {
    salvar(acao === 'pagar' ? 'Pagamento registrado no extrato e no saldo.' : 'Lançamento recusado. Decisão registrada no histórico.');
  }
});
get('conteudo').addEventListener('click', event => {
  const botao = event.target.closest('[data-acao]');
  if (!botao) return;
  const ficha = fichas.find(item => item.id === botao.dataset.ficha);
  if (!ficha || ficha.indice !== mesAtual()) return;
  if (botao.dataset.acao === 'editar' && ficha.estado === 'pendente') return abrirEditor(ficha);
  if (botao.dataset.acao !== 'aprovar') return confirmar(botao.dataset.acao, ficha);
  if (mudarEstado(fichas, ficha.id, 'aprovar')) {
    salvar(ficha.tipo === 'entrada' ? 'Entrada aprovada e registrada no extrato.' : 'Despesa aprovada e disponível em Vencimentos.');
  }
});
get('export').addEventListener('click', () => {
  const indice = mesAtual();
  const mes = consolidar(fichas)[indice];
  const linhas = [['Data','Descrição','Categoria','Valor (R$)']];
  for (const [data, descricao, categoria, valor] of movimentosDoExtrato(mes)) {
    const texto = /^[=+@\-\t\r\n]/.test(descricao) ? "'" + descricao : descricao;
    linhas.push([dia(data) + '/' + dia(indice + 9) + '/2026', texto, categoria, (valor / 100).toFixed(2).replace('.',',')]);
  }
  const csv = linhas.map(linha => linha.map(valor => '"' + valor.replaceAll('"','""') + '"').join(';')).join('\r\n');
  const url = URL.createObjectURL(new Blob(['\uFEFF', csv], {type: 'text/csv;charset=utf-8'}));
  const link = Object.assign(document.createElement('a'), { href: url, download: 'matriz-financeiro-extrato-' + mes.sigla.toLowerCase() + '-' + filtro + '.csv' });
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 30000);
});
renderizar();
