// cliente.mjs - lo único que importa tu interfaz. Copiar sin cambios junto a worker.mjs.
//   import {iniciarIA, pedirJugada, cancelar} from './ia-perfecta/cliente.mjs';
//   const estado = await iniciarIA(urlTabla(REGLAS), REGLAS); // {table, rules, error}; urlTabla está en tablas.mjs
//   const jugada = await pedirJugada(me, op, {seen, level});  // null si se canceló
let worker = null, listo = null, pendiente = null, ultimoId = 0;
// Lo escucha panel.mjs para enseñar en pantalla qué hace la IA. Si no está el panel, no tiene efecto.
const avisar = (tipo, datos) => globalThis.dispatchEvent(new CustomEvent('pylos-ia', {detail: {tipo, ...datos}}));

/**
 * Arranca la IA una sola vez. `url`: carpeta de la tabla. `rules` (opcional): las reglas de tu juego; si no son las
 * de la tabla, `table` será false y `error` dirá por qué. Sin tabla la IA juega, pero NO es invencible.
 */
export function iniciarIA(url, rules) {
  if (listo) return listo;
  // Solo en pruebas locales: `#tabla=http://127.0.0.1:PUERTO` lee la tabla de ahí (lo usa captura.mjs).
  if (/^(127\.0\.0\.1|localhost)$/.test(location.hostname))
    url = new URLSearchParams(location.hash.slice(1)).get('tabla') ?? url;
  worker = new Worker(new URL('./worker.mjs', import.meta.url), {type: 'module'});
  listo = new Promise((resolver) => {
    worker.onmessage = ({data}) => {
      if (data.type === 'ready') {
        if (!data.table) console.warn('Tabla no disponible, la IA NO es invencible:', data.error);
        const estado = {table: data.table, rules: data.rules, error: data.error};
        avisar('estado', estado);
        resolver(estado);
      } else if (pendiente && data.id === pendiente.id) {
        const p = pendiente;
        pendiente = null;
        if (data.type === 'error') {
          avisar('fallo', {error: data.error});
          p.rechazar(new Error(data.error));
        } else {
          avisar('jugada', {...data, ms: Math.round(performance.now() - p.t0)});
          p.resolver(data);
        }
      }  // cualquier otra respuesta es antigua: se ignora
    };
    worker.onerror = (e) => {
      const error = `el worker de la IA ha fallado: ${e.message ?? 'no se pudo cargar'}`;
      avisar('fallo', {error});
      resolver({table: false, rules: null, error});
      const p = pendiente;
      pendiente = null;
      p?.rechazar(new Error(error));
    };
  });
  worker.postMessage({type: 'init', url: new URL(url, location.href).href, rules});
  return listo;
}

/**
 * Respuesta de la IA ({dest, src, rec, balls, source...}), o null si se canceló antes de llegar.
 * Rechaza la promesa si el worker falla: úsala dentro de try/catch.
 */
export async function pedirJugada(me, op, {seen = [], level = 'invincible'} = {}) {
  if (!listo) throw new Error('llama antes a iniciarIA(url)');
  cancelar();
  const id = ++ultimoId;
  let p;
  const respuesta = new Promise((resolver, rechazar) => {
    pendiente = p = {id, resolver, rechazar, t0: performance.now()};
  });
  listo.then((estado) => {
    if (pendiente?.id !== id) return;
    if (estado.rules) return worker.postMessage({type: 'move', id, me, op, seen, level});
    pendiente = null;  // el worker no llegó a arrancar
    p.rechazar(new Error(estado.error));
  });
  return respuesta;
}

/** Llamar al empezar partida nueva, al deshacer y al salir. */
export function cancelar() {
  const p = pendiente;
  pendiente = null;
  p?.resolver(null);
}
