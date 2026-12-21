import { useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { useWorkout } from '../hooks/useWorkout';
import { AppShell } from '../components/AppShell';
import { WorkoutForm } from '../components/WorkoutForm';
import { ExerciseForm } from '../components/ExerciseForm';
import { CardioForm } from '../components/CardioForm';
import { ExerciseList } from '../components/ExerciseList';
import { ExerciseLibrary } from '../components/ExerciseLibrary';
import { WorkoutCalendar } from '../components/WorkoutCalendar';
import { Button } from '../components/Button';
import { ConfirmDialog } from '../components/ConfirmDialog';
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
    changeStatus,
    removeWorkout,
    addExercise,
    updateExercise,
    removeExercise,
    moveExercise,
  } = useWorkout(id);
  const catalog = useExerciseCatalog();

  const [showAddExercise, setShowAddExercise] = useState(false);
  const [showAddCardio, setShowAddCardio] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [statusBusy, setStatusBusy] = useState(false);
  const [libraryBusy, setLibraryBusy] = useState(false);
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

  const isArchived = workout.status === 'archived';

  // Calendário: o personal edita um dia por vez
  const selected = resolveSelected(workout, chosenDay);
  const dayIndex = selected === 'none' ? null : selected;
  const counts = countByDay(workout.exercises);
  const noneCount = workout.exercises.filter((e) => e.day_index === null).length;
  const assignedCount = workout.exercises.length - noneCount;
  const visible = workout.exercises.filter((e) => e.day_index === dayIndex);
  const options = buildDayOptions(workout);
  const selectedLabel = selected === 'none' ? 'Sem dia definido' : dayLabel(workout, selected);

  const handleSaveWorkout = async (payload) => {
    const saved = await updateWorkout(payload);
    toast.success('Treino salvo.');

    if (saved?.days_reset) {
      toast('Período alterado: os exercícios voltaram para "sem dia". Defina os dias no calendário.', { icon: 'ℹ️' });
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

  const handleToggleArchive = async () => {
    setStatusBusy(true);
    try {
      await changeStatus(isArchived ? 'active' : 'archived');
    } catch (err) {
      toast.error(err.message);
    } finally {
      setStatusBusy(false);
    }
  };

  const handleDeleteWorkout = async () => {
    setDeleting(true);
    try {
      await removeWorkout();
      navigate('/dashboard', { replace: true });
    } catch (err) {
      toast.error(err.message);
      setDeleting(false);
      setConfirmDelete(false);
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
        <>
          <Link to="/dashboard" className="button button--ghost">
            Cancelar
          </Link>
          <button type="submit" form="workout-form" className="button button--primary">
            Salvar treino
          </button>
        </>
      }
    >

      <div className="editor">
        <section className="panel">
          <h2 className="panel__title">Informações</h2>

          <WorkoutForm
            id="workout-form"
            initialValues={{
              name: workout.name,
              period: workout.period,
              description: workout.description || '',
            }}
            onSubmit={handleSaveWorkout}
          />

          <div className="panel__footer">
            <Button
              size="sm"
              variant="outline"
              disabled={statusBusy}
              loading={statusBusy}
              onClick={handleToggleArchive}
            >
              {isArchived ? 'Reativar treino' : 'Arquivar treino'}
            </Button>
            <Button size="sm" variant="danger" onClick={() => setConfirmDelete(true)}>
              Excluir treino
            </Button>
          </div>
        </section>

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

          <h3 className="cal-day-title">{selectedLabel}</h3>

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
      <ConfirmDialog
        open={confirmDelete}
        title="Excluir treino?"
        message={`O treino "${workout.name}" e todos os seus exercícios serão excluídos. Essa ação não pode ser desfeita.`}
        confirmLabel="Excluir treino"
        danger
        busy={deleting}
        onConfirm={handleDeleteWorkout}
        onCancel={() => setConfirmDelete(false)}
      />
    </AppShell>
  );
}
