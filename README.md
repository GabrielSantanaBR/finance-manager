# Sistema Financeiro MATRIZ

[Demonstração no GitHub Pages](https://gabrielsantanabr.github.io/finance-manager/)

Use os dados fictícios da Papelaria Aurora para lançar e revisar receitas e despesas, pagar contas e acompanhar o saldo. O extrato permite combinar busca, categoria, tipo e ordenação e exportar o resultado em CSV. Em **Relatórios**, compare os três meses e consulte a composição das despesas. As alterações ficam na aba e podem ser reiniciadas no rodapé.

![Visão geral do Sistema Financeiro MATRIZ](https://gabrielsantanabr.github.io/finance-manager/capa-sistema-financeiro.png)

O [painel em HTML](index.html?raw=1) também funciona como arquivo independente. A publicação gera a capa diretamente da visão geral.

## Atualizar o painel

Edite a interface em `demo/` e execute `python3 scripts/build-demo.py` para regenerar `index.html`. A página pode ser publicada em qualquer subdiretório do GitHub Pages, inclusive após renomear o repositório.

A base Django original está documentada em [Arquitetura](docs/architecture.md). A rota do painel nessa aplicação também usa a nova interface.
