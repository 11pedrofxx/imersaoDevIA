# Especificação UI/UX - Academia Training App

**Arquivo Figma:** https://www.figma.com/design/R8pdk6BolGnxQlTGsiUZUk/Pedro-Henrique

---

## 1. Design System

### 1.1 Paleta de Cores

| Elemento | Cor | Código (Hex) | Uso |
|----------|-----|--------------|-----|
| **Primária** | Verde Neon/Lime | `#00FF00` ou `#CCFF00` | Botões CTA, destaques, ativa |
| **Fundo** | Preto/Muito Escuro | `#0F0F0F` ou `#1A1A1A` | Background principal |
| **Fundo Secundário** | Cinza Muito Escuro | `#1E1E1E` ou `#2A2A2A` | Cards, containers |
| **Texto Primário** | Branco | `#FFFFFF` | Texto principal |
| **Texto Secundário** | Cinza | `#999999` ou `#AAAAAA` | Labels, hints |
| **Borda** | Cinza Escuro | `#333333` ou `#444444` | Divisores, outlines |
| **Sucesso** | Verde (menos vibrante) | `#00AA00` | Status positivo |
| **Erro/Alerta** | Vermelho | `#FF4444` ou `#CC0000` | Erros, avisos |

### 1.2 Tipografia

| Tipo | Fonte | Peso | Tamanho | Uso |
|------|-------|------|---------|-----|
| **Heading 1** | (Sans-serif moderna) | Bold (700) | 28px | Títulos principais de tela |
| **Heading 2** | (Sans-serif moderna) | Bold (700) | 22px | Subtítulos, seções |
| **Heading 3** | (Sans-serif moderna) | SemiBold (600) | 18px | Card titles, labels |
| **Body** | (Sans-serif moderna) | Regular (400) | 14px | Texto padrão, descrições |
| **Small** | (Sans-serif moderna) | Regular (400) | 12px | Hints, helper text |
| **Button** | (Sans-serif moderna) | SemiBold (600) | 14px | Labels de botões |
| **Code/Número** | Monospace (se houver) | Regular (400) | 12px | Código do personal, números |

### 1.3 Espaçamento (Grid 8px)

```
8px   = 1 unidade
16px  = 2 unidades (padding padrão)
24px  = 3 unidades
32px  = 4 unidades (margin entre seções)
```

---

## 2. Componentes Reutilizáveis

### 2.1 Botões

#### Botão Primário (Verde Neon)
- **Background:** Verde neon (`#00FF00` ou `#CCFF00`)
- **Text:** Preto (`#000000`)
- **Padding:** 12px 24px
- **Border-radius:** 8px
- **Font-weight:** SemiBold (600)
- **Font-size:** 14px
- **Estados:**
  - `Normal`: Verde neon completo
  - `Hover`: Verde com opacidade/sombra
  - `Active`: Verde mais escuro
  - `Disabled`: Verde com 50% opacidade

#### Botão Secundário (Outline)
- **Background:** Transparente
- **Border:** 2px sólida, cinza (`#333333`)
- **Text:** Branco (`#FFFFFF`)
- **Padding:** 12px 24px
- **Border-radius:** 8px
- **Estados:** Similar ao primário, border muda cor

#### Botão Texto (Link)
- **Background:** Transparente
- **Text:** Verde neon
- **Underline:** Ao hover
- **Sem padding específico**

#### Botão Pequeno (Tags/Ações)
- **Padding:** 6px 12px
- **Font-size:** 12px
- **Border-radius:** 4px

### 2.2 Inputs

#### Text Input
- **Background:** Cinza muito escuro (`#1E1E1E`)
- **Border:** 1px sólida, cinza (`#333333`)
- **Border-radius:** 8px
- **Padding:** 12px 16px
- **Text color:** Branco
- **Placeholder:** Cinza
- **Estados:**
  - `Focus`: Border verde neon
  - `Error`: Border vermelha

#### Input with Label
```
Label (12px, gray)
Input field
Helper text ou error (12px, red if error)
```

#### Código Input (Especial)
- Mesmo estilo do text input
- **Monospace font** (opcional, para código do personal)
- Pode ter botão de "Copy" ou "Paste"

### 2.3 Cards

#### Card Padrão
- **Background:** Cinza muito escuro (`#1E1E1E`)
- **Border:** 1px sólida, `#333333` (opcional)
- **Border-radius:** 8px
- **Padding:** 16px
- **Box-shadow:** Sutil (opcional, `0 2px 8px rgba(0,0,0,0.3)`)

#### Card com Header (Treino/Aluno)
```
┌─────────────────────┐
│ [Ícone] Título      │ ← Header (pode ter cor de fundo)
├─────────────────────┤
│ Conteúdo do card    │
│                     │
└─────────────────────┘
```

#### Card Interativo (Hover)
- Leve mudança de background
- Cursor pointer
- Transição suave

### 2.4 Listas e Tabelas

#### Lista de Itens
```
┌─ Item 1
│  ├─ Descrição ou info secundária
│  └─ [Ícone de ação]
├─ Item 2
│  └─ [Similar]
└─ Item N
```

#### Tabela
- **Headers:** Background cinza, texto branco
- **Rows:** Alternadas (opcional) ou todas iguais
- **Borders:** Linhas finas cinza entre linhas
- **Hover:** Row inteira com leve destaque

### 2.5 Modais e Dialogs

#### Modal
- **Background overlay:** Preto com 70% opacidade
- **Modal content:** Card padrão, centered
- **Max-width:** 500px (ou responsivo)
- **Close button:** Canto superior direito (X ou icon)

#### Confirmação
```
┌─────────────────────┐
│ ⚠️ Título           │
├─────────────────────┤
│ Mensagem de texto   │
├─────────────────────┤
│ [Cancelar] [Confirmar]
└─────────────────────┘
```

### 2.6 Badges e Tags

#### Badge (Status)
- **Padding:** 4px 8px
- **Border-radius:** 4px
- **Font-size:** 12px
- **Cores por status:**
  - `Ativo`: Verde
  - `Inativo`: Cinza
  - `Novo`: Azul/Cyan
  - `Destaque`: Amarelo/Neon

#### Tag
- Versão maior do badge
- **Padding:** 6px 12px
- **Closeable:** Pode ter X para remover

### 2.7 Navegação

#### Top Navigation Bar (se houver)
- **Height:** 56px ou 64px
- **Background:** Cinza muito escuro (`#1E1E1E`)
- **Border-bottom:** 1px cinza
- **Logo + Menu items + User menu**

#### Sidebar (se houver)
- **Width:** ~250px ou ~280px
- **Background:** Preto/Muito escuro
- **Border-right:** 1px cinza
- **Menu items com hover/active state**

#### Bottom Navigation (Mobile)
- **Height:** 56px
- **4-5 items** com ícones
- **Active:** Texto + ícone em verde neon

#### Tabs
- **Style:** Underline ou buttons
- **Active:** Verde neon, underline ou background
- **Inactive:** Cinza

### 2.8 Alertas e Notificações

#### Alert/Toast
```
[Ícone] Mensagem
       Pode ter botão de "fechar"
```
- **Padding:** 12px 16px
- **Border-radius:** 8px
- **Cores por tipo:**
  - `Success`: Fundo verde escuro, ícone verde
  - `Error`: Fundo vermelho escuro, ícone vermelho
  - `Info`: Fundo azul escuro, ícone azul
  - `Warning`: Fundo amarelo escuro, ícone amarelo

### 2.9 Spinners/Loaders

#### Loading Spinner
- Círculo rotativo em verde neon
- 32px × 32px (tamanho padrão)
- Pode ter label "Carregando..."

#### Skeleton Loaders
- Placeholder cinza com animation de "shimmer"
- Mesmo tamanho/layout do conteúdo final

---

## 3. Telas Principais

### 3.1 Fluxo de Autenticação

#### Tela: Login
**Layout:**
```
┌─────────────────────────────┐
│                             │
│      [Logo/Título]          │
│                             │
│  Email Input                │
│  Senha Input                │
│                             │
│  [Login Button]             │
│  [Continuar com Google]     │
│                             │
│  Esqueci minha senha?       │
│  Não tem conta? Cadastro    │
│                             │
└─────────────────────────────┘
```

**Componentes:**
- Logo ou título "Academia Training"
- Email input (com label)
- Password input (com toggle show/hide)
- Botão primário "Entrar"
- Botão com ícone Google "Continuar com Google"
- Links de "Esqueci minha senha" e "Registre-se"

**Responsive:**
- Desktop: Formulário no centro, ~400px wide
- Mobile: Full width com padding
- Tablet: Centrado, max-width ~500px

---

#### Tela: Registro - Personal
**Layout:**
```
┌─────────────────────────────┐
│  ← Voltar  Novo Personal    │
├─────────────────────────────┤
│                             │
│  Nome Input                 │
│  Email Input                │
│  Senha Input                │
│  Confirmar Senha Input      │
│  Especialidade Input        │
│  (opcional)                 │
│                             │
│  ☐ Concordo com T&C         │
│                             │
│  [Criar Conta]              │
│  [Continuar com Google]     │
│                             │
│  Já tem conta? Login        │
│                             │
└─────────────────────────────┘
```

**Componentes:**
- Header com botão voltar
- 5 inputs (nome, email, senha, confirmar, especialidade)
- Checkbox de termos
- Botões de criação
- Link para login

---

#### Tela: Registro - Aluno (Fase 1)
**Layout:**
```
┌─────────────────────────────┐
│                             │
│      [Logo/Título]          │
│                             │
│  Nome Input                 │
│  Email Input                │
│  Senha Input                │
│  Confirmar Senha Input      │
│                             │
│  ☐ Concordo com T&C         │
│                             │
│  [Criar Conta]              │
│  [Continuar com Google]     │
│                             │
│  Já tem conta? Login        │
│                             │
└─────────────────────────────┘
```

**Componentes:**
- Mesmo layout de Personal, mas sem campo de especialidade

---

#### Tela: Registro - Aluno (Fase 2 - Código do Personal)
**Layout:**
```
┌─────────────────────────────┐
│                             │
│  Bem-vindo!                 │
│  [Nome do Aluno]            │
│                             │
│  Insira o código do seu     │
│  personal para começar      │
│                             │
│  ┌─────────────────────┐    │
│  │ Código do Personal  │    │
│  └─────────────────────┘    │
│                             │
│  [Vincular Personal]        │
│                             │
│  [Pular por enquanto]       │
│                             │
└─────────────────────────────┘
```

**Componentes:**
- Título de boas-vindas
- Input para código (monospace, maior)
- Botão primário "Vincular"
- Link secundário "Pular por enquanto"
- Pode ter ícone de código/scanner

---

#### Tela: Recuperar Senha
**Layout:**
```
┌─────────────────────────────┐
│  ← Voltar                   │
├─────────────────────────────┤
│                             │
│  Recuperar Senha            │
│                             │
│  Insira seu email para      │
│  receber um link de reset   │
│                             │
│  Email Input                │
│                             │
│  [Enviar Link]              │
│                             │
│  Voltar ao Login            │
│                             │
└─────────────────────────────┘
```

---

### 3.2 Fluxo Personal

#### Tela: Dashboard Personal (Meus Treinos)
**Layout:**
```
┌──────────────────────────────────┐
│ [Menu] Academia Training [Perfil]│
├──────────────────────────────────┤
│                                  │
│  Meus Treinos                    │
│  [+ Novo Treino]                 │
│                                  │
│  Treino 1              [Edit]     │
│  ├─ Período: Semana              │
│  ├─ 5 exercícios                 │
│  ├─ Atualizado: 10/12/2026       │
│  └─ Status: Ativo ✓              │
│                                  │
│  Treino 2              [Edit]     │
│  ├─ Período: Mês                 │
│  ├─ 8 exercícios                 │
│  ├─ Atualizado: 05/12/2026       │
│  └─ Status: Ativo ✓              │
│                                  │
│  [Arquivado] [Recentes]          │
│                                  │
└──────────────────────────────────┘
```

**Componentes:**
- Header com navegação
- Título "Meus Treinos"
- Botão grande "+ Novo Treino"
- Cards de treino com:
  - Nome do treino
  - Período (semana/mês)
  - Quantidade de exercícios
  - Data de atualização
  - Status badge (Ativo/Inativo)
  - Menu de ações (Edit, Delete, Archive)
- Tabs ou filtros para diferentes status

**Responsivo:**
- Desktop: Grid 2-3 colunas
- Mobile: 1 coluna, lista

---

#### Tela: Criar/Editar Treino
**Layout:**
```
┌──────────────────────────────────┐
│ ← Voltar  Novo Treino            │
├──────────────────────────────────┤
│                                  │
│  Nome do Treino                  │
│  [Input]                         │
│                                  │
│  Período                         │
│  ◉ Semana  ○ Mês                 │
│                                  │
│  Descrição (opcional)            │
│  [Textarea]                      │
│                                  │
│  ─────────────────────────────── │
│                                  │
│  Exercícios                      │
│  [+ Adicionar Exercício]          │
│                                  │
│  1. Supino                       │
│     Séries mín: 3  Reps mín: 10  │
│     Notas: Manter forma          │
│     [Edit] [Delete]              │
│                                  │
│  2. Agachamento                  │
│     Séries mín: 4  Reps mín: 8   │
│     [Edit] [Delete]              │
│                                  │
│  ─────────────────────────────── │
│                                  │
│  [Cancelar] [Salvar como Rascunho]│
│            [Publicar Treino]      │
│                                  │
└──────────────────────────────────┘
```

**Componentes:**
- Header com voltar
- Input para nome (obrigatório)
- Radio buttons para período
- Textarea para descrição (opcional)
- Seção de exercícios com lista
- Botão "+ Adicionar Exercício"
- Cada exercício em card com:
  - Nome
  - Séries mínimas (input number)
  - Repetições mínimas (input number)
  - Notas/dicas (textarea)
  - Botões de editar/deletar
  - Handle para arrastar (opcional)
- Botões de ação: Cancelar, Salvar como Rascunho, Publicar

---

#### Tela: Meus Alunos
**Layout:**
```
┌──────────────────────────────────┐
│ [Menu] Academia Training [Perfil]│
├──────────────────────────────────┤
│                                  │
│  Meus Alunos                     │
│  [Código: ABC123XYZ] [Copiar]    │
│  Gerar Novo Código               │
│                                  │
│  Total: 12 alunos                │
│  Últimos ativos: 8               │
│                                  │
│  Aluno 1          Supino: 20kg    │
│  ├─ Email: aluno@email.com       │
│  ├─ Vinculado: 15/10/2026        │
│  └─ Último treino: Hoje  [Detalhes]
│                                  │
│  Aluno 2          Agachamento: 60kg
│  ├─ Mesmo layout...              │
│                                  │
│  [Buscar Aluno] [Filtrar Status] │
│                                  │
└──────────────────────────────────┘
```

**Componentes:**
- Código do personal destacado (com botão copiar)
- Link "Gerar Novo Código"
- Estatísticas rápidas (total, ativos)
- Cards de aluno com:
  - Nome
  - Email
  - Data de vinculação
  - Último treino realizado
  - Record/melhor performance
  - Botão "Detalhes" ou "Ver Histórico"
  - Menu de ações (remover, etc)
- Input de busca
- Filtros

---

#### Tela: Detalhes do Aluno (Progress)
**Layout:**
```
┌──────────────────────────────────┐
│ ← Voltar  João Silva             │
├──────────────────────────────────┤
│                                  │
│  Informações                     │
│  Email: joao@email.com           │
│  Vinculado desde: 15/10/2026     │
│  Código usado: ABC123XYZ         │
│                                  │
│  ─────────────────────────────── │
│                                  │
│  Progresso                       │
│  Treinos completados: 24         │
│  Última atividade: Hoje          │
│                                  │
│  ─────────────────────────────── │
│                                  │
│  Records do Aluno                │
│  Supino: 7 reps × 20kg           │
│  Agachamento: 5 reps × 60kg      │
│  Rosca Direta: 10 reps × 15kg    │
│                                  │
│  ─────────────────────────────── │
│                                  │
│  Histórico Recente (últimos 10)  │
│  10/12 - Treino Semana 2: 100%   │
│  08/12 - Treino Semana 1: 95%    │
│  ...                             │
│                                  │
│  [Remover Aluno]                 │
│                                  │
└──────────────────────────────────┘
```

**Componentes:**
- Header com voltar
- Seção de informações do aluno
- Estatísticas de progresso
- Cards de records (exercício, reps, carga)
- Timeline ou lista de histórico
- Botão de ação (remover)

---

### 3.3 Fluxo Aluno

#### Tela: Dashboard Aluno (Treinos)
**Layout:**
```
┌──────────────────────────────────┐
│ [Menu] Academia Training [Perfil]│
├──────────────────────────────────┤
│                                  │
│  Meus Treinos                    │
│                                  │
│  Personal: João Silva            │
│  [Trocar Personal] [Desvincular] │
│                                  │
│  Treino Semana 1                 │
│  ├─ 5 exercícios                 │
│  ├─ Atualizado: 10/12/2026       │
│  └─ [Iniciar Treino]             │
│                                  │
│  Treino Semana 2                 │
│  ├─ 5 exercícios                 │
│  ├─ Atualizado: 10/12/2026       │
│  └─ [Iniciar Treino]             │
│                                  │
│  Treino Mês 1                    │
│  ├─ 8 exercícios                 │
│  ├─ Atualizado: 01/12/2026       │
│  └─ [Iniciar Treino]             │
│                                  │
│  [Meus Records]                  │
│  [Histórico Completo]            │
│                                  │
└──────────────────────────────────┘
```

**Componentes:**
- Header com navegação
- Seletor de personal (nome + botões de trocar/desvincular)
- Cards de treino com:
  - Nome do treino
  - Número de exercícios
  - Data de atualização
  - Botão grande "Iniciar Treino"
- Links para "Meus Records" e "Histórico"
- Se tiver múltiplos personals, mostrar abas ou filtros

---

#### Tela: Detalhes do Treino (antes de iniciar)
**Layout:**
```
┌──────────────────────────────────┐
│ ← Voltar  Treino Semana 1        │
├──────────────────────────────────┤
│                                  │
│  Exercícios (5 total)            │
│                                  │
│  1. Supino                       │
│     Séries mín: 3                │
│     Repetições mín: 10           │
│     Notas: Manter forma          │
│     Seu record: 7 reps × 20kg    │
│                                  │
│  2. Agachamento                  │
│     Séries mín: 4                │
│     Repetições mín: 8            │
│     Seu record: 5 reps × 60kg    │
│                                  │
│  3-5. ... (similar)              │
│                                  │
│  ─────────────────────────────── │
│                                  │
│  [Cancelar]  [Iniciar Treino]    │
│                                  │
└──────────────────────────────────┘
```

**Componentes:**
- Header com voltar
- Nome do treino como título
- Lista de exercícios com:
  - Número e nome
  - Séries/reps mínimas recomendadas
  - Notas do personal
  - Record pessoal do aluno (se houver)
- Botões de ação

---

#### Tela: Executando Treino
**Layout:**
```
┌──────────────────────────────────┐
│ ← Parar  Treino Semana 1  3/5    │
├──────────────────────────────────┤
│                                  │
│  Exercício 1 de 5                │
│  Supino                          │
│                                  │
│  ┌────────────────────────────┐  │
│  │ Recomendado:               │  │
│  │ 3 séries × 10 reps mín     │  │
│  │                            │  │
│  │ Seu record:                │  │
│  │ 7 reps × 20kg              │  │
│  └────────────────────────────┘  │
│                                  │
│  Registre sua execução:          │
│                                  │
│  Séries: [3]                     │
│  Repetições: [10]                │
│  Carga (kg): [20]                │
│                                  │
│  Notas (opcional):               │
│  [Textarea]                      │
│                                  │
│  ─────────────────────────────── │
│                                  │
│  [← Anterior]  [Próximo →]       │
│  [Concluído]                     │
│                                  │
└──────────────────────────────────┘
```

**Componentes:**
- Header com progresso (3/5 exercícios)
- Botão "Parar" com aviso
- Nome e número do exercício
- Card com recomendações do personal
- Card com record pessoal
- Inputs para:
  - Séries realizadas
  - Repetições realizadas
  - Carga utilizada (com unit selector kg/lb)
- Textarea para notas
- Botões de navegação e conclusão
- Pode ter timer opcional

---

#### Tela: Resumo do Treino (fim)
**Layout:**
```
┌──────────────────────────────────┐
│                                  │
│  ✓ Treino Concluído!             │
│                                  │
│  Treino Semana 1                 │
│  Tempo total: 45 minutos         │
│                                  │
│  Resumo:                         │
│  Supino: 7 reps × 20kg           │
│  ├─ Exigido: 3 séries × 10 reps  │
│  ├─ Realizado: 3 séries × 7 reps │
│  └─ Record batido? ✓             │
│                                  │
│  Agachamento: 5 reps × 60kg      │
│  ├─ Exigido: 4 séries × 8 reps   │
│  ├─ Realizado: 4 séries × 5 reps │
│  └─ Record batido? ✗             │
│                                  │
│  ... (demais exercícios)         │
│                                  │
│  ─────────────────────────────── │
│                                  │
│  [Voltar] [Ver Meus Records]     │
│  [Fazer Outro Treino]            │
│                                  │
└──────────────────────────────────┘
```

**Componentes:**
- Ícone de sucesso/checkmark
- Título de conclusão
- Nome do treino
- Tempo total (se rastreado)
- Resumo de cada exercício com:
  - Recomendação do personal
  - O que foi realizado
  - Indicador se bateu o record ✓/✗
- Botões de ação (voltar, ver records, próximo treino)

---

#### Tela: Meus Records
**Layout:**
```
┌──────────────────────────────────┐
│ [Menu] Academia Training [Perfil]│
├──────────────────────────────────┤
│                                  │
│  Meus Records                    │
│                                  │
│  Filtrar: [Personal 1] [Todos]   │
│                                  │
│  Supino                          │
│  7 reps × 20kg - 15/12/2026      │
│  Histórico: 5, 6, 7... (últimas) │
│                                  │
│  Agachamento                     │
│  5 reps × 60kg - 14/12/2026      │
│  Histórico: 3, 4, 5... (últimas) │
│                                  │
│  Rosca Direta                    │
│  10 reps × 15kg - 12/12/2026     │
│  Histórico: 8, 9, 10... (últimas)│
│                                  │
│  Leg Press                       │
│  12 reps × 80kg - 10/12/2026     │
│  Histórico: 10, 11, 12... (últi) │
│                                  │
│  ... (outros exercícios)         │
│                                  │
│  [Clique em um para ver mais]    │
│                                  │
└──────────────────────────────────┘
```

**Componentes:**
- Header com navegação
- Título "Meus Records"
- Filtro por personal (se tiver múltiplos)
- Cards de record com:
  - Nome do exercício
  - Melhor carga × reps
  - Data do record
  - Histórico compacto dos últimos registros
  - Clicável para expandir

---

#### Tela: Detalhe do Record (Expandido)
**Layout:**
```
┌──────────────────────────────────┐
│ ← Voltar  Supino                 │
├──────────────────────────────────┤
│                                  │
│  Seu Melhor Record               │
│  7 reps × 20kg                   │
│  Data: 15/12/2026                │
│                                  │
│  ─────────────────────────────── │
│                                  │
│  Histórico (últimas 10)          │
│                                  │
│  15/12 - 7 reps × 20kg  ⭐ Atual │
│  14/12 - 6 reps × 20kg           │
│  12/12 - 7 reps × 18kg           │
│  10/12 - 6 reps × 18kg           │
│  08/12 - 5 reps × 20kg           │
│  ... (mais antigos)              │
│                                  │
│  ─────────────────────────────── │
│                                  │
│  Gráfico (opcional)              │
│  [Mostrar variação de carga]     │
│                                  │
│  ─────────────────────────────── │
│                                  │
│  Próxima meta sugerida:          │
│  8 reps × 20kg                   │
│  ou 7 reps × 22kg                │
│                                  │
└──────────────────────────────────┘
```

**Componentes:**
- Header com voltar
- Destaque do record atual
- Lista de histórico com:
  - Data
  - Reps × carga
  - Ícone de record atual (⭐)
- Gráfico de progressão (opcional)
- Sugestão de próxima meta

---

#### Tela: Histórico Completo
**Layout:**
```
┌──────────────────────────────────┐
│ [Menu] Academia Training [Perfil]│
├──────────────────────────────────┤
│                                  │
│  Histórico de Treinos            │
│                                  │
│  Filtrar: [Período] [Personal]   │
│                                  │
│  15/12/2026 - Treino Semana 2    │
│  ├─ Tempo: 45 min                │
│  ├─ 5/5 exercícios               │
│  ├─ Records batidos: 2           │
│  └─ [Ver Detalhes]               │
│                                  │
│  14/12/2026 - Treino Semana 1    │
│  ├─ Tempo: 42 min                │
│  ├─ 5/5 exercícios               │
│  ├─ Records batidos: 0           │
│  └─ [Ver Detalhes]               │
│                                  │
│  12/12/2026 - Treino Mês 1       │
│  ├─ Tempo: 55 min                │
│  ├─ 8/8 exercícios               │
│  ├─ Records batidos: 1           │
│  └─ [Ver Detalhes]               │
│                                  │
│  ... (mais antigos)              │
│                                  │
│  [Carregar mais]                 │
│                                  │
└──────────────────────────────────┘
```

**Componentes:**
- Filtros de período e personal
- Cards de execução com:
  - Data
  - Nome do treino
  - Tempo total
  - Quantidade de exercícios completados
  - Número de records batidos
  - Botão "Ver Detalhes"
- Paginação ou "Carregar mais"

---

### 3.4 Fluxo de Configurações/Perfil

#### Tela: Perfil (Aluno)
**Layout:**
```
┌──────────────────────────────────┐
│ [Menu] Academia Training [Perfil]│
├──────────────────────────────────┤
│                                  │
│  Meu Perfil                      │
│                                  │
│  [Avatar]                        │
│  João Silva                      │
│  joao@email.com                  │
│  [Editar Perfil]                 │
│                                  │
│  ─────────────────────────────── │
│                                  │
│  Dados Físicos                   │
│  Altura: 1.80m  [Editar]         │
│  Peso: 85kg     [Editar]         │
│                                  │
│  ─────────────────────────────── │
│                                  │
│  Meus Personals                  │
│  João Silva (Personal A)         │
│  Vinculado: 15/10/2026           │
│  [Desvincular]                   │
│                                  │
│  ─────────────────────────────── │
│                                  │
│  Preferências                    │
│  ☐ Notificações ativas           │
│  ☐ Recordar de treinar           │
│  Unidade: [kg] [lb]              │
│                                  │
│  ─────────────────────────────── │
│                                  │
│  [Editar Senha]                  │
│  [Sair] [Deletar Conta]          │
│                                  │
└──────────────────────────────────┘
```

---

#### Tela: Perfil (Personal)
**Layout:**
```
┌──────────────────────────────────┐
│ [Menu] Academia Training [Perfil]│
├──────────────────────────────────┤
│                                  │
│  Meu Perfil                      │
│                                  │
│  [Avatar]                        │
│  João Silva                      │
│  joao.trainer@email.com          │
│  Especialidade: Personal Trainer │
│  [Editar Perfil]                 │
│                                  │
│  ─────────────────────────────── │
│                                  │
│  Meu Código                      │
│  ABC123XYZ                       │
│  [Copiar] [Gerar Novo Código]    │
│                                  │
│  ─────────────────────────────── │
│                                  │
│  Estatísticas                    │
│  Total de alunos: 12             │
│  Alunos ativos: 8                │
│  Treinos criados: 24             │
│                                  │
│  ─────────────────────────────── │
│                                  │
│  Preferências                    │
│  Tema: [Dark] [Light]            │
│  Notificações: ☑ Ativas          │
│                                  │
│  ─────────────────────────────── │
│                                  │
│  [Editar Senha]                  │
│  [Sair] [Deletar Conta]          │
│                                  │
└──────────────────────────────────┘
```

---

## 4. Padrões de Interação

### 4.1 Estados de Componentes

#### Buttons
- **Normal**: Cor base, cursor pointer
- **Hover**: Leve mudança de opacidade/tom, sombra sutil
- **Active/Pressed**: Tom mais escuro ou diferente
- **Disabled**: Opacidade 50%, cursor not-allowed
- **Loading**: Spinner dentro do botão, desativado

#### Inputs
- **Empty**: Placeholder visível
- **Focused**: Border verde, shadow sutil
- **Filled**: Texto visível
- **Error**: Border vermelha, mensagem de erro vermelha abaixo
- **Disabled**: Background mais claro, não editável

### 4.2 Transições

- **Tempo padrão**: 200ms-300ms
- **Easing**: ease-in-out
- **Hover effects**: Suaves, não abruptos
- **Modais**: Fade in/out 200ms

### 4.3 Validação de Formulários

- **Real-time validation** (opcional)
- **Error messages** aparecem abaixo do input
- **Cor vermelha** para erros
- **Campo obrigatório**: Asterisco (*) no label
- **Formulário inválido**: Botão submit desativado

### 4.4 Feedback do Usuário

- **Submissão bem-sucedida**: Toast verde com checkmark
- **Erro**: Toast vermelho com ícone X
- **Avisos**: Toast amarelo com ícone !
- **Informação**: Toast azul com ícone i
- **Toast duration**: 3-4 segundos (ou dismissible)

---

## 5. Responsividade

### Breakpoints

| Dispositivo | Width | Colunas |
|-------------|-------|---------|
| Mobile | < 480px | 1 |
| Tablet | 480px - 768px | 2 |
| Laptop | 768px - 1200px | 3 |
| Desktop | > 1200px | 3-4 |

### Adaptações por Tamanho

**Mobile (< 480px):**
- Full width com padding 12px
- Single column layouts
- Bottom sheet para modais
- Tap targets mínimo 44x44px
- Texto maior (legibilidade)

**Tablet (480px - 768px):**
- Padding 16px
- 2 colunas para cards
- Modais centradas
- Sidebars como drawer (hamburger)

**Desktop (> 768px):**
- Padding 24px-32px
- 3+ colunas
- Sidebars fixas ou toggleáveis
- Modais centradas, max-width

---

## 6. Acessibilidade

- **WCAG 2.1 AA** como baseline
- **Contraste**: Mínimo 4.5:1 para texto
- **Zoom**: Suportar até 200%
- **Keyboard navigation**: Todos os componentes clicáveis devem ser acessíveis por tab
- **Labels**: Inputs devem ter labels associadas
- **Alt text**: Todas as imagens devem ter alt text
- **ARIA**: Usar quando necessário para leitores de tela
- **Focus indicators**: Visíveis e destacados (geralmente verde neon)

---

## 7. Dark Mode

A aplicação é **100% dark mode**. Não há light mode no MVP.

**Paleta dark:**
- Background: `#0F0F0F` ou `#1A1A1A`
- Surface: `#1E1E1E` ou `#2A2A2A`
- Text primário: `#FFFFFF`
- Text secundário: `#999999`
- Accent: Verde neon `#00FF00` ou `#CCFF00`

---

## 8. Implementação com Figma

### Como usar o design no desenvolvimento:

1. **Abrir arquivo Figma**: https://www.figma.com/design/R8pdk6BolGnxQlTGsiUZUk/Pedro-Henrique
2. **Usar Inspect mode** para:
   - Medir distâncias (espaçamentos)
   - Verificar cores exatas (export como hex)
   - Copiar estilos de texto (font, size, weight)
   - Baixar assets e ícones
3. **Replicar exatamente** o layout, espaçamento e interações
4. **Validar com protótipo interativo** do Figma se houver
5. **Manter sincronizado** com atualizações do design

### Assets do Figma:
- Ícones
- Ilustrações
- Componentes reutilizáveis
- Variações de estados

---

## 9. Notas Finais

- **Consistência**: Todos os componentes seguem o design system
- **Simplicidade**: UI limpa, sem excesso visual
- **Usabilidade**: Foco em fluxos claros e intuitivos
- **Performance**: Carregamento rápido, especialmente em mobile
- **Mobile-first**: Design pensado para mobile primeiro

---

**Versão:** 1.0  
**Data:** 2026-12-18  
**Status:** Pronto para Implementação
