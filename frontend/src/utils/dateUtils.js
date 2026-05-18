/**
 * Calcula la edad en años a partir de una fecha de nacimiento.
 * @param {string | Date} birthDateStr - Fecha de nacimiento.
 * @returns {string} - Edad en formato "X años" o "No registrada".
 */
export const calculateAge = (birthDateStr) => {
  if (!birthDateStr) return 'No registrada';
  
  const today = new Date();
  const birthDate = new Date(birthDateStr);
  
  if (isNaN(birthDate.getTime())) return 'No registrada';

  let age = today.getFullYear() - birthDate.getFullYear();
  const m = today.getMonth() - birthDate.getMonth();
  
  if (m < 0 || (m === 0 && today.getDate() < birthDate.getDate())) {
    age--;
  }

  return `${age} años`;
};
