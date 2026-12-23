import type { Cena } from "@/data/marcas";

/*
 * Cartões-postais em 1 bit. Cada cena é pintada pequena, em tons de cinza, num
 * canvas auxiliar; depois um dither de Bayer transforma os tons em pixels.
 * Vermelho = luminosidade, verde = "este pixel é fern". O mesmo desenho serve
 * para o dia (card fechado) e para a noite (card aberto): só o céu muda.
 */

const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];

type Ctx = CanvasRenderingContext2D;
type Quadro = {
  c: Ctx;
  w: number;
  h: number;
  /** centro da cena: o texto fica à esquerda, então o desenho pende à direita */
  cx: number;
  r: () => number;
  t: number;
  noite: boolean;
};

const cor = (lum: number, verde = false) =>
  `rgb(${Math.round(lum * 255)} ${verde ? 255 : 0} 0)`;

export function semente(s: string) {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++)
    h = Math.imul(h ^ s.charCodeAt(i), 16777619);
  return h >>> 0;
}

function sorteio(a: number) {
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function ret(q: Quadro, x: number, y: number, w: number, h: number, l: number, v = false) {
  q.c.fillStyle = cor(l, v);
  q.c.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h));
}
function poli(q: Quadro, pts: [number, number][], l: number, v = false) {
  q.c.fillStyle = cor(l, v);
  q.c.beginPath();
  pts.forEach(([x, y], i) => (i ? q.c.lineTo(x, y) : q.c.moveTo(x, y)));
  q.c.closePath();
  q.c.fill();
}
function disco(q: Quadro, x: number, y: number, r: number, l: number, v = false) {
  q.c.fillStyle = cor(l, v);
  q.c.beginPath();
  q.c.arc(x, y, r, 0, Math.PI * 2);
  q.c.fill();
}
function traco(q: Quadro, pts: [number, number][], l: number, v = false, e = 1) {
  q.c.strokeStyle = cor(l, v);
  q.c.lineWidth = e;
  q.c.beginPath();
  pts.forEach(([x, y], i) => (i ? q.c.lineTo(x, y) : q.c.moveTo(x, y)));
  q.c.stroke();
}
function pinheiro(q: Quadro, x: number, base: number, alt: number) {
  for (let i = 0; i < 3; i++) {
    const topo = base - alt + (i * alt) / 4;
    const meia = (alt * (0.16 + i * 0.08)) | 0 || 1;
    poli(q, [[x, topo], [x + meia, topo + alt * 0.42], [x - meia, topo + alt * 0.42]], 0.18, true);
  }
  ret(q, x, base - alt * 0.12, 1, alt * 0.12 + 1, 0);
}
/** pico com a face esquerda na luz e a direita na sombra */
function pico(q: Quadro, x: number, base: number, alt: number, meia: number) {
  const topo = base - alt;
  const m = meia * (0.12 + q.r() * 0.16);
  poli(q, [[x, topo], [x + meia, base], [x - meia, base]], 0.96);
  poli(q, [[x, topo], [x + meia, base], [x + m, base], [x - m * 0.5, base - alt * 0.35], [x + m * 0.6, base - alt * 0.62]], 0.42);
  traco(q, [[x - meia, base], [x, topo], [x + meia, base]], q.noite ? 0.9 : 0.05);
}
function ceu(q: Quadro, luaX = 0.93) {
  if (q.noite) {
    for (let i = 0; i < q.w / 5; i++) {
      const x = q.r() * q.w, y = q.r() * q.h * 0.6, f = q.r() * 6;
      if (Math.sin(q.t * 1.6 + f) > -0.6) ret(q, x, y, 1, 1, 1);
    }
    disco(q, q.w * luaX, q.h * 0.2, q.h * 0.085, 1);
    disco(q, q.w * luaX - q.h * 0.05, q.h * 0.17, q.h * 0.075, 0);
  }
}
function flocos(q: Quadro) {
  for (let i = 0; i < q.w / 4; i++) {
    const v = 4 + q.r() * 6;
    const x = (q.r() * q.w + Math.sin(q.t + i) * 2 + q.w) % q.w;
    const y = (q.r() * q.h + q.t * v) % q.h;
    ret(q, x, y, 1, 1, q.noite ? 1 : 0, !q.noite);
  }
}

const PINTURAS: Record<Cena, (q: Quadro) => void> = {
  neve(q) {
    const { w, h, cx, r } = q;
    ceu(q);
    pico(q, cx + w * (0.2 + r() * 0.08), h, h * (0.5 + r() * 0.15), h * 0.95);
    pico(q, cx - w * (0.16 + r() * 0.08), h, h * (0.42 + r() * 0.15), h * 0.8);
    pico(q, cx + r() * 10, h, h * (0.78 + r() * 0.12), h * 1.05);
    // teleférico: cabo e cadeirinhas subindo
    const a: [number, number] = [cx - h * 1.3, h * 0.82], b: [number, number] = [cx + h * 1.4, h * 0.2];
    const tinta = q.noite ? 1 : 0;
    traco(q, [a, b], tinta);
    for (let i = 0; i < 5; i++) {
      const k = (i / 5 + q.t * 0.02) % 1;
      const x = a[0] + (b[0] - a[0]) * k, y = a[1] + (b[1] - a[1]) * k;
      ret(q, x, y, 1, 3, tinta);
      ret(q, x - 2, y + 3, 5, 2, 0.1, true);
    }
    poli(q, [[0, h], [0, h * 0.94], [w * 0.5, h * 0.88], [w, h * 0.93], [w, h]], 1);
    for (let i = 0; i < 13; i++) pinheiro(q, w * 0.12 + r() * w * 0.88, h - r() * 3, h * (0.16 + r() * 0.2));
    flocos(q);
  },
  praia(q) {
    const { w, h, cx, r } = q;
    ceu(q, 0.55);
    const mar = h * 0.62, sx = cx - h * (0.3 + r() * 0.5);
    if (!q.noite) for (let i = 0; i < 6; i++) disco(q, sx, mar, h * (0.42 - i * 0.04), 0.86 - i * 0.12, true);
    ret(q, 0, mar, w, h, q.noite ? 0.08 : 0.72, true);
    for (let i = 0; i < 40; i++) {
      const y = mar + r() * h * 0.26;
      ret(q, (r() * w + Math.sin(q.t * 0.8 + i) * 3), y, 3 + r() * 9, 1, q.noite ? 0.9 : 0.05, true);
    }
    poli(q, [[w * 0.2, h], [cx, h * 0.86], [w, h * 0.8], [w, h]], 0.93);
    // coqueiro
    const px = cx + h * (0.5 + r() * 0.4), topo = h * 0.2, tinta = q.noite ? 0.8 : 0;
    const tronco: [number, number][] = [];
    for (let i = 0; i <= 8; i++) tronco.push([px - Math.sin((i / 8) * 1.5) * h * 0.16 + h * 0.16, h * 0.9 - (h * 0.9 - topo) * (i / 8)]);
    traco(q, tronco, tinta, false, 2);
    const [tx, ty] = tronco[8];
    for (let i = 0; i < 7; i++) {
      const an = Math.PI * (0.98 + i * 0.175) + Math.sin(q.t + i) * 0.03, L = h * 0.32;
      const mx = tx + Math.cos(an) * L * 0.6, my = ty + Math.sin(an) * L * 0.5;
      poli(q, [[tx, ty], [mx, my - 2], [tx + Math.cos(an) * L, my + L * 0.38], [mx, my + 2]], q.noite ? 0.7 : 0.12, true);
    }
  },
  parque(q) {
    const { w, h, cx, r } = q;
    ceu(q, 0.62);
    const tinta = q.noite ? 1 : 0;
    // roda-gigante
    const R = h * 0.36, gx = cx + h * (0.9 + r() * 0.3), gy = h * 0.5;
    traco(q, [[gx - R * 0.6, h], [gx, gy], [gx + R * 0.6, h]], tinta);
    q.c.strokeStyle = cor(tinta);
    q.c.beginPath();
    q.c.arc(gx, gy, R, 0, 7);
    q.c.stroke();
    for (let i = 0; i < 10; i++) {
      const a = (i / 10) * Math.PI * 2 + q.t * 0.15;
      const x = gx + Math.cos(a) * R, y = gy + Math.sin(a) * R;
      traco(q, [[gx, gy], [x, y]], q.noite ? 0.5 : 0.55);
      ret(q, x - 2, y - 1, 4, 4, 0.1, true);
    }
    // montanha-russa
    const f = r() * 3, x0 = w * 0.08, x1 = gx - R * 0.5;
    const alt = (x: number) => h * (0.55 - 0.2 * Math.sin((x / h) * 1.7 + f) - 0.12 * Math.sin((x / h) * 3.1 + f * 2));
    const trilho: [number, number][] = [];
    for (let x = x0; x <= x1; x += 2) trilho.push([x, alt(x)]);
    for (let x = x0; x < x1; x += 7) {
      traco(q, [[x, alt(x)], [x, h]], q.noite ? 0.55 : 0.4);
      traco(q, [[x, alt(x)], [x + 7, h * 0.9]], q.noite ? 0.3 : 0.7);
    }
    traco(q, trilho, tinta, false, 2);
    const carro = x0 + ((q.t * 14 + (x1 - x0) * 0.6) % (x1 - x0));
    for (let i = 0; i < 4; i++) ret(q, carro - i * 5, alt(carro - i * 5) - 4, 4, 3, 0.05, true);
    ret(q, 0, h - 3, w, 3, 0.15, true);
  },
  comida(q) {
    const { w, h, cx, r } = q;
    ceu(q, 0.95);
    const y = h * 0.86, L = h * 0.62, x = cx + r() * h * 0.3, linha = q.noite ? 1 : 0;
    // raios atrás do hambúrguer
    for (let i = 0; i < 24; i++) {
      const a = (i / 24) * Math.PI * 2 + q.t * 0.05, b = a + 0.12;
      poli(q, [[x, h * 0.5], [x + Math.cos(a) * w, h * 0.5 + Math.sin(a) * w], [x + Math.cos(b) * w, h * 0.5 + Math.sin(b) * w]], q.noite ? 0.22 : 0.8, true);
    }
    const camada = (yy: number, hh: number, m: number, l: number, v = false) => {
      ret(q, x - m - 1, yy - 1, m * 2 + 2, hh + 2, linha);
      ret(q, x - m, yy, m * 2, hh, l, v);
    };
    camada(y - h * 0.13, h * 0.11, L * 0.92, 0.78);
    camada(y - h * 0.25, h * 0.11, L * 0.98, 0.12);
    camada(y - h * 0.3, h * 0.045, L * 1.02, 0.95);
    for (let i = -6; i <= 6; i++) disco(q, x + (i * L) / 6, y - h * 0.32, h * 0.05, 0.2, true);
    q.c.fillStyle = cor(linha);
    q.c.beginPath();
    q.c.ellipse(x, y - h * 0.35, L + 1, h * 0.36 + 1, 0, Math.PI, 0);
    q.c.fill();
    q.c.fillStyle = cor(0.84);
    q.c.beginPath();
    q.c.ellipse(x, y - h * 0.35, L, h * 0.36, 0, Math.PI, 0);
    q.c.fill();
    for (let i = 0; i < 14; i++) ret(q, x - L * 0.7 + r() * L * 1.4, y - h * (0.44 + r() * 0.16), 2, 1, 0);
    // balcão xadrez
    for (let i = 0; i < w / 5; i++) for (let j = 0; j < 2; j++) ret(q, i * 5, h * 0.89 + j * 3, 5, 3, (i + j) % 2 ? 0 : 1);
  },
  pizza(q) {
    const { w, h, cx, r } = q;
    ceu(q, 0.95);
    const x = cx + r() * h * 0.2, y = h * 0.54, R = h * 0.42, linha = q.noite ? 1 : 0;
    const gira = r() * 6 + q.t * 0.12;
    disco(q, x, y, R + 1, linha);
    disco(q, x, y, R, 0.55);
    disco(q, x, y, R * 0.86, 0.92);
    for (let i = 0; i < 11; i++) {
      const a = gira + i * 2.4, d = R * (0.2 + 0.52 * ((i * 0.37) % 1));
      disco(q, x + Math.cos(a) * d, y + Math.sin(a) * d, h * 0.055, 0.15, i % 3 === 0);
    }
    for (let i = 0; i < 8; i++) {
      const a = gira + (i * Math.PI) / 4;
      traco(q, [[x, y], [x + Math.cos(a) * R, y + Math.sin(a) * R]], 0);
    }
    // a fatia que saiu, com queijo escorrendo
    const fx = x + h * 0.95, fy = h * 0.24;
    poli(q, [[fx - h * 0.27, fy - 1], [fx + h * 0.27, fy - 1], [fx, h * 0.92]], linha);
    poli(q, [[fx - h * 0.24, fy], [fx + h * 0.24, fy], [fx, h * 0.88]], 0.9);
    ret(q, fx - h * 0.28, fy - h * 0.06, h * 0.56, h * 0.1, linha);
    ret(q, fx - h * 0.27, fy - h * 0.05, h * 0.54, h * 0.08, 0.5);
    disco(q, fx - h * 0.07, fy + h * 0.16, h * 0.06, 0.15);
    disco(q, fx + h * 0.06, fy + h * 0.32, h * 0.05, 0.15, true);
    for (let i = 0; i < w / 5; i++) for (let j = 0; j < 2; j++) ret(q, i * 5, h - 6 + j * 3, 5, 3, (i + j) % 2 ? 0 : 1);
  },
  sorvete(q) {
    const { w, h, cx, r } = q;
    ceu(q, 0.95);
    const linha = q.noite ? 1 : 0, sabores: [number, boolean][] = [[0.2, true], [0.93, false], [0.45, false], [0.6, true]];
    for (let k = 0; k < 3; k++) {
      const x = cx + (k - 1) * h * 0.72 + r() * 3, R = h * 0.17, base = h * (k === 1 ? 0.5 : 0.56);
      poli(q, [[x - R * 1.05, base], [x + R * 1.05, base], [x, h * 0.99]], linha);
      poli(q, [[x - R * 0.85, base + 1], [x + R * 0.85, base + 1], [x, h * 0.94]], 0.75);
      for (let i = -2; i <= 2; i++) traco(q, [[x + i * R * 0.4, base], [x + i * R * 0.1 + R * 0.25, base + h * 0.2]], 0.1);
      const bolas = k === 1 ? 2 : 1, f = (r() * 4) | 0;
      for (let b = 0; b < bolas; b++) {
        const [l, v] = sabores[(f + b) % 4], y = base - R * 0.55 - b * R * 1.25;
        disco(q, x, y, R + 1, linha);
        disco(q, x, y, R, l, v);
        for (let i = 0; i < 6; i++) ret(q, x - R * 0.6 + r() * R * 1.1, y - R * 0.6 + r() * R, 2, 1, l > 0.5 ? 0 : 1);
      }
      disco(q, x, base - R * 0.55 - (bolas - 1) * R * 1.25 - R - 1, 2, 0.1, true);
    }
    for (let i = 0; i < w / 6; i++) {
      const y = (r() * h + q.t * 5) % h;
      ret(q, r() * w, y, 2, 1, q.noite ? 0.9 : 0.1, true);
    }
  },
  cafe(q) {
    const { w, h, cx, r } = q;
    ceu(q, 0.95);
    const x = cx - h * 0.3 + r() * 6, y = h * 0.9, L = h * 0.3, linha = q.noite ? 1 : 0;
    // xícara
    q.c.strokeStyle = cor(linha);
    q.c.lineWidth = 3;
    q.c.beginPath();
    q.c.arc(x + L, y - h * 0.24, h * 0.11, 0, 7);
    q.c.stroke();
    poli(q, [[x - L - 1, y - h * 0.43], [x + L + 1, y - h * 0.43], [x + L * 0.72, y], [x - L * 0.72, y]], linha);
    poli(q, [[x - L, y - h * 0.4], [x + L, y - h * 0.4], [x + L * 0.7, y - 1], [x - L * 0.7, y - 1]], 0.95);
    poli(q, [[x - L * 0.9, y - h * 0.28], [x + L * 0.9, y - h * 0.28], [x + L * 0.8, y - h * 0.12], [x - L * 0.8, y - h * 0.12]], 0.2, true);
    for (let k = -1; k <= 1; k++) {
      const v: [number, number][] = [];
      for (let i = 0; i <= 10; i++) v.push([x + k * L * 0.5 + Math.sin(i * 0.7 + q.t * 2 + k) * 2.2, y - h * 0.48 - i * h * 0.033]);
      traco(q, v, q.noite ? 0.8 : 0.25, false, 1.5);
    }
    // rosquinha
    const dx = x + h * 0.98, dy = h * 0.6, R = h * 0.27;
    disco(q, dx, dy, R + 1, linha);
    disco(q, dx, dy, R, 0.8);
    disco(q, dx, dy, R * 0.86, 0.22, true);
    for (let i = 0; i < 22; i++) {
      const a = r() * 7, d = R * (0.45 + r() * 0.35);
      ret(q, dx + Math.cos(a) * d, dy + Math.sin(a) * d, 2, 1, 1);
    }
    disco(q, dx, dy, R * 0.32 + 1, linha);
    disco(q, dx, dy, R * 0.32, q.noite ? 0 : 1);
    ret(q, 0, y, w, 1, linha);
    ret(q, 0, y + 1, w, h, q.noite ? 0.25 : 0.75);
  },
  loja(q) {
    const { w, h, cx, r } = q;
    ceu(q);
    const L = h * 1.05, x = cx - L + r() * h * 0.2, topo = h * 0.2, linha = q.noite ? 1 : 0;
    ret(q, x - 1, topo - 1, L * 2 + 2, h, linha);
    ret(q, x, topo, L * 2, h, q.noite ? 0.15 : 0.92);
    ret(q, x + L * 0.5, topo + 3, L, h * 0.12, 0.1, true);
    const n = 12, fw = (L * 2 + 6) / n;
    for (let i = 0; i < n; i++) {
      ret(q, x - 3 + i * fw, h * 0.4, fw, h * 0.13, i % 2 ? 0.97 : 0.1, true);
      disco(q, x - 3 + (i + 0.5) * fw, h * 0.53, fw / 2, i % 2 ? 0.97 : 0.1, true);
    }
    for (const [a, b] of [[0.1, 0.72], [1.22, 0.7]]) {
      ret(q, x + L * a - 1, h * 0.62 - 1, L * b + 2, h * 0.26 + 2, linha);
      ret(q, x + L * a, h * 0.62, L * b, h * 0.26, q.noite ? 0.85 : 0.75);
      for (let i = 0; i < 6; i++) {
        const hh = h * (0.08 + r() * 0.13);
        ret(q, x + L * a + 3 + (i * L * b) / 6, h * 0.88 - hh, L * b * 0.1, hh, r() * 0.4, r() > 0.5);
      }
    }
    ret(q, x + L * 0.88, h * 0.6, L * 0.26, h, 0.12);
    ret(q, 0, h - 3, w, 3, linha);
  },
  cidade(q) {
    const { w, h, r } = q;
    ceu(q, 0.9);
    for (const fundo of [true, false]) {
      let x = w * (fundo ? 0.05 : 0.16);
      while (x < w) {
        const L = h * (0.2 + r() * 0.24), A = h * (fundo ? 0.5 + r() * 0.38 : 0.28 + r() * 0.4);
        const verde = !fundo && r() > 0.55;
        ret(q, x, h - A, L, A, fundo ? (q.noite ? 0.16 : 0.78) : q.noite ? 0.06 : 0.12, verde);
        if (fundo && r() > 0.6) ret(q, x + L / 2, h - A - h * 0.1, 1, h * 0.1, q.noite ? 0.8 : 0);
        if (!fundo) {
          if (q.noite) traco(q, [[x, h], [x, h - A], [x + L, h - A], [x + L, h]], 0.8);
          for (let yy = h - A + 3; yy < h - 3; yy += 4)
            for (let xx = x + 2; xx < x + L - 2; xx += 4) {
              const f = r();
              if (f > 0.35 + 0.12 * Math.sin(q.t * 0.7 + f * 60)) ret(q, xx, yy, 2, 2, 1);
            }
        }
        x += L + (fundo ? 0 : h * r() * 0.2);
      }
    }
  },
  lago(q) {
    const { w, h, cx, r } = q;
    ceu(q);
    const agua = h * 0.68, linha = q.noite ? 1 : 0;
    const morro = (y: number, a: number, l: number) => {
      const f = r() * 9, p: [number, number][] = [[0, agua]];
      for (let x = 0; x <= w; x += 4) p.push([x, y - Math.sin(x / h + f) * a - Math.sin((x / h) * 2.3 + f) * a * 0.4]);
      p.push([w, agua]);
      poli(q, p, l, true);
    };
    morro(h * 0.4, h * 0.13, q.noite ? 0.16 : 0.84);
    morro(h * 0.53, h * 0.09, q.noite ? 0.3 : 0.6);
    for (let i = 0; i < 26; i++) pinheiro(q, w * 0.05 + r() * w, agua + 1, h * (0.18 + r() * 0.2));
    // chalé
    const x = cx + r() * h * 0.4, L = h * 0.34;
    poli(q, [[x, agua - h * 0.5], [x + L, agua], [x - L, agua]], linha);
    poli(q, [[x, agua - h * 0.42], [x + L * 0.76, agua], [x - L * 0.76, agua]], q.noite ? 0.12 : 0.95);
    ret(q, x - L * 0.3, agua - h * 0.16, L * 0.6, h * 0.16, q.noite ? 0.95 : 0.25, !q.noite);
    ret(q, x, agua - h * 0.16, 1, h * 0.16, 0);
    // água e reflexos
    ret(q, 0, agua, w, h, q.noite ? 0.04 : 0.9, true);
    for (let i = 0; i < 46; i++) {
      const y = agua + 1 + r() * (h - agua);
      ret(q, r() * w + Math.sin(q.t * 0.9 + i) * 3, y, 3 + r() * 11, 1, q.noite ? 0.85 : 0.1, r() > 0.4);
    }
  },
  canyon(q) {
    const { w, h, cx, r } = q;
    ceu(q, 0.5);
    if (!q.noite) disco(q, cx - h * 0.6, h * 0.34, h * 0.17, 0.35, true);
    for (let k = 0; k < 3; k++) {
      const base = h * (0.34 + k * 0.17);
      let x = -h * r();
      while (x < w) {
        const L = h * (0.6 + r() * 0.8), y = base + r() * h * 0.1;
        poli(q, [[x, h], [x + h * 0.1, y], [x + L, y], [x + L + h * 0.12, h]], q.noite ? 0.1 + k * 0.06 : 0.9 - k * 0.24);
        for (let s = 1; s < 6; s++) ret(q, x + h * 0.1, y + s * h * 0.085, L, 1, q.noite ? 0.75 : 0.05, s % 2 === 0);
        traco(q, [[x + h * 0.1, y], [x + L, y]], q.noite ? 1 : 0);
        x += L + h * (0.25 + r() * 0.5);
      }
    }
  },
  piscina(q) {
    const { w, h, cx, r } = q;
    ceu(q, 0.6);
    const borda = h * 0.6, linha = q.noite ? 1 : 0;
    ret(q, 0, borda, w, h, q.noite ? 0.1 : 0.8, true);
    ret(q, 0, borda - 3, w, 3, 0.95);
    ret(q, 0, borda - 4, w, 1, linha);
    ret(q, 0, borda, w, 1, linha);
    for (let k = 0; k < 7; k++) {
      const v: [number, number][] = [];
      for (let x = 0; x <= w; x += 3) v.push([x, borda + 5 + k * h * 0.06 + Math.sin(x * 0.25 + k * 1.3 + q.t * 1.5) * 1.4]);
      traco(q, v, q.noite ? 0.8 : 0.2, true);
    }
    // cadeira do salva-vidas e guarda-sol
    const x = cx + r() * 8, y = h * 0.3;
    traco(q, [[x - 7, borda - 3], [x - 3, y]], linha, false, 2);
    traco(q, [[x + 9, borda - 3], [x + 5, y]], linha, false, 2);
    for (let i = 1; i < 4; i++) ret(q, x - 5, y + i * h * 0.07, 12, 1, linha);
    ret(q, x - 5, y, 12, 2, 0.1, true);
    ret(q, x + 5, y - h * 0.12, 2, h * 0.12, linha);
    const ux = x + h * 0.8;
    ret(q, ux, h * 0.22, 1, borda - h * 0.22, linha);
    for (let i = 0; i < 6; i++) {
      const a = Math.PI + (i * Math.PI) / 6, b = a + Math.PI / 6, R = h * 0.34;
      poli(q, [[ux, h * 0.12], [ux + Math.cos(a) * R, h * 0.34], [ux + Math.cos(b) * R, h * 0.34]], i % 2 ? 0.95 : 0.12, true);
    }
  },
};

const aux = typeof document === "undefined" ? null : document.createElement("canvas");

export function pintar(
  alvo: HTMLCanvasElement,
  cena: Cena,
  seed: number,
  t: number,
  noite: boolean,
) {
  const w = alvo.width, h = alvo.height;
  const c = aux?.getContext("2d", { willReadFrequently: true });
  const ctx = alvo.getContext("2d");
  if (!aux || !c || !ctx || w < 4 || h < 4) return;
  aux.width = w;
  aux.height = h;
  c.fillStyle = cor(noite ? 0 : 1);
  c.fillRect(0, 0, w, h);
  PINTURAS[cena]({ c, w, h, cx: w * (noite ? 0.62 : 0.66), r: sorteio(seed), t, noite });

  const img = c.getImageData(0, 0, w, h), d = img.data;
  for (let y = 0; y < h; y++)
    for (let x = 0; x < w; x++) {
      const i = (y * w + x) * 4;
      let lum = d[i] / 255;
      const verde = d[i + 1] > 127;
      // o desenho se desmancha no papel, para o texto respirar
      if (noite) lum *= Math.min(1, (h - y) / (h * 0.22));
      else lum = 1 - (1 - lum) * Math.min(1, Math.max(0, (x / w - 0.04) / 0.42));
      const aceso = lum > (BAYER[(y & 3) * 4 + (x & 3)] + 0.5) / 16;
      if (noite) {
        d[i] = verde ? 185 : 255;
        d[i + 1] = verde ? 207 : 255;
        d[i + 2] = verde ? 178 : 255;
        d[i + 3] = aceso ? 255 : 0;
      } else {
        d[i] = verde ? 79 : 0;
        d[i + 1] = verde ? 121 : 0;
        d[i + 2] = verde ? 66 : 0;
        d[i + 3] = aceso ? 0 : 255;
      }
    }
  ctx.putImageData(img, 0, 0);
}
