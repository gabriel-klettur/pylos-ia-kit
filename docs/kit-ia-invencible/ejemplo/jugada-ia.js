// jugada-ia.js - puente entre el juego y la IA.
import {toMasks, toUiMove} from '../codigo/adapter.mjs';
export const mascaras = (juego, turno) => toMasks((n, f, c) => juego.ver(n, f, c), turno);
/** Aplica una respuesta de la IA con las MISMAS funciones que usa la persona. Lanza un error si algo no cuadra. */
export function aplicarRespuesta(juego, respuesta) {
  const ia = juego.turno, {kind, src, dest, recover} = toUiMove(respuesta);
  const exigir = (ok) => {
    if (!ok) throw new Error(`el juego rechaza la jugada de la IA: ${JSON.stringify(respuesta)}`);
  };
  if (kind === 'lift')
    exigir(juego.subir(src.level, src.row, src.col, dest.level, dest.row, dest.col));
  else
    exigir(juego.poner(dest.level, dest.row, dest.col));
  for (const {level, row, col} of recover) exigir(juego.recuperar(level, row, col));  // en ese orden
  if (juego.recuperando) exigir(juego.terminarRecuperacion());  // la IA solo quería recuperar una
  const real = mascaras(juego, ia).me;
  if (real !== respuesta.balls) throw new Error(`tablero ${real}, esperado ${respuesta.balls}`);
}
