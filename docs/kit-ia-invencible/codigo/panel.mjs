// panel.mjs - enseña en la propia página qué hace la IA. En un móvil no hay consola del navegador: esto la sustituye.
//   import './ia-perfecta/panel.mjs';      // una sola línea, ANTES de llamar a iniciarIA
// Solo aparece si la dirección lleva #ia o ?ia, por ejemplo https://tu-juego/#ia. Copiar sin cambios.
const datos = {estado: null, jugadas: {}, ultima: null, peor: 0, fallos: []};
const activo = () => /[#?&]ia(&|=|$)/.test(location.hash) || new URLSearchParams(location.search).has('ia');
let caja = null, abierto = false;

const RESULTADO = {1: 'tiene la victoria asegurada', 0: 'empate si nadie falla', '-1': 'perdería ante un rival perfecto'};
const sinConexion = () => datos.estado?.table && datos.ultima?.error;  // la tabla se abrió, pero la última jugada no pudo leerla
function resumen() {
  const {estado, ultima, jugadas, peor, fallos} = datos, lineas = [];
  lineas.push(!estado ? '⏳ Cargando la tabla' : sinConexion() ? '⚠️ Conexión perdida: la IA juega sin tabla y puede fallar' : estado.table ? '✅ Tabla abierta: la IA juega perfecto' : `❌ Sin tabla: ${estado.error}`);
  if (estado?.rules) lineas.push(`Reglas: ${JSON.stringify(estado.rules)}`);
  const n = Object.entries(jugadas).map(([k, v]) => `${k} ${v}`).join(', ');
  if (n) lineas.push(`Jugadas: ${n}. La más lenta: ${peor} ms`);
  if (ultima) {
    const {source, result, distance, dest, src, rec, ms, error} = ultima;
    lineas.push(dest === undefined ? 'Última: no hay jugadas legales' :
        `Última: ${source}, ${ms} ms, origen ${src}, destino ${dest}, recupera [${rec}]`);
    if (result !== null && result !== undefined)
      lineas.push(`La IA: ${RESULTADO[result]}${distance ? `, en ${distance} ${distance === 1 ? 'jugada' : 'jugadas'}` : ''}`);
    if (error) lineas.push(`⚠️ ${error}`);
  }
  for (const f of fallos.slice(-3)) lineas.push(`❌ ${f}`);
  return lineas.join('\n');
}

/** Una sola línea, para no tapar el tablero mientras se juega. Al tocarla se ve todo. */
function linea() {
  const {estado, jugadas, fallos} = datos, n = Object.entries(jugadas).map(([k, v]) => `${k} ${v}`).join(', ');
  if (fallos.length) return `❌ IA: ${fallos.length} ${fallos.length === 1 ? 'fallo' : 'fallos'}. Toca para verlos`;
  if (!estado) return '⏳ IA: cargando la tabla';
  return `${sinConexion() ? '⚠️ IA sin conexión' : estado.table ? '✅ IA con tabla' : '❌ IA sin tabla'}${n ? `. Jugadas: ${n}` : ''}`;
}

function pintar() {
  if (!activo()) {
    if (caja) document.body.style.paddingBottom = '';
    caja?.remove();
    caja = null;
    return;
  }
  if (!document.body) return;
  if (!caja) {
    caja = document.createElement('div');
    caja.id = 'panel-ia';
    caja.style.cssText = 'position:fixed;left:8px;right:8px;bottom:calc(8px + env(safe-area-inset-bottom));z-index:99999;padding:2px 12px;border-radius:10px;' +
        'background:#1b1b1b;color:#fff;font:13px/1.4 system-ui;max-height:60vh;overflow:auto';
    const plegar = document.createElement('button'), detalle = document.createElement('div'),
          texto = document.createElement('div'), copiar = document.createElement('button');
    plegar.style.cssText = 'display:block;width:100%;min-height:44px;margin:0;padding:0;font:inherit;text-align:left;background:none;border:0;color:inherit';
    plegar.onclick = () => {
      abierto = !abierto;
      pintar();
    };
    texto.style.cssText = 'white-space:pre-wrap;overflow-wrap:anywhere;user-select:text;-webkit-user-select:text';
    copiar.textContent = 'Copiar para Claude';
    copiar.style.cssText = 'margin:8px 0;min-height:44px;padding:0 14px;font:inherit;border-radius:8px;border:0;background:#fff;color:#111';
    copiar.onclick = async () => {
      const ok = await navigator.clipboard?.writeText(`${location.href}\n${navigator.userAgent}\n${resumen()}`).then(() => true, () => false);
      copiar.textContent = ok ? 'Copiado' : 'No se pudo: mantén pulsado el texto';
      setTimeout(() => copiar.textContent = 'Copiar para Claude', 2500);
    };
    detalle.append(texto, copiar);
    caja.append(plegar, detalle);
    document.body.append(caja);
  }
  const [plegar, detalle] = caja.children;
  caja.dataset.texto = detalle.firstChild.textContent = resumen();  // captura.mjs lee data-texto
  plegar.textContent = `${linea()} ${abierto ? '▾' : '▸'}`;
  plegar.setAttribute('aria-expanded', abierto);
  detalle.hidden = !abierto;
  document.body.style.paddingBottom = `${caja.offsetHeight + 24}px`;  // así se puede llegar al final de la página
}

const fallo = (texto) => {
  datos.fallos.push(texto);
  pintar();
};
addEventListener('pylos-ia', ({detail: {tipo, ...d}}) => {
  if (tipo === 'estado') datos.estado = d;
  if (tipo === 'fallo') datos.fallos.push(d.error);
  if (tipo === 'jugada') {
    datos.ultima = d;
    if (d.source) datos.jugadas[d.source] = (datos.jugadas[d.source] ?? 0) + 1;
    datos.peor = Math.max(datos.peor, d.ms);
  }
  pintar();
});
addEventListener('error', (e) => fallo(e.message || 'no se pudo cargar un archivo'));
addEventListener('unhandledrejection', (e) => fallo(String(e.reason?.message ?? e.reason)));
if (activo()) {  // también los errores que el juego atrapa y solo escribe en la consola
  const original = console.error;
  console.error = (...a) => {
    original.apply(console, a);
    fallo(a.map((x) => x?.message ?? String(x)).join(' '));
  };
}
addEventListener('hashchange', pintar);
addEventListener('DOMContentLoaded', pintar);
pintar();
