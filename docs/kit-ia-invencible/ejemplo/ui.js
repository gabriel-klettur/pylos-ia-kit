// ui.js - interfaz de ejemplo contra la IA. Con #ia al final de la dirección se ve el panel de la IA.
import '../codigo/panel.mjs';
import {iniciarIA, pedirJugada, cancelar} from '../codigo/cliente.mjs';
import {urlTabla} from '../codigo/tablas.mjs';
import {Pylos} from './juego.js';
import {aplicarRespuesta, mascaras} from './jugada-ia.js';
const REGLAS = {lines: false};  // las de este juego; si la tabla fuera de otras, la IA avisa y no la usa
const $ = (q) => document.querySelector(q);
const juego = new Pylos();
let origen = null, humano = 'negras', seen = [];
let pasado = [];  // cómo estaba todo cada vez que le tocaba mover a la persona
window.pylos = {juego, ultima: null};  // para depurar: última respuesta de la IA
const turnoHumano = () => !juego.ganador && juego.turno === humano;

function pintar() {
  const zona = $('#tablero');
  zona.innerHTML = '';
  juego.tablero.forEach((nivel, n) => {
    const caja = document.createElement('div');
    caja.className = 'nivel';
    caja.style.gridTemplateColumns = `repeat(${nivel.length}, var(--c))`;
    nivel.forEach((fila, f) => fila.forEach((v, c) => {
      const b = document.createElement('button');
      b.className = (v ?? (juego.puedePoner(n, f, c) ? 'vacia' : 'vacia lejos')) + (origen?.join() === [n, f, c].join() ? ' elegida' : '');
      b.dataset.casilla = `${n}${f}${c}`;
      b.setAttribute('aria-label', `nivel ${n + 1}, fila ${f + 1}, columna ${c + 1}: ${v ?? 'vacía'}`);
      b.onclick = () => pulsar(n, f, c);
      caja.append(b);
    }));
    zona.append(caja);
  });
  const {ganador, turno, reserva} = juego;
  $('#estado').textContent = (ganador === 'empate' ? 'Empate por repetición' :
                                  ganador          ? `Ganan ${ganador}` :
                                  !turnoHumano()   ? 'La IA está pensando' :
                                  juego.recuperando ? 'Recupera 1 o 2 bolas tuyas' :
                                                      `Te toca: ${turno}`) +
      `. Reservas: blancas ${reserva.blancas}, negras ${reserva.negras}`;
  $('#deshacer').disabled = !pasado.length;
  $('#terminar').disabled = !(turnoHumano() && juego.recuperando && juego.recuperadas);
}

function pulsar(n, f, c) {
  if (!turnoHumano()) return;  // tablero bloqueado mientras piensa la IA
  const antes = juego.recuperando ? null : {estado: juego.clonar(), seen: [...seen]};
  let movida = false;
  if (juego.recuperando)
    juego.recuperar(n, f, c);
  else if (origen) {
    movida = juego.subir(...origen, n, f, c);
    origen = null;
  } else if (juego.ver(n, f, c) === humano)
    origen = [n, f, c];
  else
    movida = juego.poner(n, f, c);
  if (movida) pasado.push(antes);
  pintar();
  moverIA();
}

async function moverIA() {
  if (juego.ganador || juego.turno === humano) return;
  const {me, op} = mascaras(juego, juego.turno), level = $('#nivel').value;
  try {
    const respuesta = await pedirJugada(me, op, {seen, level});
    if (!respuesta) return;  // cancelada: ya hay otra partida
    window.pylos.ultima = respuesta;
    aplicarRespuesta(juego, respuesta);
    seen.push(op + ',' + respuesta.balls);  // `op` es el de antes de mover
    $('#aviso').textContent = level === 'invincible' && respuesta.source !== 'table' ?
        'La IA juega sin su tabla: ahora no es invencible.' :
        '';
  } catch (e) {
    console.error(e);
    $('#aviso').textContent = `La IA no puede jugar. Recarga la página. (${e.message})`;
  }
  pintar();
}

function nueva() {
  cancelar();  // si la IA estaba pensando, su respuesta se descarta
  juego.nueva();
  origen = null;
  seen = [];
  pasado = [];
  humano = $('#color').value;
  window.pylos.ultima = null;
  $('#aviso').textContent = '';
  pintar();
  moverIA();
}
/** Vuelve a la última vez que le tocaba a la persona: deshace su jugada y la respuesta de la IA. */
function deshacer() {
  const ultimo = pasado.pop();
  if (!ultimo) return;
  cancelar();
  Object.assign(juego, ultimo.estado);  // incluye las reservas y el contador de repeticiones
  seen = ultimo.seen;
  origen = null;
  $('#aviso').textContent = '';
  pintar();
}
$('#nueva').onclick = nueva;
$('#deshacer').onclick = deshacer;
$('#terminar').onclick = () => {
  if (turnoHumano() && juego.terminarRecuperacion()) {
    pintar();
    moverIA();
  }
};
iniciarIA(urlTabla(REGLAS), REGLAS);  // sin await: pedirJugada ya espera a que la IA esté lista
nueva();
