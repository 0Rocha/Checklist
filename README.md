# Checklist

Aplicação local de checklist com categorias, tarefas e subtarefas. Funciona no navegador e como aplicativo desktop Windows (`.exe`).

## Funcionalidades

- Categorias e tarefas totalmente editáveis
- Subtarefas com expandir/recolher e progresso `X/Y`
- Persistência automática em `localStorage` (sem botão Salvar)
- Importação e exportação CSV (compatível com arquivos antigos)
- Offline, sem backend

## Desenvolvimento (web)

```bash
npm install
npm run dev
```

Abra [http://localhost:3000](http://localhost:3000).

## Desenvolvimento (desktop)

Com o Next rodando em paralelo, abre uma janela Electron:

```bash
npm run electron:dev
```

## Gerar o executável Windows

```bash
npm run build:windows
```

Isso:

1. Exporta a interface Next.js para a pasta `out/`
2. Empacota com Electron Builder

### Onde fica o instalador

```text
dist/
  Checklist-Setup.exe
```

Execute `Checklist-Setup.exe` para instalar. Depois use o atalho **Checklist** no menu Iniciar ou na área de trabalho.

Não é necessário abrir o navegador nem usar o terminal no dia a dia.

## Persistência dos dados

Os dados ficam no `localStorage` do Chromium embutido.

No Windows (app desktop), o perfil fica em algo como:

```text
%APPDATA%\Checklist\
```

Isso sobrevive a:

- Fechar o programa
- Reiniciar o Windows
- Atualizações do app (mesmo `appId`: `com.checklist.app`)

## CSV

### Formato antigo (ainda suportado na importação)

```csv
categoria,tarefa,concluida
Suporte,WhatsApp,false
```

### Formato atual (exportação)

```csv
categoria,tarefa,subtarefa,concluida
Dev,Criar sistema web,,false
Dev,Criar sistema web,Criar estrutura,true
```

- Linha com `subtarefa` vazia = estado da tarefa
- Linha com `subtarefa` preenchida = subtarefa

## Scripts úteis

| Comando | Descrição |
|---------|-----------|
| `npm run dev` | App web local |
| `npm run electron:dev` | App desktop em modo desenvolvimento |
| `npm run build` | Export estático Next (`out/`) |
| `npm run build:windows` | Gera `dist/Checklist-Setup.exe` |
| `npm run lint` | ESLint |

## Clone C++ (Qt6) — protótipo nativo

Para comparar footprint com Electron (~150 MB), existe um clone nativo em [`cpp-clone/`](cpp-clone/README.md):

| Versão | Tamanho típico |
|--------|----------------|
| Electron (`Checklist-Setup.exe`) | ~150 MB+ |
| Qt nativo (`ChecklistCpp.exe`) | ~5–15 MB* |

\* Ver [`cpp-clone/README.md`](cpp-clone/README.md) para build, dependências e local dos dados (`%APPDATA%/ChecklistCpp/`).
