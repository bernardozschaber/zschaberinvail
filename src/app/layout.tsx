import type { Metadata } from "next";
import { GeistSans } from "geist/font/sans";
import { GeistMono } from "geist/font/mono";
import { GeistPixelSquare } from "geist/font/pixel";
import { Suspense } from "react";
import PhaseNav, { PhaseMenu, type MenuFase } from "@/components/PhaseNav";
import { listFases } from "@/lib/fases";
import { readDoc } from "@/lib/content";
import "./globals.css";

export const metadata: Metadata = {
  title: "zschaberinvail · Work and Travel",
  description:
    "O Work and Travel em seis fases: mapa de vagas, missões e guias curtos, por quem está fazendo o programa.",
};

/* etiqueta curta e verbo de cada documento, para as colunas do menu */
const ETIQUETA: Record<string, [string, string]> = {
  "00-checklist-completo": ["Checklist", "Abrir o checklist"],
  "placement-agreement": ["Placement Agreement", "Abrir o guia"],
  "ds-2019": ["DS-2019", "Abrir o guia"],
  "i-901-sevis": ["I-901", "Abrir o guia"],
  "visto-j1-ds160": ["Visto J-1", "Abrir o guia"],
  "i-94": ["I-94", "Abrir o guia"],
  ssn: ["SSN", "Abrir o guia"],
  impostos: ["Impostos", "Abrir o guia"],
  "vagas-2024-2026": ["Vagas", "Comparar as vagas"],
};

function menu(): { fases: MenuFase[]; donoPorRota: Record<string, string> } {
  const donoPorRota: Record<string, string> = {};
  const fases = listFases().map((f) => {
    const docs = [
      ...f.guias.map((s) => ["guias", s] as const),
      ...f.analises.map((s) => ["analises", s] as const),
    ].map(([c, s]) => {
      const href = `/${c}/${s}`;
      donoPorRota[href] ??= f.slug;
      const [tag, acao] = ETIQUETA[s] ?? [readDoc(c, s).titulo, "Abrir"];
      return { href, tag, texto: readDoc(c, s).resumo, acao };
    });
    const { slug, numero, nome, titulo, resumo } = f;
    const tarefas = f.secoes.flatMap((x) => x.tarefas.map((t) => t.id));
    return { slug, numero, nome, titulo, resumo, docs, tarefas };
  });
  return { fases, donoPorRota };
}

export default function RootLayout({ children }: LayoutProps<"/">) {
  const { fases, donoPorRota } = menu();
  return (
    <html
      lang="pt-BR"
      className={`${GeistSans.variable} ${GeistMono.variable} ${GeistPixelSquare.variable}`}
    >
      <body>
        <a className="skip" href="#conteudo">
          Pular para o conteúdo
        </a>
        <div className="janela">
          <header className="site-header">
            <Suspense
              fallback={
                <PhaseMenu
                  fases={fases}
                  donoPorRota={donoPorRota}
                  ativa={null}
                />
              }
            >
              <PhaseNav fases={fases} donoPorRota={donoPorRota} />
            </Suspense>
          </header>
          <main id="conteudo">{children}</main>
          <footer className="site-footer">
            <p>
              Projeto independente, por quem está fazendo o programa. A Fase 0
              tem um link de indicação. Siga sempre as orientações oficiais do
              seu sponsor.
            </p>
            <a href="https://www.instagram.com/zschaberinvail/" target="_blank" rel="noreferrer">
              @zschaberinvail
            </a>
          </footer>
        </div>
      </body>
    </html>
  );
}
