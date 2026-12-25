import htm from '../vendor/htm.module.js';

export const { React, ReactDOM } = window;
export const { Fragment } = React;
export const html = htm.bind(React.createElement);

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
