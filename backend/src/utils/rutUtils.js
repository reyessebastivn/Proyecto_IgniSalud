const normalizeRut = (rut) => {
  if (!rut) return '';
  let clean = rut.replace(/[\s.]/g, '').toUpperCase();
  clean = clean.replace(/-/g, '');
  if (clean.length < 2) return clean;
  return clean.slice(0, -1) + '-' + clean.slice(-1);
};

const getRutVariants = (rut) => {
  if (!rut) return [];
  const clean = rut.replace(/[^0-9Kk]/g, '').toUpperCase();
  if (clean.length <= 1) return [rut];
  const dv = clean.slice(-1);
  const body = clean.slice(0, -1);
  const formattedBody = body.replace(/\B(?=(\d{3})+(?!\d))/g, '.');
  
  const normalized = body + '-' + dv;
  const formatted = formattedBody + '-' + dv;
  const noDash = body + dv;
  
  return [...new Set([rut, normalized, formatted, noDash])];
};

module.exports = {
  normalizeRut,
  getRutVariants
};
