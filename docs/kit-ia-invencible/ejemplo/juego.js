// juego.js - reglas de un Pylos de ejemplo (solo cuadrados). No sabe nada de la IA.
// tablero[nivel][fila][col] = 'blancas' | 'negras' | null. El estado se modifica en el sitio.
const RIVAL = {blancas: 'negras', negras: 'blancas'};
const ENCIMA = [[0, 0], [0, -1], [-1, 0], [-1, -1]], DEBAJO = [[0, 0], [0, 1], [1, 0], [1, 1]];
export class Pylos {
  constructor() {
    this.nueva();
  }
  nueva() {
    this.tablero = [4, 3, 2, 1].map((n) => Array.from({length: n}, () => Array(n).fill(null)));
    this.reserva = {blancas: 15, negras: 15};
    this.turno = 'blancas';
    this.recuperando = 0;  // bolas que aún puede recuperar quien acaba de mover
    this.recuperadas = 0;
    this.veces = {};       // cuántas veces ha aparecido cada posición
    this.ganador = null;   // 'blancas' | 'negras' | 'empate'
  }
  clonar() {
    return Object.assign(new Pylos(), structuredClone({...this}));
  }
  ver(n, f, c) {
    return this.tablero[n]?.[f]?.[c] ?? null;
  }
  libre(n, f, c) {
    return !ENCIMA.some(([a, b]) => this.ver(n + 1, f + a, c + b));
  }
  puedePoner(n, f, c) {
    return !this.ganador && !this.recuperando && this.tablero[n]?.[f]?.[c] === null &&
        (n === 0 || DEBAJO.every(([a, b]) => this.ver(n - 1, f + a, c + b)));
  }
  poner(n, f, c) {
    if (!this.puedePoner(n, f, c) || !this.reserva[this.turno]) return false;
    this.tablero[n][f][c] = this.turno;
    this.reserva[this.turno]--;
    this.#trasMover(n, f, c);
    return true;
  }
  subir(n, f, c, n2, f2, c2) {
    if (this.recuperando || this.ganador || n2 <= n || this.ver(n, f, c) !== this.turno || !this.libre(n, f, c))
      return false;
    this.tablero[n][f][c] = null;  // se quita antes de mirar el destino: no puede apoyarse en sí misma
    if (!this.puedePoner(n2, f2, c2)) {
      this.tablero[n][f][c] = this.turno;
      return false;
    }
    this.tablero[n2][f2][c2] = this.turno;
    this.#trasMover(n2, f2, c2);
    return true;
  }
  recuperar(n, f, c) {
    if (!this.recuperando || this.ver(n, f, c) !== this.turno || !this.libre(n, f, c)) return false;
    this.tablero[n][f][c] = null;
    this.reserva[this.turno]++;
    this.recuperadas++;
    if (--this.recuperando === 0) this.#pasarTurno();
    return true;
  }
  terminarRecuperacion() {
    if (!this.recuperando || !this.recuperadas) return false;  // hay que recuperar al menos una
    this.#pasarTurno();
    return true;
  }
  #trasMover(n, f, c) {
    if (n === 3) {
      this.ganador = this.turno;
      return;
    }
    const cuadrado = ENCIMA.some(
        ([a, b]) => DEBAJO.every(([x, y]) => this.ver(n, f + a + x, c + b + y) === this.turno));
    if (cuadrado) {
      this.recuperando = 2;
      this.recuperadas = 0;
    } else
      this.#pasarTurno();
  }
  #pasarTurno() {
    this.recuperando = 0;
    this.turno = RIVAL[this.turno];
    if (!this.reserva[this.turno]) {
      this.ganador = RIVAL[this.turno];
      return;
    }
    const clave = this.turno + this.tablero.flat(2).map((v) => v?.[0] ?? '.').join('');
    this.veces[clave] = (this.veces[clave] ?? 0) + 1;
    if (this.veces[clave] >= 3) this.ganador = 'empate';
  }
}
