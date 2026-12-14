<p align="center">
  <img src="public/assets/Logo-Transparente-WoodKun.png" alt="WoodKun" width="160" />
</p>

<h1 align="center">WoodKun</h1>

<p align="center">Sistema de orçamentos para marcenaria</p>

---

O WoodKun ajuda a montar orçamentos de móveis planejados a partir dos materiais usados. Você cadastra os materiais com o preço por unidade, metro ou m², monta produtos (como uma escrivaninha) a partir desses materiais e usa materiais e produtos para montar orçamentos para seus clientes, exportando em PDF ou CSV. Os orçamentos ficam agrupados em projetos (ex.: "Casa da Kamile", com um orçamento para o quarto e outro para a sala).

## Funcionalidades

| Módulo | Status |
|---|---|
| Materiais: listagem, cadastro, edição e exclusão | ✅ Pronto |
| Clientes: listagem e cadastro, com busca de endereço pelo CEP, validação de CPF/CNPJ e os projetos do cliente | ✅ Pronto |
| Produtos: cadastro com lista de materiais e cálculo do valor final | ✅ Pronto |
| Projetos: agrupam os orçamentos de um cliente (um por ambiente), com endereço da obra, totais orçado/aprovado e status calculado | ✅ Pronto |
| Orçamentos: itens (materiais ou produtos) com preço congelado, quantidade e valor editáveis, desconto e status | ✅ Pronto |
| Início: painel (orçado e aprovado no mês, aguardando resposta, taxa de aprovação, gráfico mensal, orçamentos vencendo, projetos em negociação) | ✅ Pronto |
| Orçamentos: listagem com busca e filtro por status, histórico de mudanças de status | ✅ Pronto |
| Exportação de orçamentos em PDF e CSV | ✅ Pronto |
| Proposta do projeto em PDF (ambientes escolhidos, resumo e total geral) | ✅ Pronto |
| Duplicar orçamento (nova versão no mesmo projeto, com os mesmos itens e preços) e status "Substituído" para a versão antiga | ✅ Pronto |
| Imagens de materiais e produtos | ✅ Pronto |
| Configurações da empresa (dados e logo no cabeçalho do PDF, condições padrão do orçamento) | ✅ Pronto |
| Login, usuários e papéis (Administrador, Compras, Vendas) | ✅ Pronto |

## Tecnologias

- [Next.js 15](https://nextjs.org) (App Router) e React 19
- [Tailwind CSS 4](https://tailwindcss.com) e [shadcn/ui](https://ui.shadcn.com)
- [Drizzle ORM](https://orm.drizzle.team) com MySQL 8
- [TanStack Query](https://tanstack.com/query) para buscar e atualizar dados
- [TanStack Table](https://tanstack.com/table) para as listagens
- [Apache ECharts](https://echarts.apache.org) para os gráficos
- [React Hook Form](https://react-hook-form.com) e [Zod](https://zod.dev) para formulários e validação
- [Better Auth](https://www.better-auth.com) para login, sessões e papéis

## Como rodar

**Pré-requisitos:** Node.js 20+ e Docker.

```bash
# 1. Instale as dependências
npm install

# 2. Crie o arquivo de variáveis de ambiente e gere o segredo do login
cp .env.example .env
#    troque BETTER_AUTH_SECRET no .env pelo resultado de:
openssl rand -base64 32

# 3. Suba o MySQL (porta 3307)
docker compose up -d

# 4. Crie as tabelas e insira dados de exemplo (inclui um administrador de desenvolvimento)
npm run db:migrate
npm run db:seed

# 5. Inicie o servidor
npm run dev
```

Acesse [http://localhost:3000](http://localhost:3000), entre com **admin@woodkun.dev** / **woodkun123** (só para desenvolvimento) e preencha os dados da sua marcenaria em **Configurações** (ícone de engrenagem no topo): eles aparecem no cabeçalho dos orçamentos em PDF.

> O MySQL usa a porta **3307** para não conflitar com outro MySQL que já esteja rodando na 3306.

> Rode só **um** `npm run dev` por vez nesta pasta: dois servidores Next escrevendo na mesma `.next` corrompem os arquivos um do outro.

> As imagens enviadas ficam em `storage/uploads/` (fora do git). Em produção, essa pasta precisa ser persistente (volume/disco), senão as imagens somem a cada deploy.

## Scripts

| Comando | O que faz |
|---|---|
| `npm run dev` | Servidor de desenvolvimento (com Turbopack) |
| `npm run build` | Build de produção |
| `npm run lint` | Verifica o código com ESLint (projeto inteiro) |
| `npm test` | Roda os testes unitários (Vitest) |
| `npm run test:e2e` | Roda os testes e2e (Playwright) num banco (`woodkun_e2e`) e servidor (porta 3100) separados. Na primeira vez: `npx playwright install chromium` |
| `npm run db:generate` | Gera uma migration a partir das mudanças em `src/db/schema.ts` |
| `npm run db:migrate` | Aplica as migrations pendentes no banco |
| `npm run db:seed` | Insere materiais e clientes de exemplo (só em tabelas vazias) |
| `npm run db:studio` | Abre o Drizzle Studio para visualizar o banco |
| `npm run user:create` | Cria um usuário pelo terminal (use para o primeiro administrador em produção) |

Todo push na `main` e todo pull request rodam lint, tipos e testes (unitários e e2e) no GitHub Actions.

## Arquitetura

Toda leitura e escrita de dados passa por uma API REST:

```
Tela → hook do React Query → API REST → service → Drizzle → MySQL
```

```
src/
├── app/
│   ├── (modules)/          telas do sistema (/, /orcamentos, /clientes…)
│   └── api/                rotas da API REST (/api/materials…)
├── components/             componentes compartilhados (DataTable, shadcn)
├── db/                     schema do banco, conexão, constantes e seed
├── hooks/queries/          hooks do React Query que chamam a API
├── schemas/                schemas Zod, usados no formulário e na API
├── services/               acesso ao banco, usado só pela API
└── utils/                  helpers (formatação, cliente HTTP, API)
```

### API

Cada entidade segue o mesmo padrão. Exemplo com materiais:

| Método | Rota | Resposta |
|---|---|---|
| `GET` | `/api/materials` | `200` com a lista |
| `POST` | `/api/materials` | `201` com o material criado, ou `400` se os dados forem inválidos |
| `GET` | `/api/materials/:id` | `200` com o material, ou `404` |
| `PUT` | `/api/materials/:id` | `200` com o material atualizado, `400` ou `404` |
| `DELETE` | `/api/materials/:id` | `204`, `404`, ou `409` se o material estiver em uso |

Orçamentos também podem ser exportados: `GET /api/quotes/:id/pdf` (abre o PDF no navegador) e `GET /api/quotes/:id/csv` (baixa uma planilha que abre direto no Excel). Um projeto gera uma proposta única com os orçamentos escolhidos: `GET /api/projects/:id/pdf?quotes=1,2`.

## Usuários e permissões

Não existe cadastro público: o administrador cria os usuários em **Usuários** (menu lateral) e escolhe o papel de cada um. Ver os dados é liberado para qualquer usuário logado; criar, editar e excluir depende do papel:

| Papel | Pode editar |
|---|---|
| Administrador | Tudo, inclusive usuários e configurações da empresa |
| Compras | Materiais (e preços) e produtos |
| Vendas | Clientes, projetos e orçamentos |

Os papéis ficam em `src/utils/permissions.ts`. A API confere a permissão em toda requisição (`401` sem login, `403` sem permissão); a tela só esconde os botões.

## Convenções

- **Código e banco em inglês**: arquivos, variáveis, funções, tabelas e colunas.
- **Interface em português**: textos da tela, mensagens de erro e URLs das telas (`/materiais`, `/clientes`).
- **Telas de cadastro**: `/<modulo>/cadastro` cria um registro novo, e `/<modulo>/cadastro?id=1` edita o registro 1.

As regras completas estão no [CLAUDE.md](CLAUDE.md).
