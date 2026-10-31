# entrada

Uma base para controle de acesso por rosto. Cadastre a pessoa com três capturas, verifique ao vivo e mantenha o registro de cada decisão. Tudo roda no navegador: a câmera, os modelos e o banco não saem do aparelho.

Feito para o caso de academia, condomínio ou clube que precisa saber quem está na porta sem mandar biometria para nuvem de ninguém.

![O painel com dados de exemplo](public/previa.png)

## Base técnica

React 19, Vite, Tailwind CSS v4 e Motion. A interface é montada com os componentes de movimento do [beUI](https://beui.dev), copiados para `src/components/motion`: card, input, select, multi select, combobox, switch, radio, tabs, alert, collapsible, tooltip, avatar group, timeline, table, pagination, breadcrumb, notification stack, bottom sheet, pull to refresh, adaptive stepper, morphing search e bar chart.

## O que tem dentro

| tela | o que faz |
|---|---|
| Painel | movimento do dia, últimas leituras, gráfico de sete dias |
| Pessoas | lista com foto, unidade, qualidade do cadastro e remoção |
| Verificar | câmera ao vivo, caixa do rosto, nome, distância, liberar ou negar |
| Registros | histórico completo com filtros e exportação em CSV |
| Ajustes | limiar de decisão, retenção, backup e apagar tudo |

O cadastro é um assistente de três passos: dados, três capturas em ângulos diferentes, revisão. As capturas podem vir da webcam ou de fotos no disco.

## Como o reconhecimento funciona

Três redes pequenas, carregadas do próprio site:

1. **detector de rosto** acha a caixa do rosto (192 KB);
2. **68 pontos** alinham o rosto (352 KB);
3. **reconhecimento** transforma o rosto alinhado em 128 números (6,1 MB).

Duas fotos da mesma pessoa geram vetores próximos. A distância é euclidiana e a decisão é um limiar sobre essa distância.

Medido com dois retratos oficiais da mesma pessoa, tirados com anos de diferença, contra o retrato de outra pessoa:

| comparação | distância |
|---|---|
| mesma pessoa, foto diferente | 0,384 |
| pessoas diferentes | 0,789 |
| limiar padrão | 0,55 |

A inferência leva cerca de 200 ms por foto depois da primeira passada, que paga a compilação do shader.

## O que isto não é

**Não é controlador de fechadura.** Uma página web pode ser adulterada, então a decisão de liberar não pode sair do navegador e ser aceita por uma porta. Sistema sério decide no servidor ou no equipamento, com assinatura, e a página só captura.

**A prova de vida está reservada, não implementada.** A opção existe para o formato do banco não mudar depois. Sem desafio de piscar ou de profundidade, foto impressa passa.

**Biometria é dado pessoal sensível pela LGPD.** Artigo 5, inciso II. O uso exige finalidade específica, aviso à pessoa e, na prática, um jeito alternativo de entrar para quem não quiser cadastrar o rosto.

**A precisão não é uniforme.** Modelo mais antigo erra mais em pele escura, em mulheres e em pessoas idosas. O limiar precisa ser calibrado com gente real da população que vai usar, olhando falso positivo e falso negativo ao mesmo tempo.

Trate o repositório como um começo com a forma certa: o cadastro, a matemática da comparação, o limiar, o registro e o armazenamento local. A parte operacional e a jurídica são suas.

## Arquitetura

- React 19 com Vite e TypeScript. Sem backend e sem biblioteca de rotas: o hash é a rota.
- Tailwind CSS v4 com tokens próprios; o único código de UI é o conjunto beUI em `src/components`.
- IndexedDB para pessoas, eventos e ajustes.
- `@vladmandic/face-api` (Apache-2.0) copiada para `public/vendor` pelo build.
- Modelos copiados do pacote npm para `public/modelos`, então o site funciona offline e sem CDN.
- Interface em português do Brasil, no tom de quem trabalha na portaria.

```
src/lib/tipos.ts     tipos e padrões
src/lib/limiar.ts    distância, melhor match, decisão, confiança
src/lib/db.ts        IndexedDB, exportação e limpeza
src/lib/motor.ts     carregamento dos modelos, leitura do rosto, miniatura
src/lib/camera.ts    getUserMedia com erro em português
src/lib/estado.tsx   contexto React: carregar, salvar, recarregar
src/screens/         painel, pessoas, cadastro, verificar, registros, ajustes
src/components/      componentes beUI e o gráfico de barras
src/test/            16 testes da matemática de comparação
public/              fontes, ícone e imagem de prévia
scripts/             cópia do vendor
```

## Comandos

```
npm install
npm run dev       # http://localhost:4334, copia os modelos antes
npm run build     # checa tipos, empacota e copia os modelos
npm test          # 16 testes da matemática de comparação
npm run preview   # serve o build
```

O primeiro comando copia cerca de 7,7 MB de modelos de `node_modules`. Eles ficam fora do git de propósito.

## Licença

MIT. A biblioteca de reconhecimento é Apache-2.0, os componentes beUI são MIT e as fontes são SIL OFL-1.1. Veja [NOTICE.md](NOTICE.md).
