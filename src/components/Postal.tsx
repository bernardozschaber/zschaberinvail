"use client";

import { useEffect, useRef } from "react";
import type { Cena } from "@/data/marcas";
import { pintar, semente } from "@/lib/cenas";

const PIXEL = 2;
const FPS = 12;

/** Cartão-postal em pixel. De dia fica parado; de noite (card aberto) se anima. */
export default function Postal({
  cena,
  nome,
  noite,
}: {
  cena: Cena;
  nome: string;
  noite: boolean;
}) {
  const ref = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const cv = ref.current;
    if (!cv) return;
    const seed = semente(nome);
    let t = 0;
    const medir = () => {
      cv.width = Math.round(cv.clientWidth / PIXEL);
      cv.height = Math.round(cv.clientHeight / PIXEL);
      pintar(cv, cena, seed, t, noite);
    };
    const ro = new ResizeObserver(medir);
    ro.observe(cv);
    const parado = matchMedia("(prefers-reduced-motion: reduce)").matches;
    let id = 0;
    if (noite && !parado) {
      let antes = performance.now();
      const passo = (agora: number) => {
        if (agora - antes >= 1000 / FPS) {
          t += Math.min(0.2, (agora - antes) / 1000);
          antes = agora;
          pintar(cv, cena, seed, t, noite);
        }
        id = requestAnimationFrame(passo);
      };
      id = requestAnimationFrame(passo);
    }
    return () => {
      ro.disconnect();
      cancelAnimationFrame(id);
    };
  }, [cena, nome, noite]);

  return <canvas ref={ref} className="postal" aria-hidden="true" />;
}
