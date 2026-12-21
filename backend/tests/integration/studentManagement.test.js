const { describe, it, before, after } = require('node:test');
const assert = require('node:assert/strict');
const { startServer, stopServer, api, registerPersonal, registerStudent, link, uniqueEmail } = require('../helpers');
const MailService = require('../../src/services/mailService');
const pool = require('../../src/config/database');

const BASE = '/api/personal/students';
const sid = (student) => student.student.id;

describe('gestão de alunos', () => {
  let personal;
  let other;

  before(async () => {
    await startServer();
    personal = await registerPersonal('Carlos Lima');
    other = await registerPersonal('Outro Personal');
  });
  after(stopServer);

  const setup = async (name = 'Aluno') => {
    const student = await registerStudent(name);
    await link(student, personal);
    return student;
  };

  const importCsv = (csv, dry_run = false, user = personal) => api('POST', `${BASE}/import`, { token: user.token, body: { csv, dry_run } });

  describe('acesso', () => {
    it('só o personal acessa; aluno e anônimo não', async () => {
      const student = await setup();
      for (const [method, path] of [['GET', `/${sid(student)}`], ['GET', `/${sid(student)}/notes`], ['GET', `/${sid(student)}/history`], ['POST', '/import']]) {
        assert.equal((await api(method, BASE + path)).status, 401, `anônimo ${method} ${path}`);
        assert.equal((await api(method, BASE + path, { token: student.token })).status, 401, `aluno ${method} ${path}`);
      }
    });

    it('aluno de outro personal ou inexistente → 404; id inválido → 400', async () => {
      const student = await setup();
      assert.equal((await api('GET', `${BASE}/${sid(student)}`, { token: other.token })).status, 404);
      assert.equal((await api('GET', `${BASE}/${sid(student)}/notes`, { token: other.token })).status, 404);
      assert.equal((await api('POST', `${BASE}/${sid(student)}/notes`, { token: other.token, body: { body: 'x' } })).status, 404);
      assert.equal((await api('GET', `${BASE}/${sid(student)}/history`, { token: other.token })).status, 404);
      assert.equal((await api('GET', `${BASE}/99999999`, { token: personal.token })).status, 404);
      assert.equal((await api('GET', `${BASE}/abc`, { token: personal.token })).status, 400);
    });

    it('detalhe traz nome, e-mail e data do vínculo', async () => {
      const student = await setup('Maria Souza');
      const res = await api('GET', `${BASE}/${sid(student)}`, { token: personal.token });
      assert.equal(res.status, 200);
      assert.equal(res.data.name, 'Maria Souza');
      assert.equal(res.data.email, student.email);
      assert.ok(res.data.linked_at);
    });
  });

  describe('anotações', () => {
    it('cria, lista (mais nova primeiro), edita e remove', async () => {
      const student = await setup();
      const url = `${BASE}/${sid(student)}/notes`;
      const first = await api('POST', url, { token: personal.token, body: { body: '  Dor no ombro direito  ' } });
      assert.equal(first.status, 201);
      assert.equal(first.data.body, 'Dor no ombro direito', 'texto aparado');
      await api('POST', url, { token: personal.token, body: { body: 'Evitar supino pesado' } });

      const list = await api('GET', url, { token: personal.token });
      assert.deepEqual(list.data.map((n) => n.body), ['Evitar supino pesado', 'Dor no ombro direito']);

      const edited = await api('PUT', `${url}/${first.data.id}`, { token: personal.token, body: { body: 'Dor no ombro, melhorou' } });
      assert.equal(edited.status, 200);
      assert.equal(edited.data.body, 'Dor no ombro, melhorou');

      assert.equal((await api('DELETE', `${url}/${first.data.id}`, { token: personal.token })).status, 200);
      assert.equal((await api('GET', url, { token: personal.token })).data.length, 1);
      assert.equal((await api('DELETE', `${url}/${first.data.id}`, { token: personal.token })).status, 404);
    });

    it('valida o texto: vazio e acima de 2000 caracteres → 400', async () => {
      const student = await setup();
      const url = `${BASE}/${sid(student)}/notes`;
      for (const body of ['', '   ', 'x'.repeat(2001)]) assert.equal((await api('POST', url, { token: personal.token, body: { body } })).status, 400);
      assert.equal((await api('POST', url, { token: personal.token, body: {} })).status, 400);
      assert.equal((await api('POST', url, { token: personal.token, body: { body: 'x'.repeat(2000) } })).status, 201);
    });

    it('anotação não pode ser editada nem removida por quem não é dono, nem por outro aluno', async () => {
      const a = await setup();
      const b = await setup();
      const note = (await api('POST', `${BASE}/${sid(a)}/notes`, { token: personal.token, body: { body: 'só do A' } })).data;
      assert.equal((await api('PUT', `${BASE}/${sid(b)}/notes/${note.id}`, { token: personal.token, body: { body: 'x' } })).status, 404, 'id de nota de outro aluno');
      assert.equal((await api('DELETE', `${BASE}/${sid(b)}/notes/${note.id}`, { token: personal.token })).status, 404);
      assert.equal((await api('PUT', `${BASE}/${sid(a)}/notes/${note.id}`, { token: other.token, body: { body: 'x' } })).status, 404);
      assert.equal((await api('GET', `${BASE}/${sid(a)}/notes`, { token: personal.token })).data.length, 1, 'nada mudou');
    });

    it('o texto é devolvido como texto puro (sem interpretar HTML)', async () => {
      const student = await setup();
      const res = await api('POST', `${BASE}/${sid(student)}/notes`, { token: personal.token, body: { body: '<script>alert(1)</script>' } });
      assert.equal(res.data.body, '<script>alert(1)</script>');
    });
  });

  describe('histórico de modificações', () => {
    it('registra vínculo, anotações e remoção, do mais recente ao mais antigo', async () => {
      const student = await setup();
      const url = `${BASE}/${sid(student)}`;
      const note = (await api('POST', `${url}/notes`, { token: personal.token, body: { body: 'Primeira' } })).data;
      await api('PUT', `${url}/notes/${note.id}`, { token: personal.token, body: { body: 'Primeira, editada' } });
      await api('PUT', `${url}/notes/${note.id}`, { token: personal.token, body: { body: 'Primeira, editada' } }); // sem mudança: não registra
      await api('DELETE', `${url}/notes/${note.id}`, { token: personal.token });

      const history = (await api('GET', `${url}/history`, { token: personal.token })).data;
      assert.deepEqual(history.map((h) => h.type), ['note_removed', 'note_edited', 'note_added', 'linked']);
      assert.equal(history[2].detail, 'Primeira');
    });

    it('trecho longo da anotação é abreviado no histórico', async () => {
      const student = await setup();
      await api('POST', `${BASE}/${sid(student)}/notes`, { token: personal.token, body: { body: 'a'.repeat(300) } });
      const history = (await api('GET', `${BASE}/${sid(student)}/history`, { token: personal.token })).data;
      assert.equal(history[0].detail.length, 81);
    });

    it('registra quando o aluno se desvincula e quando o personal remove', async () => {
      const student = await setup();
      await api('POST', `/api/personals/unlink-student/${personal.personal.id}`, { token: student.token });
      const [row] = (await pool.execute("SELECT type FROM student_history WHERE student_id = ? AND personal_id = ? ORDER BY id DESC LIMIT 1", [sid(student), personal.personal.id]))[0];
      assert.equal(row.type, 'unlinked_by_student');
      assert.equal((await api('GET', `${BASE}/${sid(student)}/history`, { token: personal.token })).status, 404, 'desvinculado: sem acesso');

      await link(student, personal);
      await api('DELETE', `/api/personals/remove-student/${sid(student)}`, { token: personal.token });
      const [row2] = (await pool.execute("SELECT type FROM student_history WHERE student_id = ? AND personal_id = ? ORDER BY id DESC LIMIT 1", [sid(student), personal.personal.id]))[0];
      assert.equal(row2.type, 'removed_by_personal');
    });

    it('o histórico de um personal não aparece para outro', async () => {
      const student = await setup();
      await link(student, other);
      const mine = (await api('GET', `${BASE}/${sid(student)}/history`, { token: personal.token })).data;
      const theirs = (await api('GET', `${BASE}/${sid(student)}/history`, { token: other.token })).data;
      assert.equal(mine.length, 1);
      assert.equal(theirs.length, 1);
      await api('POST', `${BASE}/${sid(student)}/notes`, { token: personal.token, body: { body: 'privada' } });
      assert.equal((await api('GET', `${BASE}/${sid(student)}/notes`, { token: other.token })).data.length, 0, 'anotações são privadas de cada personal');
    });
  });

  describe('importação CSV', () => {
    it('cria contas novas, vincula, registra histórico e envia convite com link para criar a senha', async () => {
      const e1 = uniqueEmail('imp');
      const e2 = uniqueEmail('imp');
      const res = await importCsv(`nome,email\nAna Lima,${e1}\nBruno Reis,${e2.toUpperCase()}`);
      assert.equal(res.status, 201);
      assert.deepEqual(res.data.summary, { total: 2, new: 2, exists: 0, invalid: 0, duplicate: 0 });

      const students = (await api('GET', '/api/personals/my-students', { token: personal.token })).data;
      const ana = students.find((s) => s.email === e1);
      const bruno = students.find((s) => s.email === e2);
      assert.ok(ana && bruno, 'ambos vinculados (e-mail em minúsculas)');
      assert.equal(ana.code_used, 'IMPORTACAO');

      const history = (await api('GET', `${BASE}/${ana.student_id}/history`, { token: personal.token })).data;
      assert.equal(history[0].type, 'imported');

      const mail = MailService.getOutbox().find((m) => m.to === e1);
      assert.ok(mail, 'convite enviado');
      assert.match(mail.subject, /Carlos Lima convidou/);
      const token = mail.text.match(/redefinir-senha\?token=([a-f0-9]{64})/)?.[1];
      assert.ok(token, 'link com token');

      // o aluno cria a senha pelo link e entra
      assert.equal((await api('POST', '/api/auth/reset-password', { body: { token, newPassword: 'senhaNova123', confirmPassword: 'senhaNova123' } })).status, 200);
      const login = await api('POST', '/api/auth/login', { body: { email: e1, password: 'senhaNova123' } });
      assert.equal(login.status, 200);
      assert.equal(login.data.user.type, 'student');
      // o mesmo link não vale duas vezes
      assert.equal((await api('POST', '/api/auth/reset-password', { body: { token, newPassword: 'outraSenha123', confirmPassword: 'outraSenha123' } })).status, 400);
    });

    it('conta importada não entra com senha chutada antes de criar a própria', async () => {
      const email = uniqueEmail('imp');
      await importCsv(`nome,email\nCarla,${email}`);
      for (const password of ['password123', '12345678', 'senha123']) {
        assert.equal((await api('POST', '/api/auth/login', { body: { email, password } })).status, 401);
      }
    });

    it('dry_run classifica sem gravar nem enviar e-mail', async () => {
      const novo = uniqueEmail('imp');
      const existente = await registerStudent('Já Existe');
      const before = MailService.getOutbox().length;
      const res = await importCsv(`nome;email\nNovo Aluno;${novo}\nJá Existe;${existente.email}\nX;nao-e-email\n;vazio@example.com\nOutro;${novo}`, true);

      assert.equal(res.status, 200);
      assert.equal(res.data.dry_run, true);
      assert.deepEqual(res.data.rows.map((r) => r.status), ['new', 'exists', 'invalid', 'invalid', 'duplicate']);
      assert.deepEqual(res.data.rows.map((r) => r.line), [2, 3, 4, 5, 6]);
      assert.equal(res.data.summary.new, 1);
      assert.equal(MailService.getOutbox().length, before, 'nenhum e-mail');
      const students = (await api('GET', '/api/personals/my-students', { token: personal.token })).data;
      assert.ok(!students.some((s) => s.email === novo), 'nada criado');
      assert.equal((await api('POST', '/api/auth/login', { body: { email: novo, password: 'password123' } })).status, 401);
    });

    it('quem já tem conta não é vinculado à força', async () => {
      const existing = await registerStudent('Tem Conta');
      const personalAccount = await registerPersonal('Outra Pessoa');
      const res = await importCsv(`nome,email\nTem Conta,${existing.email}\nOutra,${personalAccount.email}`);
      assert.equal(res.status, 201);
      assert.deepEqual(res.data.rows.map((r) => r.status), ['exists', 'exists']);
      const students = (await api('GET', '/api/personals/my-students', { token: personal.token })).data;
      assert.ok(!students.some((s) => s.email === existing.email), 'não vinculou');
    });

    it('aceita arquivo sem cabeçalho, colunas em outra ordem e campos entre aspas', async () => {
      const a = uniqueEmail('imp');
      const b = uniqueEmail('imp');
      const semCabecalho = await importCsv(`"Silva, Ana",${a}`);
      assert.equal(semCabecalho.data.rows[0].name, 'Silva, Ana');
      const invertido = await importCsv(`E-mail;Nome\n${b};Beto Dias`);
      assert.equal(invertido.data.rows[0].email, b);
      assert.equal(invertido.data.rows[0].name, 'Beto Dias');
      assert.equal(invertido.data.summary.new, 1);
    });

    it('rejeita arquivo vazio, só cabeçalho, cabeçalho incompleto e mais de 100 linhas', async () => {
      assert.equal((await importCsv('')).status, 400);
      assert.equal((await importCsv('  \n ')).status, 400);
      assert.equal((await importCsv('nome,email')).status, 400);
      assert.equal((await importCsv('nome,telefone\nAna,123')).status, 400);
      const many = 'nome,email\n' + Array.from({ length: 101 }, (_, i) => `Aluno ${i},many${i}@example.com`).join('\n');
      const res = await importCsv(many, true);
      assert.equal(res.status, 400);
      assert.match(res.body.error, /100/);
      const ok = 'nome,email\n' + Array.from({ length: 100 }, (_, i) => `Aluno ${i},many${i}_${Date.now()}@example.com`).join('\n');
      assert.equal((await importCsv(ok, true)).data.summary.new, 100);
    });

    it('nome do convite é escapado no HTML do e-mail', async () => {
      const email = uniqueEmail('imp');
      await importCsv(`nome,email\n"<b>Hack</b>",${email}`);
      const mail = MailService.getOutbox().find((m) => m.to === email);
      assert.ok(mail.html.includes('&lt;b&gt;'));
      assert.ok(!mail.html.includes('<b>Hack'));
    });

    it('importação repetida não duplica: segunda vez vira "já tem conta"', async () => {
      const email = uniqueEmail('imp');
      assert.equal((await importCsv(`nome,email\nRepete,${email}`)).data.summary.new, 1);
      const again = await importCsv(`nome,email\nRepete,${email}`);
      assert.equal(again.data.summary.exists, 1);
      assert.equal(again.data.summary.new, 0);
    });

    it('csv ausente → 400', async () => {
      assert.equal((await api('POST', `${BASE}/import`, { token: personal.token, body: {} })).status, 400);
    });
  });
});
