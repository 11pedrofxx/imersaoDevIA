import { useState } from 'react';
import toast from 'react-hot-toast';
import { FormModal } from './FormModal';
import { Input } from './Input';
import { Button } from './Button';
import UserService from '../services/userService';

/**
 * Alterar senha: exige a senha atual, a nova (mín. 8) e a confirmação.
 */
export function ChangePasswordModal({ open, onClose }) {
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [errors, setErrors] = useState({});
  const [isSaving, setIsSaving] = useState(false);

  const change = (setter, key) => (e) => {
    setter(e.target.value);
    setErrors((prev) => ({ ...prev, [key]: undefined }));
  };

  const handleSubmit = async (event) => {
    event.preventDefault();

    const found = {};
    if (!currentPassword) found.currentPassword = 'Informe a senha atual';
    if (newPassword.length < 8) found.newPassword = 'Mínimo de 8 caracteres';
    else if (newPassword === currentPassword) found.newPassword = 'A nova senha deve ser diferente da atual';
    if (confirmPassword !== newPassword) found.confirmPassword = 'As senhas não conferem';

    setErrors(found);
    if (Object.keys(found).length > 0) return;

    setIsSaving(true);
    try {
      await UserService.changePassword({ currentPassword, newPassword, confirmPassword });
      toast.success('Senha alterada.');
      onClose();
    } catch (err) {
      // Senha atual errada volta como erro do servidor: mostra no campo certo
      if (/atual/i.test(err.message)) setErrors({ currentPassword: err.message });
      else toast.error(err.message);
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <FormModal open={open} title="Alterar senha" busy={isSaving} onClose={onClose}>
      <form className="modal__form" onSubmit={handleSubmit} noValidate>
        <Input
          label="Senha atual"
          name="current-password"
          type="password"
          autoComplete="current-password"
          value={currentPassword}
          onChange={change(setCurrentPassword, 'currentPassword')}
          error={errors.currentPassword}
        />
        <Input
          label="Nova senha"
          name="new-password"
          type="password"
          autoComplete="new-password"
          value={newPassword}
          onChange={change(setNewPassword, 'newPassword')}
          error={errors.newPassword}
        />
        <Input
          label="Confirmar nova senha"
          name="confirm-password"
          type="password"
          autoComplete="new-password"
          value={confirmPassword}
          onChange={change(setConfirmPassword, 'confirmPassword')}
          error={errors.confirmPassword}
        />

        <div className="modal__actions">
          <Button variant="secondary" onClick={onClose} disabled={isSaving}>
            Cancelar
          </Button>
          <Button type="submit" variant="primary" loading={isSaving}>
            Alterar senha
          </Button>
        </div>
      </form>
    </FormModal>
  );
}
