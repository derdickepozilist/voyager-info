// Sternenhimmel für den Dark Mode. Die Verteilung ist erfunden und zeigt keine
// echten Sternbilder. Der Himmel bewegt sich beim Zoomen und Verschieben nicht mit,
// weil die Sterne praktisch unendlich weit entfernt sind.
const W = 1600;
const H = 1000;
const COLORS = ['#ffffff', '#ffffff', '#dfe8ff', '#c9d8ff', '#fff1d8', '#ffdcb8'];

function random(seed: number): () => number {
  return () => {
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function starfield(): string {
  const rnd = random(1977);
  const f = (v: number) => v.toFixed(2);
  let stars = '';
  const star = (x: number, y: number, r: number, opacity: number) => {
    const color = COLORS[Math.floor(rnd() * COLORS.length)]!;
    stars += `<circle cx="${f(x)}" cy="${f(y)}" r="${f(r)}" fill="${color}" opacity="${f(opacity)}"/>`;
  };
  // Viele schwache, wenige helle Sterne.
  for (let i = 0; i < 650; i++) {
    const m = rnd() ** 7;
    star(rnd() * W, rnd() * H, 0.4 + m * 1.1, 0.25 + rnd() * 0.3 + m * 0.45);
  }
  // Dichteres Band schräg durchs Bild, angelehnt an die Milchstraße.
  for (let i = 0; i < 900; i++) {
    const x = rnd() * W;
    const spread = (rnd() + rnd() + rnd() - 1.5) * 300;
    star(x, H * 0.95 - x * 0.5 + spread, 0.3 + rnd() * 0.35, 0.15 + rnd() * 0.35);
  }
  return (
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" preserveAspectRatio="xMidYMid slice">` +
    `<defs><linearGradient id="band" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#8fa3c8" stop-opacity="0"/>` +
    `<stop offset="0.5" stop-color="#8fa3c8" stop-opacity="0.1"/><stop offset="1" stop-color="#8fa3c8" stop-opacity="0"/></linearGradient></defs>` +
    `<rect x="-400" y="-260" width="2600" height="520" fill="url(#band)" transform="translate(0 ${H * 0.95}) rotate(-26.57)"/>${stars}</svg>`
  );
}
