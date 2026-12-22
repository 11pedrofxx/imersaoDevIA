import { useState } from 'react';
import toast from 'react-hot-toast';
import { FormModal } from './FormModal';
import { Input } from './Input';
import { Button } from './Button';
import UserService from '../services/userService';

/**
 * Editar perfil do personal: nome e especialidade (opcional).
 */
export function EditPersonalProfileModal({ open, profile, onClose, onSaved }) {
  const [name, setName] = useState(profile.name);
  const [specialty, setSpecialty] = useState(profile.specialty ?? '');
  const [errors, setErrors] = useState({});
  const [isSaving, setIsSaving] = useState(false);

  const handleSubmit = async (event) => {
    event.preventDefault();
    const found = {};
    if (name.trim().length < 2) found.name = 'Nome deve ter mínimo 2 caracteres';
    if (specialty.trim().length > 255) found.specialty = 'Máximo 255 caracteres';
    setErrors(found);
    if (Object.keys(found).length > 0) return;

    setIsSaving(true);
    try {
      const updated = await UserService.updateProfile({ name: name.trim(), specialty: specialty.trim() || null });
      toast.success('Perfil atualizado.');
      onSaved(updated);
    } catch (err) {
      toast.error(err.message);
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <FormModal open={open} title="Editar perfil" busy={isSaving} onClose={onClose}>
      <form className="modal__form" onSubmit={handleSubmit} noValidate>
        <Input
          label="Nome"
          name="profile-name"
          value={name}
          onChange={(e) => setName(e.target.value)}
          error={errors.name}
          maxLength={255}
        />
        <Input
          label="Especialidade (opcional)"
          name="profile-specialty"
          placeholder="Ex.: Musculação e hipertrofia"
          value={specialty}
          onChange={(e) => setSpecialty(e.target.value)}
          error={errors.specialty}
          maxLength={255}
        />
        <div className="modal__actions">
          <Button variant="secondary" onClick={onClose} disabled={isSaving}>Cancelar</Button>
          <Button type="submit" loading={isSaving}>Salvar</Button>
        </div>
      </form>
    </FormModal>
  );
}
