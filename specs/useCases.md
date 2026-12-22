# Casos de Uso - Academia Training App

## 🥇 Regra de Ouro de Interface

- 🎨 **Toda tela deve seguir fielmente o design do Figma** (arquivo `R8pdk6BolGnxQlTGsiUZUk`, página "App – Telas").
- 🚫 **Não inventar telas, seções, campos, botões, abas ou fluxos** que não existam no Figma.
- ❓ Se um caso de uso exigir algo que o Figma não mostra, **perguntar antes de implementar**, em vez de criar a tela por conta própria.
- 🔁 Quando o caso de uso e o Figma divergirem, registrar a divergência e decidir com o time antes de codificar.

## 📌 Notas Importantes da v1.1

### Autenticação com Google
- ✅ Todos os fluxos de registro e login incluem opção "Continuar com Google"
- ✅ Preenche automaticamente Email e Nome

### Código do Personal (Comportamento Revisado)
- 🔐 **Código Antigo NÃO é desvinculado** quando novo é gerado
- 🔐 Alunos vinculados com código antigo **permanecem vinculados permanentemente**
- 🔐 Novo código é apenas para **novos alunos**
- 🔐 Personal pode visualizar alunos agrupados por qual código usaram

### Fluxo do Aluno Simplificado
- ⚡ **Logo após registrar**, aluno é redirecionado direto para **tela de código do personal**
- ⚡ Essa é a **única tela** para alunos sem personal vinculado
- ⚡ Apenas após vincular, aluno vê treinos

### Records de Exercícios (Histórico Simplificado)
- 🏆 **Record = Melhor performance** de um exercício (carga × reps)
- 🏆 Exemplo: "Supino: 7 reps com 20kg - 15/12/2026"
- 🏆 Aluno tenta **bater seu próprio record**
- 🏆 Histórico simplificado: apenas últimos 10 registros por exercício

---

## 1. UC001: Registrar Personal

**Ator Principal:** Personal Trainer

**Precondições:**
- Pessoa não possui conta no sistema
- Email válido e único

**Fluxo Principal:**
1. Personal acessa a tela de registro
2. Pode escolher entre:
   - Preencher manualmente: Email, Senha, Nome, (Especialidade - opcional)
   - Ou clicar em "Continuar com Google"
3. Se Google: Sistema autentica via Google e preenche Email e Nome automaticamente
4. Concorda com os termos de serviço
5. Clica em "Criar Conta"
6. Sistema valida os dados
7. Sistema cria a conta e gera **código único do personal** (imutável)
8. Sistema exibe o código para o personal
9. Personal é redirecionado para o dashboard

**Fluxo Alternativo (Email já registrado):**
- 6a. Se email já existe → Exibe erro "Email já cadastrado"
- 6b. Personal clica em "Voltar ao Login"

**Fluxo Alternativo (Google - Conta Existente):**
- 2a. Personal clica em "Continuar com Google"
- 2b. Se email já está registrado → Redireciona para login

**Pós-condições:**
- Conta criada com tipo "PERSONAL"
- Código único gerado e armazenado
- Personal pode criar treinos

---

## 2. UC002: Registrar Aluno

**Ator Principal:** Aluno

**Precondições:**
- Pessoa não possui conta no sistema
- Email válido e único

**Fluxo Principal:**
1. Aluno acessa a tela de registro
2. Pode escolher entre:
   - Preencher manualmente: Email, Senha, Nome, (Dados Físicos - opcional: altura, peso)
   - Ou clicar em "Continuar com Google"
3. Se Google: Sistema autentica via Google e preenche Email e Nome automaticamente
4. Concorda com os termos de serviço
5. Clica em "Criar Conta"
6. Sistema valida os dados
7. Sistema cria a conta
8. **Sistema redireciona direto para tela de vinculação** com campo para inserir código do personal
9. Exibe mensagem: "Insira o código do seu personal para começar"

**Fluxo Alternativo (Email já registrado):**
- 6a. Se email já existe → Exibe erro "Email já cadastrado"
- 6b. Aluno clica em "Voltar ao Login"

**Fluxo Alternativo (Google - Conta Existente):**
- 2a. Aluno clica em "Continuar com Google"
- 2b. Se email já está registrado → Redireciona para login

**Fluxo Alternativo (Aluno Pula Vinculação):**
- 8a. Aluno pode clicar em "Pular por enquanto" (fica como botão menor)
- 8b. Mas essa será a tela padrão para alunos sem personal

**Pós-condições:**
- Conta criada com tipo "ALUNO"
- Aluno segue diretamente para tela de código do personal
- Sem dashboard até vincular-se a um personal

---

## 3. UC003: Fazer Login

**Ator Principal:** Personal ou Aluno

**Precondições:**
- Usuário possui conta registrada
- Usuário está deslogado

**Fluxo Principal:**
1. Usuário acessa tela de login
2. Pode escolher entre:
   - Preencher: Email e Senha
   - Ou clicar em "Continuar com Google"
3. Se Google: Sistema autentica via Google
4. Clica em "Entrar"
5. Sistema valida credenciais
6. Sistema autentica o usuário
7. Para Personal: Redireciona para dashboard de treinos
8. Para Aluno sem personal: Redireciona para tela de código do personal
9. Para Aluno com personal: Redireciona para treinos do personal

**Fluxo Alternativo (Credenciais Inválidas):**
- 5a. Email não encontrado ou senha incorreta → Exibe erro "Email ou senha inválidos"
- 5b. Usuário tenta novamente

**Pós-condições:**
- Usuário autenticado
- Sessão iniciada
- Redirecionado para dashboard apropriado

---

## 4. UC004: Visualizar e Gerar Novo Código do Personal

**Ator Principal:** Personal Trainer

**Precondições:**
- Personal está autenticado
- Personal já tem conta criada (tem código gerado)

**Fluxo Principal:**
1. Personal abre "Códigos" no menu (tela "Seus códigos")
2. Visualiza o código ativo em destaque, com quantos alunos entraram por ele e a data de criação
3. Pode copiar o código, copiar o link de convite (ou compartilhar, no celular) para enviar aos alunos
4. Vê os códigos anteriores (código, data, alunos vinculados, "Não aceita novos") e "Alunos por código"
5. "Ver alunos" abre a lista de alunos filtrada por aquele código

**Link de convite:** `/convite/CÓDIGO`. Quem não tem login vai para o cadastro (já como aluno) e o último passo vem com o código preenchido; aluno logado vai direto ao último passo para confirmar o vínculo.

**Fluxo Alternativo (Gerar Novo Código):**
- 4a. Personal clica em "Gerar novo código"
- 4b. Sistema abre a confirmação (bottom sheet no celular) comparando o código atual e o novo, com o aviso: "Um novo código será criado. Alunos vinculados com código antigo permanecerão vinculados. Apenas novos alunos usarão este novo código."
- 4c. Personal confirma
- 4d. Sistema gera novo código (ex: XYZ789DEF) sem desativar o anterior
- 4e. Personal agora tem um código ativo e um anterior:
   - **Código Antigo (ABC123XYZ)**: Alunos já vinculados continuam vinculados, não aceita novos
   - **Código Novo (XYZ789DEF)**: Apenas para novos alunos
- 4f. Personal pode ver lista de alunos por código vinculado

**Comportamento Importante:**
- ⚠️ Alunos vinculados com código antigo **NÃO podem ser desvinculados pelo código**
- ✅ Alunos continuam vinculados mesmo após novo código gerado
- 🔐 Apenas alunos desvinculando-se manualmente ou personal removendo-os quebram a relação

**Pós-condições:**
- Personal pode visualizar seu código(s)
- Código(s) pode ser compartilhado com alunos
- Histórico de códigos mantido para auditoria

---

## 5. UC005: Vincular Aluno a Personal

**Ator Principal:** Aluno

**Precondições:**
- Aluno está autenticado
- Aluno conhece o código do personal
- Personal com esse código existe no sistema
- Aluno ainda não está vinculado a esse personal

**Fluxo Principal:**
1. Aluno acessa "Meus Personals" ou "Adicionar Personal"
2. Clica em "Vincular Novo Personal"
3. Preenche o campo com o código do personal (ex: ABC123XYZ)
4. Clica em "Buscar" ou "Vincular"
5. Sistema valida o código
6. Sistema exibe confirmação com dados do personal (nome, especialidade)
7. Aluno clica em "Confirmar Vinculação"
8. Sistema cria a relação Personal-Aluno
9. Aluno é redirecionado e vê os treinos desse personal

**Fluxo Alternativo (Código Inválido):**
- 5a. Código não existe → Exibe "Código de personal não encontrado"
- 5b. Aluno tenta outro código

**Fluxo Alternativo (Já Vinculado):**
- 5a. Aluno já está vinculado → Exibe "Você já está vinculado a este personal"

**Pós-condições:**
- Aluno vinculado ao personal
- Aluno pode visualizar treinos do personal
- Personal vê o aluno em sua lista

---

## 6. UC006: Desagregar Aluno de Personal

**Ator Principal:** Aluno ou Personal

**Precondições:**
- Aluno está autenticado (ou Personal)
- Aluno está vinculado a um personal
- Relação de vinculação existe

**Fluxo Principal (Iniciado por Aluno):**
1. Aluno acessa "Meus Personals"
2. Encontra o personal na lista
3. Clica em "Desvincular" ou no ícone de remover
4. Sistema pede confirmação: "Deseja desvincular-se de [Nome do Personal]?"
5. Aluno confirma
6. Sistema remove a relação de vinculação
7. Aluno não vê mais os treinos desse personal

**Fluxo Alternativo (Iniciado por Personal):**
1. Personal acessa "Meus Alunos"
2. Encontra o aluno na lista
3. Clica em "Remover Aluno"
4. Sistema pede confirmação
5. Personal confirma
6. Sistema remove a relação de vinculação

**Pós-condições:**
- Vinculação removida
- Aluno não tem mais acesso aos treinos
- Histórico de execução é preservado (apenas não acessível)

---

## 7. UC007: Criar Treino

**Ator Principal:** Personal Trainer

**Precondições:**
- Personal está autenticado
- Personal tem pelo menos 1 aluno vinculado (opcional - pode criar mesmo sem alunos)

**Fluxo Principal:**
1. Personal acessa "Meus Treinos"
2. Clica em "Criar Novo Treino"
3. Preenche:
   - **Nome:** "Treino Semana 1 - Upper Body"
   - **Período:** Seleciona "SEMANA" ou "MÊS"
   - **Descrição:** (opcional)
4. Clica em "Próximo" ou "Adicionar Exercícios"
5. Personal adiciona exercícios (mínimo 1), pela **biblioteca de exercícios** ou em branco:
   - Nome do exercício
   - Séries mínimas (ex: 3)
   - Repetições mínimas (ex: 10)
   - Notas/Dicas (ex: "Manter forma, não usar impulso")
   - Ordem no treino
6. Pode adicionar mais exercícios clicando em "Adicionar Exercício" ou na biblioteca
7. Revisa todos os dados
8. Clica em "Publicar Treino"
9. Sistema valida e salva o treino
10. Treino fica visível para todos os alunos vinculados

**Fluxo Alternativo (Biblioteca de Exercícios):**
- 5a. Personal usa a biblioteca ao lado do treino (~90 itens organizados por grupo e subgrupo)
- 5b. Rola o carrossel de grupos (Peito, Costas, Ombros, Braços, Pernas, Core, Cardio). Ao escolher um grupo com mais de um subgrupo (ex.: Pernas → Quadríceps, Posterior, Glúteos, Panturrilha), aparece um segundo carrossel de subgrupos
- 5c. Pode buscar por nome (ignora maiúsculas)
- 5d. Cada item mostra "Grupo · Subgrupo"; ao clicar em "+", entra no treino com 3 séries × 10 reps (ajustável)

**Fluxo Alternativo (Adicionar Cardio):**
- 5e. Personal clica em "+ Adicionar cardio" (ou em "+" numa modalidade do grupo Cardio da biblioteca, que entra com 20 min e "pós-treino")
- 5f. Preenche:
   - **Modalidade** (ex.: Esteira, Bicicleta ergométrica, Elíptico, Remo, Escada, Corrida outdoor, HIIT)
   - **Duração** em minutos (obrigatória)
   - **Distância** em km (opcional)
   - **Intensidade** (opcional): PSE, velocidade ou inclinação
   - **FC alvo** em bpm (opcional)
   - **Momento no treino:** aquecimento, pós-treino ou sessão separada
   - Observações (opcional)
- 5g. O item de cardio ocupa uma posição na mesma sequência dos exercícios de musculação

**Fluxo Alternativo (Calendário do Treino):**
- 5h. O treino semanal ou mensal tem um **calendário**: no semanal, uma faixa de segunda a domingo; no mensal, a grade do mês de referência (setas trocam de mês; o padrão é o mês atual)
- 5i. Cada dia mostra quantos itens tem. O Personal escolhe um dia e monta o treino dele (ex.: segunda = peito e tríceps; terça = costas e bíceps)
- 5j. Exercícios da biblioteca, exercícios em branco e cardio entram no dia selecionado. O campo "Dia" do item permite movê-lo para outro dia
- 5k. As setas de ordem reordenam só dentro do dia
- 5l. Itens sem dia aparecem no atalho "Sem dia definido" com o aviso de que o aluno não os vê até receberem um dia. Enquanto nenhum item tiver dia, o treino vale como uma sessão única (comportamento anterior)
- 5m. Trocar o período (semana ↔ mês) tira os itens do calendário (voltam a "sem dia"); trocar para um mês mais curto tira só os dias que deixam de existir

**Fluxo Alternativo (Salvar como Rascunho):**
- 8a. Personal clica em "Salvar como Rascunho"
- 8b. Treino não é publicado ainda
- 8c. Personal pode editar depois

**Pós-condições:**
- Treino criado e armazenado
- Treino visível para alunos vinculados (se publicado)
- Histórico de criação registrado

---

## 8. UC008: Editar Treino

**Ator Principal:** Personal Trainer

**Precondições:**
- Personal está autenticado
- Treino existe e pertence ao personal
- Personal é o criador do treino

**Fluxo Principal:**
1. Personal acessa "Meus Treinos"
2. Encontra o treino na lista
3. Clica em "Editar treino" no menu "..." da linha
4. Sistema abre a tela de edição: calendário do treino, exercícios do dia e biblioteca de exercícios
5. Personal pode modificar:
   - Exercícios e itens de cardio (adicionar, remover, modificar, **reordenar**)
   - Dias do calendário (escolher o dia e montar o treino dele, ou **copiar um dia para outros**)
   - Alunos que recebem o treino (UC021)
6. Cada alteração é salva na hora; "Voltar" leva de volta à lista
7. Sistema valida e atualiza o treino
8. Alunos atribuídos veem a versão atualizada

> **Pendente de decisão:** nome, descrição e período são definidos na criação e **não podem mais ser editados** nesta tela (o bloco "Informações" foi retirado a pedido). Para voltar a editá-los, a proposta é um modal em "Editar treino".

**Fluxo Alternativo (Remover Exercício):**
- 5a. Personal clica em "X" no exercício
- 5b. Sistema pede confirmação
- 5c. Exercício é removido

**Fluxo Alternativo (Reordenar):**
- 5d. Personal usa as setas "para cima" e "para baixo" do item (exercício de musculação ou cardio)
- 5e. Sistema troca a posição do item com a do vizinho; no primeiro item a seta para cima e no último a seta para baixo ficam desabilitadas

**Fluxo Alternativo (Copiar dia) — proposta UX/UI, sem frame no Figma, depende de aprovação:**
- 5f. Com um dia selecionado que tem exercícios, personal clica em "Copiar para..."
- 5g. Sistema abre a escolha de um ou mais dias de destino (exceto o de origem), mostrando quantos itens cada dia já tem
- 5h. Se todos os dias escolhidos estiverem vazios, a cópia entra direto (somar)
- 5i. Se algum dia escolhido já tiver exercícios, sistema pergunta: **somar** aos exercícios existentes, ou **substituir** os exercícios desses dias (com aviso de que o histórico de execução deles é apagado); "Voltar" mantém a seleção
- 5j. Cópia é atômica: todos os itens entram ou nenhum entra; os itens copiados têm a mesma configuração (séries, repetições, cardio) e ganham novas posições no fim do treino

**Pós-condições:**
- Treino atualizado
- Alunos veem a nova versão
- Histórico anterior é sobrescrito (ou preservado em auditoria)

---

## 9. UC009: Arquivar ou Desativar Treino

**Ator Principal:** Personal Trainer

**Precondições:**
- Personal está autenticado
- Treino existe e pertence ao personal
- Treino está ativo

**Fluxo Principal:**
1. Personal acessa "Meus Treinos"
2. Encontra o treino na lista
3. Clica em "Mais Opções" ou menu
4. Seleciona "Arquivar" ou "Desativar"
5. Sistema pede confirmação: "Desativar este treino? Alunos não verão mais."
6. Personal confirma
7. Sistema muda o status para "INATIVO" ou "ARQUIVADO"
8. Treino não aparece mais na lista de treinos ativos dos alunos

**Pós-condições:**
- Treino desativado
- Alunos não veem o treino
- Histórico de execução é preservado

---

## 10. UC010: Visualizar Treinos do Personal

**Ator Principal:** Aluno

**Precondições:**
- Aluno está autenticado
- Aluno está vinculado a pelo menos 1 personal
- Personal atribuiu pelo menos um treino ativo ao aluno (UC021)

**Fluxo Principal:**
1. Aluno acessa o dashboard
2. Vê a lista de personals vinculados
3. Clica em um personal para ver os treinos
4. Sistema exibe os treinos ativos desse personal **que foram atribuídos a esse aluno** (treino de outro aluno ou sem alunos não aparece, e a API também recusa abri-lo ou executá-lo):
   - Nome, Período (Semana/Mês), Data de Atualização
5. Aluno pode selecionar um treino para ver detalhes
6. Sistema exibe:
   - Nome do treino
   - **Treino com calendário:** o calendário (semana ou mês) com a quantidade de itens por dia. O dia de hoje vem selecionado (ou o primeiro dia com itens) e o aluno pode escolher outro; dia sem itens aparece como descanso
   - Lista de exercícios do dia selecionado com séries/reps mínimas (treino sem calendário: lista única, como antes)
   - Itens de cardio: modalidade, duração, distância, intensidade e FC alvo (quando informados) e o momento no treino
   - Notas do personal

**Fluxo Alternativo (Sem Treinos):**
- 4a. Se nenhum treino foi atribuído ao aluno → Exibe "Seu personal ainda não passou nenhum treino para você."

**Pós-condições:**
- Aluno visualiza treinos
- Aluno pode iniciar a execução

---

## 11. UC011: Executar Treino

**Ator Principal:** Aluno

**Precondições:**
- Aluno está autenticado
- Aluno está vinculado a um personal
- Treino está disponível
- Aluno acessa o treino

**Execução por dia:** em treino com calendário o aluno inicia a execução de **um dia** ("Iniciar treino de segunda"): a execução traz só os exercícios de musculação daquele dia, o resumo compara só com eles e o histórico guarda o dia. Cada dia tem a própria execução em andamento. Dia só com cardio ou sem itens não pode ser iniciado. Treino sem calendário executa todos os exercícios, como antes.

**Observação:** a execução registra só os exercícios de musculação (séries, repetições e carga). Os itens de cardio aparecem no treino, mas não entram na execução, nos records nem na comparação com os mínimos.

**Fluxo Principal:**
1. Aluno visualiza treino e clica em "Iniciar Treino"
2. Sistema abre modo de execução
3. Para cada exercício na sequência:
   - Exibe nome, séries mínimas, reps mínimas, notas
   - Aluno preenche:
     - Séries realizadas
     - Repetições por série (ou total)
     - Carga utilizada (peso/kg)
     - Notas do aluno (opcional)
   - Clica em "Concluído" para passar ao próximo exercício
4. Após último exercício, Aluno clica em "Finalizar Treino"
5. Sistema exibe resumo:
   - Tempo total
   - Exercícios completados
   - Comparação com mínimos exigidos
6. Aluno clica em "Confirmar e Salvar"
7. Sistema armazena o registro de execução com timestamp

**Fluxo Alternativo (Parar no Meio):**
- 4a. Aluno clica em "Sair" ou volta
- 4b. Sistema pergunta: "Descartar execução?"
- 4c. Se confirma → Nada é salvo
- 4d. Se volta → Continua de onde parou

**Pós-condições:**
- Execução registrada no histórico
- Dados disponíveis para análise/progressão
- Aluno pode ver no histórico depois

---

## 12. UC012: Visualizar Records de Exercícios

**Ator Principal:** Aluno

**Precondições:**
- Aluno está autenticado
- Aluno realizou pelo menos 1 treino

**Fluxo Principal:**
1. Aluno acessa "Meus Records" ou "Histórico de Records"
2. Sistema exibe lista de exercícios com seu melhor record:
   - Nome do exercício
   - Melhor carga (em kg)
   - Melhor quantidade de repetições
   - Data do record
   - Pessoal que prescreveu o exercício
3. Para cada exercício, aluno vê:
   - Ex: "Supino: 7 reps com 20kg - 15/12/2026"
4. Aluno pode clicar em um record para ver:
   - Histórico de todas as tentativas desse exercício (últimos 10 registros)
   - Progressão da carga ao longo do tempo
   - Próxima meta sugerida

**Fluxo Alternativo (Sem Records):**
- 2a. Se ainda não completou nenhum exercício → Exibe "Comece a treinar para registrar seus records"

**Fluxo Alternativo (Filtrar por Personal):**
- 2b. Aluno pode filtrar records por personal específico

**Comportamento do Sistema:**
- ⭐ Record = **maior carga × quantidade de reps**
- 📊 Exemplo de cálculo: 5 reps com 25kg > 7 reps com 20kg (prioriza carga)
- 🔄 Cada execução de treino atualiza records automaticamente se bater o anterior

**Pós-condições:**
- Records visualizados
- Aluno motivado a bater seus próprios records
- Foco em progressão clara e visível

---

## 13. UC013: Visualizar Alunos e Progresso (Personal)

**Ator Principal:** Personal Trainer

**Precondições:**
- Personal está autenticado
- Personal tem pelo menos 1 aluno vinculado

**Fluxo Principal:**
1. Personal acessa "Meus Alunos"
2. Sistema exibe lista de alunos vinculados com:
   - Nome
   - Email
   - Data de vinculação
   - Último treino realizado
   - Status (Ativo/Inativo)
3. Personal clica em um aluno para ver progresso:
   - Histórico de execuções
   - Cargas por exercício (pode mostrar gráfico/tabela)
   - Conformidade com séries/reps mínimas
   - Notas do aluno
4. Personal pode anotar observações sobre o aluno

**Pós-condições:**
- Personal visualiza lista e dados de alunos
- Personal pode acompanhar aderência e progressão

---

## 14. UC014: Fazer Logout

**Ator Principal:** Personal ou Aluno

**Precondições:**
- Usuário está autenticado

**Fluxo Principal:**
1. Usuário clica em "Sair" ou "Logout"
2. Sistema pede confirmação (opcional)
3. Sistema encerra a sessão
4. Usuário é redirecionado para a página de login

**Pós-condições:**
- Sessão encerrada
- Dados em cache limpos (se aplicável)
- Usuário volta ao login

---

## 15. UC015: Recuperar Senha

**Ator Principal:** Personal ou Aluno (esqueceu a senha)

**Precondições:**
- Usuário está deslogado
- O servidor tem SMTP configurado (sem ele nenhum e-mail é enviado)

**Fluxo Principal:**
1. Usuário na tela de login clica em "Esqueceu sua senha?"
2. Preenche seu e-mail e clica em "Enviar link"
3. Sistema valida o formato do e-mail
4. Sistema mostra **sempre** a mesma mensagem ("Se o e-mail estiver cadastrado, você receberá o link em instantes"), exista ou não a conta
5. Se a conta existe, o sistema envia um e-mail com um link de uso único, válido por **60 minutos**
6. Usuário abre o link e informa a nova senha (mínimo 8 caracteres) duas vezes
7. Sistema valida, atualiza a senha e invalida todos os links em aberto do usuário
8. Usuário é redirecionado para o login com a mensagem "Senha redefinida"

**Regras de segurança:**
- O sistema não revela se um e-mail tem conta (mesma resposta e mesmo código HTTP)
- O token enviado por e-mail é aleatório (32 bytes); o banco guarda só o hash (SHA-256), então ler a tabela não permite usar o link
- Um pedido novo invalida os links anteriores
- Pedidos de redefinição e tentativas de usar token são limitados por IP (em produção)

**Fluxo Alternativo (Link inválido, usado ou expirado):**
- 6a. Exibe "Link inválido ou expirado. Peça um novo link." com atalho para pedir outro

**Pós-condições:**
- Senha redefinida e o link usado deixa de valer
- Usuário pode fazer login com a nova senha

---

## 16. UC016: Receber Notificações

**Ator Principal:** Personal ou Aluno

**Precondições:**
- Usuário está autenticado

**Eventos que geram aviso:**

| Evento | Quem recebe | No app | Por e-mail |
|--------|-------------|:------:|:----------:|
| Aluno entra pelo código do personal | Personal | ✅ | – |
| Aluno conclui um treino (informa treino, dia do calendário, exercícios e duração) | Personal | ✅ | – |
| Personal cria um treino | Alunos vinculados a ele | ✅ | ✅ |
| Personal reativa um treino (inativo/arquivado → ativo) | Alunos vinculados a ele | ✅ | ✅ |
| Cadastro | O próprio usuário | – | ✅ (boas-vindas) |
| Pedido de redefinição de senha | O próprio usuário | – | ✅ |

**Fluxo Principal:**
1. Usuário vê o sino com o número de avisos não lidos (barra superior do personal; barra lateral do aluno no computador; topo do dashboard e linha "Notificações" no Perfil no celular)
2. Clica no sino e abre a lista, com os mais recentes primeiro e os não lidos destacados
3. Clica em um aviso: ele é marcado como lido e o app abre o destino (ex.: o treino novo)
4. Pode usar "Marcar todas como lidas"

**Preferências:**
- O aluno pode desligar os **e-mails de avisos** (novo treino) em Notificações. Os avisos no app continuam
- E-mails da conta (boas-vindas e senha) são sempre enviados

**Regras:**
- Cada usuário só vê e altera as próprias notificações
- Criar ou editar o treino não avisa a si mesmo; editar um treino ou seus exercícios não gera aviso
- Um aviso ou e-mail que falha nunca impede a ação que o gerou
- Push (celular) fica para o app mobile

**Pós-condições:**
- Avisos lidos deixam de contar no sino

---

## 17. UC017: Acompanhar Evolução e Relatórios

> **Proposta UX/UI (fase 2.2): sem frame no Figma, depende de aprovação.**

**Atores:** Aluno (própria evolução) e Personal Trainer (alunos vinculados)

**Precondições:**
- Usuário está autenticado
- Personal: tem alunos vinculados (sem alunos, vê um estado vazio)

**Fluxo Principal (Aluno):**
1. Aluno abre "Ver evolução" na tela de Records (ou vê sequência e último treino no dashboard)
2. Escolhe o período: 7, 30 ou 90 dias
3. Sistema mostra treinos concluídos, tempo total, volume levantado (carga × repetições), records batidos, sequência de semanas e último treino
4. Sistema mostra o gráfico de treinos por semana (12 semanas)
5. Aluno escolhe um exercício e vê a progressão da carga máxima por treino (últimos 30 treinos) e a variação desde o primeiro registro

**Fluxo Principal (Personal):**
1. Personal abre "Relatórios" no menu
2. Escolhe o período (7, 30 ou 90 dias)
3. Sistema mostra alunos ativos (com treino no período / vinculados), treinos concluídos, duração média, volume total e treinos por semana de todos os alunos
4. Sistema lista os alunos, do mais atrasado ao mais em dia, com treinos, último treino, sequência e situação
5. Personal abre um aluno e vê o mesmo relatório de evolução, só com os treinos deste personal

**Regras:**
- Só treinos finalizados contam
- Sequência: semanas consecutivas (segunda a domingo) com ao menos um treino; a semana atual ainda sem treino não quebra a sequência
- Situação: **Em dia** (último treino há até 7 dias), **Atenção** (8 a 14 dias), **Parado** (mais de 14 dias ou nunca treinou)
- Personal só acessa alunos vinculados a ele (outro aluno: 404)

**Pós-condições:**
- Nenhum dado é alterado (somente leitura)

---

## 18. UC018: Gerir Alunos (Importar, Anotar e Ver Histórico)

> **Proposta UX/UI (fase 2.3): sem frame no Figma, depende de aprovação.**

**Ator Principal:** Personal Trainer

**Precondições:**
- Personal está autenticado

**Fluxo Principal — Lista de alunos:**
1. Personal abre "Alunos" no menu
2. Sistema lista os alunos vinculados com e-mail, data do vínculo, último treino e situação (Em dia / Atenção / Parado); há busca por nome ou e-mail

**Fluxo Principal — Importar em lote (CSV):**
1. Personal clica em "Importar CSV" e escolhe um arquivo com as colunas `nome` e `email` (vírgula ou ponto e vírgula; com ou sem cabeçalho; até 100 alunos; há um modelo para baixar)
2. Sistema confere o arquivo sem gravar nada e mostra cada linha como **Novo**, **Já tem conta**, **Repetido** ou **Inválido**
3. Personal confirma "Importar N alunos"
4. Sistema cria a conta de cada aluno novo, vincula ao personal, registra no histórico e envia um e-mail de convite com link (válido por 7 dias, uso único) para o aluno criar a própria senha

**Fluxo Principal — Detalhe do aluno:**
1. Personal abre um aluno e vê e-mail, data do vínculo, anotações e histórico de modificações
2. Personal cria, edita e exclui anotações (até 2000 caracteres; exclusão pede confirmação)
3. Personal pode abrir a evolução do aluno (UC017) ou remover o aluno (com confirmação)

**Regras:**
- Quem já tem conta (de aluno ou de personal) **não** é vinculado pela importação: o aluno decide entrar pelo código do personal
- Contas importadas só ficam utilizáveis depois que o aluno cria a senha pelo convite
- Anotações são privadas de cada personal; o aluno nunca as vê
- Histórico registra: vínculo (pelo código ou importação), desvinculação (pelo aluno ou pelo personal) e anotações criadas, editadas (só se o texto mudou) e excluídas
- Personal só acessa alunos vinculados a ele (outro aluno: 404)

**Pós-condições:**
- Alunos importados vinculados; anotações e histórico gravados

---

## 19. UC019: Progressão Automática e Aviso de Aluno Parado

> **Proposta UX/UI (fase 2.4): sem frame no Figma, depende de aprovação.**

**Atores:** Aluno, Personal Trainer e Sistema

**Fluxo Principal — Meta sugerida (Aluno):**
1. Aluno inicia um treino
2. Em cada exercício, sistema mostra a meta ("Meta 45 kg" ou "Repetir 40 kg"), uma frase explicando e, na coluna "Anterior", as séries do último treino; o campo de carga sugere o valor como placeholder (nada é preenchido sozinho)
3. Aluno registra as séries normalmente

**Regras da sugestão (dupla progressão simplificada):**
- Base: último treino **finalizado** do aluno naquele exercício; sem histórico, sem sugestão
- Considera só as séries na maior carga usada. Se ao menos `séries mín.` delas tiveram `reps mín.` ou mais → **aumentar** a carga; senão → **repetir** a mesma carga até bater a meta
- Aumento: o definido pelo personal no exercício ("Aumento (kg)"); vazio = automático (1 kg abaixo de 20 kg, 2,5 kg a partir daí); 0 = sem sugestão
- Exercício sem carga (peso do corpo): a meta é em repetições (+1 ao bater a meta)

**Fluxo Principal — Aluno parado (Sistema):**
1. A cada 6 horas o sistema procura alunos vinculados que têm um treino ativo **atribuído a eles** e estão há 7 dias ou mais sem finalizar um treino (quem nunca treinou conta a partir do que for mais recente entre o vínculo e a primeira atribuição de treino)
2. O personal recebe um aviso no app ("Fulano está parado", abre a página do aluno)
3. O aluno recebe um aviso no app e, se não desligou "E-mails de avisos", um e-mail de incentivo

**Regras:**
- O mesmo aviso não se repete para a mesma pessoa em menos de 7 dias
- Sem treino ativo atribuído ao aluno (ou aluno removido), ninguém é avisado
- Configuração: `INACTIVITY_DAYS` (padrão 7, mínimo 3) e `INACTIVITY_CHECK=0` para desligar

**Pós-condições:**
- Aluno vê a meta de cada exercício; personal e aluno são avisados da inatividade

---

## 20. UC020: Gerir Perfil do Personal

> **Proposta UX/UI: sem frame no Figma para o perfil do personal (só o item "Perfil" da navegação), depende de aprovação.**

**Ator Principal:** Personal Trainer

**Fluxo Principal:**
1. Personal abre "Perfil" no menu
2. Vê nome, especialidade, e-mail e os números do trabalho: alunos ativos (30 dias), treinos concluídos (30 dias) e código ativo
3. Edita nome e especialidade (opcional) em "Editar perfil"
4. Acessa atalhos para Códigos, Relatórios e Notificações, altera a senha ou sai

**Regras:**
- Nome com 2 a 255 caracteres; especialidade até 255 (vazia remove)
- Campos de altura e peso são de aluno e não se aplicam ao personal
- O perfil de cada personal só mostra os próprios dados

---

## 21. UC021: Atribuir Treino a Alunos e Duplicar Treino

> **Proposta UX/UI: sem frame no Figma para a atribuição e a duplicação, depende de aprovação.**

**Ator Principal:** Personal Trainer

**Precondições:**
- Personal está autenticado
- Treino existe e pertence ao personal
- Os alunos escolhidos estão vinculados ao personal

**Fluxo Principal (Atribuir):**
1. Personal abre "Atribuir a alunos" no menu "..." da lista de treinos ou na tela de editar treino
2. Sistema lista os alunos vinculados, com os que já recebem o treino marcados
3. Personal marca ou desmarca alunos (um, vários ou "Selecionar todos") e salva
4. Sistema define a lista final: quem entrou passa a ver o treino e recebe uma notificação (app e e-mail, se ligado); quem saiu deixa de vê-lo
5. A coluna "Alunos" da lista mostra para quem é o treino ("Sem alunos", o nome ou "Maria +2")

**Fluxo Alternativo (Duplicar):**
- 1a. Personal clica em "Duplicar treino" (menu "..." ou tela de editar)
- 2a. Sistema pede o nome da cópia (sugere "Nome (cópia)") e, opcionalmente, os alunos que já recebem a cópia
- 3a. Sistema cria uma cópia ativa com os mesmos exercícios, dias, séries e cardio, independente do original
- 4a. Personal é levado à tela de editar da cópia para ajustar o que quiser

**Fluxo Alternativo (Atribuir a partir do aluno):**
- 1b. Personal recebe o aviso "Novo aluno vinculado" (ou abre o aluno em "Alunos") e entra na página do aluno
- 2b. Na seção "Treinos", clica em "Atribuir treinos"
- 3b. Sistema lista os treinos do personal (arquivados só aparecem se o aluno ainda os recebe), com os atuais marcados
- 4b. Personal marca ou desmarca e salva; os treinos ativos que entraram geram aviso ao aluno

**Regras:**
- O treino nasce sem alunos: fica invisível para todos (rascunho ou modelo) até ser atribuído; criar não gera notificação
- O aviso "Novo aluno vinculado" leva à página do aluno e lembra de atribuir um treino
- Aluno sem treino atribuído não entra na checagem de "aluno parado" (UC019); a contagem de quem nunca treinou parte do que for mais recente entre o vínculo e a primeira atribuição
- O aluno só vê e executa treinos ativos atribuídos a ele; treino não atribuído, inativo ou arquivado responde 404
- Treino de vários alunos: mudanças valem para todos; a tela avisa e sugere duplicar para algo individual
- A cópia nunca herda os alunos do original
- Só é possível atribuir a alunos vinculados ao próprio personal; uma lista com aluno inválido é recusada inteira
- Reativar um treino avisa só os alunos atribuídos
- Quando o vínculo acaba (aluno se desvincula ou personal remove), o aluno perde os treinos desse personal; o histórico de execuções é mantido e reentrar não devolve os treinos
- Bancos criados antes desta funcionalidade recebem a migração 006, que atribui cada treino existente a todos os alunos hoje vinculados

---

## Resumo de Atores

| Ator | Descrição |
|------|-----------|
| **Personal Trainer** | Cria treinos, gerencia alunos, acompanha progresso |
| **Aluno** | Vincula-se a personals, executa treinos, rastreia progresso |
| **Sistema** | Valida dados, gerencia autenticação, armazena informações |

---

## Mapeamento de Funcionalidades por Papel

### Personal Trainer
- ✅ UC001: Registrar (com Google)
- ✅ UC003: Login/Logout (com Google)
- ✅ UC004: Visualizar/Gerar Novo Código (antigo não é desvinculado)
- ✅ UC007: Criar Treino
- ✅ UC008: Editar Treino
- ✅ UC009: Arquivar Treino
- ✅ UC013: Visualizar Alunos e Progresso
- ✅ UC006: Remover Aluno
- ✅ UC014: Logout
- ✅ UC015: Recuperar Senha
- ✅ UC016: Receber Notificações
- ✅ UC017: Acompanhar Relatórios dos Alunos
- ✅ UC018: Gerir Alunos (importar CSV, anotações, histórico)
- ✅ UC019: Progressão e aviso de aluno parado
- ✅ UC021: Atribuir treino a alunos e duplicar treino

### Aluno
- ✅ UC002: Registrar (com Google + Redirect para Código)
- ✅ UC003: Login/Logout (com Google)
- ✅ UC005: Vincular a Personal (Tela Principal para Alunos sem Personal)
- ✅ UC006: Desagregar de Personal
- ✅ UC010: Visualizar Treinos
- ✅ UC011: Executar Treino
- ✅ UC012: Visualizar Records de Exercícios
- ✅ UC014: Logout
- ✅ UC015: Recuperar Senha
- ✅ UC016: Receber Notificações
- ✅ UC017: Acompanhar Evolução
- ✅ UC019: Meta sugerida e aviso de aluno parado
- ✅ UC020: Perfil do personal

---

**Versão:** 1.0  
**Data:** 2026-12-18  
**Status:** Inicial
