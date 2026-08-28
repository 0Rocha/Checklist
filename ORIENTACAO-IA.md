# Orientação para IA — Projeto Checklist

> **Documento de referência operacional.** Antes de criar, modificar ou remover qualquer funcionalidade, a IA deve verificar se a alteração está de acordo com as regras de negócio, arquitetura e padrões de frontend documentados aqui.

---

## 1. Visão geral do projeto

### Nome e contexto

| Item | Valor |
|------|-------|
| Nome do produto | **Checklist** |
| Nome do pacote npm | `checklist` |
| Versão | `0.1.0` |
| Idioma da UI | Português (Brasil) — `lang="pt-BR"` |

### Objetivo do sistema

Aplicação **local e offline** para gerenciar checklists organizados em **categorias**, **tarefas** e **subtarefas**. Funciona no navegador e como aplicativo desktop Windows (`.exe` via Electron). Não há backend, servidor ou banco de dados remoto.

### Principais funcionalidades

- CRUD de categorias, tarefas e subtarefas
- Marcar/desmarcar conclusão (tarefas e subtarefas)
- Progresso geral e por categoria (`X/Y — Z%`)
- Reordenar tarefas e subtarefas via drag-and-drop
- Mover tarefa entre categorias
- Expandir/recolher subtarefas por tarefa
- Persistência automática (sem botão Salvar)
- Importação e exportação CSV
- Tema claro/escuro

### Usuários do sistema

Não há autenticação. O “usuário” é quem possui o perfil local do navegador ou do Electron. Cada ambiente mantém seus próprios dados, sem compartilhamento entre eles.

### Fluxos principais

```text
1. Primeiro acesso
   → loadState() lê localStorage
   → se inválido/ausente → seed (Suporte + Dev)
   → exibe grid de categorias

2. CRUD diário
   → ação na UI → useChecklist → commitChecklistState → localStorage
   → toast de confirmação (opcional)

3. Importar CSV
   → selecionar .csv → preview → merge ou replace → persistir

4. Exportar CSV
   → serializeCsv → download checklist-YYYY-MM-DD.csv

5. Desktop (Electron)
   → build estático em out/ → janela Electron carrega index.html
   → dados em %APPDATA%\Checklist\
```

---

## 2. Stack tecnológica

Documentar **apenas** o que existe no repositório.

### App web / Electron (implementação canônica)

| Camada | Tecnologia | Evidência |
|--------|------------|-----------|
| Framework | Next.js **16.3.1** (App Router, static export) | `package.json`, `next.config.ts` |
| UI | React **19.2.8** | `package.json` |
| Linguagem | TypeScript **~5** | `tsconfig.json` |
| CSS | Tailwind CSS **4** + `@tailwindcss/postcss` | `app/globals.css`, `postcss.config.mjs` |
| Fontes | Geist / Geist Mono (`next/font/google`) | `app/layout.tsx` |
| Desktop | Electron **^37** + electron-builder **^26** | `electron/`, `package.json` |
| Persistência | `localStorage` (JSON) | `lib/storage.ts` |
| Lint | ESLint 9 + `eslint-config-next` | `eslint.config.mjs` |

### O que **não** existe neste projeto

- Backend HTTP / API routes / Server Actions
- Banco de dados (SQL, NoSQL, ORM)
- Autenticação / OAuth / JWT
- Docker
- Bibliotecas de UI (shadcn, Radix, MUI, etc.)
- Biblioteca de ícones (Lucide, Heroicons, etc.)
- Integrações externas (APIs remotas, webhooks, analytics)

### Variáveis de ambiente

| Nome | Uso |
|------|-----|
| `CHECKLIST_DESKTOP` | Se `"1"`, ativa `assetPrefix: "./"` no build Next.js para o Electron carregar via `file://` |

Não há `.env.example` no repositório. Não documentar secrets — nenhum é utilizado.

---

## 3. Arquitetura

### Diagrama geral

```text
UI (React)
   app/page.tsx + components/*
   ↓
Regras de negócio
   hooks/useChecklist.ts
   ↓
CSV
   lib/csv.ts
   ↓
Persistência local
   localStorage (checklist:v2)
   Electron: perfil Chromium em %APPDATA%\Checklist\
```

### Onde ficam as partes do sistema

| Responsabilidade | Local |
|------------------|-------|
| Página principal | `app/page.tsx` |
| Layout raiz | `app/layout.tsx` |
| Componentes UI | `components/` |
| Regras de domínio | `hooks/useChecklist.ts` |
| Store em memória | `lib/checklistStore.ts` |
| Persistência | `lib/storage.ts` |
| Modelo / tipos | `lib/types.ts` |
| Seed e migração | `lib/seed.ts` |
| CSV | `lib/csv.ts` |
| Tema | `lib/theme.ts`, `hooks/useTheme.ts`, `app/globals.css` |
| Shell desktop | `electron/main.cjs` |
| Estilos globais | `app/globals.css` |

### Isolamento browser vs Electron

Os dados **não são sincronizados** entre navegador e app desktop:

| Ambiente | Dados |
|----------|-------|
| Navegador | `localStorage` do browser |
| Electron | `%APPDATA%\Checklist\` (perfil Chromium) |

---

## 4. Regras de negócio

Todas as regras abaixo foram extraídas do código. Não inventar regras adicionais.

### RN-001 — Persistência automática

**O que deve acontecer:** Toda mutação de estado chama `commitChecklistState()` → `saveState()` → grava em `localStorage` imediatamente.

**O que não deve acontecer:** Adicionar botão “Salvar” ou exigir confirmação para persistir alterações CRUD.

**Onde se aplica:** Todas as operações via `useChecklist`.

**Arquivos:** `lib/checklistStore.ts`, `lib/storage.ts`

---

### RN-002 — Validação de nomes (trim)

**O que deve acontecer:** Nomes de categoria, tarefa e subtarefa passam por `trim()`. Se o resultado for vazio, a operação é **no-op** (silenciosamente ignorada).

**O que não deve acontecer:** Criar ou renomear entidades com nome vazio ou só espaços.

**Onde se aplica:** `addCategory`, `renameCategory`, `addTask`, `renameTask`, `addSubtask`, `renameSubtask`, `NameForm`.

**Arquivos:** `hooks/useChecklist.ts`, `components/Modal.tsx`

---

### RN-003 — Identidade por ID

**O que deve acontecer:** Novas entidades recebem `id` via `crypto.randomUUID()`. Operações de update/delete/localizam entidades por `id`, não por nome.

**O que não deve acontecer:** Usar nome como chave primária no CRUD manual.

**Onde se aplica:** Todo CRUD.

**Arquivos:** `hooks/useChecklist.ts`, `lib/types.ts`

---

### RN-004 — Duplicatas de nome no CRUD

**O que deve acontecer:** O CRUD manual **permite** categorias, tarefas e subtarefas com nomes duplicados (inclusive case-insensitive).

**O que não deve acontecer:** Adicionar validação de unicidade de nomes no CRUD sem decisão explícita — isso mudaria o comportamento atual.

**Onde se aplica:** CRUD manual.

**Exceção:** Importação CSV faz deduplicação por nome (case-insensitive). Ver seção 11.

**Arquivos:** `hooks/useChecklist.ts` (ausência de check de duplicata)

---

### RN-005 — Estado inicial de novas entidades

**O que deve acontecer:**
- Nova tarefa: `completed: false`, `subtasks: []`
- Nova subtarefa: `completed: false`

**O que não deve acontecer:** Criar tarefa/subtarefa já concluída via CRUD.

**Onde se aplica:** `addTask`, `addSubtask`

---

### RN-006 — Cálculo de progresso

**O que deve acontecer:** Progresso geral e por categoria conta **apenas tarefas** (`Task.completed`), não subtarefas.

```text
percent = total === 0 ? 0 : round((completed / total) * 100)
```

**O que não deve acontecer:** Incluir subtarefas no numerador ou denominador do progresso exibido no header ou nos cards de categoria.

**Onde se aplica:** `Header`, `CategoryCard`, `calcProgress` em `useChecklist.ts`

**Nota:** A UI exibe `X/Y` de subtarefas **por tarefa** (`TaskItem`), mas isso é informativo e separado do progresso geral.

---

### RN-007 — Toggle de tarefa não propaga para subtarefas

**O que deve acontecer:** `toggleTask` inverte apenas `task.completed`. Subtarefas permanecem inalteradas.

**O que não deve acontecer:** Marcar/desmarcar tarefa e, automaticamente, marcar/desmarcar todas as subtarefas.

**Onde se aplica:** Checkbox da tarefa em `TaskItem`.

**Arquivos:** `hooks/useChecklist.ts` — função `toggleTask`

> Esta é uma **assimetria intencional** documentada. Subtarefas influenciam a tarefa (RN-008), mas a tarefa não influencia subtarefas.

---

### RN-008 — Toggle de subtarefa sincroniza tarefa pai

**O que deve acontecer:** Após `toggleSubtask`:
- Se **todas** as subtarefas estão `completed: true` → `task.completed = true`
- Se **alguma** subtarefa está incompleta → `task.completed = false`

**O que não deve acontecer:** Deixar tarefa marcada como concluída quando há subtarefa incompleta (após toggle de subtarefa).

**Onde se aplica:** `toggleSubtask`

**Arquivos:** `hooks/useChecklist.ts`

---

### RN-009 — Exclusão de subtarefa e estado da tarefa

**O que deve acontecer:** Após `deleteSubtask`:
- Se restam subtarefas e **todas** estão concluídas → `task.completed = true`
- Caso contrário → **mantém** o valor atual de `task.completed` (não força `false`)

**O que não deve acontecer:** Assumir que deleteSubtask sempre desmarca a tarefa.

**Onde se aplica:** `deleteSubtask`

**Arquivos:** `hooks/useChecklist.ts`

---

### RN-010 — Exclusão em cascata

**O que deve acontecer:**
- Excluir categoria → remove todas as tarefas e subtarefas da categoria
- Excluir tarefa → remove todas as subtarefas da tarefa

**O que não deve acontecer:** Soft delete, lixeira ou histórico de exclusões.

**Onde se aplica:** `deleteCategory`, `deleteTask`, `deleteSubtask` + `ConfirmDialog`

---

### RN-011 — Mover tarefa entre categorias

**O que deve acontecer:** `moveTask` transfere a tarefa (com subtarefas) de uma categoria para outra. Subtarefas são preservadas.

**O que não deve acontecer:** Mover quando `fromCategoryId === toCategoryId` (no-op).

**Onde se aplica:** Menu “Mover para…” em `TaskItem`

---

### RN-012 — Reordenação

**O que deve acontecer:**
- Tarefas podem ser reordenadas dentro da categoria (drag-and-drop)
- Subtarefas podem ser reordenadas dentro da tarefa (drag-and-drop)

**O que não deve acontecer:** Reordenar categorias — **não existe** no código atual.

**Onde se aplica:** `CategoryCard`, `TaskItem`, `SubtaskRow`

---

### RN-013 — Normalização de order

**O que deve acontecer:** Toda mutação passa por `normalize()`, que reindexa `order` de categorias (0..n), tarefas (0..n) e subtarefas (0..n) após ordenação.

**O que não deve acontecer:** Persistir gaps ou duplicatas em `order` após commit.

**Arquivos:** `hooks/useChecklist.ts` — `normalize`, `reindexCategories`, `reindexTasks`, `reindexSubtasks`

---

### RN-014 — Versão do schema

**O que deve acontecer:** Estado persistido sempre usa `version: 2`. Dados legados `version: 1` são migrados na leitura.

**O que não deve acontecer:** Gravar novos dados como `version: 1` ou criar `version: 3` sem migração explícita.

**Arquivos:** `lib/types.ts`, `lib/storage.ts`, `lib/seed.ts`

---

### RN-015 — Fallback para seed

**O que deve acontecer:** Se `localStorage` estiver ausente, inválido ou der erro de parse:
1. Cria estado seed (`createSeedState()` — categorias Suporte e Dev)
2. Grava em `checklist:v2`

**O que não deve acontecer:** Exibir tela de erro fatal ou checklist vazio permanente nesses casos.

**Arquivos:** `lib/storage.ts`, `lib/seed.ts`

---

### RN-016 — Tema

**O que deve acontecer:**
- Valores válidos: `"light"` | `"dark"`
- Default: `"light"`
- Chave: `checklist:theme`
- Atributo DOM: `data-theme` em `<html>`
- Script inline em `layout.tsx` evita flash de tema errado (FOUC)

**O que não deve acontecer:** Criar temas adicionais ou usar preferência do sistema automaticamente.

**Arquivos:** `lib/theme.ts`, `hooks/useTheme.ts`, `app/layout.tsx`

---

### RN-017 — Isolamento de dados entre ambientes

**O que deve acontecer:** Navegador e Electron mantêm dados separados (perfis distintos de `localStorage`).

**O que não deve acontecer:** Assumir que importar no browser aparece no Electron, ou vice-versa.

---

### Regras não confirmadas (negócio)

> **REGRA NÃO CONFIRMADA — Limite de tamanho de nomes**
>
> Não há validação de tamanho máximo para nomes de categoria/tarefa/subtarefa. A dúvida surgiu porque o código só valida `trim()`, sem `maxLength`.

> **REGRA NÃO CONFIRMADA — Quota de localStorage**
>
> `saveState()` não possui `try/catch`. Se `localStorage` estiver cheio, o comportamento exato não está tratado no código. `loadState()` cai no seed em erro de leitura, mas falha de escrita não está documentada.

---

## 5. Regras de frontend

### Layout

**RF-001 — Estrutura de página única**

A aplicação web possui **uma única página** (`app/page.tsx`) com:
- Shell: `.app-shell` (gradiente radial)
- Header sticky (`z-30`, `max-w-6xl`)
- Área de conteúdo: `<main className="mx-auto max-w-6xl px-4 py-6 sm:px-6 sm:py-8">`
- Grid de categorias: `grid gap-4 sm:grid-cols-2 xl:grid-cols-3`

**Não existe sidebar.** Não criar navegação lateral como padrão do app.

---

**RF-002 — Header**

O header (`components/Header.tsx`) contém:
- Logo badge (✓) + título “Checklist”
- Progresso geral (`X/Y — Z%`)
- Barra de progresso (`h-1.5`, `rounded-full`)
- Botões: tema, + Nova categoria, Importar CSV, Exportar CSV

O header **não navega** entre rotas — apenas dispara ações locais.

---

**RF-003 — Responsividade**

| Breakpoint | Comportamento |
|------------|---------------|
| default | 1 coluna no grid |
| `sm:` | 2 colunas; padding horizontal maior |
| `xl:` | 3 colunas |
| `lg:` (header) | layout horizontal (logo + ações na mesma linha) |

Menus de contexto (⋮) ficam sempre visíveis no mobile; no desktop aparecem no hover (`sm:opacity-0 sm:group-hover:opacity-100`).

---

### Componentes

**RF-004 — Não há primitives genéricos**

Não existem componentes `Button`, `Input`, `Select`, `Table`, `Badge` ou `Filter` reutilizáveis. Botões e inputs usam classes Tailwind inline ou via padrões repetidos.

**Antes de criar um novo primitive**, verificar se o padrão já existe em algum componente existente.

---

**RF-005 — Componentes reutilizáveis existentes**

| Componente | Arquivo | Uso |
|------------|---------|-----|
| `Header` | `components/Header.tsx` | Cabeçalho global |
| `CategoryCard` | `components/CategoryCard.tsx` | Card de categoria + lista de tarefas |
| `TaskItem` | `components/TaskItem.tsx` | Linha de tarefa + subtarefas |
| `Modal` | `components/Modal.tsx` | Overlay base |
| `NameForm` | `components/Modal.tsx` | Formulário de nome (criar/renomear) |
| `ConfirmDialog` | `components/ConfirmDialog.tsx` | Confirmação de exclusão |
| `ImportCsvDialog` | `components/ImportCsvDialog.tsx` | Fluxo de importação CSV |
| `EmptyState` | `components/EmptyState.tsx` | Estado vazio da página |
| `ToastViewport` | `components/Toast.tsx` | Notificações |

---

**RF-006 — Modais de nome**

Toda criação/renomeação de categoria, tarefa ou subtarefa deve usar `Modal` + `NameForm`:
- Focus automático no input
- Select do texto inicial (rename)
- Submit vazio = no-op silencioso (sem mensagem de erro inline)
- Botões: Cancelar (ghost) + Ação (primary)

---

**RF-007 — Confirmações de exclusão**

Toda exclusão (categoria, tarefa, subtarefa) deve passar por `ConfirmDialog` com `tone="danger"` (default).

Mensagens incluem nome da entidade e, para categoria, contagem de tarefas afetadas.

---

**RF-008 — Menus de contexto**

Menus dropdown são implementados manualmente (div absoluta), não via biblioteca:
- Fecham ao clicar fora (`mousedown` listener)
- Usam `queueMicrotask` antes de abrir modais filhos (evita conflito de focus)
- Estilo: `rounded-xl border shadow-xl bg-surface-raised`

---

**RF-009 — Drag-and-drop**

Reordenação usa HTML5 DnD nativo:
- Handle: `⋮⋮` com `cursor-grab` / `active:cursor-grabbing`
- Estado dragging: `opacity-60`, `bg-accent-muted`, `border-accent/40`
- Tarefas: `dataTransfer` key `text/plain`
- Subtarefas: `dataTransfer` key `text/subtask`

---

### Comportamento

**RF-010 — Expansão de subtarefas**

Estado `expanded` em `TaskItem` é **local ao componente** (React state):
- Inicial: expandido se a tarefa já tem subtarefas
- Toggle via botão `▾` / `▸`
- Adicionar subtarefa via menu expande automaticamente

> **REGRA NÃO CONFIRMADA — Persistência de expanded**
>
> O estado expandido/recolhido **não é persistido** em localStorage. Surge da implementação em `TaskItem.tsx` (`useState` local).

---

**RF-011 — Toasts**

| Tipo | Estilo | Duração |
|------|--------|---------|
| `success` | `border-success-border bg-success-muted text-success-fg` | 3200ms |
| `error` | `border-danger-border bg-danger-muted text-danger-fg` | 3200ms |
| `info` | `border-info-border bg-info-bg text-info-fg` | 3200ms |

Posição: canto inferior direito (`fixed bottom-4 right-4`).

---

**RF-012 — Loading e empty states**

| Estado | Comportamento |
|--------|---------------|
| Hidratação | “Carregando checklist…” centralizado até `checklist.hydrated === true` |
| Sem categorias | `EmptyState` com CTA “+ Criar primeira categoria” |
| Categoria sem tarefas | Texto “Nenhuma tarefa nesta categoria.” + link adicionar |
| Tarefa sem subtarefas (expandida) | “Nenhuma subtarefa ainda.” |

---

**RF-013 — Itens concluídos**

Tarefas/subtarefas concluídas exibem:
- `line-through`
- Cor atenuada (`text-fg-subtle` ou `text-fg-muted`)
- Checkbox preenchido (`border-accent bg-accent text-white`)

---

### Feedback visual

**RF-014 — Erros de CSV**

Erros de preview/import exibidos inline no `ImportCsvDialog`:
`rounded-xl border border-danger-border bg-danger-muted text-danger-fg`

Erros de import após confirmação também geram toast `error`.

---

**RF-015 — Estados disabled**

> **REGRA NÃO CONFIRMADA — Botões disabled**
>
> Não há estilos `disabled:` aplicados nos botões do projeto. Botões permanecem clicáveis; validação ocorre via no-op silencioso (nomes vazios) ou desabilitação lógica (botão de import só aparece quando `ready`).

---

## 6. Padrão visual

A nova IA **deve reutilizar** estes tokens e classes. Não introduzir cores ou radius arbitrários.

### Cores (tokens CSS)

Definidos em `app/globals.css`. Usar via classes Tailwind (`bg-accent`, `text-fg-muted`, etc.).

**Tema claro (`:root`):**

| Token | Valor | Uso típico |
|-------|-------|------------|
| `--app-bg` | `#f8fafc` | Fundo da página |
| `--app-bg-accent` | `#eef2ff` | Gradiente do shell |
| `--surface` | `#ffffff` | Cards, inputs |
| `--surface-muted` | `#f8fafc` | Fundos secundários |
| `--border` | `#e2e8f0` | Bordas |
| `--fg` | `#0f172a` | Texto principal |
| `--fg-muted` | `#64748b` | Texto secundário |
| `--fg-subtle` | `#94a3b8` | Texto terciário |
| `--accent` | `#4f46e5` | Botões primary, progresso |
| `--accent-hover` | `#6366f1` | Hover primary |
| `--accent-muted` | `#eef2ff` | Fundos de destaque |
| `--accent-fg` | `#4338ca` | Links/ações |
| `--danger` | `#e11d48` | Exclusão |
| `--success` | `#047857` | Sucesso |
| `--overlay` | `rgba(15, 23, 42, 0.4)` | Backdrop modal |

**Tema escuro (`[data-theme="dark"]`):** valores alternativos no mesmo arquivo.

### Tipografia

| Elemento | Classe / fonte |
|----------|----------------|
| Fonte principal | Geist Sans (`--font-geist-sans`) |
| Fonte mono | Geist Mono (disponível, uso limitado) |
| Título app | `text-xl font-bold tracking-tight` |
| Nome categoria | `text-sm font-semibold uppercase tracking-wide` |
| Tarefa | `text-sm` |
| Subtarefa | `text-xs` |

### Bordas e radius

| Elemento | Radius |
|----------|--------|
| Botões, inputs | `rounded-xl` (12px) |
| Cards, modais, logo | `rounded-2xl` (16px) |
| Empty state | `rounded-3xl` |
| Barra de progresso | `rounded-full` |
| Checkbox tarefa | `rounded-md` |
| Checkbox subtarefa | `rounded` |

### Sombras

| Elemento | Sombra |
|----------|--------|
| Cards | `shadow-sm`, hover `shadow-md` |
| Menus dropdown | `shadow-xl` |
| Modal | `shadow-2xl` |
| Toast | `shadow-lg` |
| Logo badge | `0 4px 14px var(--shadow-accent)` |

### Espaçamento

| Área | Padrão |
|------|--------|
| Header/content horizontal | `px-4 sm:px-6` |
| Card header | `px-4 py-3` |
| Grid gap | `gap-4` |
| Form spacing | `space-y-4` |
| Botões gap | `gap-2` |

### Botões (classes padrão)

```text
Primary:    rounded-xl bg-accent px-3 py-2 text-sm font-medium text-white hover:bg-accent-hover
Secondary:  rounded-xl border border-border bg-surface px-3 py-2 text-sm font-medium hover:bg-surface-muted
Ghost:      rounded-xl px-3 py-2 text-sm font-medium text-fg-muted hover:bg-surface-muted
Danger:     rounded-xl bg-danger px-3 py-2 text-sm font-medium text-white hover:bg-danger-hover
Link:       text-sm font-medium text-accent-fg hover:bg-accent-muted
Icon:       h-9 w-9 rounded-xl border border-border bg-surface
Dashed:     rounded-xl border border-dashed (área de upload CSV)
```

### Ícones

- **Sem biblioteca externa**
- SVG inline: sol/lua (tema), checkmark (checkbox)
- Unicode: `✓`, `⋮`, `⋮⋮`, `▾`, `▸`, `+`

### Animações

| Classe | Duração | Uso |
|--------|---------|-----|
| `.animate-fade-in` | 0.18s | Modal |
| `.animate-slide-up` | 0.22s | Toast |

---

## 7. Navegação e rotas

### Rotas atuais

| Rota | Arquivo | Objetivo | Acesso |
|------|---------|----------|--------|
| `/` | `app/page.tsx` | Tela única do checklist | Público (sem auth) |

Com `trailingSlash: true` no Next.js, o export gera `out/index.html`.

### Componentes da rota `/`

- `Header` — ações globais
- `EmptyState` ou grid de `CategoryCard`
- Modais: `NameForm` (vários), `ConfirmDialog` (exclusões), `ImportCsvDialog`
- `ToastViewport`

### Ações disponíveis na rota `/`

| Ação | Disparo |
|------|---------|
| Criar categoria | Header ou EmptyState |
| Renomear/excluir categoria | Menu ⋮ do CategoryCard |
| CRUD tarefas | CategoryCard / TaskItem |
| CRUD subtarefas | TaskItem (expandido) |
| Reordenar | Drag ⋮⋮ |
| Mover tarefa | Menu “Mover para…” |
| Importar/exportar CSV | Header |
| Alternar tema | Header |

### O que não existe

| Item | Status |
|------|--------|
| Sidebar | Ausente |
| `next/link` / navegação entre páginas | Ausente |
| `middleware.ts` | Ausente |
| Redirects / rewrites | Ausente |
| `pages/` directory | Ausente |
| Rotas API (`app/api/`) | Ausente |
| Rotas dinâmicas | Ausente |

### Rotas legadas

**Nenhuma rota Next.js legada** foi encontrada. Legado existe apenas em **formato de dados** (CSV 3 colunas, storage v1) — ver seção 13.

---

## 8. Autenticação e permissões

### Estado atual

| Aspecto | Status |
|---------|--------|
| Login / logout | **Não existe** |
| Sessão / JWT / cookies de auth | **Não existe** |
| Perfis / roles (RBAC) | **Não existe** |
| Proteção de rotas | **Não existe** |
| Multi-usuário | **Não existe** |

### Modelo de acesso

Qualquer pessoa com acesso ao browser ou ao executável local pode ler e modificar todos os dados daquele perfil.

### Implicações para a IA

- Não adicionar middleware de auth sem decisão explícita
- Não assumir que dados são privados entre usuários do mesmo computador (depende do perfil OS/browser)
- Nunca documentar ou commitar secrets — o projeto não utiliza nenhum

---

## 9. Banco de dados

Este projeto **não utiliza banco de dados relacional ou NoSQL**. A seção documenta o **modelo de persistência local**.

### Estrutura de dados

```text
ChecklistState
├── version: 2 (literal)
└── categories: Category[]
    ├── id: string (UUID)
    ├── name: string
    ├── order: number
    └── tasks: Task[]
        ├── id: string (UUID)
        ├── name: string
        ├── completed: boolean
        ├── order: number
        └── subtasks: Subtask[]
            ├── id: string (UUID)
            ├── name: string
            ├── completed: boolean
            └── order: number
```

**Progress** (`completed`, `total`, `percent`) é **derivado**, não persistido.

### Armazenamento

| Chave / Arquivo | Conteúdo | Implementação |
|-----------------|----------|-----------------|
| `checklist:v2` | Estado atual | Web/Electron — `lib/storage.ts` |
| `checklist:v1` | Legado (somente leitura/migração) | `lib/storage.ts` |
| `checklist:theme` | `"light"` \| `"dark"` | `lib/theme.ts` |

### Validação na leitura (TypeScript)

`isValidState()` em `lib/storage.ts` exige:
- `version === 2`
- Tipos corretos em todos os campos
- `subtasks` como array válido em cada task

Se inválido → tenta migração v1 → senão seed.

### Operações CRUD no “banco”

| Operação | Padrão |
|----------|--------|
| Create | Novo UUID + push no array pai |
| Update | `map` por `id` |
| Delete | `filter` por `id` |
| Save | Automático após cada `commitChecklistState` |

### Dados que não devem ser removidos/modificados sem cuidado

| Item | Motivo |
|------|--------|
| Campo `version: 2` | Quebra validação e migração |
| IDs existentes | Referências internas quebram |
| Chave `checklist:v2` | Perda de dados do usuário |
| `appId` Electron (`com.checklist.app`) | Muda caminho de `%APPDATA%` — usuário perde dados |

### Seed inicial

Primeira carga ou fallback cria categorias **Suporte** (4 tarefas) e **Dev** (3 tarefas). Definido em `lib/seed.ts`.

### Estruturas legadas

| Item | Tratamento |
|------|------------|
| `checklist:v1` | Migrar para v2 na leitura; não gravar como v1 |
| Tasks sem `subtasks[]` | `ensureTaskShape()` adiciona array vazio |

---

## 10. APIs

### APIs HTTP

**Nenhuma.** O projeto usa `output: "export"` (site estático). Não há `app/api/`, `pages/api/`, Server Actions ou chamadas `fetch` a endpoints internos.

### API de domínio (interna)

Equivalente funcional à “API” do sistema. Implementada em `hooks/useChecklist.ts`.

| Operação | Parâmetros | Efeito | Auth |
|----------|------------|--------|------|
| `addCategory` | `name: string` | Cria categoria se trim ok | — |
| `renameCategory` | `categoryId`, `name` | Renomeia se trim ok | — |
| `deleteCategory` | `categoryId` | Remove categoria e filhos | — |
| `addTask` | `categoryId`, `name` | Cria tarefa (`completed: false`) | — |
| `renameTask` | `categoryId`, `taskId`, `name` | Renomeia tarefa | — |
| `deleteTask` | `categoryId`, `taskId` | Remove tarefa e subtarefas | — |
| `toggleTask` | `categoryId`, `taskId` | Inverte `completed` da tarefa | — |
| `moveTask` | `fromCategoryId`, `taskId`, `toCategoryId` | Move tarefa entre categorias | — |
| `reorderTasks` | `categoryId`, `fromIndex`, `toIndex` | Reordena tarefas | — |
| `addSubtask` | `categoryId`, `taskId`, `name` | Cria subtarefa | — |
| `renameSubtask` | `categoryId`, `taskId`, `subtaskId`, `name` | Renomeia subtarefa | — |
| `deleteSubtask` | `categoryId`, `taskId`, `subtaskId` | Remove subtarefa | — |
| `toggleSubtask` | `categoryId`, `taskId`, `subtaskId` | Toggle + sync tarefa pai | — |
| `reorderSubtasks` | `categoryId`, `taskId`, `fromIndex`, `toIndex` | Reordena subtarefas | — |
| `exportCsv` | — | Download de arquivo CSV | — |
| `previewCsv` | `content: string` | `{ ok, rows }` ou `{ ok: false, error }` | — |
| `applyCsvImport` | `content`, `mode: "merge"\|"replace"` | Parse + commit | — |

### Propriedades derivadas (read-only)

| Propriedade | Descrição |
|-------------|-----------|
| `categories` | Lista ordenada por `order` |
| `overallProgress` | Progresso de todas as tarefas |
| `getCategoryProgress(id)` | Progresso das tarefas de uma categoria |
| `hasData` | `categories.length > 0` |
| `hydrated` | `true` após hidratação client-side |

### Electron IPC

`electron/preload.cjs` está vazio. `electron/main.cjs` apenas abre janela e carrega HTML. **Sem IPC de dados** — UI usa `localStorage` nativo do Chromium.

---

## 11. CSV / Importação / Exportação

Comportamento real implementado em `lib/csv.ts` e `components/ImportCsvDialog.tsx`.

### Formato de exportação (atual)

```csv
categoria,tarefa,subtarefa,concluida
Suporte,WhatsApp,,false
Dev,Sistema web,Criar estrutura,true
```

| Coluna | Obrigatória | Descrição |
|--------|-------------|-----------|
| `categoria` | Sim | Nome da categoria |
| `tarefa` | Sim | Nome da tarefa |
| `subtarefa` | Sim (coluna presente) | Vazio = linha representa a **tarefa** |
| `concluida` | Sim | `true` ou `false` |

### Formato de importação aceito

**Formato antigo (3 colunas — ainda suportado):**

```csv
categoria,tarefa,concluida
Suporte,WhatsApp,false
```

**Formato atual (4 colunas):** igual ao export.

Header deve conter pelo menos: `categoria`, `tarefa`, `concluida`. Coluna `subtarefa` é opcional no header.

### Semântica das linhas

| `subtarefa` | Significado |
|-------------|-------------|
| Vazia / ausente | Define ou atualiza o estado da **tarefa** |
| Preenchida | Define uma **subtarefa** da tarefa indicada |

### Encoding, separador e parsing

| Aspecto | Valor |
|---------|-------|
| Separador | Vírgula (`,`) |
| Quotes | RFC-style; `"` escapado como `""` |
| BOM | Removido no início (`\uFEFF`) |
| Quebras de linha | `\r?\n` |
| Export MIME | `text/csv;charset=utf-8;` |
| Nome do arquivo exportado | `checklist-YYYY-MM-DD.csv` |
| Ordem das colunas (export) | `categoria,tarefa,subtarefa,concluida` |
| Ordem no export | Categorias por `order`, tarefas por `order`, subtarefas por `order` |

> **REGRA NÃO CONFIRMADA — Encoding na leitura**
>
> O export declara UTF-8 no Blob. A leitura usa `file.text()` do browser, que tipicamente interpreta como UTF-8, mas o código não força encoding explicitamente.

### Valores aceitos em `concluida`

| Valor booleano | Aceito |
|----------------|--------|
| true | `true`, `1`, `yes`, `sim` |
| false | `false`, `0`, `no`, `nao`, `não` |
| Outro | **Erro** — import aborta na linha |

Comparação case-insensitive via `.toLowerCase()`.

### Validação no parse

1. Arquivo vazio → erro
2. Menos de 2 linhas (header + dados) → erro
3. Header sem colunas obrigatórias → erro
4. Linha com categoria ou tarefa vazia → erro (com número da linha)
5. UI: extensão deve ser `.csv` (validação antes do parse)

### Tratamento de duplicados

Match por **nome case-insensitive** (apenas no import):

| Modo | Comportamento |
|------|---------------|
| **replace** | Reconstrói estado inteiro a partir das rows; reutiliza entidades com mesmo nome |
| **merge** | Mantém dados existentes; adiciona o que falta; **não duplica** categoria/tarefa/subtarefa por nome |

Detalhes do **merge**:
- Categoria existente → reutiliza
- Tarefa existente (linha sem subtarefa) → **ignora** (não atualiza `concluida`)
- Tarefa nova → adiciona
- Subtarefa existente → ignora
- Subtarefa nova → adiciona via `addSubtaskIfMissing`

Detalhes do **replace**:
- Descarta estado atual
- Reconstrói via `rowsToCategories()`
- Tarefa existente (replace interno) **pode** atualizar `completed` via `findOrCreateTask`

### Fluxo na UI

```text
1. Usuário clica "Importar CSV"
2. Seleciona arquivo .csv
3. previewCsv() valida conteúdo
4. Se inválido → erro inline (não habilita import)
5. Se válido:
   a. Sem dados existentes → botão "Importar" (= replace)
   b. Com dados existentes → "Adicionar aos existentes" (merge)
                          ou "Substituir dados atuais" (replace)
6. applyCsvImport() → toast success/error
```

### Comportamento em casos especiais

| Caso | Comportamento |
|------|---------------|
| Checklist vazio + import | Apenas replace (sem escolha merge) |
| Export com checklist vazio | Arquivo contém **somente** linha de cabeçalho |
| CSV só com header | Erro: precisa de pelo menos uma linha de dados |
| Extensão ≠ `.csv` | Erro na UI antes do parse |
| Linha inválida no meio | Erro na linha N; import **não aplica** nada |

---

## 12. Operações e Status

### Hierarquia real do domínio

```text
Categoria
   ↓
Tarefa (completed: boolean)  ← entra no cálculo de progresso %
   ↓
Subtarefa (completed: boolean)
```

**Não existe** o conceito de “Operação” como entidade de negócio. **Não existe** máquina de estados com múltiplos status (pending, approved, etc.).

### Status de conclusão

| Entidade | Campo | Valores |
|----------|-------|---------|
| Tarefa | `completed` | `true` \| `false` |
| Subtarefa | `completed` | `true` \| `false` |

### Regras de sincronização de status

| Ação | Efeito no status |
|------|------------------|
| `toggleTask` | Inverte só a tarefa |
| `toggleSubtask` | Inverte subtarefa + pode alterar tarefa pai (RN-008) |
| `deleteSubtask` | Pode marcar tarefa como concluída se todas restantes done (RN-009) |

### Versão de schema (não é status de negócio)

`ChecklistState.version: 2` indica formato de persistência. Não confundir com status operacional.

### Modos de importação (únicas “operações” batch)

| Modo | Descrição |
|------|-----------|
| `merge` | Adiciona/mescla sem duplicar por nome |
| `replace` | Substitui todo o estado |

### Como criar novas categorias/tarefas/subtarefas

Via CRUD manual (UI) ou via import CSV. Não há API externa nem workflow de aprovação.

---

## 13. Funcionalidades legadas

A IA **não deve reativar** funcionalidades legadas automaticamente.

| Item | Finalidade antiga | Ainda utilizável? | Substituição | Ação recomendada |
|------|-------------------|-------------------|--------------|------------------|
| Storage `checklist:v1` | Formato anterior sem subtarefas explícitas | Somente leitura para migração | `checklist:v2` | Migrar e gravar v2; não gravar v1 |
| CSV 3 colunas | Formato antes de subtarefas | Import sim; export não | CSV 4 colunas | Manter compatibilidade de import |
| Texto do ImportCsvDialog | Menciona só `categoria,tarefa,concluida` | UI ativa | Deveria mencionar 4 colunas | Cópia desatualizada — não é contrato de export |
| Assets `public/*.svg` | Template Next.js default | Não usados pela UI | — | Ignorar |
| `pages/` router | — | Nunca existiu neste projeto | App Router | Não criar |

---

## 14. Regras proibitivas

### PROIBIDO

- Criar backend, API HTTP, banco de dados ou autenticação **sem decisão explícita** do mantenedor
- Duplicar componentes existentes (`Modal`, `NameForm`, `ConfirmDialog`, `Toast`, etc.)
- Duplicar lógica de domínio fora de `useChecklist.ts`
- Duplicar parsing CSV fora de `lib/csv.ts`
- Alterar RN-007 (toggle tarefa propagar para subtarefas) sem autorização
- Incluir subtarefas no cálculo de progresso geral (RN-006)
- Adicionar validação de unicidade de nomes no CRUD (RN-004)
- Gravar dados como schema v1 ou inventar version 3 sem migração
- Alterar `appId` Electron (`com.checklist.app`) — quebra persistência do usuário
- Criar estilos com cores hardcoded fora dos tokens CSS
- Introduzir bibliotecas de UI (shadcn, MUI) sem necessidade arquitetural
- Criar sidebar, tabelas ou filtros como padrão estrutural do app
- Reintroduzir código ou formatos legados como padrão principal
- Remover funcionalidades existentes sem verificar dependências (web/Electron)
- Assumir regras de negócio não documentadas
- Commitar secrets, tokens ou credenciais (projeto não usa nenhum)
- Alterar comportamento do sistema apenas para facilitar documentação

---

## 15. Padrões para novas funcionalidades

### Fluxo esperado

```text
1. Entender requisito
2. Verificar funcionalidades existentes (useChecklist, components, csv)
3. Procurar componentes reutilizáveis (Modal, NameForm, ConfirmDialog, Toast)
4. Verificar regras de negócio (seção 4 — RN-XXX)
5. Verificar impacto em persistência (lib/storage.ts, schema v2)
6. Implementar com menor alteração necessária
7. Validar frontend (browser ou Electron dev)
8. Validar persistência (localStorage / reload)
9. Testar casos de erro (nomes vazios, CSV inválido, exclusões)
10. Verificar regressões (progresso, toggle, drag, tema)
```

### Onde implementar cada tipo de mudança

| Tipo de mudança | Onde implementar |
|-----------------|------------------|
| Nova regra de domínio | `hooks/useChecklist.ts` |
| Novo campo persistido | `lib/types.ts` + `lib/storage.ts` + migração |
| Nova ação de UI | `app/page.tsx` ou componente existente |
| Novo feedback | `Toast` existente |
| Novo formulário de nome | `Modal` + `NameForm` |
| Nova confirmação | `ConfirmDialog` |
| Novo estilo | Tokens em `app/globals.css` |
| Nova coluna CSV | `lib/csv.ts` + README + esta doc |

---

## 16. Regra de não duplicação

Antes de criar qualquer coisa nova, verificar se já existe equivalente:

| Tipo | Onde procurar |
|------|---------------|
| Componente UI | `components/` |
| Hook | `hooks/` |
| Função de domínio | `hooks/useChecklist.ts` |
| CSV | `lib/csv.ts` |
| Persistência | `lib/storage.ts`, `lib/checklistStore.ts` |
| Tipos | `lib/types.ts` |
| Modal | `components/Modal.tsx` |
| Confirmação | `components/ConfirmDialog.tsx` |
| Toast | `components/Toast.tsx` |
| Tema | `lib/theme.ts`, `app/globals.css` |
| Seed | `lib/seed.ts` |

**Se existir equivalente:** reutilizar ou evoluir a implementação existente. **Não criar paralelo.**

---

## 17. Checklist obrigatório antes de finalizar qualquer alteração

```text
[ ] A alteração respeita as regras de negócio (RN-001 a RN-017)?
[ ] A alteração respeita o padrão visual (tokens CSS, classes existentes)?
[ ] Existe algum componente que poderia ser reutilizado?
[ ] A lógica de domínio permanece centralizada em useChecklist?
[ ] O schema v2 permanece consistente (version, tipos, validação)?
[ ] Não há autenticação/permissões a considerar (projeto não tem)?
[ ] Estados de loading/erro/sucesso foram tratados?
[ ] Empty states foram considerados?
[ ] A responsividade foi considerada (sm/xl breakpoints)?
[ ] Funcionalidades existentes continuam funcionando (toggle, drag, CSV)?
[ ] Nenhum código legado foi reintroduzido como padrão?
[ ] Não foram criadas duplicações de componentes/funções?
[ ] O fluxo completo foi testado (web ou Electron dev)?
[ ] Nenhum secret foi adicionado ao código?
```

---

## 18. Como outra IA deve trabalhar neste projeto

## PROTOCOLO DE ATUAÇÃO DA IA

### Antes de alterar

A IA deve:

1. **Ler este documento** (`ORIENTACAO-IA.md`) por completo
2. **Ler `AGENTS.md`** — Next.js 16 tem breaking changes; consultar docs em `node_modules/next/dist/docs/` antes de alterar routing/config
3. **Inspecionar o código relacionado** — não assumir comportamento pela UI
4. **Entender a implementação atual** — especialmente `useChecklist.ts`, `csv.ts`, `storage.ts`
5. **Identificar dependências** — web, Electron
6. **Verificar regras de negócio** — seção 4 (RN-XXX)
7. **Verificar padrões de frontend** — seções 5 e 6 (RF-XXX, tokens CSS)

### Durante a alteração

A IA deve:

- Fazer a **menor alteração necessária**
- **Reutilizar** componentes, hooks e funções existentes
- **Preservar** comportamentos documentados (especialmente RN-007, RN-006, CSV merge/replace)
- **Não alterar arquitetura** (client-only, static export) sem necessidade
- **Não assumir** regras não documentadas — marcar como `REGRA NÃO CONFIRMADA` e perguntar
- Manter **consistência** entre UI, domínio e persistência

### Depois da alteração

A IA deve:

- Revisar o código alterado
- Executar `npm run lint`
- Testar fluxo no browser (`npm run dev`) ou Electron (`npm run electron:dev`)
- Verificar persistência (reload da página)
- Verificar regressões: progresso, toggle assimétrico, drag, import/export CSV, tema
- Confirmar estados de erro e sucesso (toasts, inline errors)
- Atualizar este documento se novas regras ou decisões forem introduzidas

---

## 19. Histórico de decisões

> Datas inferidas do código e README — **não há registro explícito no git**.

### DEC-001 — App 100% client-side

**Motivo:** Simplicidade, offline-first, sem infraestrutura de servidor.

**Decisão:** Next.js com `output: "export"`, toda lógica no cliente.

**Impacto:** Sem API routes, sem SSR dinâmico, sem auth server-side.

---

### DEC-002 — Persistência em localStorage

**Motivo:** Dados locais, automáticos, sem backend.

**Decisão:** Chave `checklist:v2` no localStorage; Electron usa perfil Chromium em `%APPDATA%\Checklist\`.

**Impacto:** Dados limitados ao perfil/browser; sem sync entre dispositivos.

---

### DEC-003 — Schema v2 com subtarefas

**Motivo:** Evoluir de tarefas simples para hierarquia tarefa → subtarefa.

**Decisão:** `version: 2` com `subtasks[]` em cada task; migração automática de v1.

**Impacto:** `ensureTaskShape()` garante compatibilidade; v1 não é mais gravado.

---

### DEC-004 — CSV 4 colunas no export, 3 no import

**Motivo:** Suportar subtarefas sem quebrar arquivos antigos.

**Decisão:** Export sempre 4 colunas; import aceita 3 ou 4.

**Impacto:** Compatibilidade retroativa mantida.

---

### DEC-005 — Progresso baseado só em tarefas

**Motivo:** Progresso geral representa conclusão de tarefas, não granularidade de subtarefas.

**Decisão:** `calcProgress` filtra `Task.completed` apenas.

**Impacto:** Subtarefas têm contador próprio por tarefa (`X/Y`), separado do header.

---

### DEC-006 — Toggle de tarefa não propaga para subtarefas

**Motivo:** Comportamento assimétrico implementado e em uso.

**Decisão:** `toggleTask` altera só a tarefa; subtarefas podem alterar a tarefa (RN-008).

**Impacto:** UX onde marcar tarefa ≠ marcar subtarefas.

---

### DEC-007 — UI sem biblioteca de componentes

**Motivo:** Controle total, bundle mínimo, tokens customizados.

**Decisão:** Componentes próprios + Tailwind 4 + tokens CSS em `globals.css`.

**Impacto:** Padrões inline; não adicionar shadcn/MUI sem decisão.

---

### DEC-008 — Build desktop com assetPrefix relativo

**Motivo:** Electron carrega via `file://` — paths absolutos quebram.

**Decisão:** `CHECKLIST_DESKTOP=1` → `assetPrefix: "./"` em `next.config.ts`.

**Impacto:** Script `build:windows` usa cross-env para setar a variável.

---

## 20. Princípio principal

> **Este documento representa as regras de referência do projeto. Antes de criar, modificar ou remover qualquer funcionalidade, a IA deve verificar se a alteração está de acordo com as regras de negócio, arquitetura e padrões de frontend documentados aqui.**

---

## Apêndice A — Mapa rápido de arquivos

```text
checklist/
├── ORIENTACAO-IA.md          ← este documento
├── README.md                 ← guia do usuário/desenvolvedor
├── AGENTS.md                   ← regras Next.js (gerado)
├── app/
│   ├── layout.tsx            ← root layout, tema FOUC
│   ├── page.tsx              ← única página
│   └── globals.css           ← tokens visuais
├── components/               ← UI React
├── hooks/
│   ├── useChecklist.ts       ← regras de negócio
│   └── useTheme.ts           ← tema
├── lib/
│   ├── types.ts              ← modelo
│   ├── storage.ts            ← persistência
│   ├── checklistStore.ts     ← store
│   ├── csv.ts                ← CSV
│   ├── seed.ts               ← seed + migração shape
│   └── theme.ts              ← tema
├── electron/                 ← shell desktop
```

## Apêndice B — Referência cruzada de identificadores

| Prefixo | Significado | Exemplos |
|---------|-------------|----------|
| RN-XXX | Regra de negócio | RN-001 a RN-017 |
| RF-XXX | Regra de frontend | RF-001 a RF-015 |
| DEC-XXX | Decisão arquitetural | DEC-001 a DEC-008 |
