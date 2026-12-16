# WoodKun

Sistema de orçamentos para marcenaria. Next.js 15 (App Router) + React 19, Tailwind 4 + shadcn, Drizzle ORM + MySQL, react-hook-form + zod, TanStack Query (React Query).

## Comandos

- `cp .env.example .env` — cria o `.env` local (primeira vez)
- Para instalar pacotes use `npm install <pacote> --legacy-peer-deps`: o `better-auth` declara o SvelteKit como dependência opcional (pede TypeScript 6), o que conflita com o ESLint do projeto. O SvelteKit não é usado aqui.
- `docker compose up -d` — sobe o MySQL (porta **3307**, banco `woodkun`)
- `npm run dev` — servidor de desenvolvimento (Turbopack)
- `npm run db:generate` — gera migration a partir de `src/db/schema.ts` (commitar a pasta `drizzle/`)
- `npm run db:migrate` — aplica as migrations
- `npm run db:seed` — insere dados de exemplo (só em tabelas vazias)
- `npm run db:studio` — interface para ver o banco
- `npm test` — testes unitários (Vitest); `npm run test:watch` fica rodando a cada alteração
- `npm run test:e2e` — testes e2e (Playwright), num banco e servidor próprios; `npm run test:e2e:ui` abre a interface do Playwright

## Servidor de desenvolvimento

- Antes de subir um servidor de teste, verificar se já existe um `next dev` rodando neste projeto (`ps -eo command | grep "next dev"`). Se existir, **testar nele** (normalmente `localhost:3000`) em vez de subir outro: dois servidores na mesma pasta `.next` corrompem os arquivos um do outro (erros como `Cannot read properties of undefined (reading 'call')` ou `Cannot find module './vendor-chunks/...'`).
- Pelo mesmo motivo, não rodar `npm run build` enquanto um `next dev` estiver rodando.
- O Turbopack às vezes não percebe uma alteração (já aconteceu com `layout.tsx` e `globals.css`): se o HTML/CSS servido não tiver a mudança, nem com `touch` no arquivo, reinicie o `next dev`.
- **Dados de teste**: o banco e a pasta `storage/uploads` são os mesmos que o usuário usa. Ao testar, crie registros identificáveis (prefixo `TESTE`) e limpe **só eles** (`where name like 'TESTE%'`, ids/arquivos específicos). Nunca `delete from <tabela>` sem filtro, `truncate` ou apagar a pasta de uploads inteira; antes de mexer numa tabela de uma linha só (`company_settings`), confira o conteúdo e restaure o valor original.
- O shell é zsh: variáveis sem aspas **não** são divididas em várias palavras (`J="-b arquivo"; curl $J` passa um argumento só). Em scripts de teste, passe cada argumento separado e entre aspas.

## Regras de código

Conferidas pelo ESLint (`npm run lint`, também no CI); `npm run lint -- --fix` corrige a ordem dos imports.

- **Arquivos com no máximo 200 linhas de código** (linhas em branco e comentários não contam). Passou disso, divida por responsabilidade: componentes em arquivos próprios, hooks (`useXForm.ts`), constantes/tipos, helpers.
- **Um componente React por arquivo**, com o nome do componente (`QuoteSummary.tsx`). Utils, services e hooks continuam agrupados por entidade (`format.ts`, `quoteService.ts`, `useQuotes.ts`). Ao dividir um módulo usado em outros lugares, o arquivo original pode reexportar o que saiu dele, para os imports não mudarem.
- **Sem cast de tipo**: nada de `x as Tipo` nem `x!`. Use checagens de verdade: `if`, type guards (`function isTab(v: string): v is Tab`), generics, `satisfies`, `z.parse`. `as const` é permitido. Quando for inevitável (tipagem de biblioteca), `// eslint-disable-next-line <regra> -- <motivo>` na linha, com o motivo escrito.
- **Sem `any`** e **sem `console.log`** (`console.warn`/`console.error` são permitidos; os scripts `seed.ts` e `createUser.ts` podem usar `console.log`).
- **Imports em três blocos** separados por linha em branco, cada um em ordem alfabética: bibliotecas (`react`, `next/…`), depois `@/…`/`@e2e/…`, depois relativos (`./…`). Sem importar o mesmo módulo duas vezes.
- Os componentes do shadcn (`src/components/shadcn/`) são código de biblioteca e ficam fora das regras de tamanho, de um componente por arquivo e de cast.

## Testes

Os testes ficam numa pasta `__tests__` **ao lado do código que testam**, uma por módulo; o tipo de teste é dado pelo final do nome:

| Tipo | Ferramenta | Nome | Exemplo |
|---|---|---|---|
| Unitário | Vitest | `*.test.ts(x)` | `src/utils/__tests__/pricing.test.ts`, `src/schemas/__tests__/quote.test.ts` |
| E2E | Playwright | `*.e2e.ts` | `src/app/(modules)/orcamentos/__tests__/orcamentos.e2e.ts` |

- Um arquivo de teste por arquivo testado (unitário: mesmo nome, `pricing.ts` → `pricing.test.ts`) ou por tela (e2e: nome do módulo). Importe o código testado por caminho relativo (`../pricing`).
- `describe`/`it`/`test` e mensagens em **português**, descrevendo a regra (`"não deixa o desconto passar do subtotal"`).
- **Unitários** testam lógica pura (utils, schemas, constants). Sem banco, sem rede: se a lógica estiver dentro de um service que acessa o banco, extraia para uma função pura em `src/utils` (ex.: `copyTitle`). Rodam no fuso de Brasília (`vitest.config.mts`).
- **E2E** testam o fluxo na tela, com tudo de verdade (API, banco, login). A infraestrutura fica em `e2e/` (importada como `@e2e/...`):
  - `e2e/global.setup.ts` roda antes de tudo: cria/zera o banco `woodkun_e2e` (mesmo MySQL do `.env`; `E2E_DATABASE_URL` substitui), aplica as migrations, cria o administrador (`E2E_ADMIN`) e salva a sessão. Os testes já começam logados; para testar deslogado, `test.use({ storageState: { cookies: [], origins: [] } })`.
  - O Playwright sobe um servidor próprio na porta **3100**, com pasta de build `.next-e2e` e uploads em `storage/uploads-e2e`: dá para rodar com o `next dev` aberto, e os testes nunca tocam nos dados de desenvolvimento.
  - Crie os dados que o teste precisa pela API (`e2e/api.ts`: `createCustomer`, `createMaterial`, `createQuote`…) e use a tela só para o que está sendo verificado. Nomes únicos por teste (ex.: "Cliente E2E Duplicar"), porque o banco é zerado só no início da execução, não entre testes.
  - **CI** (`.github/workflows/ci.yml`, GitHub Actions) em todo push na main e pull request: lint, `tsc`, unitários e e2e com um MySQL 8 estrito. Se o e2e falhar, o relatório do Playwright (trace e screenshots) fica nos artefatos da execução.
  - Localize elementos como o usuário vê: `getByRole`, `getByLabel` (com `exact: true` quando o rótulo é parte de outro, ex.: "Senha" × "Mostrar senha"), `getByText`. Nada de classes CSS.

## Idioma

- **Código em inglês**: nomes de arquivos, variáveis, funções, componentes, tipos, props e chaves de objetos (`saveMaterial`, `MaterialsTable.tsx`, `unitPrice`).
- **Banco em inglês**: tabelas e colunas em inglês, snake_case (`materials`, `unit_price`).
- **Português** apenas no que o usuário vê ou lê:
  - textos da interface e mensagens de validação/erro;
  - **pastas de rota das telas**, porque viram a URL (`/materiais`, `/clientes`, `/materiais/cadastro`);
  - comentários no código.
- Rotas da **API** ficam em inglês (`/api/materials`), pois não são vistas pelo usuário.

## Rotas e telas

Cada módulo segue o mesmo padrão de URL:

- `/<modulo>` — listagem
- `/<modulo>/cadastro` — cadastro de um novo registro
- `/<modulo>/cadastro?id=1` — edição do registro 1

O Início (`/`) é só o painel de indicadores; projetos e orçamentos seguem o padrão (`/projetos`, `/orcamentos` e `/orcamentos/cadastro?id=`). `/orcamentos/cadastro?projeto=<id>` (com ou sem `id`) abre o orçamento vindo da tela do projeto: o novo já nasce nele e "Salvar e voltar"/"Cancelar" voltam ao projeto.

Não criar rotas dinâmicas `[id]` para edição: a página `cadastro/page.tsx` lê `searchParams.id`, busca o registro (chamando `notFound()` se o id for inválido ou não existir) e passa para o mesmo formulário.

## Arquitetura

Fluxo dos dados (use materiais como referência):

```
tela (client) → hook React Query → apiFetch → API REST → service → Drizzle → MySQL
```

| Camada | Onde | O que faz |
|---|---|---|
| Schema | `src/schemas/<entity>.ts` | schema zod + tipo `<Entity>Input`. Usado no form E na API |
| Service | `src/services/<entity>Service.ts` | único lugar que acessa o banco para a entidade. Só no servidor |
| API | `src/app/api/<entities>/route.ts` e `[id]/route.ts` | valida com o schema e chama o service |
| Hooks | `src/hooks/queries/use<Entities>.ts` | `useQuery`/`useMutation` que chamam a API |
| Tela | `src/app/(modules)/<modulo>/` | componentes que usam os hooks |

- **Não usar server actions** nem acessar `db`/services a partir de páginas e componentes; todo dado passa pela API.
- **Não usar `fetch` direto nos componentes**: sempre via hook em `src/hooks/queries/`, usando `apiFetch` de `src/utils/apiClient.ts` (lança `ApiError` em respostas 4xx/5xx).
- Mutations invalidam a chave da entidade (`invalidateQueries({ queryKey: ["materials"] })`) no `onSuccess`, e também a de entidades cujos dados dependem dela (ex.: salvar material invalida `["products"]`, porque o preço do produto vem dos materiais).
- Tipos de resposta usam `Json<T>` (datas viram string no JSON).

### API REST

| Método | Rota | Sucesso | Erros |
|---|---|---|---|
| GET | `/api/<entities>` | 200 lista | |
| POST | `/api/<entities>` | 201 registro criado | 400 |
| GET | `/api/<entities>/:id` | 200 registro | 404 |
| PUT | `/api/<entities>/:id` | 200 registro atualizado | 400, 404 |
| DELETE | `/api/<entities>/:id` | 204 | 404, 409 (em uso) |

- Erros sempre como `{ error: string }`; validação (400) também traz `fieldErrors` (`z.flattenError`), que o form exibe embaixo de cada campo.
- Helpers em `src/utils/api.ts`: `parseId`, `parseBody` (lê JSON + valida), `notFound`. Em vez de `!`, use `ensure(valor, mensagem)` (lança erro se for null/undefined) e `requireEnv("NOME")` para variáveis de ambiente (`src/utils/ensure.ts`).

### Estrutura de um módulo (tela)

```
materiais/
  page.tsx                  listagem (só estrutura; dados vêm do hook)
  cadastro/page.tsx         lê ?id= e passa para o form
  _components/
    <Entity>Form.tsx        busca o registro (se ?id=), mostra loading/erro, form com react-hook-form + zodResolver
    <Entities>Table.tsx     usa o hook de listagem, mostra skeleton/erro e o DataTable
    columns.tsx             colunas do TanStack Table (ações de excluir usam o hook de mutation)
```

- Botões da listagem (ex.: "Novo …") vão na prop `toolbarActions` do `DataTable`, na mesma linha da busca.
- Ações de cada linha com `RowActions` + `RowActionLink`/`RowActionButton` (`src/components/data_table/_components/RowActions.tsx`): ícones cinza que ganham cor no hover (`destructive` para excluir). A coluna `actions` tem cabeçalho `sr-only` e `meta: { align: "right" }`.
- Colunas de valores/quantidades usam `meta: { numeric: true }` (direita + `tabular-nums`, cabeçalho ordenável com o ícone à esquerda); `meta: { align }` para outros alinhamentos.

### Formulários

- Use `Field` (rótulo + campo + erro), `FormSection` (bloco com título; `actions` põe botões à direita do título), `Select` (react-select com busca, no visual do sistema), `DatePicker` (calendário; valor "AAAA-MM-DD", aceita `presets` de prazo), `PasswordInput` (senha com olho) e `AddressFields` de `src/components/form/`; não recriar esses componentes dentro do módulo.
- `AddressFields` (endereço + busca de CEP) usa `useFormContext`: o form precisa estar dentro de `<FormProvider {...form}>` e ter os campos de `addressFields`.
- Validações de contato e endereço ficam em `src/schemas/common.ts` (`contactFields`, `addressFields`); reaproveitar com spread no schema da entidade.
- Botões de formulário via `FormActions`: "Salvar" (submit/Enter) fica na página; num cadastro novo faz `router.replace` para `?id=` do registro criado (com `key` no componente do form para remontar com os dados salvos); numa edição faz `reset(values)`. "Salvar e voltar" vai para a listagem. Os hooks de salvar fazem `setQueryData` do detalhe para a edição abrir sem carregando.
- Todo `<form>` usa `noValidate`: quem valida é o zod (mensagens em português embaixo do campo). Sem isso, atributos como `min`/`type="email"` fazem o navegador barrar o envio antes do react-hook-form, com balões próprios (e, em abas escondidas, sem mostrar nada).
- Listas dentro do form (ex.: materiais do produto) usam `useFieldArray`; valores calculados ao vivo usam `useWatch`.
- Datas: sempre o `DatePicker` (nunca `<input type="date">`), ligado com `Controller`. As cores do calendário ficam no fim do `globals.css`, com `body .rdp-root` (o CSS da biblioteca carrega depois e usa os mesmos seletores).
- Selects: sempre o `Select` ou, para várias opções, o `MultiSelect` (nunca `<select>` nativo). Em barras de filtro use `MultiSelect` com `summary` (texto resumido em vez de etiquetas). Em formulários, ligue com `Controller` (não funciona com `register`). A busca liga sozinha com mais de 8 opções; force com `searchable` em listas que crescem (clientes, materiais, produtos). Valores são texto: converta ids numéricos com `String()` / `Number()`.
- Campos opcionais trafegam como `""` no form e na API; o service converte `""` em `null` antes de salvar.
- Erros de campo da API (400): no `onError` do salvar, `setApiFieldErrors(form.setError, schema, error)` (`src/components/form/`) mostra cada erro embaixo do campo e devolve os campos marcados (para abrir a aba com erro). UF salva (texto ou `null`) vira valor do form com `stateOrEmpty`.
- Máscaras em `src/utils/masks.ts` (`maskPhone`, `maskDocument`, `maskZipCode`), aplicadas com `{...withMask(register("campo"), mask)}`.
- CPF/CNPJ validados com `isValidDocument` (`src/utils/documents.ts`), que confere os dígitos verificadores.
- Busca de endereço por CEP: hook `useZipCodeLookup` (ViaCEP).

## Migrations

- Nunca apagar ou editar uma migration já commitada; toda mudança no schema gera uma migration nova (`npm run db:generate -- --name <descricao>`).
- Para renomear ou trocar colunas sem o `drizzle-kit` parar com uma pergunta interativa, divida em duas migrations: primeiro só adiciona as colunas novas, depois só remove as antigas.
- MySQL 8 não deixa mudar `NULL`/`NOT NULL` de coluna que faz parte de uma chave estrangeira (erro 1832), e o `drizzle-kit` gera só o `MODIFY`: edite a migration gerada para `DROP FOREIGN KEY`, `MODIFY COLUMN` e `ADD CONSTRAINT ... FOREIGN KEY` de novo, nessa ordem.
- Teste toda migration nova num banco vazio (`create database woodkun_migtest`, `DATABASE_URL` apontando para ele, `npm run db:migrate`, depois `drop database`) e confira o código de saída: uma migration que falha no meio deixa as instruções anteriores aplicadas e não é registrada. O CI faz isso em todo push (o setup do e2e migra um banco do zero).
- As migrations do desenvolvimento foram unificadas em `0000_init.sql` (dez/2026, antes da primeira produção). Daqui em diante vale a regra acima: migrations novas, nunca editar as commitadas.

## Dados

- Dinheiro sempre `decimal(10,2)` com `mode: "number"`, nunca `float`.
- Itens de orçamento guardam cópia de descrição, unidade e preço do momento; não depender do preço atual do material. Cada item é `MATERIAL` (com `materialId`) ou `PRODUCT` (com `productId`, unidade `UN` e preço = preço calculado do produto).
- Toda mudança de status (e a criação) grava uma linha em `quote_status_history` com data e quem fez (nome copiado), dentro da mesma transação do orçamento. Os services de orçamento recebem um `Actor` (usuário logado), que as rotas recebem do `withAuth` (terceiro argumento do handler, `user`).
- Total do orçamento = subtotal dos itens − desconto em R$ (`calculateQuoteTotal`); o desconto não pode passar do subtotal.
- **Projetos**: todo orçamento pertence a um projeto (`quotes.project_id`, obrigatório), e o **cliente fica só no projeto** (o orçamento não tem `customer_id`; `listQuotes`/`getQuote` devolvem `customerId`/`customerName` pelo projeto). Um projeto agrupa os orçamentos de um cliente, normalmente um por ambiente, cada um com o próprio status.
- O status do projeto **não é salvo**: `getProjectStatus` (`src/db/constants.ts`) calcula a partir dos status dos orçamentos (sem orçamentos / em negociação / fechado parcial / fechado / perdido). Totais orçado/aprovado também são calculados (`projectService`).
- Status **Substituído** (`superseded`): versão antiga de um orçamento (ex.: o original depois de duplicar e ajustar). Continua na lista do projeto, mas fica fora do status do projeto, dos totais (`activeCount`/`quotedTotal`), do "orçado" do Início e da seleção padrão da proposta (como os recusados).
- O form do orçamento escolhe cliente e projeto; `projectId: null` + `newProjectName` cria o projeto na mesma transação do orçamento (`resolveProjectId`). A API recusa projeto de outro cliente (400 em `projectId`). Projeto com orçamentos não pode ser excluído (409). Desconto continua por orçamento (não há desconto no projeto).
- Tela do projeto salvo: cabeçalho só leitura (nome, status, cliente, endereço da obra), abas "Orçamentos" (padrão) e "Dados do projeto" e a lateral fixa com o resumo; os botões de salvar ficam na lateral e só aparecem na aba de dados (o `<form>` envolve abas e lateral). Projeto novo mostra só o formulário. As abas seguem o padrão de Configurações (`forceMount` + `KEEP_MOUNTED_TAB_CLASS` de `tabs.tsx`).
- Tela do cliente salvo: abas "Dados do cliente" (o formulário) e "Projetos (n)" (projetos do cliente, filtrados de `useProjects`, e "Novo projeto" para `/projetos/cadastro?cliente=<id>`, que já abre com o cliente escolhido).
- Tela do orçamento: "Dados do orçamento" (cliente, projeto, título, status, validade) fica fixo no topo; abaixo, abas "Itens" (padrão), "Condições e observações" e "Histórico" (só orçamento salvo); a lateral tem Resumo, botões e Exportar. Orçamento salvo tem título "Projeto › Orçamento" (o projeto é link; se o nome do projeto for igual ao título, mostra só o título). Ao salvar com erro numa aba fechada, abre a primeira aba com erro e a aba mostra um ponto vermelho (`TABS`/`tabHasError`, mesmo padrão de Configurações).
- **Duplicar orçamento**: `POST /api/quotes/:id/duplicate` (`duplicateQuote`) cria a cópia no mesmo projeto com os mesmos itens **e preços** do original (não atualiza para o preço atual), desconto, condições e observações; status rascunho com histórico próprio; validade = hoje + validade padrão da empresa (sem padrão, a do original). Título "X (cópia)", "X (cópia 2)"… sem repetir dentro do projeto. Na tela, use `useDuplicateQuoteAction` + `DuplicateQuoteDialog` (listagem e projeto: toast com "Abrir"; no orçamento: abre a cópia). O diálogo oferece **substituir o original** (`supersedeOriginal`, já marcado): na mesma transação o original vira Substituído, com histórico; só para rascunho, enviado ou recusado (`canBeSuperseded`), a API devolve 400 para aprovado.
- **Atualizar preços** (aba Itens, só orçamento em rascunho): `planPriceUpdate` (`src/utils/priceUpdates.ts`) compara cada item com o preço atual do material/produto; o `PriceUpdateDialog` mostra antes/atual/diferença e o novo subtotal, e aplicar só troca os valores no form (vale ao salvar). Itens sem cadastro atual mantêm o preço. Links do projeto para o orçamento levam `&projeto=` para o voltar retornar ao projeto.
- Salvar orçamento invalida `["projects"]`; salvar projeto ou cliente invalida `["quotes"]` (nomes aparecem nas listagens).
- Fuso e `sql_mode`: toda conexão do app roda `SET time_zone = '+00:00', sql_mode = <estrito>` (`src/db/index.ts`). O Drizzle lê/grava `timestamp` assumindo UTC; o modo estrito faz o MySQL recusar dados inválidos em vez de gravar `0`/texto cortado (o container local sobe com `NO_ENGINE_SUBSTITUTION`, não estrito). O container não tem volume nomeado: não recrie (`docker compose down`, mudar o `docker-compose.yml`) sem backup, os dados ficam num volume anônimo. Não criar conexões fora do `db` exportado. Na tela, horários são convertidos para o fuso do navegador (`formatDateTime`).
- Colunas `date` usam `{ mode: "string" }` ("AAAA-MM-DD"), para o dia não mudar por fuso horário; formatar com `formatDate` (`src/utils/format.ts`).
- Enums e labels de exibição ficam em `src/db/constants.ts` (sem importar Drizzle, para poder usar em componentes client).
- Formatação de valores: `formatCurrency` em `src/utils/format.ts`.
- Cálculos de preço só pelas funções de `src/utils/pricing.ts` (`roundMoney`, `calculateMaterialsCost`, `calculatePrice`), usadas tanto na API quanto na prévia do formulário. Nunca arredondar com `Math.round(x * 100) / 100` direto (erra centavos por causa do ponto flutuante).
- Preço de produto não é salvo: é calculado a partir do preço atual dos materiais + margem de lucro.

## Configurações da empresa

- Tabela `company_settings` com uma linha só (id = 1), salva com upsert (`onDuplicateKeyUpdate`). API: `GET /api/company` (devolve `null` se não configurada) e `PUT /api/company`. Tela em `/configuracoes`, aberta pelo botão de engrenagem no cabeçalho.
- O PDF usa nome, contato, endereço e logo da empresa; sem empresa, mostra o cabeçalho do WoodKun.
- Condições padrão (validade em dias, forma de pagamento, prazo de entrega) ficam na empresa e são **copiadas** para o orçamento novo (validade = hoje + N dias), como os preços: mudar o padrão não altera orçamentos já feitos. Saem no PDF (bloco "Condições") e no CSV.
- `GET /api/company` é liberado para qualquer usuário logado (o orçamento novo precisa das condições); `PUT` só com `company: ["write"]`.
- O logo enviado é convertido para PNG e reduzido com `sharp` antes de ir para o PDF (o react-pdf não lê WebP). O tamanho no PDF é calculado pela proporção real da imagem (`objectFit`/`objectPosition` do react-pdf não funcionaram de forma confiável).

## Imagens

- Upload por `POST /api/uploads` (multipart, campo `file`), servido por `GET /api/uploads/:fileName`. Arquivos em `storage/uploads/` (fora do git e fora de `public/`, que em produção só serve o que existia no build).
- Só JPG, PNG e WebP até 5 MB, conferidos pelos bytes do arquivo (não pela extensão). Nome gerado com `randomUUID()`; o nome é validado por regex antes de ler do disco (evita path traversal).
- O campo `imageUrl` usa `imageUrlSchema` (`src/schemas/common.ts`): só `""` ou URLs do nosso upload.
- Os services apagam o arquivo antigo (`deleteImage`) ao trocar/remover a imagem e ao excluir o registro.
- No form: `ImageUpload` ligado com `Controller`; nas tabelas: `Thumbnail` (`next/image`, gera miniatura).

## Login e permissões (Better Auth)

- Configuração em `src/services/auth.ts` (email e senha, `disableSignUp`, plugin `admin` com os papéis, `nextCookies()` por último). Tabelas `users`, `sessions`, `accounts`, `verifications` (`usePlural`); ids de usuário são strings.
- Papéis e permissões em `src/utils/permissions.ts` (`admin`, `purchasing`, `sales`). Ver dados = qualquer logado; `write` = criar/editar/excluir. Para mudar o que cada papel faz, edite só esse arquivo.
- **Toda rota da API usa `withAuth`** (`src/utils/api.ts`): `withAuth(handler)` exige login (401); `withAuth(handler, { materials: ["write"] })` exige a permissão (403). O handler recebe `(request, context, user)`, com o usuário logado. Exceções: `/api/auth/[...all]` (Better Auth) e `GET /api/uploads/:fileName` (o `next/image` busca sem cookies; nomes são UUIDs).
- Telas: o layout `(modules)` checa a sessão no servidor (`getCurrentUser`) e redireciona para `/login`; é a única exceção à regra "dados só pela API". Ele passa o usuário ao `UserProvider`; nas telas use `useCan(permission)` ou `<Can permission={...} fallback={<NoPermission />}>` para esconder botões e bloquear cadastros.
- Usuários são gerenciados pelo `authClient.admin.*` (hooks em `src/hooks/queries/useUsers.ts`). Erros do Better Auth vêm em inglês: traduza em `AUTH_ERROR_MESSAGES` (`useAuth.ts`) e use `throwIfAuthError`.
- O plugin admin não aplica `minPasswordLength` ao criar usuário/redefinir senha; o hook `before` em `auth.ts` faz essa validação. O administrador não pode mudar o próprio papel, se bloquear ou se excluir, e o último administrador ativo não pode perder o papel.
- 401 com a tela aberta (sessão venceu): o `QueryProvider` manda para `/login?next=…`.
- Primeiro administrador em produção: `npm run user:create` (aceita `--name --email --password --role`).

## Gráficos e painel

- Gráficos com ECharts pelo componente `EChart` (`src/components/charts/EChart.tsx`), que registra só os módulos usados (`registerEChartsModules`) e desenha em SVG. Novo tipo de gráfico: registre o módulo lá e acrescente o tipo da opção em `EChartOption`.
- Cores dos gráficos em `CHART_COLORS` (hexadecimal; o ECharts não lê variáveis CSS). Antes de criar uma cor nova de série, valide com o script do skill de dataviz (separação ≥ 8 com daltonismo e ≥ 15 em visão normal; contraste ≥ 3:1). Cores de status (verde/vermelho) não são usadas como série.
- Todo gráfico tem legenda (2+ séries), tooltip e uma visão em tabela com os mesmos números.
- Indicadores do Início: `GET /api/dashboard` (`dashboardService`). Comparações do mês em andamento são com o **mesmo período** do mês anterior. "Orçado" usa a data de criação; "aprovado" e a taxa de aprovação usam a data da mudança de status (`quote_status_history`, via `approvedAt`/`rejectedAt` do `listQuotes`). Salvar/excluir orçamento invalida `["dashboard"]`. O card "Projetos em negociação" lista os projetos com orçamentos em rascunho/enviados, pelo valor em aberto (5 primeiros + link para todos).

## Exportação (PDF e CSV)

- Gerada no servidor: `src/services/quotePdf.tsx` (`renderQuotePdf`/`renderProjectPdf`, com `@react-pdf/renderer`) e `src/services/quoteCsv.ts`, servidos por `/api/quotes/:id/pdf` (`Content-Disposition: inline`) e `/api/quotes/:id/csv` (`attachment`). Na tela, são links `<a href>` comuns (não `fetch`).
- **PDF do projeto (proposta)**: `/api/projects/:id/pdf?quotes=1,2` (`renderProjectPdf`), com resumo dos ambientes, total da proposta e o detalhe de cada orçamento. Sem `?quotes=` entram todos menos os recusados; ids de outros projetos são ignorados (400 se não sobrar nenhum). Validade = a mais próxima entre os ambientes; condições iguais em todos saem uma vez no fim, senão por ambiente. As observações do **projeto** não saem no PDF (são internas); as do orçamento saem. Na tela do projeto, os orçamentos são marcados com `Checkbox` (recusados começam desmarcados).
- Os dois PDFs mostram "Local da obra" (endereço do projeto) ao lado do cliente quando ele é preenchido e diferente do endereço do cliente. As partes (`Header`, `Parties`, `ItemsTable`, `Totals`, `TermsBlock`…, os documentos e `styles.ts`) ficam em `src/services/pdf/`, uma por arquivo; nome de arquivo com `exportFileName`.
- CSV no padrão do Excel pt-BR: separador `;`, decimal com vírgula, BOM UTF-8 no início e campos com `;`, aspas ou quebra de linha entre aspas.
- PDF: cores em hexadecimal (o PDF não lê as variáveis CSS), logo reduzido em `public/assets/Logotipo-WoodKun-pdf.png` (não usar os PNGs originais, que têm ~1,5 MB) e hifenização desligada.

## Feedback e animação

- Diálogos com `Dialog` (`src/components/shadcn/dialog.tsx`, Radix) quando a ação precisa de escolha ou prévia (duplicar, atualizar preços). Para confirmações simples de excluir, `confirm()` continua.
- Toasts com Sonner (`import { toast } from "sonner"`; `<Toaster />` no layout raiz): `toast.success` ao salvar/excluir/bloquear, `toast.error` para erros de ações sem formulário (ex.: excluir algo em uso). Nunca `alert()`. Erros de validação continuam embaixo do campo.
- Animações curtas (150–300 ms) com `tw-animate-css` (`animate-in fade-in …`): troca de tela no `(modules)/template.tsx`, corpo da tabela (key = linhas exibidas), menus, calendário, abas e o painel. `prefers-reduced-motion` desliga tudo (regra no fim do `globals.css`).

## Estilo

- Cores definidas como tokens no `:root` de `src/styles/globals.css`. Usar os tokens do shadcn (`bg-primary`, `border-border`, `text-muted-foreground`, `bg-card`…), não cores fixas do Tailwind nem as classes antigas `wood-*`.
- Cores de status: `success` (verde), `info` (azul), `destructive` (vermelho) e `muted`, ex.: `bg-success/10 text-success`.
- Layout de aplicativo: o `(modules)/layout.tsx` ocupa a altura da tela (`h-svh overflow-hidden`) e só a área de conteúdo rola; sidebar e cabeçalho ficam fixos. Não colocar outro `<main>` dentro do `SidebarInset` (ele já é o `<main>`).
- Sidebar escura (marrom café), conteúdo em creme suave, tabelas e inputs em branco (`bg-card`), marrom (`primary`) só para destaque.
