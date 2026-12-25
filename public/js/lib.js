import htm from '../vendor/htm.module.js';

export const { React, ReactDOM } = window;
export const { Fragment } = React;
let make = React.createElement;
// Tablet si tudy upravuje pole pro psaní, viz administrace.js.
export const onElement = (f) => { make = f; };
export const html = htm.bind((...a) => make(...a));

// Na barvě pozadí tmavé písmo, nebo bílé, podle toho, co je čitelnější.
export function ink(hex, dark = '#0A1524') {
  const [r, g, b] = [1, 3, 5].map(i => parseInt(hex.slice(i, i + 2), 16) / 255).map(x => x <= 0.04045 ? x / 12.92 : ((x + 0.055) / 1.055) ** 2.4);
  return r * 0.2126 + g * 0.7152 + b * 0.0722 > 0.3 ? dark : '#FFFFFF';
}

// Chyba při kreslení nesmí nechat prázdnou obrazovku. S text=null část prostě zmizí a zkusí se vykreslit znovu.
export class Pojistka extends React.Component {
  constructor(props) { super(props); this.state = { bad: false }; }
  static getDerivedStateFromError() { return { bad: true }; }
  componentDidCatch(e) { console.error(e); if (this.props.text === null) setTimeout(() => this.setState({ bad: false }), 3000); }
  render() {
    if (!this.state.bad) return this.props.children;
    if (this.props.text === null) return null;
    return html`<div class="spojeni" role="alert"><div><h1>Obrazovka se nevykreslila</h1><p>${this.props.text || 'Zápas i sázky jsou uložené. Načti stránku znovu, naváže se tam, kde to skončilo.'}</p><button class="b gold" onClick=${() => location.reload()}>Načíst znovu</button></div></div>`;
  }
}

// Okno přes obrazovku: po otevření do něj skočí klávesnice, po zavření se vrátí, kde byla.
export function useFokus() {
  const ref = React.useRef(null);
  React.useEffect(() => {
    const el = ref.current, before = document.activeElement;
    if (!el.contains(before)) el.focus({ preventScroll: true });
    return () => { if (before && before.isConnected) before.focus({ preventScroll: true }); };
  }, []);
  return ref;
}

// Zápis stylů jako text ("color:red;gap:4px") převede na objekt pro React.
const cache = new Map();
export function css(text) {
  let o = cache.get(text);
  if (!o) {
    o = {};
    text.split(';').forEach(d => {
      const i = d.indexOf(':'); if (i < 0) return;
      const k = d.slice(0, i).trim().replace(/-(\w)/g, (_, c) => c.toUpperCase());
      o[k] = d.slice(i + 1).trim();
    });
    if (cache.size > 2000) cache.clear();
    cache.set(text, o);
  }
  return o;
}
