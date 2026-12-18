import { useState } from 'react';

/**
 * Hook para gerenciar estado de formulário
 * @param {object} initialValues - Valores iniciais do formulário
 * @param {function} onSubmit - Função chamada ao submeter
 * @returns {object} Estado e funções do formulário
 */
export function useForm(initialValues, onSubmit) {
  const [values, setValues] = useState(initialValues);
  const [errors, setErrors] = useState({});
  const [isSubmitting, setIsSubmitting] = useState(false);

  /**
   * Lidar com mudança de input
   */
  const handleChange = (e) => {
    const { name, value, type, checked } = e.target;
    setValues((prev) => ({
      ...prev,
      [name]: type === 'checkbox' ? checked : value,
    }));

    // Limpar erro do campo quando usuário começar a digitar
    if (errors[name]) {
      setErrors((prev) => ({
        ...prev,
        [name]: '',
      }));
    }
  };

  /**
   * Lidar com submissão do formulário
   */
  const handleSubmit = async (e) => {
    e.preventDefault();
    setIsSubmitting(true);
    setErrors({});

    try {
      await onSubmit(values);
    } catch (err) {
      // Se for erro com múltiplos campos, tratar como objeto
      if (err.fieldErrors && typeof err.fieldErrors === 'object') {
        setErrors(err.fieldErrors);
      } else {
        // Se for erro único, colocar em campo genérico ou primeiro campo
        setErrors({ _form: err.message || 'Erro ao submeter formulário' });
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  /**
   * Resetar formulário
   */
  const resetForm = () => {
    setValues(initialValues);
    setErrors({});
  };

  /**
   * Setar um campo específico
   */
  const setField = (name, value) => {
    setValues((prev) => ({
      ...prev,
      [name]: value,
    }));
  };

  /**
   * Setar erros
   */
  const setFormErrors = (fieldErrors) => {
    setErrors(fieldErrors);
  };

  return {
    values,
    errors,
    isSubmitting,
    handleChange,
    handleSubmit,
    resetForm,
    setField,
    setFormErrors,
  };
}
