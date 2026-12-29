// Picture code for public forms. The letters are drawn as shapes (not text), wobbled a
// little, so simple spam programs cannot read them from the page.
const GLYPHS = {
  A: '01110100011000111111100011000110001', B: '11110100011000111110100011000111110', C: '01111100001000010000100001000001111', D: '11110100011000110001100011000111110',
  E: '11111100001000011110100001000011111', F: '11111100001000011110100001000010000', H: '10001100011000111111100011000110001', K: '10001100101010011000101001001010001',
  L: '10000100001000010000100001000011111', M: '10001110111010110001100011000110001', N: '10001110011010110011100011000110001', P: '11110100011000111110100001000010000',
  R: '11110100011000111110101001001010001', T: '11111001000010000100001000010000100', U: '10001100011000110001100011000101110', W: '10001100011000110001101011101110001',
  X: '10001010100010000100001000101010001', Y: '10001010100010000100001000010000100', 2: '01110100010000100110010001000011111', 3: '11110000010000101110000010000111110',
  4: '00010001100101010010111110001000010', 5: '11111100001111000001000011000101110', 6: '01110100001000011110100011000101110', 7: '11111000010001000100010000100001000',
  8: '01110100011000101110100011000101110', 9: '01110100011000101111000010000101110',
};
const LETTERS = Object.keys(GLYPHS);

export function newCode(random, length = 5) {
  return Array.from({ length }, () => LETTERS[Math.floor(random() * LETTERS.length)]).join('');
}

export function drawCode(code, random) {
  const s = 3.4;
  let path = '';
  [...code].forEach((ch, i) => {
    const angle = (random() - 0.5) * 0.45;
    const [cx, cy] = [18 + i * 25, 22 + (random() - 0.5) * 6];
    [...GLYPHS[ch]].forEach((bit, k) => {
      if (bit !== '1') return;
      const x = ((k % 5) - 2) * s;
      const y = (Math.floor(k / 5) - 3) * s;
      const px = cx + x * Math.cos(angle) - y * Math.sin(angle);
      const py = cy + x * Math.sin(angle) + y * Math.cos(angle);
      path += `M${(px - s / 2).toFixed(1)} ${(py - s / 2).toFixed(1)}h${s}v${s}h-${s}z`;
    });
  });
  const line = () => `M0 ${(random() * 44).toFixed(1)}Q70 ${(random() * 44).toFixed(1)} 140 ${(random() * 44).toFixed(1)}`;
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 140 44" width="140" height="44"><rect width="140" height="44" fill="#fff"/><path d="${path}" fill="#2f4a12"/><path d="${line()}${line()}" stroke="#8ebb5a" stroke-width="1.4" fill="none"/></svg>`;
}

// The answer is never sent to the browser. It is sealed in a signed token that is valid
// for 10 minutes and can be used once.
export function createCaptcha({ digest, secret, random = Math.random, now = Date.now }) {
  const used = new Map();
  const seal = (code, expires, salt) => digest(`${secret}|captcha|${code}|${expires}|${salt}`);
  return {
    async create() {
      const code = newCode(random);
      const expires = now() + 10 * 60 * 1000;
      const salt = Math.floor(random() * 1e12).toString(36);
      return { id: `${expires}.${salt}.${await seal(code, expires, salt)}`, svg: drawCode(code, random) };
    },
    async verify(id, answer) {
      for (const [k, exp] of used) if (exp < now()) used.delete(k);
      const [expires, salt, seal0] = String(id || '').split('.');
      const typed = String(answer || '').toUpperCase().replace(/[^A-Z0-9]/g, '');
      if (!seal0 || !(Number(expires) > now()) || Number(expires) > now() + 11 * 60 * 1000 || used.has(id)) return false;
      used.set(id, Number(expires)); // one try per picture
      return (await seal(typed, expires, salt)) === seal0;
    },
  };
}
