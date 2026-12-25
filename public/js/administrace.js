// Tablet: stejný panel jako na počítači, jen na dálku a bez obrazu.
import { html, React, ReactDOM, onElement, Pojistka } from './lib.js';
import { Panel } from './panel.js';

const { useState, useEffect, useRef } = React;
const API = '/administrace/api/';

// Pole ukazuje hned, co člověk píše, a nečeká, až to potvrdí počítač.
function Pole({ tag, value, onChange, ...rest }) {
  const [mine, setMine] = useState(null);
  useEffect(() => {
    if (mine === null) return;
    // Mezitím mohlo přibýt další písmeno, to se zahodit nesmí.
    const release = () => setMine(m => m === mine ? null : m);
    if (String(value) === mine) { release(); return; }
    const t = setTimeout(release, 2000); return () => clearTimeout(t);
  }, [mine, value]);
  return React.createElement(tag, { ...rest, value: mine ?? value, onChange: (e) => { setMine(e.target.value); onChange(e); } });
}
onElement((type, props, ...kids) => (type === 'input' || type === 'select' || type === 'textarea') && props && props.onChange && 'value' in props
  ? React.createElement(Pole, { ...props, tag: type }, ...kids) : React.createElement(type, props, ...kids));

const link = { id: null, no: 0, waiting: new Map(), queue: Promise.resolve(), onFail: () => {} };
// Povely jdou po jednom, aby se nepředběhly.
function send(msg) {
  const id = link.id;
  link.queue = link.queue.then(async () => {
    const r = await fetch(API + 'povel', { method: 'POST', headers: { 'X-Tablet': id }, body: JSON.stringify(msg), signal: AbortSignal.timeout(5000) });
    if (!r.ok) throw new Error();
  }).catch(() => { link.waiting.get(msg.no)?.(false); link.waiting.delete(msg.no); link.onFail(); });
}
const plain = (a) => a && a.target && a.preventDefault ? { $e: { value: String(a.target.value ?? '') } } : a;
function unpack(x, path, ver) {
  if (Array.isArray(x)) return x.map((y, i) => unpack(y, [...path, i], ver));
  if (!x || typeof x !== 'object') return x;
  if (x.$f) return (...args) => new Promise(done => { const no = ++link.no; link.waiting.set(no, done); send({ ver, path, args: args.map(plain), no }); });
  return Object.fromEntries(Object.entries(x).map(([k, y]) => [k, unpack(y, [...path, k], ver)]));
}

const TEXTS = {
  connecting: ['Připojuji se k počítači…', ''],
  off: ['Ovládání z tabletu je vypnuté', 'Na počítači otevři Nastavení a zapni Ovládání z tabletu. Připojím se sám.'],
  panel: ['Na počítači není otevřená režie', 'Otevři ji tam a tablet se připojí sám.'],
  lost: ['Spojení s počítačem vypadlo', 'Zkouším to znovu. Zkontroluj, že je tablet na domácí Wi-Fi a že na počítači běží start.bat.'],
};

function App() {
  const [view, setView] = useState(null), [state, setState] = useState('connecting'), [tab, setTab] = useState('zapas'), [help, setHelp] = useState(false);
  const [uploading, setUploading] = useState(0), [notice, setNotice] = useState(null), ready = useRef(false);
  ready.current = !state && !!view;
  useEffect(() => {
    let es, last = 0, tried = 0;
    const open = () => {
      if (es) es.close();
      tried = last = Date.now(); es = new EventSource(API + 'spojeni');
      es.onmessage = (e) => {
        last = Date.now(); const m = JSON.parse(e.data);
        if (m.off) { es.close(); last = 0; setState('off'); return; }
        if (m.id) { link.id = m.id; link.waiting.clear(); }
        if ('panel' in m) { setView(null); setState(m.panel ? 'connecting' : 'panel'); }
        if ('re' in m) { link.waiting.get(m.re)?.(m.value); link.waiting.delete(m.re); }
        if (m.patch) {
          const patch = Object.fromEntries(Object.entries(m.patch).map(([k, t]) => [k, JSON.parse(t)]));
          setView(v => m.full || v ? { ver: m.ver, raw: m.full ? patch : { ...v.raw, ...patch } } : v);
          if (m.full) setState(null);
        }
      };
      es.onerror = () => { es.close(); last = 0; setState(s => s === 'off' ? s : 'lost'); };
    };
    link.onFail = () => { setState('lost'); last = 0; };
    open();
    const watch = setInterval(() => { if (Date.now() - last > 12000 && Date.now() - tried > 2500) { setState(s => s || 'lost'); open(); } }, 500);
    return () => { clearInterval(watch); es.close(); };
  }, []);
  useEffect(() => {
    let tabbing = false; // kdo chodí po tlačítkách Tabem, ten mezerníkem mačká je
    const touch = () => { tabbing = false; }; addEventListener('pointerdown', touch, true);
    const key = (e) => {
      if (e.key === 'Tab') tabbing = true;
      if (e.key === ' ' && tabbing && e.target.tagName === 'BUTTON') return;
      if (/^(INPUT|SELECT|TEXTAREA)$/.test(e.target.tagName) || e.ctrlKey || e.altKey || e.metaKey || !ready.current) return;
      if (!/^( |[a-z0-9?ěščřžýáíé+]|F1|Escape)$/i.test(e.key)) return;
      e.preventDefault(); if (e.repeat) return;
      if (e.key === '?' || e.key === 'F1') setHelp(h => !h);
      else if (e.key === 'Escape' && document.querySelector('.napoveda dl')) setHelp(false);
      else send({ key: { key: e.key, code: e.code } });
    };
    addEventListener('keydown', key); return () => { removeEventListener('keydown', key); removeEventListener('pointerdown', touch, true); };
  }, []);

  // Soubor z tabletu se uloží rovnou na počítač.
  const upload = (kind) => async (e) => {
    const files = [...e.target.files]; e.target.value = '';
    for (const f of files) {
      setUploading(n => n + 1);
      try {
        const r = await fetch(API + 'soubor?' + new URLSearchParams({ kind, type: f.type, name: f.name.replace(/\.[^.]+$/, '') }), { method: 'PUT', headers: { 'X-Tablet': link.id }, body: f });
        if (!r.ok) throw new Error((await r.json().catch(() => ({}))).error || 'server ' + r.status);
      } catch (err) { setNotice(`Soubor „${f.name}“ se nepodařilo uložit: ${err.message}`); }
      setUploading(n => n - 1);
    }
  };

  const wait = state && html`<div class="spojeni" role="alert"><div><h1>${TEXTS[state][0]}</h1><p>${TEXTS[state][1]}</p></div></div>`;
  if (!view) return wait || html`<div></div>`;
  const v = unpack(view.raw, [], view.ver);
  Object.assign(v, {
    remote: true, stream: null, tab, help, onHelp: () => setHelp(!help),
    tabs: v.tabs.map(t => ({ ...t, on: t.k === tab, act: () => setTab(t.k) })),
    onMusicFiles: upload('music'), onVidFiles: upload('ad'), uploading: v.uploading + uploading,
    ...(notice ? { notice, onCloseNotice: () => setNotice(null) } : {}),
  });
  return html`<div><${Panel} v=${v} />${wait}</div>`;
}
addEventListener('contextmenu', (e) => { if (!/^(INPUT|TEXTAREA)$/.test(e.target.tagName)) e.preventDefault(); });
ReactDOM.createRoot(document.getElementById('app')).render(html`<${Pojistka}><${App} /></>`);
