import Link from "next/link";
import AsciiGlobe from "@/components/AsciiGlobe";
import PixelReveal from "@/components/PixelReveal";
import { ORDEM_GUIAS, readDoc } from "@/lib/content";

/* Temporada 2025/26: empregadores por estado (lista pública de uma agência). */
const ESTADOS_2526: [string, number][] = [
  ["Wisconsin", 9],
  ["Colorado", 4],
  ["Arizona", 3],
  ["Tennessee", 3],
  ["Utah", 3],
  ["Virginia", 3],
  ["Idaho", 2],
  ["Michigan", 2],
  ["Minnesota", 2],
  ["Montana", 2],
];

function barra(n: number, max: number, largura = 18) {
  const cheio = Math.round((n / max) * largura);
  return "█".repeat(cheio) + "░".repeat(largura - cheio);
}

export default function Home() {
  const guias = ORDEM_GUIAS.map((slug) => readDoc("guias", slug));
  const max = ESTADOS_2526[0][1];

  return (
    <>
      <section className="hero">
        <div className="hero__copy">
          <PixelReveal
            as="h1"
            className="hero__title"
            text="Do Brasil para o inverno americano, sem adivinhar."
            delay={150}
            duration={900}
          />
          <p className="hero__lede">
            Guias e análises independentes sobre o Work and Travel, escritos por um participante da
            temporada 2026/27 em Vail, Colorado.
          </p>
          <div className="hero__actions">
            <Link className="btn btn--solid" href="/guias/00-checklist-completo">
              Abrir o checklist
            </Link>
            <Link className="btn" href="/analises/vagas-2024-2026">
              Comparar vagas
            </Link>
          </div>
        </div>
        <div className="hero__globe">
          <AsciiGlobe />
        </div>
      </section>

      <section className="route" id="guias" aria-labelledby="guias-titulo">
        <header className="section-head">
          <h2 id="guias-titulo">O caminho, documento por documento</h2>
          <p>
            Cada etapa do programa na ordem em que ela acontece, do contrato com o empregador até a
            declaração de impostos na volta.
          </p>
        </header>
        <ol className="route__list">
          {guias.map((g, i) => (
            <li key={g.slug} className="route__item">
              <Link href={`/guias/${g.slug}`} className="route__link">
                <span className="route__step" aria-hidden="true">
                  {String(i + 1).padStart(2, "0")}
                </span>
                <span className="route__body">
                  <span className="route__title">{g.titulo}</span>
                  <span className="route__desc">{g.resumo}</span>
                </span>
              </Link>
            </li>
          ))}
        </ol>
      </section>

      <section className="season" aria-labelledby="temporada-titulo">
        <div className="season__text">
          <h2 id="temporada-titulo">Menos vagas, mesmo salário</h2>
          <p>
            Em 2025/26 a lista pública de uma agência trouxe 48 empregadores, contra 76 na temporada
            anterior. O salário mediano quase não mudou: cerca de US$ 14,70 por hora. Quem decide
            cedo escolhe melhor.
          </p>
          <p>
            <Link className="text-link" href="/analises/vagas-2024-2026">
              Ver o ranking por saldo líquido
            </Link>
          </p>
        </div>
        <figure className="season__chart">
          <figcaption>Empregadores por estado, inverno 2025/26</figcaption>
          <pre aria-label="Gráfico de barras: Wisconsin lidera com 9 empregadores, seguido por Colorado com 4.">
            {ESTADOS_2526.map(([uf, n]) => {
              const b = barra(n, max);
              const cheio = b.replace(/░/g, "");
              return (
                <span key={uf}>
                  {uf.padEnd(11, " ")} <span className="bar">{cheio}</span>
                  <span className="bar-empty">{b.slice(cheio.length)}</span> {n}
                  {"\n"}
                </span>
              );
            })}
          </pre>
        </figure>
      </section>
    </>
  );
}
