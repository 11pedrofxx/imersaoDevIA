import { useEffect, useState } from 'react';
import { useNavigate, useParams, useSearchParams } from 'react-router-dom';
import toast from 'react-hot-toast';
import { useExecution } from '../hooks/useExecution';
import WorkoutService from '../services/workoutService';
import PersonalService from '../services/personalService';
import { ExecutionService } from '../services/executionService';
import { ExerciseExecutionForm } from '../components/ExerciseExecutionForm';
import { ConfirmDialog } from '../components/ConfirmDialog';
import { Icon } from '../components/Icon';
import { dayLabel, dayShortName } from '../constants/workout';
import '../styles/execution.css';

function formatElapsed(totalSeconds) {
  const h = Math.floor(totalSeconds / 3600);
  const m = Math.floor((totalSeconds % 3600) / 60);
  const s = totalSeconds % 60;
  const mmss = `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
  return h > 0 ? `${h}:${mmss}` : mmss;
}

/**
 * Execução do treino (Figma: "Aluno · Execução do Treino").
 * Uma série por vez, gravada no servidor ao ser concluída. Finalizar leva ao resumo.
 */
export default function ExecuteWorkoutPage() {
  const { id: workoutId } = useParams();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const dayParam = Number(searchParams.get('dia'));
  const day = Number.isInteger(dayParam) && dayParam > 0 ? dayParam : undefined;
  const execution = useExecution(workoutId, day);
  const { exercises, sets, currentIndex, setCurrentIndex, bestByExercise } = execution;

  const [workoutName, setWorkoutName] = useState('');
  const [workoutInfo, setWorkoutInfo] = useState(null);
  const [personalName, setPersonalName] = useState('');
  const [now, setNow] = useState(() => Date.now());
  const [isFinishing, setIsFinishing] = useState(false);
  const [confirmExit, setConfirmExit] = useState(false);
  const [progressByExercise, setProgressByExercise] = useState({});

  // Meta sugerida e séries anteriores; se falhar, a execução segue normal, sem sugestões
  useEffect(() => {
    ExecutionService.suggestions(workoutId)
      .then((list) => setProgressByExercise(Object.fromEntries(list.map((item) => [item.exercise_id, item]))))
      .catch(() => {});
  }, [workoutId]);

  useEffect(() => {
    Promise.all([WorkoutService.getById(workoutId), PersonalService.listMyPersonals()])
      .then(([details, personals]) => {
        setWorkoutName(details.name);
        setWorkoutInfo({ period: details.period, reference_month: details.reference_month });
        const owner = personals.find((p) => p.personal_id === details.personal_id);
        setPersonalName(owner ? owner.name : '');
      })
      .catch(() => {});
  }, [workoutId]);

  useEffect(() => {
    const id = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(id);
  }, []);

  const startedAt = execution.execution ? new Date(execution.execution.executed_at).getTime() : null;
  const elapsed = startedAt ? Math.max(0, Math.floor((now - startedAt) / 1000)) : 0;

  const total = exercises.length;
  const current = exercises[currentIndex];
  const isLast = currentIndex >= total - 1;

  const handleFinish = async () => {
    setIsFinishing(true);
    try {
      const { summary, newRecords, volume } = await execution.finish();
      navigate(`/execucoes/${execution.execution.id}/resumo`, {
        replace: true,
        state: {
          summary,
          newRecords,
          volume,
          elapsed,
          workoutName,
          personalName,
          workoutId,
          dayLabel: day && workoutInfo ? dayLabel(workoutInfo, day) : null,
        },
      });
    } catch (err) {
      toast.error(err.message);
      setIsFinishing(false);
    }
  };

  if (execution.isLoading) {
    return (
      <div className="exec-page">
        <p className="vinc-status">Preparando treino…</p>
      </div>
    );
  }

  if (execution.error || !current) {
    return (
      <div className="exec-page">
        <button type="button" className="exec-round" aria-label="Voltar" onClick={() => navigate(`/meus-treinos/${workoutId}`)}>
          <Icon name="chevron-left" size={20} />
        </button>
        <p className="empty-state">{execution.error || 'Este treino não tem exercícios.'}</p>
      </div>
    );
  }

  return (
    <div className="exec-page">
      <header className="exec-bar">
        <button type="button" className="exec-round" aria-label="Sair do treino" onClick={() => setConfirmExit(true)}>
          <Icon name="x" size={20} />
        </button>

        <div className="exec-bar__clock">
          <span className="exec-bar__name">
            {workoutName}
            {day && workoutInfo ? ` · ${dayShortName(workoutInfo.period, day)}` : ''}
          </span>
          <span className="exec-bar__time">{formatElapsed(elapsed)}</span>
        </div>

        <button type="button" className="exec-finish" onClick={handleFinish} disabled={isFinishing}>
          {isFinishing ? 'Finalizando…' : 'Finalizar'}
        </button>
      </header>

      <div className="exec-body">
        <div className="exec-progress">
          <p className="exec-progress__label">
            Exercício {currentIndex + 1} de {total}
          </p>
          <div className="exec-progress__track" role="progressbar" aria-valuemin={0} aria-valuemax={total} aria-valuenow={currentIndex + 1}>
            <span className="exec-progress__fill" style={{ width: `${((currentIndex + 1) / total) * 100}%` }} />
          </div>
        </div>

        <ExerciseExecutionForm
          key={current.id}
          exercise={current}
          sets={sets[current.id] || []}
          bestRecord={bestByExercise[current.id]}
          progress={progressByExercise[current.id]}
          onChange={(index, changes) => execution.updateSet(current.id, index, changes)}
          onAdd={() => execution.addSet(current.id)}
          onComplete={(index) => execution.completeSet(current.id, index)}
        />
      </div>

      <div className="exec-cta">
        <button
          type="button"
          className="button button--primary button--lg button--full-width"
          disabled={isLast}
          onClick={() => setCurrentIndex(currentIndex + 1)}
        >
          Próximo exercício
        </button>
      </div>

      <ConfirmDialog
        open={confirmExit}
        title="Sair do treino?"
        message="As séries já concluídas ficam salvas. Você pode retomar o treino depois."
        confirmLabel="Sair"
        cancelLabel="Continuar treinando"
        onConfirm={() => navigate(`/meus-treinos/${workoutId}`)}
        onCancel={() => setConfirmExit(false)}
      />
    </div>
  );
}
