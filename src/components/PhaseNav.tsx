"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useFeitas } from "@/lib/progresso";
import { useEffect, useRef, useState } from "react";
import { AnimatePresence, motion } from "motion/react";

export type MenuDoc = {
  href: string;
  tag: string;
  texto: string;
  acao: string;
};
export type MenuFase = {
  slug: string;
  numero: number;
  nome: string;
  titulo: string;
  resumo: string;
  /** ids das missões, para marcar a fase como completa */
  tarefas: string[];
  docs: MenuDoc[];
};

const SPRING = { type: "spring", stiffness: 320, damping: 32 } as const;

type Props = {
  fases: MenuFase[];
  /** fase dona de cada guia/análise, para acender o menu dentro deles */
  donoPorRota: Record<string, string>;
};

/** Lê a rota atual. Fica num componente próprio para poder esperar dentro de um Suspense. */
export default function PhaseNav(props: Props) {
  // no site publicado as rotas terminam em "/"
  const pathname = usePathname().replace(/(.)\/$/, "$1");
  const ativa =
    props.fases.find((f) => pathname === `/fases/${f.slug}`)?.slug ??
    props.donoPorRota[pathname] ??
    null;
  return <PhaseMenu {...props} ativa={ativa} />;
}

/**
 * A barra da janela: cada fase é uma célula. Clicar abre, logo abaixo da barra,
 * o painel da fase em colunas: uma etiqueta, um texto curto e um botão por documento.
 */
export function PhaseMenu({ fases, ativa }: Props & { ativa: string | null }) {
  const feitas = useFeitas();
  const [aberta, setAberta] = useState<string | null>(null);
  const ref = useRef<HTMLDivElement>(null);
  const fase = fases.find((f) => f.slug === aberta) ?? null;

  useEffect(() => {
    if (!aberta) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setAberta(null);
    const onDown = (e: PointerEvent) => {
      if (!ref.current?.contains(e.target as Node)) setAberta(null);
    };
    window.addEventListener("keydown", onKey);
    window.addEventListener("pointerdown", onDown);
    return () => {
      window.removeEventListener("keydown", onKey);
      window.removeEventListener("pointerdown", onDown);
    };
  }, [aberta]);

  const fechar = () => setAberta(null);

  return (
    <div className="menu" ref={ref}>
      <nav className="menu__bar" aria-label="Fases do programa">
        <Link href="/" className="menu__home wordmark" onClick={fechar}>
          zschaber<span className="wordmark__in">in</span>vail
        </Link>
        <ol className="menu__fases">
          {fases.map((f) => {
            const on = aberta === f.slug;
            const feita = f.tarefas.every((id) => feitas.has(id));
            return (
              <li key={f.slug}>
                <button
                  type="button"
                  className="menu__cell"
                  aria-expanded={on}
                  aria-controls="menu-painel"
                  data-atual={ativa === f.slug || undefined}
                  onClick={(e) => {
                    setAberta(on ? null : f.slug);
                    e.currentTarget.scrollIntoView({
                      block: "nearest",
                      inline: "nearest",
                    });
                  }}
                >
                  <span className="menu__num" data-feita={feita || undefined}>
                    {feita ? "✓" : f.numero}
                  </span>
                  {feita && <span className="sr-only">Completa: </span>}
                  <span className="menu__nome">{f.nome}</span>
                </button>
              </li>
            );
          })}
        </ol>
        {fase && (
          <button
            type="button"
            className="menu__x"
            onClick={fechar}
            aria-label="Fechar menu"
          >
            ×
          </button>
        )}
      </nav>

      <AnimatePresence>
        {fase && (
          <motion.div
            key="painel"
            id="menu-painel"
            className="menu__painel"
            initial={{ clipPath: "inset(0 0 100% 0)" }}
            animate={{ clipPath: "inset(0 0 0% 0)" }}
            exit={{
              clipPath: "inset(0 0 100% 0)",
              transition: { duration: 0.18 },
            }}
            transition={SPRING}
          >
            <AnimatePresence mode="wait" initial={false}>
              <motion.div
                key={fase.slug}
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -4, transition: { duration: 0.1 } }}
                transition={SPRING}
              >
                <ul className="menu__cols">
                  {[
                    {
                      href: `/fases/${fase.slug}`,
                      tag: "Preparatório",
                      texto: fase.resumo,
                      acao: "Ver a fase",
                    },
                    ...fase.docs,
                  ].map((d, i) => (
                    <motion.li
                      key={d.href}
                      initial={{ opacity: 0, y: 10 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ ...SPRING, delay: 0.04 * i }}
                    >
                      <span className="menu__tag">{d.tag}</span>
                      <p>{d.texto}</p>
                      <Link
                        href={d.href}
                        className="menu__btn"
                        onClick={fechar}
                      >
                        {d.acao}
                      </Link>
                    </motion.li>
                  ))}
                </ul>
                <div className="menu__status">
                  <span>
                    Fase {fase.numero}: {fase.titulo}
                  </span>
                  <span className="menu__pill">
                    {fase.docs.length}{" "}
                    {fase.docs.length === 1 ? "documento" : "documentos"}
                  </span>
                </div>
              </motion.div>
            </AnimatePresence>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
