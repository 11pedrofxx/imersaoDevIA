import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import toast from 'react-hot-toast';
import UserService from '../services/userService';
import PersonalService from '../services/personalService';
import { useAuth } from '../hooks/useAuth';
import { StudentShell } from '../components/StudentShell';
import { EditProfileModal } from '../components/EditProfileModal';
import { ChangePasswordModal } from '../components/ChangePasswordModal';
import { Button } from '../components/Button';
import { Icon } from '../components/Icon';
import { initialsOf } from '../utils/initials';
import { useUnreadCount } from '../hooks/useUnreadCount';
import '../styles/profile.css';

function formatHeight(value) {
  if (value === null || value === undefined) return '—';
  return `${Number(value).toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })} m`;
}

function formatWeight(value) {
  if (value === null || value === undefined) return '—';
  return `${Number(value).toLocaleString('pt-BR', { maximumFractionDigits: 2 })} kg`;
}

/**
 * Perfil do aluno (proposta UX/UI, fase 1.11 — sem frame no Figma ainda).
 * Identidade, dados físicos, atalhos da conta e saída.
 */
export default function ProfilePage() {
  const { logout, updateUser } = useAuth();
  const navigate = useNavigate();
  const [profile, setProfile] = useState(null);
  const [personalCount, setPersonalCount] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const [editing, setEditing] = useState(false);
  const [changingPassword, setChangingPassword] = useState(false);
  const unread = useUnreadCount();

  useEffect(() => {
    Promise.all([UserService.getProfile(), PersonalService.listMyPersonals()])
      .then(([data, personals]) => {
        setProfile(data);
        setPersonalCount(personals.length);
      })
      .catch((err) => toast.error(err.message))
      .finally(() => setIsLoading(false));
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

  if (isLoading) {
    return (
      <StudentShell>
        <p className="vinc-status ss-page">Carregando…</p>
      </StudentShell>
    );
  }

  if (!profile) {
    return (
      <StudentShell>
        <p className="empty-state ss-page">Não foi possível carregar o perfil.</p>
      </StudentShell>
    );
  }

  return (
    <StudentShell>
      <div className="ss-page prof-page">
        <h1 className="prof-title">Perfil</h1>

        <section className="prof-card">
          <div className="prof-avatar" aria-hidden="true">{initialsOf(profile.name)}</div>
          <p className="prof-name">{profile.name}</p>
          <p className="prof-email">{profile.email}</p>
          <Button variant="outline" fullWidth onClick={() => setEditing(true)}>
            Editar perfil
          </Button>
        </section>

        <p className="prof-caption">Dados físicos</p>
        <div className="prof-tiles">
          <div className="prof-tile">
            <p className="prof-tile__value">{formatHeight(profile.height)}</p>
            <p className="prof-tile__label">Altura</p>
          </div>
          <div className="prof-tile">
            <p className="prof-tile__value">{formatWeight(profile.weight)}</p>
            <p className="prof-tile__label">Peso</p>
          </div>
        </div>

        <p className="prof-caption">Conta</p>
        <div className="prof-list">
          <Link to="/meus-personals" className="prof-row">
            <span className="prof-row__icon"><Icon name="users" size={18} /></span>
            <span className="prof-row__text">
              <span className="prof-row__title">Meus personais</span>
              <span className="prof-row__sub">
                {personalCount === 0
                  ? 'Nenhum vinculado'
                  : `${personalCount} ${personalCount === 1 ? 'vinculado' : 'vinculados'}`}
              </span>
            </span>
            <Icon name="chevron-right" size={18} />
          </Link>

          <Link to="/notificacoes" className="prof-row">
            <span className="prof-row__icon"><Icon name="bell" size={18} /></span>
            <span className="prof-row__text">
              <span className="prof-row__title">Notificações</span>
              <span className="prof-row__sub">
                {unread === 0 ? 'Tudo em dia' : `${unread} ${unread === 1 ? 'não lida' : 'não lidas'}`}
              </span>
            </span>
            <Icon name="chevron-right" size={18} />
          </Link>

          <button type="button" className="prof-row" onClick={() => setChangingPassword(true)}>
            <span className="prof-row__icon"><Icon name="lock" size={18} /></span>
            <span className="prof-row__text">
              <span className="prof-row__title">Alterar senha</span>
            </span>
            <Icon name="chevron-right" size={18} />
          </button>
        </div>

        <div className="prof-logout">
          <Button variant="danger" size="lg" fullWidth onClick={handleLogout}>
            Sair
          </Button>
        </div>
      </div>

      {editing && (
        <EditProfileModal open profile={profile} onClose={() => setEditing(false)} onSaved={handleSaved} />
      )}
      {changingPassword && <ChangePasswordModal open onClose={() => setChangingPassword(false)} />}
    </StudentShell>
  );
}
