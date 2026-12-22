# Testes de tela (e2e)

Abrem o app num Chrome real e conferem as telas e os fluxos principais dos dois perfis (personal e aluno),
em desktop (1366 px) e mobile (390 px). Cada teste cria os próprios usuários e treinos pela API.

## Como rodar

Com o banco, a API e o frontend no ar:

```bash
cd e2e
npm install
E2E_BASE_URL=http://localhost:3000 E2E_API_URL=http://localhost:5000/api npm test
```

| Variável | Padrão | Para quê |
|---|---|---|
| `E2E_BASE_URL` | `http://localhost:3000` | endereço do frontend |
| `E2E_API_URL` | `http://localhost:5000/api` | endereço da API (o frontend precisa apontar para a mesma, via `VITE_API_URL`) |
| `CHROME_PATH` | `/usr/bin/google-chrome` | executável do Chrome/Chromium |

O comando termina com código diferente de zero se algum teste falhar. Para rodar só um teste, use `E2E_FILTER="parte do nome" npm test`.

## O que cobre

- Varredura de todas as telas dos dois perfis: sem erro de JavaScript, sem requisição com falha, sem redirecionamento indevido e sem rolagem horizontal.
- Menu "..." da lista de treinos abre por cima, inteiro e clicável.
- Ícone de treino do menu lateral: cinza fora da seção, verde na seção ativa.
- Editar treino: sem o bloco "Informações"; copiar dia (direto para dia vazio, pergunta somar/substituir quando há exercícios).
- Atribuir e duplicar treinos; o aluno só vê o que foi atribuído a ele.
- Aluno novo: o aviso do personal leva à página do aluno, onde se atribuem treinos.
