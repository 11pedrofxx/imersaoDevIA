/**
 * Iniciais de um nome para avatares (máximo 2 letras).
 * @param {string} name
 * @returns {string}
 */
export function initialsOf(name) {
  return name
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0].toUpperCase())
    .join('');
}
