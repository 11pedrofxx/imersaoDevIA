import { useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { useWorkout } from '../hooks/useWorkout';
import { AppShell } from '../components/AppShell';
import { ExerciseForm } from '../components/ExerciseForm';
import { CardioForm } from '../components/CardioForm';
import { ExerciseList } from '../components/ExerciseList';
import { ExerciseLibrary } from '../components/ExerciseLibrary';
import { CopyDayModal } from '../components/CopyDayModal';
import { AssignStudentsModal } from '../components/AssignStudentsModal';
import { DuplicateWorkoutModal } from '../components/DuplicateWorkoutModal';
import { Icon } from '../components/Icon';
import '../styles/assign.css';
import { WorkoutCalendar } from '../components/WorkoutCalendar';
import { Button } from '../components/Button';
import { useExerciseCatalog } from '../hooks/useExerciseCatalog';
import {
  DEFAULT_CARDIO_MINUTES,
  DEFAULT_CARDIO_MOMENT,
  DEFAULT_EXERCISE_REPS,
  DEFAULT_EXERCISE_SERIES,
} from '../data/exerciseLibrary';
import {
  countByDay,
  dayLabel,
  dayShortName,
  dayOptions as buildDayOptions,
  maxDay,
  todayDay,
} from '../constants/workout';
import toast from 'react-hot-toast';

/**
 * Dia do calendário aberto ao entrar: o primeiro com itens; se só há itens sem dia, "sem dia";
 * treino vazio começa no primeiro dia.
 */
function defaultDay(workout) {
  const days = workout.exercises.map((e) => e.day_index).filter((d) => d !== null && d !== undefined);

  if (days.length > 0) return Math.min(...days);
  if (workout.exercises.length > 0) return 'none';
  return 1;
}

/** Mantém a escolha do personal enquanto ela ainda faz sentido (ex.: o mês mudou e o dia deixou de existir). */
function resolveSelected(workout, chosen) {
  if (chosen === 'none' && workout.exercises.some((e) => e.day_index === null)) return 'none';
  if (typeof chosen === 'number' && chosen >= 1 && chosen <= maxDay(workout)) return chosen;
  return defaultDay(workout);
}

/**
 * Editar treino: informações, exercícios e biblioteca
 */
export default function EditWorkoutPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const {
    workout,
    isLoading,
    error,
    updateWorkout,
    addExercise,
    updateExercise,
    removeExercise,
    moveExercise,
    copyDay,
    reload,
  } = useWorkout(id);
  const catalog = useExerciseCatalog();

  const [showAddExercise, setShowAddExercise] = useState(false);
  const [showAddCardio, setShowAddCardio] = useState(false);
  const [libraryBusy, setLibraryBusy] = useState(false);
  const [copyOpen, setCopyOpen] = useState(false);
  const [copyBusy, setCopyBusy] = useState(false);
  const [assignOpen, setAssignOpen] = useState(false);
  const [duplicateOpen, setDuplicateOpen] = useState(false);
  const [chosenDay, setChosenDay] = useState(null);

  if (isLoading) {
    return (
      <AppShell eyebrow="Treinos / Editar" title="Carregando...">
        <div className="loading">Carregando treino...</div>
      </AppShell>
    );
  }

  if (error || !workout) {
    return (
      <AppShell eyebrow="Treinos" title="Treino não encontrado">
        <div className="alert alert--error">{error || 'Treino não encontrado'}</div>
        <Link to="/dashboard" className="button button--outline button--sm">
          Voltar para treinos
        </Link>
      </AppShell>
    );
  }

  // Calendário: o personal edita um dia por vez
  const selected = resolveSelected(workout, chosenDay);
  const dayIndex = selected === 'none' ? null : selected;
  const counts = countByDay(workout.exercises);
  const noneCount = workout.exercises.filter((e) => e.day_index === null).length;
  const assignedCount = workout.exercises.length - noneCount;
  const visible = workout.exercises.filter((e) => e.day_index === dayIndex);
  const options = buildDayOptions(workout);
  const selectedLabel = selected === 'none' ? 'Sem dia definido' : dayLabel(workout, selected);

  const handleCopyDay = async (payload) => {
    setCopyBusy(true);
    try {
      const result = await copyDay(payload);
      const names = payload.to_days.map((day) => dayShortName(workout.period, day)).join(', ');
      toast.success(
        payload.mode === 'replace'
          ? `Exercícios substituídos em ${names}.`
          : `${result.copied} item(ns) copiado(s) para ${names}.`
      );
      setCopyOpen(false);
    } catch (err) {
      toast.error(err.message);
    } finally {
      setCopyBusy(false);
    }
  };

  const handleMonthChange = async (referenceMonth) => {
    try {
      const saved = await updateWorkout({ reference_month: referenceMonth });

      if (saved?.days_reset) {
        toast('Alguns itens estavam em dias que não existem neste mês e ficaram sem dia.', { icon: 'ℹ️' });
      }
    } catch (err) {
      toast.error(err.message);
    }
  };

  // Itens do catálogo de cardio entram como cardio (duração padrão); os demais, como musculação (3 × 10)
  const handleLibraryAdd = async (item) => {
    setLibraryBusy(true);
    try {
      await addExercise(
        item.type === 'cardio'
          ? {
              type: 'cardio',
              name: item.name,
              duration_min: DEFAULT_CARDIO_MINUTES,
              cardio_moment: DEFAULT_CARDIO_MOMENT,
              day_index: dayIndex,
            }
          : {
              name: item.name,
              min_series: DEFAULT_EXERCISE_SERIES,
              min_reps: DEFAULT_EXERCISE_REPS,
              day_index: dayIndex,
            }
      );
      toast.success(`${item.name} adicionado${dayIndex === null ? '' : ` em ${selectedLabel.split(',')[0]}`}.`);
    } catch (err) {
      toast.error(err.message);
    } finally {
      setLibraryBusy(false);
    }
  };

  const cardioCount = visible.filter((item) => item.type === 'cardio').length;
  const strengthCount = visible.length - cardioCount;

  return (
    <AppShell
      eyebrow="Treinos / Editar"
      title={workout.name}
      actions={
        <Link to="/dashboard" className="button button--ghost">
          Voltar
        </Link>
      }
    >

      <div className="assign-bar">
        <div className="assign-bar__who">
          <Icon name="users-secondary" size={20} />
          <div className="assign-bar__text">
            <p className="assign-bar__label">Alunos deste treino</p>
            <p className={`assign-bar__names${workout.students.length === 0 ? ' assign-bar__names--empty' : ''}`}>
              {workout.students.length === 0
                ? 'Ninguém ainda: nenhum aluno vê este treino'
                : workout.students.map((student) => student.name).join(', ')}
            </p>
          </div>
        </div>

        <div className="assign-bar__actions">
          <Button variant="outline" size="sm" onClick={() => setDuplicateOpen(true)}>
            Duplicar treino
          </Button>
          <Button size="sm" onClick={() => setAssignOpen(true)}>
            Atribuir a alunos
          </Button>
        </div>

        {workout.students.length > 1 && (
          <p className="assign-bar__warn">
            Mudanças aqui valem para os {workout.students.length} alunos. Para algo individual, duplique o treino.
          </p>
        )}
      </div>

      <div className="editor editor--workout">
        <section className="panel">
          <div className="panel__header">
            <h2 className="section-title">
              Exercícios ({strengthCount})
              {cardioCount > 0 && <span className="section-title__extra"> · Cardio ({cardioCount})</span>}
            </h2>
          </div>

          <p className="cal-hint">
            {assignedCount === 0
              ? 'Escolha um dia no calendário para montar o treino dele. Enquanto nenhum item tiver dia, o treino vale como uma sessão única para o aluno.'
              : 'Escolha o dia e monte o treino dele. Os exercícios da biblioteca entram no dia selecionado.'}
          </p>

          <WorkoutCalendar
            period={workout.period}
            referenceMonth={workout.reference_month}
            counts={counts}
            selected={selected}
            onSelect={setChosenDay}
            onMonthChange={workout.period === 'month' ? handleMonthChange : undefined}
            noneCount={noneCount}
            today={todayDay(workout)}
          />

          <div className="cal-day-head">
            <h3 className="cal-day-title">{selectedLabel}</h3>
            {dayIndex !== null && visible.length > 0 && (
              <Button variant="outline" size="sm" onClick={() => setCopyOpen(true)}>
                Copiar para...
              </Button>
            )}
          </div>

          {selected === 'none' && assignedCount > 0 && (
            <p className="cal-hint cal-hint--warn">
              Estes itens não aparecem para o aluno até você escolher um dia para eles (campo "Dia" ao editar o item).
            </p>
          )}

          <ExerciseList
            exercises={visible}
            modalities={catalog.cardioModalities}
            dayOptions={options}
            emptyMessage={
              selected === 'none'
                ? 'Nenhum item sem dia.'
                : 'Nenhum item neste dia. Adicione pela biblioteca ou em branco.'
            }
            onUpdate={updateExercise}
            onDelete={removeExercise}
            onMove={moveExercise}
          />

          {showAddExercise && (
            <ExerciseForm
              initialValues={{
                name: '',
                min_series: String(DEFAULT_EXERCISE_SERIES),
                min_reps: String(DEFAULT_EXERCISE_REPS),
                notes: '',
                day_index: dayIndex === null ? '' : String(dayIndex),
              }}
              dayOptions={options}
              submitLabel="Adicionar"
              onCancel={() => setShowAddExercise(false)}
              onSubmit={async (payload) => {
                await addExercise(payload);
                setShowAddExercise(false);
              }}
            />
          )}

          {showAddCardio && (
            <CardioForm
              modalities={catalog.cardioModalities}
              initialValues={{
                name: '',
                duration_min: String(DEFAULT_CARDIO_MINUTES),
                distance_km: '',
                intensity: '',
                target_hr: '',
                cardio_moment: DEFAULT_CARDIO_MOMENT,
                notes: '',
                day_index: dayIndex === null ? '' : String(dayIndex),
              }}
              dayOptions={options}
              submitLabel="Adicionar"
              onCancel={() => setShowAddCardio(false)}
              onSubmit={async (payload) => {
                await addExercise({ type: 'cardio', ...payload });
                setShowAddCardio(false);
              }}
            />
          )}

          {!showAddExercise && !showAddCardio && (
            <div className="add-buttons">
              <button type="button" className="add-exercise-btn" onClick={() => setShowAddExercise(true)}>
                + Adicionar exercício em branco
              </button>
              <button type="button" className="add-exercise-btn" onClick={() => setShowAddCardio(true)}>
                + Adicionar cardio
              </button>
            </div>
          )}
        </section>

        <ExerciseLibrary
          items={catalog.items}
          groups={catalog.groups}
          isLoading={catalog.isLoading}
          error={catalog.error}
          onAdd={handleLibraryAdd}
          busy={libraryBusy}
        />
      </div>

      <AssignStudentsModal
        open={assignOpen}
        workout={workout}
        onClose={() => setAssignOpen(false)}
        onSaved={async () => {
          await reload();
          setAssignOpen(false);
        }}
      />
      <DuplicateWorkoutModal
        open={duplicateOpen}
        workout={workout}
        onClose={() => setDuplicateOpen(false)}
        onDuplicated={(copy) => {
          setDuplicateOpen(false);
          navigate(`/treinos/${copy.id}`);
        }}
      />

      {dayIndex !== null && (
        <CopyDayModal
          open={copyOpen}
          workout={workout}
          fromDay={dayIndex}
          counts={counts}
          busy={copyBusy}
          onClose={() => setCopyOpen(false)}
          onCopy={handleCopyDay}
        />
      )}
    </AppShell>
  );
}
