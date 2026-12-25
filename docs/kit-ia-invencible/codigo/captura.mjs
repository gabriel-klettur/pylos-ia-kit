// node captura.mjs PAGINA salida.png [--tablas CARPETA/tabla] [--espera 3000] [--js "código"] [--ancho 390] [--alto 844]
// Abre la página en Chrome con tamaño de móvil, ejecuta `--js` si se pide, guarda una captura y escribe el texto del
// panel de la IA y los errores. Es la forma de que Claude VEA el juego desde la nube. Necesita Node 22 y Chrome.
//   PAGINA: una URL (http://127.0.0.1:5173/) o una ruta de este proyecto (index.html, docs/juego/), que se sirve sola.
//   --js: puede usar await y la última expresión se escribe como resultado. Si es largo: --js "$(cat prueba.js)"
//   --tablas: carpeta de la tabla en este disco; el juego la usará en vez de la publicada en internet.
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import {spawn} from 'node:child_process';
import {serve} from './serve.mjs';
process.stdout.on('error', () => {});  // si la salida se corta (| head), terminar bien y guardar la captura
const args = process.argv.slice(2), opcion = (nombre, defecto) => {
  const i = args.indexOf(`--${nombre}`);
  return i < 0 ? defecto : args.splice(i, 2)[1];
};
const tablas = opcion('tablas'), espera = +opcion('espera', 3000), js = opcion('js'), ancho = +opcion('ancho', 390),
      alto = +opcion('alto', 844), [pagina, salida = 'captura.png'] = args;
if (!pagina) throw new Error('escribe la página: node captura.mjs index.html captura.png');
if (tablas && !fs.existsSync(path.join(tablas, 'index.json'))) {
  console.error(`FALLO: no hay ninguna tabla en ${tablas}. Descárgala con traer-tabla.sh; el nombre está en ESTADO.md`);
  process.exit(1);
}
if (typeof WebSocket === 'undefined') throw new Error('hace falta Node 22 o posterior');
const chrome = [
  process.env.CHROME_PATH, '/usr/bin/google-chrome', '/usr/bin/chromium', '/usr/bin/chromium-browser',
  '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
  ...['C:/Program Files', 'C:/Program Files (x86)'].flatMap(
      (d) => [`${d}/Google/Chrome/Application/chrome.exe`, `${d}/Microsoft/Edge/Application/msedge.exe`])
].find((f) => f && fs.existsSync(f));
if (!chrome) throw new Error('no encuentro Chrome; escribe su ruta en la variable CHROME_PATH');

const servidores = [], servir = async (dir) => {
  const s = await serve(dir, 0);
  servidores.push(s);
  return `http://127.0.0.1:${s.address().port}`;
};
let url = /^https?:/.test(pagina) ? pagina : `${await servir('.')}/${pagina.replace(/^\.?\//, '')}`;
const [base, hash = ''] = url.split('#');
url = `${base}#${[hash, /(^|&)ia(&|$)/.test(hash) ? '' : 'ia', tablas && `tabla=${await servir(tablas)}`].filter(Boolean).join('&')}`;

const perfil = fs.mkdtempSync(path.join(os.tmpdir(), 'captura-'));
const proceso = spawn(chrome, [
  '--headless=new', '--disable-gpu', '--no-first-run', '--remote-debugging-port=0', `--user-data-dir=${perfil}`,
  ...(process.getuid?.() === 0 ? ['--no-sandbox'] : []), 'about:blank'
], {stdio: ['ignore', 'ignore', 'pipe']});
const dormir = (ms) => new Promise((r) => setTimeout(r, ms));
let codigo = 0;
try {
  const puerto = await new Promise((si, no) => {
    let texto = '';
    proceso.stderr.on('data', (d) => {
      const m = /ws:\/\/127\.0\.0\.1:(\d+)\//.exec(texto += d);
      if (m) si(m[1]);
    });
    proceso.once('error', no);
    proceso.once('exit', () => no(new Error(`Chrome se ha cerrado: ${texto.slice(-300)}`)));
    setTimeout(() => no(new Error('Chrome no responde')), 20000).unref();
  });
  const destino = (await (await fetch(`http://127.0.0.1:${puerto}/json`)).json()).find((t) => t.type === 'page');
  const ws = new WebSocket(destino.webSocketDebuggerUrl);
  await new Promise((si, no) => (ws.onopen = si, ws.onerror = no));
  const pendientes = new Map(), errores = [];
  let id = 0, cargada;
  const carga = new Promise((r) => cargada = r);
  ws.onmessage = ({data}) => {
    const m = JSON.parse(data);
    if (m.id) {
      const p = pendientes.get(m.id);
      pendientes.delete(m.id);
      return m.error ? p.no(new Error(m.error.message)) : p.si(m.result);
    }
    if (m.method === 'Page.loadEventFired') cargada();
    if (m.method === 'Runtime.exceptionThrown')
      errores.push(m.params.exceptionDetails.exception?.description ?? m.params.exceptionDetails.text);
    if (m.method === 'Runtime.consoleAPICalled' && m.params.type === 'error')
      errores.push(m.params.args.map((a) => a.value ?? a.description).join(' '));
    if (m.method === 'Log.entryAdded' && m.params.entry.level === 'error' && !/favicon/.test(m.params.entry.url ?? ''))
      errores.push(`${m.params.entry.text} ${m.params.entry.url ?? ''}`);
  };
  const orden = (method, params = {}) => new Promise((si, no) => {
    pendientes.set(++id, {si, no});
    ws.send(JSON.stringify({id, method, params}));
  });
  const evaluar = async (expression) => {
    const r = await orden('Runtime.evaluate', {expression, awaitPromise: true, returnByValue: true, replMode: true});
    if (r.exceptionDetails) throw new Error(r.exceptionDetails.exception?.description ?? r.exceptionDetails.text);
    return r.result.value;
  };
  await Promise.all(['Page', 'Runtime', 'Log'].map((d) => orden(`${d}.enable`)));
  await orden('Emulation.setDeviceMetricsOverride', {width: ancho, height: alto, deviceScaleFactor: 2, mobile: true});
  await orden('Emulation.setTouchEmulationEnabled', {enabled: true});
  const nav = await orden('Page.navigate', {url});
  if (nav.errorText) throw new Error(`no se puede abrir ${url}: ${nav.errorText}`);
  await Promise.race([carga, dormir(20000)]);
  await dormir(espera);
  if (js) {
    console.log('resultado de --js:', JSON.stringify(await evaluar(js)));
    await dormir(espera);
  }
  const {data} = await orden('Page.captureScreenshot', {format: 'png'});
  fs.writeFileSync(salida, Buffer.from(data, 'base64'));
  console.log('página:', url);
  const panel = await evaluar(`document.querySelector('#panel-ia')?.dataset.texto ?? 'no aparece: falta importar panel.mjs'`);
  console.log('panel de la IA:', panel);
  const sobra = await evaluar('document.documentElement.scrollWidth - innerWidth');
  if (sobra > 0) console.log(`AVISO: la página es ${sobra} px más ancha que la pantalla del móvil`);
  console.log(`errores: ${errores.length}`);
  errores.slice(0, 10).forEach((e) => console.log('  -', e));
  console.log('captura guardada en', path.resolve(salida));
  codigo = errores.length || panel.includes('❌') ? 1 : 0;
  await orden('Browser.close').catch(() => {});
} catch (e) {
  console.error('FALLO:', e.message);
  codigo = 1;
} finally {
  proceso.kill();
  servidores.forEach((s) => (s.close(), s.closeAllConnections()));
  await dormir(300);
  try {
    fs.rmSync(perfil, {recursive: true, force: true, maxRetries: 5});
  } catch { /* carpeta temporal: el sistema la borrará */ }
}
process.exit(codigo);
