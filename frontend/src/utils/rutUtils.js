export const normalizeRut = (rut) => {
  if (!rut) return '';
  let clean = rut.replace(/[\s.]/g, '').toUpperCase();
  clean = clean.replace(/-/g, '');
  if (clean.length < 2) return clean;
  return clean.slice(0, -1) + '-' + clean.slice(-1);
};

export const formatRutVisually = (rut) => {
  if (!rut) return '';
  let clean = rut.replace(/[^0-9Kk]/g, '').toUpperCase();
  if (clean.length <= 1) return clean;
  let dv = clean.slice(-1);
  let body = clean.slice(0, -1);
  let formattedBody = body.replace(/\B(?=(\d{3})+(?!\d))/g, '.');
  return formattedBody + '-' + dv;
};
