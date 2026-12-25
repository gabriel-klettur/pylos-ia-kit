// tablas.mjs - dónde están publicadas las tablas ya calculadas. Copiar sin cambios.
// Si algún día Antonio publica su propia copia, basta con cambiar SITIO.
export const SITIO = 'https://gabriel-klettur.github.io/pylos-ia-tablas';
export const TABLAS = [
  {nombre: 'estandar', reglas: {}},
  {nombre: 'solo-cuadrados', reglas: {lines: false}},
  {nombre: 'opcional', reglas: {optional: true}},
  {nombre: 'solo-cuadrados-opcional', reglas: {lines: false, optional: true}}
];
/** URL de la tabla para esas reglas (basta con las que cambian respecto a las estándar), o null si no está calculada. */
export function urlTabla(reglas = {}) {
  const base = {squares: true, lines: true, zeroLoses: true, second: 0, optional: false};
  const texto = (r) => JSON.stringify({...base, ...r}, Object.keys(base));
  const t = TABLAS.find((x) => texto(x.reglas) === texto(reglas));
  return t ? `${SITIO}/${t.nombre}` : null;
}
