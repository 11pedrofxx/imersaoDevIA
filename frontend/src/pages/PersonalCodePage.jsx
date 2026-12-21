import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import toast from 'react-hot-toast';
import PersonalService from '../services/personalService';
import { Button } from '../components/Button';
import { Icon } from '../components/Icon';
import { initialsOf } from '../utils/initials';

const CODE_LENGTH = 6;
export const INVITE_KEY = 'inviteCode';

/** Código vindo de um link de convite (guardado até o aluno se vincular) */
function savedInvite() {
  const value = (sessionStorage.getItem(INVITE_KEY) ?? '').toUpperCase().replace(/[^A-Z0-9]/g, '');
  return value.length === CODE_LENGTH ? value : '';
}

/**
 * Tela "Último passo" do aluno sem personal (Figma: "Vincular Personal (aluno sem personal)").
 * Mostra o personal encontrado pelo código antes de confirmar a vinculação.
 */
export default function PersonalCodePage() {
  const navigate = useNavigate();
  const [code, setCode] = useState(savedInvite);
  const [personal, setPersonal] = useState(null);
  const [isLooking, setIsLooking] = useState(false);
  const [isLinking, setIsLinking] = useState(false);

  useEffect(() => {
    if (code.length !== CODE_LENGTH) {
      setPersonal(null);
      setIsLooking(false);
      return undefined;
    }

    let cancelled = false;
    setIsLooking(true);

    PersonalService.lookup(code)
      .then((data) => {
        if (!cancelled) setPersonal(data);
      })
      .catch((err) => {
        if (!cancelled) {
          setPersonal(null);
          toast.error(err.message);
        }
      })
      .finally(() => {
        if (!cancelled) setIsLooking(false);
      });

    return () => {
      cancelled = true;
    };
  }, [code]);

  const handleCodeChange = (event) => {
    const clean = event.target.value.toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, CODE_LENGTH);
    setCode(clean);
  };

  const handleConfirm = async () => {
    setIsLinking(true);
    try {
      await PersonalService.linkStudent(code);
      sessionStorage.removeItem(INVITE_KEY);
      toast.success(`Vinculado a ${personal.name}`);
      navigate('/treinos', { replace: true });
    } catch (err) {
      toast.error(err.message);
      setIsLinking(false);
    }
  };

  const isFound = personal !== null;

  return (
    <div className="vinc-page">
      <div className="vinc-frame">
        <div className="vinc-tile">
          <Icon name="link" size={36} />
        </div>

        <p className="vinc-eyebrow">Último passo</p>
        <h1 className="vinc-title">Insira o código do seu personal para começar</h1>
        <p className="vinc-text">
          Peça o código ao seu personal. Ele encontra na aba Códigos do app.
        </p>

        <label className={`vinc-code ${isFound ? 'vinc-code--found' : ''}`}>
          <span className="visually-hidden">Código do personal</span>
          <input
            className="vinc-code__input"
            value={code}
            onChange={handleCodeChange}
            maxLength={CODE_LENGTH}
            autoComplete="off"
            autoCapitalize="characters"
            spellCheck={false}
            placeholder="ABC123"
            disabled={isLinking}
          />
          {isFound && <Icon name="check" size={22} />}
        </label>

        {isFound && (
          <div className="vinc-card">
            <div className="vinc-avatar">{initialsOf(personal.name)}</div>
            <div className="vinc-info">
              <p className="vinc-info__name">{personal.name}</p>
              <p className="vinc-info__meta">
                {personal.specialty ? `${personal.specialty} · ` : ''}Personal trainer
              </p>
            </div>
            <span className="vinc-tag">Encontrado</span>
          </div>
        )}

        {isLooking && <p className="vinc-status">Procurando personal…</p>}

        <div className="vinc-spacer" />

        <Button
          variant="primary"
          size="lg"
          fullWidth
          onClick={handleConfirm}
          disabled={!isFound || isLinking}
          loading={isLinking}
        >
          Confirmar vinculação
        </Button>
        <Button
          variant="ghost"
          size="lg"
          fullWidth
          onClick={() => navigate('/treinos', { replace: true })}
          disabled={isLinking}
        >
          Pular por enquanto
        </Button>
      </div>
    </div>
  );
}
