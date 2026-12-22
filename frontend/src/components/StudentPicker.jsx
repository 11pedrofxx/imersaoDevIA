import { useState } from 'react';
import { Link } from 'react-router-dom';
import '../styles/assign.css';

/**
 * Lista de alunos com caixas de marcação, para escolher a quem o treino vale.
 * Com muitos alunos aparece uma busca; "Selecionar todos" marca ou limpa a lista toda.
 * @param {object} props
 * @param {{student_id: number, name: string, email: string}[]} props.students - alunos vinculados ao personal
 * @param {number[]} props.selected - ids marcados
 * @param {function} props.onChange - recebe a nova lista de ids
 * @param {boolean} [props.disabled]
 */
export function StudentPicker({ students, selected, onChange, disabled = false }) {
  const [query, setQuery] = useState('');

  if (students.length === 0) {
    return (
      <p className="student-picker__empty">
        Você ainda não tem alunos vinculados. Compartilhe seu código em <Link to="/codigos">Códigos</Link> para os
        alunos entrarem.
      </p>
    );
  }

  const term = query.trim().toLowerCase();
  const visible = students.filter(
    (student) => !term || student.name.toLowerCase().includes(term) || student.email.toLowerCase().includes(term)
  );
  const allSelected = students.every((student) => selected.includes(student.student_id));

  const toggle = (id) => {
    onChange(selected.includes(id) ? selected.filter((value) => value !== id) : [...selected, id]);
  };

  const toggleAll = () => {
    onChange(allSelected ? [] : students.map((student) => student.student_id));
  };

  return (
    <div className="student-picker">
      <div className="student-picker__bar">
        <span className="student-picker__count">
          {selected.length === 0
            ? 'Nenhum aluno escolhido'
            : `${selected.length} ${selected.length === 1 ? 'aluno escolhido' : 'alunos escolhidos'}`}
        </span>
        <button type="button" className="student-picker__link" onClick={toggleAll} disabled={disabled}>
          {allSelected ? 'Limpar' : 'Selecionar todos'}
        </button>
      </div>

      {students.length > 6 && (
        <input
          type="search"
          className="form-input student-picker__search"
          placeholder="Buscar aluno…"
          aria-label="Buscar aluno"
          value={query}
          onChange={(event) => setQuery(event.target.value)}
        />
      )}

      <ul className="student-picker__list">
        {visible.map((student) => (
          <li key={student.student_id}>
            <label className="student-picker__row">
              <input
                type="checkbox"
                checked={selected.includes(student.student_id)}
                onChange={() => toggle(student.student_id)}
                disabled={disabled}
              />
              <span className="student-picker__text">
                <span className="student-picker__name">{student.name}</span>
                <span className="student-picker__email">{student.email}</span>
              </span>
            </label>
          </li>
        ))}
        {visible.length === 0 && <li className="student-picker__none">Nenhum aluno encontrado.</li>}
      </ul>
    </div>
  );
}
