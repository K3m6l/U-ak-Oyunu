// Gürültü fonksiyonları (noise/fbm), tohumlu rastgele sayı (rnd), segDist, clamp.
let seed = 7;
const rnd = () => (seed = seed * 16807 % 2147483647) / 2147483647;
/* --- ARAZİ --- */
const hash = (x, y) => {
  const n = Math.sin(x * 127.1 + y * 311.7) * 43758.5453;
  return n - Math.floor(n);
};
function noise(x, y) {
  const i = Math.floor(x),
    j = Math.floor(y),
    f = x - i,
    g = y - j,
    u = f * f * (3 - 2 * f),
    v = g * g * (3 - 2 * g),
    a = hash(i, j),
    b = hash(i + 1, j),
    c = hash(i, j + 1),
    d = hash(i + 1, j + 1);
  return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v;
}
function fbm(x, y) {
  return noise(x, y) * 0.6 + noise(x * 2.1, y * 2.1) * 0.28 + noise(x * 4.3, y * 4.3) * 0.12;
}
function segDist(x, z, a, b) {
  const dx = b[0] - a[0],
    dz = b[1] - a[1],
    t = Math.max(0, Math.min(1, ((x - a[0]) * dx + (z - a[1]) * dz) / (dx * dx + dz * dz)));
  return Math.hypot(x - a[0] - dx * t, z - a[1] - dz * t);
}
const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));
// Hata ayıklama: dünya üretiminin değişmediğini doğrulamak için rastgele tohumun son değeri
const getSeed = () => seed;
export { getSeed, clamp, fbm, hash, noise, rnd, segDist };
