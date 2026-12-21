const { describe, it } = require('node:test');
const assert = require('node:assert/strict');
const { parseCsv } = require('../../src/utils/csv');

const cols = (text) => parseCsv(text).map((r) => r.cols);

describe('csv', () => {
  it('lê vírgula, \\r\\n e linhas vazias', () => {
    assert.deepEqual(cols('nome,email\r\nAna,ana@x.com\r\n\r\nBia,bia@x.com\r\n'), [['nome', 'email'], ['Ana', 'ana@x.com'], ['Bia', 'bia@x.com']]);
  });

  it('detecta ponto e vírgula (planilha em português) e ignora o BOM', () => {
    assert.deepEqual(cols('\uFEFFnome;email\nAna;ana@x.com'), [['nome', 'email'], ['Ana', 'ana@x.com']]);
  });

  it('respeita aspas com vírgula, aspas duplas e quebra de linha dentro do campo', () => {
    assert.deepEqual(cols('"Silva, Ana","ana@x.com"\n"João ""Jota""","j@x.com"\n"Linha\nquebrada",q@x.com'), [
      ['Silva, Ana', 'ana@x.com'],
      ['João "Jota"', 'j@x.com'],
      ['Linha\nquebrada', 'q@x.com'],
    ]);
  });

  it('guarda o número da linha original', () => {
    assert.deepEqual(parseCsv('a,b\n\nc,d').map((r) => r.line), [1, 3]);
  });

  it('texto vazio não gera linhas', () => {
    assert.deepEqual(parseCsv(''), []);
    assert.deepEqual(parseCsv('  \n \n'), []);
  });
});
