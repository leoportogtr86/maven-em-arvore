# Maven em Árvore

[**Abrir no GitHub Pages**](https://leoportogtr86.github.io/maven-em-arvore/)

Descubra por onde cada dependência entrou no grafo resolvido pelo Maven. Abra o exemplo interativo ou carregue um relatório JSON. Ao clicar numa biblioteca, o painel mostra toda a cadeia desde o módulo até aquela ocorrência.

## Gerar um relatório

Execute no diretório do módulo, com as mesmas configurações e perfis usados normalmente no projeto:

```sh
mvn org.apache.maven.plugins:maven-dependency-plugin:3.7.0:tree -DoutputType=json -DoutputFile=dependencias.json
```

Abra o `dependencias.json` no app. O plugin passou a oferecer JSON na versão 3.7.0; o comando usa essa versão explicitamente. Consulte a [documentação do Apache Maven](https://maven.apache.org/plugins/maven-dependency-plugin/tree-mojo.html). Em projetos multimódulo, gere e explore a árvore de um módulo por arquivo. O app não recebe `pom.xml` e não simula resolução de dependências ou regras de seleção de versão.

Na busca, digite artefato, grupo ou versão. Você pode filtrar pelo escopo e a árvore mantém os ancestrais visíveis para mostrar de onde o resultado veio. Ocorrências repetidas em caminhos diferentes não são unificadas. O painel permite copiar o caminho completo.

## Privacidade e limites

O relatório é lido localmente; não há uploads, conta, API externa ou armazenamento de relatórios entre recargas. Só são aceitos arquivos de até 5 MB, árvores de até 15 mil nós e profundidade 100. Para árvores grandes, o app mostra as linhas em lotes.

## Estrutura

- `src/model.js`: validação, hierarquia com [D3 Hierarchy](https://github.com/d3/d3-hierarchy), filtros e formatação de coordenadas.
- `src/view.js`: renderização da árvore e do painel de caminho. Valores do relatório são inseridos como texto.
- `src/main.js`: importação via File API, estado da tela, eventos e cópia.
- `src/demo.js`: dados sintéticos de demonstração, sem vínculo com projetos pessoais ou de trabalho.
- `test/model.test.js`: testes do formato, busca, escopos, ancestrais, caminhos repetidos e limites.

## Desenvolvimento

```sh
npm ci
npm test
npm run dev
npm run build -- --outDir docs
```

O Pages publica `main /docs`. Código do app sob MIT; avisos de dependências empacotadas em `docs/dependencias.txt`.
