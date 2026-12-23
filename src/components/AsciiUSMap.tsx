"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { motion, AnimatePresence, useSpring } from "motion/react";
import { geoIdentity, geoPath } from "d3-geo";
import { feature } from "topojson-client";
import type { Topology, GeometryCollection } from "topojson-specification";
import type { Feature, FeatureCollection } from "geojson";
import statesAlbers from "us-atlas/states-albers-10m.json";
import {
  EMPREGADORES,
  SIGLAS,
  TEMPORADAS,
  type Temporada,
} from "@/data/estados";
import StateSheet from "./StateSheet";

/* ---------- paleta ---------- */
const INK = "#000000";
const PAPER = "#ffffff";
const FERN = "#4F7942";
const FERN_DEEP = "#3B5C31";
const GRAY = "#7D7D7D";
const APAGADO = "#DADADA"; // estados fora do filtro
const NOISE_C = "#C9C9C9";

const NOISE = "!<>-_\\/[]{}=+*^?#%&$@".split("");

/** Glifo e cor pela quantidade de empregadores. */
function glyphFor(n: number): [string, string] {
  if (n <= 0) return [":", GRAY];
  if (n === 1) return ["=", FERN];
  if (n === 2) return ["+", FERN];
  if (n === 3) return ["*", FERN];
  if (n <= 6) return ["#", FERN];
  if (n <= 9) return ["%", FERN_DEEP];
  return ["@", FERN_DEEP];
}

export const LEGENDA: [string, string][] = [
  [":", "nenhum"],
  ["=", "1"],
  ["+", "2"],
  ["*", "3"],
  ["#", "4 a 6"],
  ["%", "7 a 9"],
  ["@", "10 ou mais"],
];

/* coordenadas do arquivo states-albers-10m (975 × 610) */
const AW = 975;
const AH = 610;

type Estado = { sigla: string; nome: string; feature: Feature };

const topo = statesAlbers as unknown as Topology<{
  states: GeometryCollection;
}>;
const ESTADOS: Estado[] = (
  feature(topo, topo.objects.states) as unknown as FeatureCollection
).features
  .filter((f) => SIGLAS[String(f.id)])
  .map((f) => ({
    sigla: SIGLAS[String(f.id)],
    nome: String((f.properties as { name?: string })?.name ?? ""),
    feature: f,
  }));

export default function AsciiUSMap() {
  const wrapRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [temporada, setTemporada] = useState<Temporada>("2026/27");
  const [hover, setHover] = useState<number | null>(null);
  /* filtro pela legenda: um glifo por vez (vazio = todos) */
  const [filtro, setFiltro] = useState<string[]>([]);
  const [aberto, setAberto] = useState<number | null>(null);

  const tipX = useSpring(0, { stiffness: 200, damping: 18 });
  const tipY = useSpring(0, { stiffness: 200, damping: 18 });

  /* estado mutável compartilhado com o loop de desenho */
  const api = useRef<{
    setTemporada: (t: Temporada) => void;
    setHover: (i: number | null) => void;
    setFiltro: (f: string[]) => void;
  } | null>(null);

  useEffect(() => {
    const wrap = wrapRef.current!;
    const canvas = canvasRef.current!;
    const ctx = canvas.getContext("2d")!;
    const reduce = window.matchMedia(
      "(prefers-reduced-motion: reduce)",
    ).matches;
    const fontFamily = getComputedStyle(canvas).fontFamily;

    let W = 0;
    let H = 0;
    let dpr = 1;
    let fs = 7;
    let cw = 4;
    let ch = 8;
    let cols = 0;
    let rows = 0;
    let fontStr = "";
    let labelFont = "";
    let labelH = 12;

    /* grade */
    let cellState = new Int16Array(0); // dono da célula: -1 = mar
    let cellEdge: (string | null)[] = []; // glifo de contorno, ou null no interior
    let cellsByState: number[][] = [];
    let cellRand = new Float32Array(0);
    let rowJitter = new Float32Array(0);

    type Sigla = {
      x: number;
      y: number;
      w: number;
      text: string;
      owner: number;
    };
    let siglas: Sigla[] = [];
    type Guia = { row: number; c0: number; c1: number; owner: number };
    let guias: Guia[] = [];

    /* camada estática: o mapa inteiro já desenhado para a temporada atual */
    const layer = document.createElement("canvas");
    const lctx = layer.getContext("2d")!;

    let season: Temporada = "2026/27";
    let hovered: number | null = null;
    let changed = new Set<number>();
    let changeAt = -1e9;
    let introAt = reduce ? 0 : Infinity; // começa quando o mapa aparece na tela
    const INTRO = reduce ? 0 : 1150;
    const CHANGE = 520;

    /*
     * Contorno com sub-amostragem: cada célula olha 4 pontos internos
     * (cantos de um quadrado menor). Os pontos que caem fora do estado do
     * centro dizem por onde a fronteira passa, e isso escolhe o glifo.
     * bits: 1 = sup-esq, 2 = sup-dir, 4 = inf-esq, 8 = inf-dir
     */
    const EDGE: Record<number, string> = {
      1: "/",
      2: "\\",
      4: "\\",
      8: "/",
      3: "-",
      12: "_",
      5: "|",
      10: "|",
      6: "+",
      9: "+",
      7: "/",
      11: "\\",
      13: "\\",
      14: "/",
      15: "·",
    };

    function build() {
      if (wrap.clientWidth < 40) return; // ainda sem layout: o ResizeObserver chama de novo
      W = Math.round(wrap.clientWidth);
      H = Math.round((W * AH) / AW);
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      for (const c of [canvas, layer]) {
        c.width = W * dpr;
        c.height = H * dpr;
      }
      canvas.style.width = `${W}px`;
      canvas.style.height = `${H}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      lctx.setTransform(dpr, 0, 0, dpr, 0, 0);

      fs = W > 1100 ? 7 : W > 760 ? 6 : W > 520 ? 5 : 4.2;
      fontStr = `500 ${fs}px ${fontFamily}`;
      const lfs = Math.max(9, Math.round(fs + 3.5));
      labelFont = `600 ${lfs}px ${fontFamily}`;
      labelH = lfs + 4;
      ctx.font = fontStr;
      cw = ctx.measureText("M").width;
      ch = fs * 1.12;
      cols = Math.floor(W / cw);
      rows = Math.floor(H / ch);

      const k = (W / AW) * 0.97;
      const ox = (W - AW * k) / 2;
      const oy = (H - AH * k) / 2;

      /* máscara em 2× para fronteiras mais precisas */
      const S = 2;
      const MW = W * S;
      const MH = H * S;
      const m = document.createElement("canvas");
      m.width = MW;
      m.height = MH;
      const g = m.getContext("2d", { willReadFrequently: true })!;
      const mpath = geoPath(
        geoIdentity()
          .scale(k * S)
          .translate([ox * S, oy * S]),
        g,
      );
      ESTADOS.forEach((e, i) => {
        g.beginPath();
        mpath(e.feature);
        g.fillStyle = `rgb(${i + 1},0,255)`;
        g.fill();
      });
      const px = g.getImageData(0, 0, MW, MH).data;
      const sample = (x: number, y: number) => {
        const mx = Math.min(MW - 1, Math.max(0, Math.round(x * S)));
        const my = Math.min(MH - 1, Math.max(0, Math.round(y * S)));
        const o = (my * MW + mx) * 4;
        if (px[o + 3] === 0) return -1;
        if (px[o + 3] === 255 && px[o + 2] === 255) return px[o] - 1;
        return -3; // pixel antisserrilhado: em cima da fronteira
      };

      const n = cols * rows;
      cellState = new Int16Array(n).fill(-1);
      cellEdge = new Array(n).fill(null);
      cellsByState = ESTADOS.map(() => []);
      const dx = cw / 4;
      const dy = ch / 4;
      for (let r = 0; r < rows; r++) {
        for (let c = 0; c < cols; c++) {
          const i = r * cols + c;
          const cx = (c + 0.5) * cw;
          const cy = (r + 0.5) * ch;
          const subs = [
            sample(cx - dx, cy - dy),
            sample(cx + dx, cy - dy),
            sample(cx - dx, cy + dy),
            sample(cx + dx, cy + dy),
          ];
          let ref = sample(cx, cy);
          if (ref === -3) ref = subs.find((s) => s !== -3) ?? -3;
          let bits = 0;
          subs.forEach((s, j) => {
            if (s !== ref) bits |= 1 << j;
          });
          const owner = ref >= 0 ? ref : (subs.find((s) => s >= 0) ?? -1);
          if (owner < 0) continue;
          cellState[i] = owner;
          cellsByState[owner].push(i);
          if (bits) cellEdge[i] = EDGE[bits] ?? "·";
        }
      }

      /* siglas */
      siglas = [];
      guias = [];
      const cpath = geoPath(geoIdentity().scale(k).translate([ox, oy]));
      ctx.font = labelFont;
      const area0 = 1700 * Math.pow(W / 1208, 2);
      const pequenos: { owner: number; text: string; x: number; y: number }[] =
        [];
      ESTADOS.forEach((e, i) => {
        const [cx0, y] = cpath.centroid(e.feature);
        let x = cx0;
        if (e.sigla === "FL") x += 12;
        if (e.sigla === "MI") x += 9;
        if (e.sigla === "LA") x -= 6;
        if (cpath.area(e.feature) < area0) {
          pequenos.push({ owner: i, text: e.sigla, x, y });
          return;
        }
        const w = ctx.measureText(e.sigla).width;
        siglas.push({
          x: x - w / 2,
          y: y - labelH / 2,
          w,
          text: e.sigla,
          owner: i,
        });
      });
      /* estados pequenos: sigla fora do mapa, ligada por uma linha-guia em ASCII */
      pequenos.sort((a, b) => a.y - b.y);
      let lastY = -1e9;
      const colocados = pequenos.map((p) => {
        const y = Math.max(p.y, lastY + labelH + 2);
        lastY = y;
        let x = p.x;
        let mar = 0;
        while (x < W - 20 && mar < 8) {
          mar = sample(x, y) === -1 ? mar + 2 : 0;
          x += 2;
        }
        return { ...p, y, start: x };
      });
      const leste = colocados.filter((p) => p.x > W * 0.7);
      const xLeste = Math.min(
        W - 24,
        Math.max(0, ...leste.map((p) => p.start)) + 26,
      );
      for (const p of colocados) {
        const lx = p.x > W * 0.7 ? xLeste : Math.min(W - 24, p.start + 22);
        const row = Math.floor(p.y / ch);
        guias.push({
          row,
          c0: Math.ceil(p.start / cw),
          c1: Math.floor((lx - 4) / cw),
          owner: p.owner,
        });
        const w = ctx.measureText(p.text).width;
        siglas.push({
          x: lx,
          y: (row + 0.5) * ch - labelH / 2,
          w,
          text: p.text,
          owner: p.owner,
        });
      }

      cellRand = new Float32Array(n);
      for (let i = 0; i < n; i++) cellRand[i] = Math.random();
      rowJitter = new Float32Array(rows);
      for (let r = 0; r < rows; r++) rowJitter[r] = Math.random() * 70;

      renderLayer();
      kick();
    }

    function drawSigla(
      c: CanvasRenderingContext2D,
      s: Sigla,
      ativo: boolean,
      apagado = false,
    ) {
      c.font = labelFont;
      c.fillStyle = ativo ? FERN : PAPER;
      c.fillRect(s.x - 3, s.y, s.w + 6, labelH);
      c.fillStyle = ativo ? PAPER : apagado ? APAGADO : INK;
      c.fillText(s.text, s.x, s.y + 2);
    }

    function renderLayer() {
      const data = EMPREGADORES[season];
      lctx.clearRect(0, 0, W, H);
      lctx.font = fontStr;
      lctx.textBaseline = "top";
      const tex = ESTADOS.map((e) => glyphFor(data[e.sigla] ?? 0));
      const off = ESTADOS.map((_, i) => foraDoFiltro(i));
      for (let i = 0; i < cellState.length; i++) {
        const s = cellState[i];
        if (s < 0) continue;
        const x = (i % cols) * cw;
        const y = Math.floor(i / cols) * ch;
        const edge = cellEdge[i];
        if (edge) {
          lctx.fillStyle = off[s] ? APAGADO : INK;
          lctx.fillText(edge, x, y);
        } else {
          lctx.fillStyle = off[s] ? APAGADO : tex[s][1];
          lctx.fillText(tex[s][0], x, y);
        }
      }
      lctx.fillStyle = GRAY;
      for (const gd of guias) {
        for (let c = gd.c0; c <= gd.c1; c++)
          lctx.fillText("─", c * cw, gd.row * ch);
      }
      lctx.textBaseline = "top";
      for (const s of siglas) drawSigla(lctx, s, false, off[s.owner]);
    }

    let filtroAtual = new Set<string>();
    function foraDoFiltro(i: number) {
      if (!filtroAtual.size) return false;
      const [g] = glyphFor(EMPREGADORES[season][ESTADOS[i].sigla] ?? 0);
      return !filtroAtual.has(g);
    }

    let raf = 0;
    let running = false;
    function kick() {
      if (!running) {
        running = true;
        raf = requestAnimationFrame(draw);
      }
    }

    function draw(now: number) {
      if (introAt === Infinity) {
        running = false;
        return;
      }
      const tI = now - introAt;
      const tC = now - changeAt;
      const intro = !reduce && tI < INTRO + 200;
      const changing = !reduce && tC < CHANGE;

      ctx.clearRect(0, 0, W, H);
      ctx.font = fontStr;
      ctx.textBaseline = "top";

      if (intro) {
        /* varredura oeste → leste, com bordas irregulares e ruído na frente */
        const front = (tI / INTRO) * (W + 120);
        for (let r = 0; r < rows; r++) {
          const xr = Math.max(0, Math.min(W, front - rowJitter[r]));
          if (xr > 0) {
            ctx.drawImage(
              layer,
              0,
              r * ch * dpr,
              xr * dpr,
              ch * dpr,
              0,
              r * ch,
              xr,
              ch,
            );
          }
          const c0 = Math.floor(xr / cw);
          const c1 = Math.min(cols - 1, c0 + 10);
          ctx.fillStyle = NOISE_C;
          for (let c = c0; c <= c1; c++) {
            const i = r * cols + c;
            if (cellState[i] < 0) continue;
            ctx.fillText(
              NOISE[(i * 7 + ((now / 45) | 0)) % NOISE.length],
              c * cw,
              r * ch,
            );
          }
        }
      } else {
        ctx.drawImage(layer, 0, 0, W, H);
      }

      if (changing) {
        ctx.fillStyle = PAPER;
        for (const s of changed) {
          for (const i of cellsByState[s]) {
            if (cellEdge[i] || cellRand[i] * CHANGE < tC) continue;
            const x = (i % cols) * cw;
            const y = Math.floor(i / cols) * ch;
            ctx.fillStyle = PAPER;
            ctx.fillRect(x, y, cw, ch);
            ctx.fillStyle = NOISE_C;
            ctx.fillText(
              NOISE[(i * 13 + ((now / 40) | 0)) % NOISE.length],
              x,
              y,
            );
          }
        }
      }

      if (hovered !== null && !intro) {
        const data = EMPREGADORES[season];
        const [gl] = glyphFor(data[ESTADOS[hovered].sigla] ?? 0);
        for (const i of cellsByState[hovered]) {
          const x = (i % cols) * cw;
          const y = Math.floor(i / cols) * ch;
          const edge = cellEdge[i];
          ctx.fillStyle = edge ? FERN_DEEP : FERN;
          ctx.fillRect(x, y, cw + 0.4, ch + 0.4);
          ctx.fillStyle = PAPER;
          ctx.fillText(edge ?? gl, x, y);
        }
        ctx.fillStyle = FERN;
        for (const gd of guias) {
          if (gd.owner !== hovered) continue;
          for (let c = gd.c0; c <= gd.c1; c++) {
            ctx.fillStyle = PAPER;
            ctx.fillRect(c * cw, gd.row * ch, cw, ch);
            ctx.fillStyle = FERN;
            ctx.fillText("─", c * cw, gd.row * ch);
          }
        }
        for (const s of siglas)
          if (s.owner === hovered) drawSigla(ctx, s, true);
      }

      if (intro || changing) raf = requestAnimationFrame(draw);
      else running = false;
    }

    api.current = {
      setTemporada(t) {
        const prev = EMPREGADORES[season];
        const next = EMPREGADORES[t];
        changed = new Set(
          ESTADOS.map((e, i) =>
            (prev[e.sigla] ?? 0) !== (next[e.sigla] ?? 0) ? i : -1,
          ).filter((i) => i >= 0),
        );
        season = t;
        changeAt = performance.now();
        renderLayer();
        kick();
      },
      setHover(i) {
        if (hovered === i) return;
        hovered = i;
        kick();
      },
      setFiltro(f) {
        const antes = ESTADOS.map((_, i) => foraDoFiltro(i));
        filtroAtual = new Set(f);
        /* os estados que entram ou saem do filtro se embaralham, como na troca de temporada */
        changed = new Set(
          ESTADOS.map((_, i) => (foraDoFiltro(i) !== antes[i] ? i : -1)).filter(
            (i) => i >= 0,
          ),
        );
        changeAt = performance.now();
        renderLayer();
        kick();
      },
    };

    const hitTest = (e: { clientX: number; clientY: number }) => {
      const rect = canvas.getBoundingClientRect();
      const sc = rect.width / W || 1;
      const x = (e.clientX - rect.left) / sc;
      const y = (e.clientY - rect.top) / sc;
      let idx: number | null = null;
      const hit = siglas.find(
        (s) =>
          x >= s.x - 3 && x <= s.x + s.w + 3 && y >= s.y && y <= s.y + labelH,
      );
      if (hit) idx = hit.owner;
      else {
        const c = Math.floor(x / cw);
        const r = Math.floor(y / ch);
        if (c >= 0 && c < cols && r >= 0 && r < rows) {
          const s = cellState[r * cols + c];
          if (s >= 0) idx = s;
          else {
            const gd = guias.find((g) => g.row === r && c >= g.c0 && c <= g.c1);
            if (gd) idx = gd.owner;
          }
        }
      }
      return { idx, x, y };
    };
    const onMove = (e: PointerEvent) => {
      const { idx, x, y } = hitTest(e);
      api.current?.setHover(idx);
      setHover(idx);
      canvas.style.cursor = idx !== null ? "pointer" : "";
      tipX.set(x);
      tipY.set(y);
    };
    const onClick = (e: MouseEvent) => {
      const { idx } = hitTest(e);
      if (idx === null) return;
      api.current?.setHover(null);
      setHover(null);
      setAberto(idx);
    };
    canvas.addEventListener("click", onClick);
    const onLeave = () => {
      api.current?.setHover(null);
      setHover(null);
    };
    canvas.addEventListener("pointermove", onMove);
    canvas.addEventListener("pointerleave", onLeave);

    const io = new IntersectionObserver(
      ([en]) => {
        if (en.isIntersecting && introAt === Infinity) {
          introAt = performance.now();
          kick();
          io.disconnect();
        }
      },
      { threshold: 0.2 },
    );
    io.observe(canvas);

    const ro = new ResizeObserver(() => build());
    let cancelled = false;
    (
      document.fonts?.load(`500 10px ${fontFamily}`) ?? Promise.resolve()
    ).finally(() => {
      if (cancelled) return;
      build();
      ro.observe(wrap);
    });

    return () => {
      cancelled = true;
      cancelAnimationFrame(raf);
      ro.disconnect();
      io.disconnect();
      canvas.removeEventListener("pointermove", onMove);
      canvas.removeEventListener("pointerleave", onLeave);
      canvas.removeEventListener("click", onClick);
    };
  }, [tipX, tipY]);

  const changeSeason = (t: Temporada) => {
    setTemporada(t);
    api.current?.setTemporada(t);
  };

  const estado = hover !== null ? ESTADOS[hover] : null;
  const fecharSheet = useCallback(() => setAberto(null), []);
  const ranking = useMemo(
    () =>
      Object.entries(EMPREGADORES[temporada])
        .sort((a, b) => b[1] - a[1])
        .map(([s, n]) => `${s}: ${n}`)
        .join(", "),
    [temporada],
  );

  return (
    <section
      className="usmap-zoom"
      aria-label="Mapa de empregadores por estado"
    >
      <div className="usmap-zoom__sticky">
        <figure className="usmap">
          <div className="usmap__bar">
            <div
              className="seasons"
              role="group"
              aria-label="Temporada de inverno"
            >
              {TEMPORADAS.map((t) => (
                <button
                  key={t}
                  type="button"
                  className="seasons__btn"
                  aria-pressed={temporada === t}
                  onClick={() => changeSeason(t)}
                >
                  {temporada === t && (
                    <motion.span
                      layoutId="season-pill"
                      className="seasons__pill"
                      transition={{
                        type: "spring",
                        stiffness: 200,
                        damping: 18,
                      }}
                    />
                  )}
                  <span className="seasons__label">{t}</span>
                </button>
              ))}
            </div>
            <div
              className="legend"
              role="group"
              aria-label="Filtrar estados pelo número de empregadores"
            >
              {LEGENDA.map(([g, l]) => {
                const on = filtro.includes(g);
                return (
                  <button
                    key={g}
                    type="button"
                    className="legend__item"
                    aria-pressed={on}
                    onClick={() => {
                      const f = on ? [] : [g]; // um filtro por vez
                      setFiltro(f);
                      api.current?.setFiltro(f);
                    }}
                  >
                    <span
                      className={
                        g === ":" ? "legend__g legend__g--none" : "legend__g"
                      }
                    >
                      {g}
                    </span>
                    {l}
                  </button>
                );
              })}
              {filtro.length > 0 && (
                <button
                  type="button"
                  className="legend__limpar"
                  onClick={() => {
                    setFiltro([]);
                    api.current?.setFiltro([]);
                  }}
                >
                  Limpar
                </button>
              )}
            </div>
          </div>

          <div className="usmap__stage" ref={wrapRef}>
            <canvas
              ref={canvasRef}
              className="usmap__canvas"
              role="img"
              aria-label={`Mapa dos Estados Unidos em ASCII com o número de empregadores de Work and Travel por estado no inverno ${temporada}. ${ranking}.`}
            />
            <AnimatePresence>
              {estado && (
                <motion.div
                  className="usmap__tip"
                  style={{ x: tipX, y: tipY }}
                  initial={{ opacity: 0, scale: 0.94 }}
                  animate={{ opacity: 1, scale: 1 }}
                  exit={{ opacity: 0, scale: 0.94 }}
                  transition={{ type: "spring", stiffness: 300, damping: 24 }}
                  aria-hidden="true"
                >
                  <strong>{estado.nome}</strong>
                  <span>
                    {EMPREGADORES[temporada][estado.sigla] ?? 0}{" "}
                    {(EMPREGADORES[temporada][estado.sigla] ?? 0) === 1
                      ? "empregador"
                      : "empregadores"}{" "}
                    em {temporada}
                  </span>
                  <span className="usmap__hist">
                    {TEMPORADAS.map((t) => (
                      <span
                        key={t}
                        className={t === temporada ? "is-on" : undefined}
                      >
                        <b>{EMPREGADORES[t][estado.sigla] ?? 0}</b>
                        {t.slice(2)}
                      </span>
                    ))}
                  </span>
                  {(EMPREGADORES[temporada][estado.sigla] ?? 0) > 0 && (
                    <em>Clique para ver as vagas</em>
                  )}
                </motion.div>
              )}
            </AnimatePresence>
          </div>
          <nav className="usmap__keys" aria-label="Vagas por estado">
            {ESTADOS.map((e, i) => ({ e, i }))
              .filter(({ e }) =>
                TEMPORADAS.some((t) => EMPREGADORES[t][e.sigla]),
              )
              .sort((a, b) => a.e.nome.localeCompare(b.e.nome))
              .map(({ e, i }) => (
                <button
                  key={e.sigla}
                  type="button"
                  onClick={() => setAberto(i)}
                >
                  {e.nome}
                </button>
              ))}
          </nav>
        </figure>
      </div>
      <StateSheet
        estado={aberto !== null ? ESTADOS[aberto] : null}
        temporada={temporada}
        onClose={fecharSheet}
      />
    </section>
  );
}
