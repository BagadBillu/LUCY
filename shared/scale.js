// Clean steps for a chart axis: 1, 2, 2.5 or 5 times a power of ten.
const stepFor = (span, count) => {
  const raw = span / count;
  const p = 10 ** Math.floor(Math.log10(raw));
  return [1, 2, 2.5, 5, 10].find((m) => m * p >= raw - 1e-9) * p;
};
export function ticks(max, count = 4) {
  if (!(max > 0)) return [0, 1];
  const step = stepFor(max, count);
  const out = [0];
  while (out[out.length - 1] < max - step * 1e-9) out.push(out.length * step);
  return out;
}
export function ticksBetween(min, max, count = 4) {
  if (max - min < 1e-9) return [min * 0.99, max * 1.01];
  const step = stepFor(max - min, count);
  const first = Math.floor(min / step + 1e-9);
  const out = [first * step];
  while (out[out.length - 1] < max - step * 1e-9) out.push((first + out.length) * step);
  return out;
}
