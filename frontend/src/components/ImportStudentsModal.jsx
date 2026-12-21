import { useRef, useState } from 'react';
import toast from 'react-hot-toast';
import StudentManagementService from '../services/studentManagementService';
import { FormModal } from './FormModal';
import { Button } from './Button';
import '../styles/students.css';

const STATUS = {
  new: { label: 'Novo', className: 'rep-pill--ok' },
  exists: { label: 'Já tem conta', className: 'rep-pill--warn' },
  duplicate: { label: 'Repetido', className: 'rep-pill--warn' },
  invalid: { label: 'Inválido', className: 'rep-pill--bad' },
};

const TEMPLATE = 'nome,email\nMaria Souza,maria@exemplo.com\nJoão Pereira,joao@exemplo.com\n';

/**
 * Importar alunos em lote (CSV): escolhe o arquivo → confere (sem gravar) → confirma.
 * Só cria contas novas; cada aluno recebe um e-mail para criar a própria senha.
 */
export function ImportStudentsModal({ open, onClose, onImported }) {
  const inputRef = useRef(null);
  const [csv, setCsv] = useState('');
  const [fileName, setFileName] = useState('');
  const [preview, setPreview] = useState(null);
  const [busy, setBusy] = useState(false);

  if (!open) return null;

  const reset = () => {
    setCsv('');
    setFileName('');
    setPreview(null);
  };

  const close = () => {
    if (busy) return;
    reset();
    onClose();
  };

  const handleFile = async (event) => {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file) return;

    if (file.size > 200000) {
      toast.error('Arquivo grande demais. Envie até 100 alunos por vez.');
      return;
    }

    setBusy(true);
    try {
      const text = await file.text();
      const result = await StudentManagementService.importCsv(text, true);
      setCsv(text);
      setFileName(file.name);
      setPreview(result);
    } catch (err) {
      toast.error(err.message);
    } finally {
      setBusy(false);
    }
  };

  const confirm = async () => {
    setBusy(true);
    try {
      const result = await StudentManagementService.importCsv(csv, false);
      const { new: created, exists, invalid, duplicate } = result.summary;
      toast.success(`${created} ${created === 1 ? 'aluno importado' : 'alunos importados'}. Os convites foram enviados por e-mail.`);
      if (exists + invalid + duplicate > 0) toast(`${exists + invalid + duplicate} linha(s) não foram importadas.`);
      reset();
      onImported();
    } catch (err) {
      toast.error(err.message);
    } finally {
      setBusy(false);
    }
  };

  const downloadTemplate = () => {
    const url = URL.createObjectURL(new Blob([TEMPLATE], { type: 'text/csv;charset=utf-8' }));
    const link = document.createElement('a');
    link.href = url;
    link.download = 'modelo-alunos.csv';
    link.click();
    URL.revokeObjectURL(url);
  };

  return (
    <FormModal open title="Importar alunos" wide showClose busy={busy} onClose={close}>
      <div className="imp">
        <input ref={inputRef} type="file" accept=".csv,text/csv" className="visually-hidden" onChange={handleFile} aria-label="Arquivo CSV" tabIndex={-1} />

        {!preview && (
          <>
            <p className="imp__text">
              Envie um arquivo CSV com as colunas <strong>nome</strong> e <strong>email</strong> (até 100 alunos).
              Cada aluno novo recebe um e-mail para criar a própria senha.
            </p>
            <div className="imp__drop">
              <Button onClick={() => inputRef.current?.click()} loading={busy}>Escolher arquivo CSV</Button>
              <button type="button" className="imp__link" onClick={downloadTemplate}>Baixar modelo</button>
            </div>
          </>
        )}

        {preview && (
          <>
            <p className="imp__text">
              <strong>{fileName}</strong>: {preview.summary.total} {preview.summary.total === 1 ? 'linha' : 'linhas'}.
              Quem já tem conta não é vinculado: peça para entrar pelo seu código.
            </p>
            <div className="imp__summary">
              <span className="rep-pill rep-pill--ok">{preview.summary.new} novos</span>
              {preview.summary.exists > 0 && <span className="rep-pill rep-pill--warn">{preview.summary.exists} já têm conta</span>}
              {preview.summary.duplicate > 0 && <span className="rep-pill rep-pill--warn">{preview.summary.duplicate} repetidos</span>}
              {preview.summary.invalid > 0 && <span className="rep-pill rep-pill--bad">{preview.summary.invalid} inválidos</span>}
            </div>
            <div className="imp__table-wrap">
              <table className="imp__table">
                <thead>
                  <tr>
                    <th scope="col">Linha</th>
                    <th scope="col">Nome</th>
                    <th scope="col">E-mail</th>
                    <th scope="col">Resultado</th>
                  </tr>
                </thead>
                <tbody>
                  {preview.rows.map((row) => (
                    <tr key={row.line}>
                      <td>{row.line}</td>
                      <td>{row.name || '—'}</td>
                      <td>{row.email || '—'}</td>
                      <td>
                        <span className={`rep-pill ${STATUS[row.status].className}`}>{STATUS[row.status].label}</span>
                        {row.reason && <small className="imp__reason">{row.reason}</small>}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </>
        )}

        <div className="modal__actions">
          {preview ? (
            <>
              <Button variant="secondary" onClick={reset} disabled={busy}>Trocar arquivo</Button>
              <Button onClick={confirm} loading={busy} disabled={preview.summary.new === 0}>
                {preview.summary.new === 0 ? 'Nada para importar' : `Importar ${preview.summary.new} ${preview.summary.new === 1 ? 'aluno' : 'alunos'}`}
              </Button>
            </>
          ) : (
            <Button variant="secondary" onClick={close} disabled={busy}>Cancelar</Button>
          )}
        </div>
      </div>
    </FormModal>
  );
}
