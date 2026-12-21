/**
 * Leitura simples de CSV (RFC 4180 básico): aspas, vírgula ou ponto e vírgula, BOM, \r\n.
 * Planilhas em português costumam exportar com ";".
 */

function detectDelimiter(headerLine) {
  const semicolons = (headerLine.match(/;/g) || []).length;
  const commas = (headerLine.match(/,/g) || []).length;
  return semicolons > commas ? ';' : ',';
}

/** @returns {string[][]} linhas de colunas (linhas totalmente vazias são descartadas) */
function parseCsv(text) {
  const clean = String(text ?? '').replace(/^\uFEFF/, '');
  const delimiter = detectDelimiter(clean.split(/\r?\n/, 1)[0] ?? '');
  const rows = [];
  let row = [];
  let cell = '';
  let quoted = false;

  for (let i = 0; i < clean.length; i += 1) {
    const char = clean[i];

    if (quoted) {
      if (char === '"' && clean[i + 1] === '"') {
        cell += '"';
        i += 1;
      } else if (char === '"') {
        quoted = false;
      } else {
        cell += char;
      }
    } else if (char === '"') {
      quoted = true;
    } else if (char === delimiter) {
      row.push(cell);
      cell = '';
    } else if (char === '\n' || char === '\r') {
      if (char === '\r' && clean[i + 1] === '\n') i += 1;
      row.push(cell);
      rows.push(row);
      row = [];
      cell = '';
    } else {
      cell += char;
    }
  }

  row.push(cell);
  rows.push(row);

  return rows
    .map((cols, index) => ({ cols: cols.map((c) => c.trim()), line: index + 1 }))
    .filter(({ cols }) => cols.some((c) => c !== ''));
}

module.exports = { parseCsv };
