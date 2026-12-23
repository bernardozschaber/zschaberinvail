"use client";

import { useEffect, useRef, useState } from "react";
import { motion, AnimatePresence } from "motion/react";
import { geoEquirectangular, geoInterpolate, geoPath } from "d3-geo";
import { feature } from "topojson-client";
import type { Topology, GeometryCollection } from "topojson-specification";
import type { FeatureCollection } from "geojson";
import countries110 from "world-atlas/countries-110m.json";
import { CASA, CIDADES, ORIGEM, type Cidade } from "@/data/cidades";

/* ---------- paleta (espelha as variáveis CSS) ---------- */
const INK = "#000000";
const FERN = "#4F7942";
const FERN_LIGHT = "#B9CFB2";
const GRID = "#C9C9C9";
const LIMB = "#8C8C8C";

/* ---------- glifos ---------- */
const RAMP_WORLD = [":", "-", "=", "+", "*"];
const RAMP_US = ["*", "#", "#", "%", "@"];
const NOISE = "!<>-_\\/[]{}=+*^?#%&$@".split("");

/* ---------- máscara de terra (equiretangular) ---------- */
const MW = 1440;
const MH = 720;
type Mask = Uint8Array; // 0 = água, 1 = terra, 2 = EUA

function buildMask(): Mask {
  const c = document.createElement("canvas");
  c.width = MW;
  c.height = MH;
  const g = c.getContext("2d", { willReadFrequently: true })!;
  const projection = geoEquirectangular()
    .scale(MW / (2 * Math.PI))
    .translate([MW / 2, MH / 2]);
  const path = geoPath(projection, g);
  const topo = countries110 as unknown as Topology<{
    countries: GeometryCollection;
  }>;
  const fc = feature(
    topo,
    topo.objects.countries,
  ) as unknown as FeatureCollection;
  for (const f of fc.features) {
    g.beginPath();
    path(f);
    g.fillStyle = String(f.id) === "840" ? "rgb(0,255,0)" : "rgb(255,0,0)";
    g.fill();
  }
  const px = g.getImageData(0, 0, MW, MH).data;
  const mask = new Uint8Array(MW * MH);
  for (let i = 0; i < MW * MH; i++) {
    const r = px[i * 4];
    const gr = px[i * 4 + 1];
    mask[i] = gr > 127 ? 2 : r > 127 ? 1 : 0;
  }
  return mask;
}

function sample(mask: Mask, lat: number, lon: number) {
  let x = Math.floor(((lon + 180) / 360) * MW) % MW;
  if (x < 0) x += MW;
  const y = Math.min(MH - 1, Math.max(0, Math.floor(((90 - lat) / 180) * MH)));
  return mask[y * MW + x];
}

function isEdge(mask: Mask, lat: number, lon: number, cls: number) {
  const d = 0.9; // graus
  return (
    sample(mask, lat + d, lon) !== cls ||
    sample(mask, lat - d, lon) !== cls ||
    sample(mask, lat, lon + d) !== cls ||
    sample(mask, lat, lon - d) !== cls
  );
}

/* ---------- física: spring no estilo motion.dev ---------- */
type Spring = { x: number; v: number; target: number; k: number; c: number };
function stepSpring(s: Spring, dt: number) {
  const a = -s.k * (s.x - s.target) - s.c * s.v;
  s.v += a * dt;
  s.x += s.v * dt;
}

const RAD = Math.PI / 180;
const easeInOut = (t: number) =>
  t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;

type Props = { cidades?: Cidade[] };

export default function AsciiGlobe({ cidades = CIDADES }: Props) {
  const wrapRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const readoutRef = useRef<HTMLSpanElement>(null);
  const labelRefs = useRef<Record<string, HTMLDivElement | null>>({});
  const origemRef = useRef<HTMLDivElement>(null);
  const [labelsOn, setLabelsOn] = useState(false);

  useEffect(() => {
    const wrap = wrapRef.current!;
    const canvas = canvasRef.current!;
    const ctx = canvas.getContext("2d")!;
    const reduce = window.matchMedia(
      "(prefers-reduced-motion: reduce)",
    ).matches;

    const mask = buildMask();

    /* rotação: base (intro/arraste/casa) + inclinação pelo ponteiro */
    const lam: Spring = { x: ORIGEM.lon, v: 0, target: ORIGEM.lon, k: 9, c: 6 };
    const phi: Spring = { x: ORIGEM.lat, v: 0, target: ORIGEM.lat, k: 9, c: 6 };
    const tiltX: Spring = { x: 0, v: 0, target: 0, k: 200, c: 18 };
    const tiltY: Spring = { x: 0, v: 0, target: 0, k: 200, c: 18 };

    let size = 0;
    let dpr = 1;
    let fs = 11;
    let cw = 7;
    let ch = 13;
    let cols = 0;
    let rows = 0;
    let rand = new Float32Array(0);
    let fontStr = "";

    const fontFamily = getComputedStyle(canvas).fontFamily;

    function layout() {
      const w = wrap.clientWidth;
      size = Math.round(Math.min(w, 760));
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = size * dpr;
      canvas.height = size * dpr;
      canvas.style.width = `${size}px`;
      canvas.style.height = `${size}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      fs = size < 420 ? 8 : size < 600 ? 9.5 : 11;
      fontStr = `500 ${fs}px ${fontFamily}`;
      ctx.font = fontStr;
      cw = ctx.measureText("M").width;
      ch = fs * 1.18;
      cols = Math.floor(size / cw);
      rows = Math.floor(size / ch);
      rand = new Float32Array(cols * rows);
      for (let i = 0; i < rand.length; i++) rand[i] = Math.random();
    }

    /* rota BH → cidades */
    const routes = cidades.map((c) => {
      const interp = geoInterpolate([ORIGEM.lon, ORIGEM.lat], [c.lon, c.lat]);
      return Array.from({ length: 90 }, (_, i) => interp(i / 89));
    });

    /* linha do tempo da abertura (ms) */
    const T_DECODE = 1300;
    const T_TURN = 700;
    const T_ARC = 2300;
    const ARC_DUR = 1500;
    const start = performance.now();

    /* arraste */
    let dragging = false;
    let lastX = 0;
    let lastY = 0;
    let lastT = 0;
    let idleSince = performance.now();
    let turned = reduce;

    if (reduce) {
      lam.x = lam.target = CASA.lon;
      phi.x = phi.target = CASA.lat;
    }

    const onDown = (e: PointerEvent) => {
      dragging = true;
      canvas.setPointerCapture(e.pointerId);
      lastX = e.clientX;
      lastY = e.clientY;
      lastT = performance.now();
      lam.v = phi.v = 0;
      turned = true;
    };
    const onMove = (e: PointerEvent) => {
      const r = canvas.getBoundingClientRect();
      if (dragging) {
        const now = performance.now();
        const dt = Math.max(1, now - lastT) / 1000;
        const degPerPx = 140 / size;
        const dLam = -(e.clientX - lastX) * degPerPx;
        const dPhi = (e.clientY - lastY) * degPerPx;
        lam.x += dLam;
        phi.x = Math.max(-70, Math.min(75, phi.x + dPhi));
        lam.v = dLam / dt;
        phi.v = dPhi / dt;
        lam.target = lam.x;
        phi.target = phi.x;
        lastX = e.clientX;
        lastY = e.clientY;
        lastT = now;
        idleSince = now;
      } else if (!reduce && e.pointerType === "mouse") {
        const nx = (e.clientX - r.left) / r.width - 0.5;
        const ny = (e.clientY - r.top) / r.height - 0.5;
        tiltX.target = nx * -10;
        tiltY.target = ny * 8;
      }
    };
    const onUp = (e: PointerEvent) => {
      if (!dragging) return;
      dragging = false;
      canvas.releasePointerCapture(e.pointerId);
      /* inércia: projeta a velocidade e deixa o spring assentar */
      lam.target = lam.x + lam.v * 0.25;
      phi.target = Math.max(-70, Math.min(75, phi.x + phi.v * 0.25));
      idleSince = performance.now();
    };
    const onLeave = () => {
      tiltX.target = 0;
      tiltY.target = 0;
    };

    canvas.addEventListener("pointerdown", onDown);
    canvas.addEventListener("pointermove", onMove);
    canvas.addEventListener("pointerup", onUp);
    canvas.addEventListener("pointercancel", onUp);
    canvas.addEventListener("pointerleave", onLeave);

    /* teclado: setas giram o globo */
    const onKey = (e: KeyboardEvent) => {
      const step = 8;
      if (e.key === "ArrowLeft") lam.target -= step;
      else if (e.key === "ArrowRight") lam.target += step;
      else if (e.key === "ArrowUp")
        phi.target = Math.min(75, phi.target + step);
      else if (e.key === "ArrowDown")
        phi.target = Math.max(-70, phi.target - step);
      else if (e.key === "Home") {
        lam.target = CASA.lon;
        phi.target = CASA.lat;
      } else return;
      e.preventDefault();
      turned = true;
      idleSince = performance.now();
    };
    canvas.addEventListener("keydown", onKey);

    let visible = true;
    const io = new IntersectionObserver(
      ([en]) => (visible = en.isIntersecting),
    );
    io.observe(canvas);

    const ro = new ResizeObserver(() => layout());

    let raf = 0;
    let prev = performance.now();
    let frame = 0;
    let labelsShown = false;

    function project(lat: number, lon: number, l0: number, p0: number) {
      const la = lat * RAD;
      const dl = (lon - l0) * RAD;
      const pr = p0 * RAD;
      const X = Math.cos(la) * Math.sin(dl);
      const Y =
        Math.cos(pr) * Math.sin(la) -
        Math.sin(pr) * Math.cos(la) * Math.cos(dl);
      const Z =
        Math.sin(pr) * Math.sin(la) +
        Math.cos(pr) * Math.cos(la) * Math.cos(dl);
      return { X, Y, Z };
    }

    function draw(now: number) {
      raf = requestAnimationFrame(draw);
      const dt = Math.min(0.05, (now - prev) / 1000);
      prev = now;
      if (!visible || size === 0) return;
      frame++;
      const t = now - start;

      /* coreografia: depois da decodificação, vira do Brasil para os EUA */
      if (!turned && t > T_DECODE + T_TURN) {
        lam.target = CASA.lon;
        phi.target = CASA.lat;
        turned = true;
        idleSince = now;
      }
      /* parado por um tempo: volta suavemente para casa, com leve balanço */
      if (!dragging && turned && now - idleSince > 4000) {
        const sway = reduce ? 0 : Math.sin(now / 5200) * 7;
        lam.target = CASA.lon + sway;
        phi.target = CASA.lat;
      }
      if (!dragging) {
        stepSpring(lam, dt);
        stepSpring(phi, dt);
      }
      stepSpring(tiltX, dt);
      stepSpring(tiltY, dt);

      const l0 = lam.x + tiltX.x;
      const p0 = Math.max(-80, Math.min(80, phi.x + tiltY.x));
      const pr = p0 * RAD;
      const cosP = Math.cos(pr);
      const sinP = Math.sin(pr);

      const decode = reduce ? 1 : Math.min(1, t / T_DECODE);
      const R = size * 0.46;
      const cx = size / 2;
      const cy = size / 2;

      /* sobreposições (rota) por célula */
      const overlay = new Map<number, string>();
      const arcP = reduce
        ? 1
        : easeInOut(Math.min(1, Math.max(0, (t - T_ARC) / ARC_DUR)));
      if (arcP > 0) {
        for (const pts of routes) {
          const n = Math.floor(arcP * (pts.length - 1));
          for (let i = 0; i <= n; i++) {
            const [lon, lat] = pts[i];
            const { X, Y, Z } = project(lat, lon, l0, p0);
            if (Z <= 0) continue;
            const col = Math.floor((cx + X * R) / cw);
            const row = Math.floor((cy - Y * R) / ch);
            overlay.set(row * cols + col, i === n && arcP < 1 ? "●" : "•");
          }
        }
      }

      ctx.clearRect(0, 0, size, size);
      ctx.font = fontStr;
      ctx.textBaseline = "top";

      const lx = -0.42;
      const ly = 0.52;
      const lz = 0.74;

      for (let row = 0; row < rows; row++) {
        const y = (row + 0.5) * ch;
        const ny = (cy - y) / R;
        for (let col = 0; col < cols; col++) {
          const x = (col + 0.5) * cw;
          const nx = (x - cx) / R;
          const rho2 = nx * nx + ny * ny;
          if (rho2 > 1) continue;
          const idx = row * cols + col;
          const px = col * cw;
          const py = row * ch;

          if (rand[idx] > decode) {
            if (rand[idx] - decode < 0.35) {
              ctx.fillStyle = GRID;
              ctx.fillText(NOISE[(frame + idx * 7) % NOISE.length], px, py);
            }
            continue;
          }

          const ov = overlay.get(idx);
          if (ov) {
            ctx.fillStyle = FERN;
            ctx.fillText(ov, px, py);
            continue;
          }

          const z = Math.sqrt(1 - rho2);
          const lat = Math.asin(ny * cosP + z * sinP) / RAD;
          const lon = l0 + Math.atan2(nx, z * cosP - ny * sinP) / RAD;
          const cls = sample(mask, lat, lon);

          if (cls === 0) {
            const gLat = Math.abs(((lat % 15) + 15) % 15) < 1.1;
            const gLon =
              Math.abs((((lon + 180) % 15) + 15) % 15) <
              1.1 * (1 / Math.max(0.2, Math.cos(lat * RAD)));
            if (rho2 > 0.955) {
              ctx.fillStyle = LIMB;
              ctx.fillText("·", px, py);
            } else if (gLat || gLon) {
              ctx.fillStyle = GRID;
              ctx.fillText("·", px, py);
            }
            continue;
          }

          const light = Math.max(0, nx * lx + ny * ly + z * lz);
          const edge = isEdge(mask, lat, lon, cls);
          if (cls === 2) {
            /* EUA: massa densa em verde, com o contorno mais leve */
            ctx.fillStyle = edge ? FERN_LIGHT : FERN;
            ctx.fillText(
              edge
                ? "@"
                : RAMP_US[
                    Math.min(
                      RAMP_US.length - 1,
                      Math.floor(light * RAMP_US.length),
                    )
                  ],
              px,
              py,
            );
          } else {
            /* resto do mundo: textura leve em preto, contorno marcado */
            ctx.fillStyle = INK;
            ctx.fillText(
              edge
                ? "%"
                : RAMP_WORLD[
                    Math.min(
                      RAMP_WORLD.length - 1,
                      Math.floor(light * RAMP_WORLD.length),
                    )
                  ],
              px,
              py,
            );
          }
        }
      }

      /* marcadores das cidades */
      for (const c of cidades) {
        const { X, Y, Z } = project(c.lat, c.lon, l0, p0);
        const sx = cx + X * R;
        const sy = cy - Y * R;
        const el = labelRefs.current[c.id];
        if (Z > 0 && decode >= 1) {
          const pulse = reduce ? 0 : (t / 1400) % 1;
          ctx.strokeStyle = FERN;
          ctx.globalAlpha = 1 - pulse;
          ctx.lineWidth = 1;
          ctx.beginPath();
          ctx.arc(sx, sy, 4 + pulse * 14, 0, Math.PI * 2);
          ctx.stroke();
          ctx.globalAlpha = 1;
          ctx.fillStyle = FERN;
          ctx.beginPath();
          ctx.arc(sx, sy, 3.5, 0, Math.PI * 2);
          ctx.fill();
        }
        if (el) {
          /* rótulo à esquerda do ponto (sobre o Pacífico); sem espaço, vai para a direita */
          const lw =
            (el.firstElementChild as HTMLElement | null)?.offsetWidth ?? 0;
          const side = sx - lw - 20 < 0 ? "right" : "left";
          if (el.dataset.side !== side) el.dataset.side = side;
          el.style.transform = `translate(${sx}px, ${sy}px)`;
          el.style.opacity = Z > 0.05 ? "1" : "0";
        }
      }
      const o = project(ORIGEM.lat, ORIGEM.lon, l0, p0);
      if (origemRef.current) {
        origemRef.current.style.transform = `translate(${cx + o.X * R}px, ${cy - o.Y * R}px)`;
        origemRef.current.style.opacity = o.Z > 0.08 && decode >= 1 ? "1" : "0";
      }

      if (!labelsShown && arcP >= 1) {
        labelsShown = true;
        setLabelsOn(true);
      }

      if (readoutRef.current && frame % 3 === 0) {
        const la = p0;
        let lo = ((l0 + 540) % 360) - 180;
        lo = Math.round(lo * 10) / 10;
        readoutRef.current.textContent = `${Math.abs(la).toFixed(1)}°${la >= 0 ? "N" : "S"}  ${Math.abs(lo).toFixed(1)}°${lo >= 0 ? "L" : "O"}`;
      }
    }

    let cancelled = false;
    (
      document.fonts?.load(`500 11px ${fontFamily}`) ?? Promise.resolve()
    ).finally(() => {
      if (cancelled) return;
      layout();
      ro.observe(wrap);
      raf = requestAnimationFrame(draw);
    });

    return () => {
      cancelled = true;
      cancelAnimationFrame(raf);
      ro.disconnect();
      io.disconnect();
      canvas.removeEventListener("pointerdown", onDown);
      canvas.removeEventListener("pointermove", onMove);
      canvas.removeEventListener("pointerup", onUp);
      canvas.removeEventListener("pointercancel", onUp);
      canvas.removeEventListener("pointerleave", onLeave);
      canvas.removeEventListener("keydown", onKey);
    };
  }, [cidades]);

  return (
    <figure className="globe" ref={wrapRef}>
      <div className="globe__stage">
        <canvas
          ref={canvasRef}
          className="globe__canvas"
          tabIndex={0}
          role="img"
          aria-label={`Globo em ASCII centrado nos Estados Unidos, com a rota de ${ORIGEM.nome} até ${cidades
            .map((c) => c.nome)
            .join(", ")}. Arraste ou use as setas para girar.`}
        />
        <div ref={origemRef} className="globe__origin" aria-hidden="true">
          <span>BH</span>
        </div>
        {cidades.map((c) => (
          <div
            key={c.id}
            ref={(el) => {
              labelRefs.current[c.id] = el;
            }}
            className="globe__pin"
            aria-hidden="true"
          >
            <AnimatePresence>
              {labelsOn && (
                <motion.div
                  className="globe__label"
                  initial={{ opacity: 0, y: 8, scale: 0.96 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  transition={{ type: "spring", stiffness: 200, damping: 18 }}
                >
                  <strong>
                    {c.nome}, {c.estado}
                  </strong>
                  <span>{c.temporada}</span>
                  {c.nota && <em>{c.nota}</em>}
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        ))}
      </div>
      <figcaption className="globe__caption">
        <span ref={readoutRef} className="globe__readout">
          19.9°S 43.9°O
        </span>
        <span className="globe__hint">Arraste para girar</span>
      </figcaption>
    </figure>
  );
}
