import fs from "node:fs";
import path from "node:path";
import matter from "gray-matter";

export type Tarefa = { id: string; titulo: string; detalhe?: string };
/** um bloco "##" da fase: missões para marcar e/ou um texto curto */
export type Secao = { titulo: string; tarefas: Tarefa[]; texto: string };

export type Fase = {
  slug: string;
  numero: number;
  nome: string;
  titulo: string;
  resumo: string;
  guias: string[];
  analises: string[];
  secoes: Secao[];
};

const DIR = path.join(process.cwd(), "content", "fases");

export function listFases(): Fase[] {
  return fs
    .readdirSync(DIR)
    .filter((f) => f.endsWith(".md"))
    .map((f) => readFase(f.replace(/\.md$/, "")))
    .sort((a, b) => a.numero - b.numero);
}

const slugar = (s: string) =>
  s
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");

/** Missão no markdown: "- [ ] Título :: detalhe opcional". */
function lerSecoes(slug: string, body: string): Secao[] {
  return body
    .split(/^## /m)
    .slice(1)
    .map((bloco) => {
      const [titulo, ...linhas] = bloco.split("\n");
      const ehTarefa = (l: string) => l.startsWith("- [ ] ");
      return {
        titulo: titulo.trim(),
        tarefas: linhas.filter(ehTarefa).map((l) => {
          const [t, detalhe] = l.slice(6).split(" :: ");
          return { id: `${slug}/${slugar(t)}`, titulo: t, detalhe };
        }),
        texto: linhas
          .filter((l) => !ehTarefa(l))
          .join("\n")
          .trim(),
      };
    });
}

export function readFase(slug: string): Fase {
  const { data, content } = matter(
    fs.readFileSync(path.join(DIR, `${slug}.md`), "utf8"),
  );
  return {
    slug,
    numero: Number(data.numero),
    nome: String(data.nome),
    titulo: String(data.titulo),
    resumo: String(data.resumo ?? ""),
    guias: (data.guias as string[]) ?? [],
    analises: (data.analises as string[]) ?? [],
    secoes: lerSecoes(slug, content),
  };
}

export function faseDoGuia(slug: string): Fase | undefined {
  return listFases().find(
    (f) => f.guias.includes(slug) || f.analises.includes(slug),
  );
}
