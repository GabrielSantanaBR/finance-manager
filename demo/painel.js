const get = id => document.getElementById(id);
const moeda = new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' });
const reais = centavos => moeda.format(centavos / 100);
const dia = numero => String(numero).padStart(2, '0');
const titulos = { visao: 'Caderno de caixa', extrato: 'Extrato do mês', vencimentos: 'Vencimentos' };
let filtro = 'todos';

function tabela(itens, mes) {
  const linhas = itens.map(([data, descricao, categoria, valor]) => {
    const entrada = valor > 0;
    return `<tr><td class="when">${dia(data)} ${mes.sigla.toLowerCase()}</td>
      <td class="desc">${descricao}</td><td class="category">${categoria}</td>
      <td class="value ${entrada ? 'positive' : ''}">${entrada ? '+' : '−'} ${reais(Math.abs(valor))}</td></tr>`;
  }).join('');
  return `<table><caption class="sr">Movimentos de ${mes.nome} de 2026</caption>
    <thead><tr><th scope="col">Data</th><th scope="col">Descrição</th><th scope="col" class="category">Categoria</th><th scope="col">Valor</th></tr></thead>
    <tbody>${linhas}</tbody></table>`;
}

function listaDeContas(mes) {
  if (!mes.contas.length) return '<p class="empty">Todas as contas deste mês foram pagas.</p>';
  return mes.contas.map(([data, nome, descricao, valor]) => `
    <div class="bill"><span class="ticket-date"><b>${dia(data)}</b><small>${mes.sigla}</small></span>
    <span class="bill-name"><strong>${nome}</strong><small>${descricao}</small></span>
    <span class="bill-amount">${reais(valor)}</span></div>`).join('');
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
    <defs><pattern id="hachura" width="7" height="7" patternUnits="userSpaceOnUse"><path d="M-1 1l2 -2M0 7l7 -7m-1 8l2 -2" stroke="#ffaf84" stroke-width=".7" opacity=".32"/></pattern></defs>
    <path d="${trajeto} V89 H3 Z" fill="url(#hachura)"/>
    <path d="${trajeto}" fill="none" stroke="#ffad76" stroke-width="2.7" stroke-linejoin="round" vector-effect="non-scaling-stroke"/>
    <circle cx="597" cy="${y(valores.saldo)}" r="3.2" fill="#ffdfba"/></svg>
    <div class="axis" aria-hidden="true"><span>01 ${mes.sigla}</span><span>${dia(Math.round(mes.corte / 2))}</span><span>${dia(mes.corte)} ${mes.sigla}</span></div>`;
}

function renderizar() {
  const indice = Number(get('period').value);
  const mes = meses[indice];
  const valores = caixa(indice);
  const destino = location.hash.slice(1);
  const pagina = Object.hasOwn(titulos, destino) ? destino : 'visao';
  get('title').textContent = titulos[pagina];
  document.title = titulos[pagina] + ' · Dobra';
  Object.keys(titulos).forEach(id => { get(id).hidden = pagina !== id; });
  document.querySelectorAll('nav a').forEach(link => {
    if (link.hash === '#' + pagina) link.setAttribute('aria-current', 'page');
    else link.removeAttribute('aria-current');
  });
  const movimentos = [...mes.movimentos].reverse();
  if (pagina === 'visao') {
    get('saldo').innerHTML = '<small>R$</small> ' + reais(valores.saldo).replace(/^R\$\s*/, '');
    get('entradas').textContent = reais(valores.entradas);
    get('saidas').textContent = reais(valores.saidas);
    get('payable').textContent = reais(valores.aPagar);
    get('count').textContent = mes.contas.length + ' em aberto';
    get('bills').innerHTML = listaDeContas(mes);
    get('intervalo').textContent = 'até ' + dia(mes.corte) + '/' + dia(indice + 9);
    grafico(mes, valores);
    get('recent').innerHTML = tabela(movimentos.slice(0, 4), mes);
  } else if (pagina === 'extrato') {
    const filtrados = movimentos.filter(item => filtro === 'todos' || (filtro === 'entradas' ? item[3] > 0 : item[3] < 0));
    get('rows').textContent = filtrados.length + ' movimentos';
    get('ledger').innerHTML = tabela(filtrados, mes);
    document.querySelectorAll('[data-filter]').forEach(botao => botao.setAttribute('aria-pressed', String(botao.dataset.filter === filtro)));
  } else {
    get('due-total').textContent = reais(valores.aPagar);
    get('due-date').textContent = 'Posição em ' + dia(mes.corte) + ' de ' + mes.nome.toLowerCase() + ' de 2026';
    get('due-details').innerHTML = listaDeContas(mes);
  }
  get('announcement').textContent = [titulos[pagina], mes.nome, pagina === 'extrato' ? get('rows').textContent : ''].filter(Boolean).join(', ');
}

get('period').addEventListener('change', renderizar);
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
renderizar();
