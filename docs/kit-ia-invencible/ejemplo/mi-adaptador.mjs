// mi-adaptador.mjs - ejemplo para un juego que es una CLASE que se modifica en el sitio y devuelve true/false.
//   node codigo/compare-rules.mjs ejemplo/mi-adaptador.mjs
import {toMasks, toCoords} from '../codigo/adapter.mjs';
import {Pylos} from './juego.js';
const CASILLAS = Array.from({length: 30}, (_, i) => toCoords(i));
const contar = (m) => CASILLAS.filter((_, i) => (m >> i) & 1).length;
// Prueba una acción sobre una COPIA; [] si el juego la rechaza.
const probar = (s, accion) => {
  const p = s.clonar();
  return accion(p) ? [p] : [];
};
// Clonar es lento: antes se descartan, con funciones del propio juego, las casillas imposibles.
const destinos = (s) => CASILLAS.filter((c) => s.puedePoner(c.level, c.row, c.col));
const propias = (s) =>
    CASILLAS.filter((c) => s.ver(c.level, c.row, c.col) === 'blancas' && s.libre(c.level, c.row, c.col));

// ---- 1. 'me' son siempre las blancas, aunque el juego cambie de turno al terminar la jugada. ----
const game = {
  create(me, op) {
    const p = new Pylos();
    CASILLAS.forEach(({level, row, col}, i) => {
      if ((me >> i) & 1)
        p.tablero[level][row][col] = 'blancas';
      else if ((op >> i) & 1)
        p.tablero[level][row][col] = 'negras';
    });
    p.reserva = {blancas: 15 - contar(me), negras: 15 - contar(op)};
    return p;
  },
  owner: (s, l, r, c) => ({blancas: 'me', negras: 'op'})[s.ver(l, r, c)] ?? null,
  // El juego lo comprueba al pasar el turno; aquí la posición se monta directamente y hay que repetirlo.
  lost: (s) => s.reserva.blancas === 0,
  placements: (s) => destinos(s).flatMap((d) => probar(s, (p) => p.poner(d.level, d.row, d.col))),
  lifts: (s) => propias(s).flatMap(
      (o) => destinos(s)
                 .filter((d) => d.level > o.level)
                 .flatMap((d) => probar(s, (p) => p.subir(o.level, o.row, o.col, d.level, d.row, d.col)))),
  canRecover: (s) => s.recuperando > 0,
  canStop: (s) => s.clonar().terminarRecuperacion(),
  recoveries: (s) => propias(s).flatMap((c) => probar(s, (p) => p.recuperar(c.level, c.row, c.col)))
};

// ---- 2. Do not change. ----
export function results(me, op) {
  const start = game.create(me, op), out = new Set();
  if (game.lost(start)) return [];
  const close = (s) => {
    const more = game.canRecover(s);
    if (!more || game.canStop(s)) out.add(toMasks((l, r, c) => game.owner(s, l, r, c), 'me').me);
    if (more) game.recoveries(s).forEach(close);
  };
  game.placements(start).forEach(close);
  game.lifts(start).forEach(close);
  return [...out];
}
