// Stažení loga týmu z internetu. Typ se pozná z obsahu, ne podle toho, co tvrdí
// cizí server.
import http from 'node:http';
import https from 'node:https';
import dns from 'node:dns';
import { BlockList, isIP } from 'node:net';

const MAX = 8e6, TIMEOUT = 15000;

// Vložený odkaz nesmí sahat na tento počítač ani na zařízení v domácí síti.
const local = new BlockList();
for (const [a, n] of [['0.0.0.0', 8], ['10.0.0.0', 8], ['100.64.0.0', 10], ['127.0.0.0', 8], ['169.254.0.0', 16], ['172.16.0.0', 12], ['192.0.0.0', 24], ['192.168.0.0', 16], ['198.18.0.0', 15], ['224.0.0.0', 3]]) local.addSubnet(a, n, 'ipv4');
for (const [a, n] of [['::', 127], ['64:ff9b::', 96], ['fc00::', 7], ['fe80::', 10], ['ff00::', 8]]) local.addSubnet(a, n, 'ipv6');
export const isPublic = (ip) => !local.check(ip, isIP(ip) === 6 ? 'ipv6' : 'ipv4');
const BLOCKED = 'adresa vede do místní sítě, odtud se loga nestahují';

// Kontroluje se adresa, na kterou se spojení opravdu otevře.
function lookup(host, opts, cb) {
  dns.lookup(host, { ...opts, all: true }, (err, list) => {
    if (err) return cb(err);
    if (!list.every(a => isPublic(a.address))) return cb(new Error(BLOCKED));
    return opts.all ? cb(null, list) : cb(null, list[0].address, list[0].family);
  });
}
function get(url, signal, anywhere) {
  const ip = url.hostname.replace(/^\[|\]$/g, '');
  if (!anywhere && isIP(ip) && !isPublic(ip)) throw new Error(BLOCKED);
  return new Promise((resolve, reject) => {
    (url.protocol === 'https:' ? https : http).get(url, {
      signal, headers: { 'User-Agent': 'Mozilla/5.0 (compatible; image-fetch)', Accept: 'image/*' }, ...(anywhere ? {} : { lookup }),
    }, resolve).on('error', reject);
  });
}

export function imageType(b) {
  const at = (i, s) => b.subarray(i, i + s.length).toString('latin1') === s;
  if (at(0, '\x89PNG')) return 'image/png';
  if (at(0, '\xff\xd8\xff')) return 'image/jpeg';
  if (at(0, 'GIF8')) return 'image/gif';
  if (at(0, 'RIFF') && at(8, 'WEBP')) return 'image/webp';
  if (at(4, 'ftypavif')) return 'image/avif';
  const head = b.subarray(0, 4000).toString('utf8');
  if (/<svg[\s>]/i.test(head) && !/<html[\s>]/i.test(head)) return 'image/svg+xml';
  return null;
}

// anywhere povolí i místní adresy, jen pro testy.
export async function fetchLogo(address, { anywhere = false } = {}) {
  let url;
  try { url = new URL(String(address).trim()); } catch (e) { throw new Error('tohle není platná adresa, musí začínat https://'); }
  if (url.protocol === 'data:') return image(Buffer.from(await (await fetch(url)).arrayBuffer()));
  const signal = AbortSignal.timeout(TIMEOUT);
  try {
    for (let hop = 0; hop < 6; hop++) {
      if (!/^https?:$/.test(url.protocol)) throw new Error('adresa musí začínat https://');
      const r = await get(url, signal, anywhere);
      if (r.statusCode >= 300 && r.statusCode < 400 && r.headers.location) { r.destroy(); url = new URL(r.headers.location, url); continue; }
      if (r.statusCode !== 200) { r.destroy(); throw new Error('stránka obrázek nevydala (' + r.statusCode + '), zkus jiný'); }
      const parts = []; let size = 0;
      for await (const c of r) {
        size += c.length;
        if (size > MAX) throw new Error('obrázek je moc velký, limit je 8 MB');
        parts.push(c);
      }
      return image(Buffer.concat(parts));
    }
    throw new Error('stránka pořád přesměrovává, zkus jiný obrázek');
  } catch (e) {
    if (signal.aborted) throw new Error('stránka neodpověděla do 15 sekund');
    if (e.code) throw new Error('stránka není dostupná, zkontroluj adresu a internet');
    throw e;
  }
}

function image(body) {
  if (body.length > MAX) throw new Error('obrázek je moc velký, limit je 8 MB');
  const type = imageType(body);
  if (!type) throw new Error('adresa nevede na obrázek. Klikni na obrázek pravým tlačítkem a zvol „Kopírovat adresu obrázku“');
  return { body, type };
}
