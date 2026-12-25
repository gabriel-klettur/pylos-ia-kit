// comprobar.js - comprueba, en el propio móvil, que la IA y las tablas publicadas funcionan.
//   comprobar.html?sitio=URL   usa otra copia de las tablas
import {genMoves, popc, setRules} from './codigo/core.mjs';
import {choose} from './codigo/player.mjs';
import {Tablebase} from './codigo/tablebase.mjs';
import {SITIO, TABLAS} from './codigo/tablas.mjs';
const sitio = new URLSearchParams(location.search).get('sitio') ?? SITIO;
const INICIO = {'estandar': 0, 'solo-cuadrados': 41, 'opcional': 47, 'solo-cuadrados-opcional': 41};
const $ = (q) => document.querySelector(q), lineas = [];
const escribir = (ok, texto) => {
  const li = document.createElement('li');
  li.textContent = `${ok === null ? '⏳' : ok ? '✅' : '❌'} ${texto}`;
  $('#lista').append(li);
  if (ok !== null) lineas.push(li.textContent);
  return li;
};
const exigir = (ok, texto) => {
  if (!ok) throw new Error(texto);
};

/** Lo que vale una posición según las posiciones a las que lleva. Tiene que coincidir con la tabla. */
async function deducir(tb, me, op) {
  const b = [], n = genMoves(me, op, b);
  if (!n) return 1;
  const hijos = [];
  for (let i = 1; i < n; i += 2) hijos.push(tb.value(op, b[i]));
  const v = await Promise.all(hijos), gana = v.filter((x) => x & 1);
  if (gana.length) return Math.min(...gana) + 1;
  return v.includes(0) ? 0 : Math.max(...v) + 1;
}

async function partida(tb, ia, cuenta) {
  let me = 0, op = 0;
  const seen = new Set();
  for (let turno = 0; turno < 200; turno++) {
    const b = [], n = genMoves(me, op, b);
    if ((op >> 29) & 1 || !n) return turno % 2 !== ia;  // true si gana la IA
    let bolas;
    if (turno % 2 === ia) {
      if (cuenta.revisadas < 12 && popc(me | op) < 29) {
        exigir(await tb.value(me, op) === await deducir(tb, me, op), `valor incoherente en ${me},${op}`);
        cuenta.revisadas++;
      }
      const t = performance.now(), m = await choose(tb, me, op, {seen});
      exigir(m.source === 'table', `la tabla ha fallado: ${m.error}`);
      cuenta.peor = Math.max(cuenta.peor, performance.now() - t);
      bolas = m.balls;
      seen.add(op + ',' + bolas);
    } else
      bolas = b[1 + 2 * Math.floor(Math.random() * n / 2)];
    [me, op] = [op, bolas];
  }
  return false;
}

async function probar({nombre, reglas}) {
  const espera = escribir(null, `Tabla ${nombre}`);
  try {
    const tb = await new Tablebase(`${sitio}/${nombre}`).open();
    setRules(tb.rules);
    exigir(Object.entries(reglas).every(([k, v]) => tb.rules[k] === v), 'es de otras reglas');
    const inicio = await tb.value(0, 0);
    exigir(inicio === INICIO[nombre], `el tablero vacío vale ${inicio}, se esperaba ${INICIO[nombre]}`);
    const cuenta = {peor: 0, revisadas: 0};
    let ganadas = 0;
    for (let g = 0; g < 4; g++) ganadas += await partida(tb, g % 2, cuenta);
    exigir(ganadas === 4, `solo ha ganado ${ganadas} de 4 partidas al azar`);
    escribir(true, `Tabla ${nombre}: correcta. Gana 4 de 4 partidas al azar, jugada más lenta ${Math.round(cuenta.peor)} ms, ${
                       (tb.bytes / 1e6).toFixed(1)} MB leídos`);
    return true;
  } catch (e) {
    escribir(false, `Tabla ${nombre}: ${e.message ?? e}`);
    return false;
  } finally {
    espera.remove();
  }
}

function navegador() {
  try {
    new DecompressionStream('deflate-raw');
    escribir(true, 'Navegador compatible');
    return true;
  } catch {
    escribir(false, 'Navegador demasiado antiguo. En iPhone, actualiza iOS; en Android, actualiza Chrome');
    return false;
  }
}

$('#empezar').onclick = async () => {
  $('#empezar').disabled = true;
  $('#copiar').hidden = true;
  $('#lista').replaceChildren();
  lineas.length = 0;
  let bien = navegador();
  if (bien) for (const t of TABLAS) bien = await probar(t) && bien;
  escribir(bien, bien ? 'TODO CORRECTO' : 'HAY FALLOS: copia el resultado y pégaselo a Claude');
  document.documentElement.dataset.resultado = bien ? 'bien' : 'mal';
  $('#empezar').disabled = false;
  $('#copiar').hidden = false;
};
$('#copiar').onclick = async () => {
  const ok = await navigator.clipboard?.writeText([sitio, navigator.userAgent, ...lineas].join('\n')).then(() => true, () => false);
  $('#copiar').textContent = ok ? 'Copiado' : 'No se pudo copiar: selecciona el texto';
};
