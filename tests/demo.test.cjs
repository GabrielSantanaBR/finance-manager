const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const base = fs.readFileSync('demo/movimentos.js','utf8') + '\n' + fs.readFileSync('demo/operacoes.js','utf8');
const ler = expressao => JSON.parse(vm.runInNewContext(base + '\nJSON.stringify(' + expressao + ')'));

test('a busca combina texto sem acentos, tipo, categoria e ordem sem alterar o extrato', () => {
  const valores = ler("selecionarMovimentos(meses[2].movimentos,'saidas','papeis','Insumos','valor')");
  assert.deepEqual(valores, [[6,'Papéis especiais','Insumos',-68000]]);
  const todos = ler("selecionarMovimentos(meses[2].movimentos,'todos','','','valor').map(x=>Math.abs(x[3]))");
  assert.deepEqual(todos, [...todos].sort((a,b)=>b-a));
});

test('revisão preserva o ID, aprovação e pagamento contabilizam a edição uma única vez', () => {
  const r = ler(`(() => {
    const fichas=fichasIniciais();
    const antes=caixa(2,consolidar(fichas));
    const nova={nome:'Reparo da prensa',valor:12345,data:26,tipo:'despesa',categoria:'Estrutura'};
    const editou=editarPendente(fichas,'revisao-1',nova);
    const aprovou=mudarEstado(fichas,'revisao-1','aprovar');
    const aberta=caixa(2,consolidar(fichas));
    const reeditou=editarPendente(fichas,'revisao-1',{...nova, valor:1});
    const pagou=mudarEstado(fichas,'revisao-1','pagar',26);
    const repetiu=mudarEstado(fichas,'revisao-1','pagar',26);
    const depois=caixa(2,consolidar(fichas));
    return [editou,aprovou,reeditou,pagou,repetiu,aberta.aPagar-antes.aPagar,depois.saldo-antes.saldo,depois.aPagar-antes.aPagar];
  })()`);
  assert.deepEqual(r,[true,true,false,true,false,12345,-12345,0]);
});

test('uma edição inválida mantém o registro original', () => {
  assert.deepEqual(ler(`(() => { const f=fichasIniciais();const x=f.find(i=>i.id==='revisao-2');const v=x.valor;
    return [editarPendente(f,x.id,{...x,valor:-1}),x.valor===v]; })()`),[false,true]);
});
