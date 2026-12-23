"use client";

import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { AnimatePresence, LayoutGroup, motion } from "motion/react";
import {
  EMPREGADORES,
  FONTES,
  TEMPORADAS,
  vagasDoEstado,
  type Temporada,
  type Vaga,
} from "@/data/vagas";
import { marcaDe } from "@/data/marcas";
import Postal from "./Postal";
import Scramble from "./Scramble";

const SPRING = { type: "spring", stiffness: 260, damping: 28 } as const;

function usd(n: number) {
  return n.toLocaleString("pt-BR", {
    minimumFractionDigits: n % 1 ? 2 : 0,
    maximumFractionDigits: 2,
  });
}

function salarioTxt(v: Vaga) {
  if (!v.salario.length) return "Salário não informado";
  const [a, b] = v.salario;
  const base = a === b ? `US$ ${usd(a)}/h` : `US$ ${usd(a)}–${usd(b)}/h`;
  return v.gorjeta ? `${base} + gorjetas` : base;
}

/** Barra ASCII do saldo estimado: cada bloco vale US$ 500. */
function saldoBarra(s: number) {
  const n = Math.max(1, Math.round(s / 500));
  return "█".repeat(n) + "░".repeat(Math.max(0, 12 - n));
}

/**
 * Card que se transforma: fechado mostra o essencial; aberto inverte as cores
 * e mostra cargos, datas, moradia e saldo. Cada camada anda entre os dois
 * layouts numa mola só (layout animation), sem esticar pixels.
 */
function VagaCard({
  v,
  aberto,
  onToggle,
}: {
  v: Vaga;
  aberto: boolean;
  onToggle: () => void;
}) {
  const total = v.cargos.reduce((s, c) => s + c.vagas, 0);
  const vagasTxt = total
    ? `${total} ${total === 1 ? "vaga" : "vagas"}`
    : "vagas não informadas";
  const marca = marcaDe(v.empregador, v.cidade);
  const id = `vaga-${v.empregador.replace(/\W+/g, "-")}`;
  return (
    <motion.li
      layout
      transition={SPRING}
      className={`vcard${aberto ? " is-open" : ""}`}
    >
      <Postal cena={marca.cena} nome={v.empregador + v.cidade} noite={aberto} />
      <motion.button
        layout="position"
        transition={SPRING}
        type="button"
        className="vcard__top"
        aria-expanded={aberto}
        aria-controls={id}
        onClick={onToggle}
      >
        <motion.span
          layout="position"
          transition={SPRING}
          className="selo"
          aria-hidden="true"
        >
          <span className="selo__papel">
            {marca.logo ? (
              // eslint-disable-next-line @next/next/no-img-element -- export estático, sem otimizador
              <img
                src={marca.logo}
                alt=""
                loading="lazy"
                data-pixel={marca.pixel || undefined}
              />
            ) : (
              marca.monograma
            )}
          </span>
        </motion.span>
        <motion.span
          layout="position"
          transition={SPRING}
          className="vcard__nome"
        >
          {v.empregador}
        </motion.span>
        <motion.span
          layout="position"
          transition={SPRING}
          className="vcard__meta"
        >
          {v.cidade}, {vagasTxt}
        </motion.span>
        <motion.span
          layout="position"
          transition={SPRING}
          className="vcard__sal"
        >
          {salarioTxt(v)}
        </motion.span>
        <span className="vcard__mais" aria-hidden="true">
          {aberto ? "[−]" : "[+]"}
        </span>
      </motion.button>

      <AnimatePresence initial={false}>
        {aberto && (
          <motion.div
            id={id}
            className="vcard__detalhe"
            initial={{ opacity: 0, y: -6 }}
            animate={{
              opacity: 1,
              y: 0,
              transition: { ...SPRING, delay: 0.08 },
            }}
            exit={{ opacity: 0, transition: { duration: 0.12 } }}
          >
            <dl>
              <div>
                <dt>Cargos</dt>
                <dd>
                  <ul>
                    {v.cargos.map((c) => (
                      <li key={c.cargo}>
                        {c.cargo} {c.vagas > 0 && <span>×{c.vagas}</span>}
                      </li>
                    ))}
                  </ul>
                </dd>
              </div>
              <div>
                <dt>Chegada</dt>
                <dd>{v.inicio}</dd>
              </div>
              <div>
                <dt>Fim</dt>
                <dd>{v.fim}</dd>
              </div>
              {v.ingles !== undefined && (
                <div>
                  <dt>Inglês mínimo</dt>
                  <dd>{v.ingles.toLocaleString("pt-BR")} de 10</dd>
                </div>
              )}
              <div>
                <dt>Moradia</dt>
                <dd>{v.moradia}</dd>
              </div>
              {v.saldo32 !== undefined && (
                <div>
                  <dt>Sobra estimada</dt>
                  <dd>
                    <span className="vcard__barra" aria-hidden="true">
                      {saldoBarra(v.saldo32)}
                    </span>{" "}
                    US$ {v.saldo32.toLocaleString("pt-BR")} na temporada, com
                    32h por semana
                  </dd>
                </div>
              )}
            </dl>
          </motion.div>
        )}
      </AnimatePresence>
    </motion.li>
  );
}

type Props = {
  estado: { sigla: string; nome: string } | null;
  /** temporada escolhida no mapa: a janela abre nela */
  temporada: Temporada;
  onClose: () => void;
};

/** Bloco que abre no meio da tela com as vagas do estado clicado no mapa. */
export default function StateSheet({ estado, temporada, onClose }: Props) {
  const [aberto, setAberto] = useState<string | null>(null);
  const [escolhida, setEscolhida] = useState<Temporada | null>(null);
  const t = escolhida ?? temporada;
  const [montado, setMontado] = useState(false);
  const closeRef = useRef<HTMLButtonElement>(null);
  const voltarFoco = useRef<Element | null>(null);

  useEffect(() => {
    // createPortal precisa do document, que só existe no cliente
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setMontado(true);
  }, []);

  useEffect(() => {
    if (!estado) return;
    voltarFoco.current = document.activeElement;
    const html = document.documentElement;
    const antes = html.style.overflow;
    html.style.overflow = "hidden";
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    requestAnimationFrame(() => closeRef.current?.focus());
    return () => {
      html.style.overflow = antes;
      window.removeEventListener("keydown", onKey);
      (voltarFoco.current as HTMLElement | null)?.focus?.();
    };
  }, [estado, onClose]);

  if (!montado) return null;

  const vagas = estado ? vagasDoEstado(estado.sigla, t) : [];
  const conta = (x: Temporada) =>
    estado ? (EMPREGADORES[x][estado.sigla] ?? 0) : 0;
  const outras = TEMPORADAS.filter((x) => x !== t && conta(x) > 0);
  const fontes = [...new Set(vagas.map((v) => v.fonte))];

  return createPortal(
    <AnimatePresence
      onExitComplete={() => {
        setAberto(null);
        setEscolhida(null);
      }}
    >
      {estado && (
        <motion.div
          key="sheet"
          className="sheet"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0, transition: { duration: 0.18 } }}
          onClick={(e) => e.target === e.currentTarget && onClose()}
        >
          <motion.div
            role="dialog"
            aria-modal="true"
            aria-labelledby="sheet-titulo"
            className="sheet__panel"
            initial={{
              opacity: 0,
              scale: 0.94,
              y: 18,
              clipPath: "inset(48% 0 48% 0)",
            }}
            animate={{
              opacity: 1,
              scale: 1,
              y: 0,
              clipPath: "inset(0% 0 0% 0)",
            }}
            exit={{
              opacity: 0,
              scale: 0.97,
              y: 8,
              clipPath: "inset(30% 0 30% 0)",
            }}
            transition={SPRING}
          >
            <header className="sheet__head">
              <p className="sheet__sigla" aria-hidden="true">
                {estado.sigla}
              </p>
              <div>
                <Scramble
                  as="h2"
                  text={estado.nome}
                  className="sheet__titulo"
                  trigger="mount"
                  speed={30}
                />
                <div
                  className="sheet__temps"
                  role="group"
                  aria-label="Temporada"
                >
                  {TEMPORADAS.map((x) => (
                    <button
                      key={x}
                      type="button"
                      aria-pressed={x === t}
                      onClick={() => {
                        setAberto(null);
                        setEscolhida(x);
                      }}
                    >
                      {x === t && (
                        <motion.span
                          layoutId="sheet-temp"
                          className="sheet__temp-pill"
                          transition={SPRING}
                        />
                      )}
                      <span className="sheet__temp-txt">
                        {x} <b>{conta(x)}</b>
                      </span>
                    </button>
                  ))}
                </div>
              </div>
              <button
                ref={closeRef}
                type="button"
                className="sheet__fechar"
                onClick={onClose}
                aria-label="Fechar"
              >
                [×]
              </button>
            </header>

            <div className="sheet__corpo">
              {vagas.length ? (
                <LayoutGroup>
                  <ul className="sheet__lista">
                    {vagas.map((v) => (
                      <VagaCard
                        key={t + v.empregador + v.cidade}
                        v={v}
                        aberto={aberto === v.empregador + v.cidade}
                        onToggle={() =>
                          setAberto((a) =>
                            a === v.empregador + v.cidade
                              ? null
                              : v.empregador + v.cidade,
                          )
                        }
                      />
                    ))}
                  </ul>
                </LayoutGroup>
              ) : (
                <div className="sheet__vazio">
                  <p>Nenhum empregador neste estado na lista de {t}.</p>
                  {outras.length > 0 ? (
                    <p>
                      Teve vaga em{" "}
                      {outras.map((x, i) => (
                        <span key={x}>
                          {i > 0 && (i === outras.length - 1 ? " e " : ", ")}
                          <button type="button" onClick={() => setEscolhida(x)}>
                            {x} ({conta(x)})
                          </button>
                        </span>
                      ))}
                      . Vale perguntar à sua agência se esses empregadores
                      voltam.
                    </p>
                  ) : (
                    <p>
                      Nenhuma vaga nas quatro temporadas. Escolha um estado em
                      verde no mapa.
                    </p>
                  )}
                </div>
              )}
            </div>

            <footer className="sheet__pe">
              {(fontes.length
                ? fontes.map((f) => FONTES[f]).join(" e ")
                : "Listas de agências") +
                `, inverno ${t}. Salários e moradia mudam a cada temporada: confirme na job offer. Os logos são das próprias empresas e só identificam o local.`}
            </footer>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>,
    document.body,
  );
}
