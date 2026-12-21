import { useState } from 'react';
import toast from 'react-hot-toast';
import { FormModal } from './FormModal';
import { Input } from './Input';
import { Button } from './Button';
import UserService from '../services/userService';

/** "1,80" ou "1.80" -> 1.8; vazio -> null; inválido -> NaN */
function parseDecimal(text) {
  const trimmed = String(text).trim().replace(',', '.');
  return trimmed === '' ? null : Number(trimmed);
}

function toField(value) {
  return value === null || value === undefined ? '' : String(value).replace('.', ',');
}

/**
 * Editar perfil do aluno: nome e dados físicos (opcionais).
 * Altura em metros e peso em kg, como no backend.
 */
export function EditProfileModal({ open, profile, onClose, onSaved }) {
  const [name, setName] = useState(profile.name);
  const [height, setHeight] = useState(toField(profile.height));
  const [weight, setWeight] = useState(toField(profile.weight));
  const [errors, setErrors] = useState({});
  const [isSaving, setIsSaving] = useState(false);

  const change = (setter, key) => (e) => {
    setter(e.target.value);
    setErrors((prev) => ({ ...prev, [key]: undefined }));
  };

  const validate = () => {
    const found = {};
    const h = parseDecimal(height);
    const w = parseDecimal(weight);

    if (name.trim().length < 2) found.name = 'Nome deve ter mínimo 2 caracteres';
    if (Number.isNaN(h) || (h !== null && (h < 1 || h > 2.5))) found.height = 'Entre 1,00 e 2,50 m';
    if (Number.isNaN(w) || (w !== null && (w < 30 || w > 300))) found.weight = 'Entre 30 e 300 kg';

    return { found, h, w };
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    const { found, h, w } = validate();
    setErrors(found);
    if (Object.keys(found).length > 0) return;

    setIsSaving(true);
    try {
      const updated = await UserService.updateProfile({ name: name.trim(), height: h, weight: w });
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
          onChange={change(setName, 'name')}
          error={errors.name}
          autoComplete="name"
        />

        <div className="modal__row">
          <Input
            label="Altura (m)"
            name="profile-height"
            inputMode="decimal"
            placeholder="1,80"
            value={height}
            onChange={change(setHeight, 'height')}
            error={errors.height}
          />
          <Input
            label="Peso (kg)"
            name="profile-weight"
            inputMode="decimal"
            placeholder="85"
            value={weight}
            onChange={change(setWeight, 'weight')}
            error={errors.weight}
          />
        </div>

        <p className="modal__hint">Altura e peso são opcionais.</p>

        <div className="modal__actions">
          <Button variant="secondary" onClick={onClose} disabled={isSaving}>
            Cancelar
          </Button>
          <Button type="submit" variant="primary" loading={isSaving}>
            Salvar
          </Button>
        </div>
      </form>
    </FormModal>
  );
}
