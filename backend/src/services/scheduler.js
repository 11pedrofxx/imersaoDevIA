const InactivityService = require('./inactivityService');

const HOUR = 60 * 60 * 1000;

/**
 * Tarefas periódicas do backend (instância única). Hoje: aviso de alunos parados, a cada 6 horas
 * (o próprio serviço não repete avisos, então rodar mais de uma vez por dia é seguro).
 * Desligue com INACTIVITY_CHECK=0.
 * @returns {() => void} função que para o agendador
 */
function start() {
  if (process.env.INACTIVITY_CHECK === '0') return () => {};

  const tick = () =>
    InactivityService.run()
      .then((r) => {
        if (r.personalNotified + r.studentsNotified > 0) {
          console.log(`🔔 Alunos parados: ${r.inactive} · avisos ao personal: ${r.personalNotified} · aos alunos: ${r.studentsNotified}`);
        }
      })
      .catch((err) => console.error('⚠️  Verificação de alunos parados falhou:', err.message));

  const first = setTimeout(tick, 60 * 1000);
  const timer = setInterval(tick, 6 * HOUR);
  first.unref();
  timer.unref();

  return () => {
    clearTimeout(first);
    clearInterval(timer);
  };
}

module.exports = { start };
