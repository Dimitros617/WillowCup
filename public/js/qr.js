// QR kód pro krátkou adresu: verze 3, oprava chyb M, nejvýš 42 znaků.
const N = 29, DATA = 44, ECC = 26;

function ecc(data) {
  const exp = [], log = [];
  for (let i = 0, x = 1; i < 255; i++) { exp[i] = x; log[x] = i; x <<= 1; if (x > 255) x ^= 0x11d; }
  const mul = (a, b) => a && b ? exp[(log[a] + log[b]) % 255] : 0;
  let gen = [1];
  for (let i = 0; i < ECC; i++) {
    const next = new Array(gen.length + 1).fill(0);
    gen.forEach((g, j) => { next[j] ^= g; next[j + 1] ^= mul(g, exp[i]); });
    gen = next;
  }
  const rem = [...data, ...new Array(ECC).fill(0)];
  for (let i = 0; i < data.length; i++) { const c = rem[i]; if (c) gen.forEach((g, j) => { rem[i + j] ^= mul(g, c); }); }
  return rem.slice(data.length);
}

export function qr(text) {
  const bytes = [...new TextEncoder().encode(text)];
  if (bytes.length > DATA - 2) throw new Error('adresa je pro QR kód moc dlouhá');
  let bits = '0100' + [bytes.length, ...bytes].map(b => b.toString(2).padStart(8, '0')).join('') + '0000';
  const data = bits.match(/.{8}/g).map(b => parseInt(b, 2));
  for (let i = 0; data.length < DATA; i++) data.push(i % 2 ? 0x11 : 0xec);
  bits = [...data, ...ecc(data)].map(b => b.toString(2).padStart(8, '0')).join('') + '0000000';

  const m = Array.from({ length: N }, () => new Array(N).fill(null));
  const put = (r, c, on) => { if (r >= 0 && c >= 0 && r < N && c < N) m[r][c] = on ? 1 : 0; };
  // Tři rohové čtverce, zaměřovací bod a časovací čáry.
  for (const [r0, c0] of [[0, 0], [0, N - 7], [N - 7, 0]]) for (let r = -1; r < 8; r++) for (let c = -1; c < 8; c++) {
    const d = Math.max(Math.abs(r - 3), Math.abs(c - 3)); put(r0 + r, c0 + c, d === 3 || d < 2);
  }
  for (let r = -2; r < 3; r++) for (let c = -2; c < 3; c++) put(22 + r, 22 + c, Math.max(Math.abs(r), Math.abs(c)) !== 1);
  for (let i = 8; i < N - 8; i++) { put(6, i, i % 2 === 0); put(i, 6, i % 2 === 0); }
  // Údaj o formátu (oprava M, maska 0) dvakrát a jeden vždy černý bod.
  [...'101010000010010'].forEach((b, i) => {
    const on = b === '1';
    if (i < 6) put(8, i, on); else if (i === 6) put(8, 7, on); else if (i === 7) put(8, 8, on); else if (i === 8) put(7, 8, on); else put(14 - i, 8, on);
    if (i < 7) put(N - 1 - i, 8, on); else put(8, N - 15 + i, on);
  });
  put(N - 8, 8, true);
  // Data hadem odprava doleva.
  let k = 0, up = true;
  for (let c = N - 1; c > 0; c -= 2) {
    if (c === 6) c--;
    for (let i = 0; i < N; i++) { const r = up ? N - 1 - i : i; for (const x of [c, c - 1]) if (m[r][x] === null) m[r][x] = Number(bits[k++]) ^ ((r + x) % 2 === 0 ? 1 : 0); }
    up = !up;
  }
  return m;
}
export const qrPath = (text) => qr(text).map((row, r) => row.map((on, c) => on ? `M${c} ${r}h1v1h-1z` : '').join('')).join('');
export const QR_SIZE = N;
