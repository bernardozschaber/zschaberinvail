import fs from "node:fs";
import path from "node:path";
import matter from "gray-matter";

export type Doc = {
  slug: string;
  titulo: string;
  resumo: string;
  atualizado?: string;
  /** o guia em três frases */
  rapido: string[];
  body: string;
};

const ROOT = path.join(process.cwd(), "content");

export type Colecao = "guias" | "analises";

export function listDocs(colecao: Colecao): Doc[] {
  const dir = path.join(ROOT, colecao);
  return fs
    .readdirSync(dir)
    .filter((f) => f.endsWith(".md"))
    .sort()
    .map((f) => readDoc(colecao, f.replace(/\.md$/, "")));
}

export function readDoc(colecao: Colecao, slug: string): Doc {
  const raw = fs.readFileSync(path.join(ROOT, colecao, `${slug}.md`), "utf8");
  const { data, content } = matter(raw);
  return {
    slug,
    titulo: String(data.titulo ?? slug),
    resumo: String(data.resumo ?? ""),
    atualizado: data.atualizado ? String(data.atualizado) : undefined,
    rapido: (data.rapido as string[]) ?? [],
    body: content,
  };
}

/** Ordem de leitura dos guias: segue o caminho real do programa. */
export const ORDEM_GUIAS = [
  "00-checklist-completo",
  "placement-agreement",
  "ds-2019",
  "i-901-sevis",
  "visto-j1-ds160",
  "i-94",
  "ssn",
  "impostos",
];
