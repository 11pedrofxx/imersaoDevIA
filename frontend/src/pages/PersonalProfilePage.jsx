import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import toast from 'react-hot-toast';
import UserService from '../services/userService';
import PersonalService from '../services/personalService';
import ReportService from '../services/reportService';
import { useAuth } from '../hooks/useAuth';
import { useUnreadCount } from '../hooks/useUnreadCount';
import { AppShell } from '../components/AppShell';
import { Button } from '../components/Button';
import { Icon } from '../components/Icon';
import { EditPersonalProfileModal } from '../components/EditPersonalProfileModal';
import { ChangePasswordModal } from '../components/ChangePasswordModal';
import { initialsOf } from '../utils/initials';
import '../styles/personal-profile.css';

/**
 * Perfil do personal (proposta UX/UI, fase "Perfil do personal" — sem frame no Figma ainda).
 * Identidade, números do trabalho e atalhos da conta. Segue o padrão do perfil do aluno.
 */
export default function PersonalProfilePage() {
  const { logout, updateUser } = useAuth();
  const navigate = useNavigate();
  const unread = useUnreadCount();
  const [profile, setProfile] = useState(null);
  const [numbers, setNumbers] = useState(null);
  const [editing, setEditing] = useState(false);
  const [changingPassword, setChangingPassword] = useState(false);

  useEffect(() => {
    Promise.all([UserService.getProfile(), PersonalService.getMyCode(), ReportService.personalOverview(30)])
      .then(([p, codes, overview]) => {
        setProfile(p);
        setNumbers({
          students: codes.students_total,
          activeStudents: overview.students_active,
          workouts: overview.workouts,
          activeCode: codes.code,
        });
      })
      .catch((err) => toast.error(err.message));
  }, []);

  const handleSaved = (updated) => {
    setProfile(updated);
    updateUser({ name: updated.name });
    setEditing(false);
  };

  const handleLogout = async () => {
    await logout();
    navigate('/login', { replace: true });
  };

  if (!profile || !numbers) {
    return (
      <AppShell eyebrow="Conta" title="Perfil">
        <p className="vinc-status">Carregando…</p>
      </AppShell>
    );
  }

  return (
    <AppShell eyebrow="Conta do personal" title="Perfil">
      <div className="pp">
        <section className="pp-card" aria-labelledby="pp-name">
          <span className="pp-avatar" aria-hidden="true">{initialsOf(profile.name)}</span>
          <div className="pp-identity">
            <p className="pp-name" id="pp-name">{profile.name}</p>
            <p className="pp-specialty">{profile.specialty || 'Personal trainer'}</p>
            <p className="pp-mail">{profile.email}</p>
          </div>
          <Button variant="secondary" onClick={() => setEditing(true)}>Editar perfil</Button>
        </section>

        <p className="pp-caption">Seu trabalho</p>
        <div className="pp-tiles">
          <div className="pp-tile">
            <p className="pp-tile__value">
              {numbers.activeStudents}
              <span className="pp-tile__of"> / {numbers.students}</span>
            </p>
            <p className="pp-tile__label">alunos ativos (30 dias)</p>
          </div>
          <div className="pp-tile">
            <p className="pp-tile__value">{numbers.workouts}</p>
            <p className="pp-tile__label">{numbers.workouts === 1 ? 'treino concluído' : 'treinos concluídos'} (30 dias)</p>
          </div>
          <div className="pp-tile">
            <p className="pp-tile__value pp-tile__value--accent">{numbers.activeCode}</p>
            <p className="pp-tile__label">código ativo</p>
          </div>
        </div>

        <p className="pp-caption">Conta</p>
        <div className="pp-list">
          <Link to="/codigos" className="pp-row">
            <span className="pp-row__icon"><Icon name="hash" size={18} /></span>
            <span className="pp-row__text">
              <span className="pp-row__title">Códigos</span>
              <span className="pp-row__sub">Convide alunos e veja quem entrou por cada código</span>
            </span>
            <Icon name="chevron-right" size={18} />
          </Link>

          <Link to="/relatorios" className="pp-row">
            <span className="pp-row__icon"><Icon name="chart" size={18} /></span>
            <span className="pp-row__text">
              <span className="pp-row__title">Relatórios</span>
              <span className="pp-row__sub">Progresso e frequência dos alunos</span>
            </span>
            <Icon name="chevron-right" size={18} />
          </Link>

          <Link to="/notificacoes" className="pp-row">
            <span className="pp-row__icon"><Icon name="bell" size={18} /></span>
            <span className="pp-row__text">
              <span className="pp-row__title">Notificações</span>
              <span className="pp-row__sub">
                {unread === 0 ? 'Tudo em dia' : `${unread} ${unread === 1 ? 'não lida' : 'não lidas'}`}
              </span>
            </span>
            <Icon name="chevron-right" size={18} />
          </Link>

          <button type="button" className="pp-row" onClick={() => setChangingPassword(true)}>
            <span className="pp-row__icon"><Icon name="lock" size={18} /></span>
            <span className="pp-row__text">
              <span className="pp-row__title">Alterar senha</span>
            </span>
            <Icon name="chevron-right" size={18} />
          </button>
        </div>

        <div className="pp-logout">
          <Button variant="danger" size="lg" fullWidth onClick={handleLogout}>Sair</Button>
        </div>
      </div>

      {editing && <EditPersonalProfileModal open profile={profile} onClose={() => setEditing(false)} onSaved={handleSaved} />}
      {changingPassword && <ChangePasswordModal open onClose={() => setChangingPassword(false)} />}
    </AppShell>
  );
}
