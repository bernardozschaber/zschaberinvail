import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import Agencia from "@/components/Agencia";
import Missoes from "@/components/Missoes";
import StatesBars from "@/components/StatesBars";
import { listFases, readFase } from "@/lib/fases";
import { readDoc } from "@/lib/content";

export function generateStaticParams() {
  return listFases().map((f) => ({ slug: f.slug }));
}

export async function generateMetadata({ params }: PageProps<"/fases/[slug]">): Promise<Metadata> {
  const { slug } = await params;
  const f = readFase(slug);
  return { title: `Fase ${f.numero}: ${f.nome} · zschaberinvail`, description: f.resumo };
}

export default async function FasePage({ params }: PageProps<"/fases/[slug]">) {
  const { slug } = await params;
  const fases = listFases();
  const i = fases.findIndex((f) => f.slug === slug);
  if (i < 0) notFound();
  const fase = fases[i];
  const anterior = fases[i - 1];
  const proxima = fases[i + 1];
  const docs = [
    ...fase.guias.map((s) => ({ ...readDoc("guias", s), href: `/guias/${s}` })),
    ...fase.analises.map((s) => ({ ...readDoc("analises", s), href: `/analises/${s}` })),
  ];

  return (
    <article className="phase">
      <header className="phase__head">
        <p className="phase__num" aria-hidden="true">
          {String(fase.numero).padStart(2, "0")}
        </p>
        <div>
          <h1 className="phase__title">
            <span className="sr-only">Fase {fase.numero}: </span>
            {fase.titulo}
          </h1>
          <p className="phase__resumo">{fase.resumo}</p>
        </div>
      </header>

      <div className="phase__grid">
        <Missoes numero={fase.numero} nome={fase.nome} secoes={fase.secoes} />

        <aside className="phase__docs" aria-labelledby="docs">
          {fase.numero === 0 && <Agencia />}
          <h2 id="docs" className="phase__label">
            Guias desta fase
          </h2>
          <ul>
            {docs.map((d) => (
              <li key={d.href}>
                <Link href={d.href} className="doclink">
                  <span className="doclink__title">{d.titulo}</span>
                  <span className="doclink__desc">{d.resumo}</span>
                </Link>
              </li>
            ))}
          </ul>
          {fase.analises.includes("vagas-2024-2026") && <StatesBars />}
        </aside>
      </div>

      <nav className="phase__pager" aria-label="Outras fases">
        {anterior ? (
          <Link href={`/fases/${anterior.slug}`} className="pager pager--prev">
            <span>Fase {anterior.numero}</span>
            {anterior.nome}
          </Link>
        ) : (
          <span />
        )}
        {proxima && (
          <Link href={`/fases/${proxima.slug}`} className="pager pager--next">
            <span>Fase {proxima.numero}</span>
            {proxima.nome}
          </Link>
        )}
      </nav>
    </article>
  );
}
