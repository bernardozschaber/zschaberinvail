"use client";

import { useEffect, useRef, type ElementType } from "react";

const GLYPHS = "░▒▓<>/\\|_-=+*#%@:;";

type Props = {
  text: string;
  as?: ElementType;
  className?: string;
  /** "decode": glifos aleatórios que viram texto; "type": máquina de escrever com cursor */
  mode?: "decode" | "type";
  /** ms por caractere */
  speed?: number;
  delay?: number;
  /** começa quando entra na tela (padrão) ou logo ao montar */
  trigger?: "view" | "mount";
  /** margem do IntersectionObserver: quão dentro da tela o texto precisa estar */
  rootMargin?: string;
};

/**
 * Texto que se escreve sozinho quando aparece na tela.
 * O HTML do servidor já traz o texto final: sem JavaScript, ele só aparece.
 * Leitores de tela leem o texto real; a animação fica escondida deles.
 */
export default function Scramble({
  text,
  as: Tag = "span",
  className,
  mode = "decode",
  speed = 22,
  delay = 0,
  trigger = "view",
  rootMargin = "0px 0px -12% 0px",
}: Props) {
  const outRef = useRef<HTMLSpanElement>(null);

  useEffect(() => {
    const out = outRef.current;
    if (!out) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    const chars = [...text];
    const n = chars.length;
    /* cada caractere resolve num instante próprio, da esquerda para a direita, com um pouco de ruído */
    const at = chars.map(
      (_, i) => i * speed + (mode === "decode" ? Math.random() * speed * 6 : 0),
    );
    const total = Math.max(...at, 0) + speed * 2;
    let raf = 0;
    let t0 = 0;

    out.dataset.state = "idle";

    const frame = (now: number) => {
      if (!t0) t0 = now + delay;
      const t = now - t0;
      if (t < 0) {
        raf = requestAnimationFrame(frame);
        return;
      }
      let s = "";
      if (mode === "type") {
        const k = Math.min(n, Math.floor(t / speed));
        s = chars.slice(0, k).join("") + (k < n ? "▍" : "");
      } else {
        for (let i = 0; i < n; i++) {
          const c = chars[i];
          if (c === " " || t >= at[i]) s += c;
          else if (t >= at[i] - speed * 10)
            s += GLYPHS[(Math.random() * GLYPHS.length) | 0];
          else s += " ";
        }
      }
      out.textContent = s;
      if (t < total) raf = requestAnimationFrame(frame);
      else {
        out.textContent = text;
        out.dataset.state = "done";
      }
    };

    const start = () => {
      out.dataset.state = "run";
      raf = requestAnimationFrame(frame);
    };

    if (trigger === "mount") {
      start();
      return () => cancelAnimationFrame(raf);
    }
    const io = new IntersectionObserver(
      ([e]) => {
        if (e.isIntersecting) {
          io.disconnect();
          start();
        }
      },
      { rootMargin },
    );
    io.observe(out);
    return () => {
      io.disconnect();
      cancelAnimationFrame(raf);
    };
  }, [text, mode, speed, delay, trigger, rootMargin]);

  return (
    <Tag className={className}>
      <span className="sr-only">{text}</span>
      <span ref={outRef} className="scr" aria-hidden="true">
        {text}
      </span>
    </Tag>
  );
}
