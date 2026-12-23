"use client";

import { AnimatePresence, motion } from "motion/react";
import type { Secao } from "@/lib/fases";
import { alternar, limpar, useFeitas } from "@/lib/progresso";
import Markdown from "./Markdown";

const BLOCOS = 20;

/** As missões de uma fase: clique para marcar. Completou tudo, ganha o carimbo. */
export default function Missoes({
  numero,
  nome,
  secoes,
}: {
  numero: number;
  nome: string;
  secoes: Secao[];
}) {
  const feitas = useFeitas();
  const ids = secoes.flatMap((s) => s.tarefas.map((t) => t.id));
  const n = ids.filter((id) => feitas.has(id)).length;
  const cheios = Math.round((n / ids.length) * BLOCOS);
  const completa = n === ids.length;

  return (
    <div className="missoes">
      <div className="missoes__placar">
        <span className="missoes__barra" aria-hidden="true">
          {"█".repeat(cheios)}
          <i>{"░".repeat(BLOCOS - cheios)}</i>
        </span>
        <span role="status">
          {n} de {ids.length} missões
        </span>
        {n > 0 && (
          <button type="button" onClick={() => limpar(ids)}>
            Recomeçar
          </button>
        )}
      </div>

      {secoes.map((s) => (
        <section key={s.titulo} className="missoes__secao">
          <h2>{s.titulo}</h2>
          {s.tarefas.length > 0 && (
            <ul>
              {s.tarefas.map((t) => {
                const ok = feitas.has(t.id);
                return (
                  <li key={t.id}>
                    <button
                      type="button"
                      role="checkbox"
                      aria-checked={ok}
                      className="missao"
                      onClick={() => alternar(t.id)}
                    >
                      <span className="missao__caixa" aria-hidden="true">
                        {ok && (
                          <motion.span
                            initial={{ scale: 2.2, opacity: 0 }}
                            animate={{ scale: 1, opacity: 1 }}
                            transition={{ type: "spring", stiffness: 500, damping: 22 }}
                          >
                            ×
                          </motion.span>
                        )}
                      </span>
                      <span className="missao__txt">
                        <strong>
                          <Markdown linha>{t.titulo}</Markdown>
                        </strong>
                        {t.detalhe && (
                          <span>
                            <Markdown linha>{t.detalhe}</Markdown>
                          </span>
                        )}
                      </span>
                    </button>
                  </li>
                );
              })}
            </ul>
          )}
          {s.texto && (
            <div className="prose">
              <Markdown>{s.texto}</Markdown>
            </div>
          )}
        </section>
      ))}

      <AnimatePresence>
        {completa && (
          <motion.p
            className="carimbo"
            initial={{ scale: 2.4, opacity: 0, rotate: -22 }}
            animate={{ scale: 1, opacity: 1, rotate: -7 }}
            exit={{ opacity: 0 }}
            transition={{ type: "spring", stiffness: 320, damping: 20 }}
          >
            <b>Fase {numero} completa</b>
            <span>{nome}</span>
          </motion.p>
        )}
      </AnimatePresence>
    </div>
  );
}
