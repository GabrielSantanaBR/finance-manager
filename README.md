# Dobra · Caderno de caixa

Demonstração de controle financeiro da MATRIZ para uma papelaria fictícia. A visão geral reúne saldo, entradas, saídas e contas em aberto. O extrato permite explorar três meses e filtrar recebimentos e pagamentos.

![Visão geral do Caderno de caixa da Dobra](docs/capa-dobra.jpg)

Baixe o [painel em HTML](index.html?raw=1) e abra o arquivo em qualquer navegador moderno. Todos os dados, estilos e interações estão no arquivo. A [capa de portfólio](docs/capa-dobra.jpg) foi capturada da demonstração.

## Atualizar o painel

Edite a interface em `demo/` e execute `python3 scripts/build-demo.py` para regenerar `index.html`. A página pode ser publicada em qualquer subdiretório do GitHub Pages, inclusive após renomear o repositório.

A base Django original está documentada em [Arquitetura](docs/architecture.md). A rota do painel nessa aplicação também usa a nova interface.
