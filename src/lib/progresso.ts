"use client";

import { useSyncExternalStore } from "react";

/* Missões marcadas. Moram só no navegador de quem usa: nada é enviado. */
const CHAVE = "zschaberinvail:missoes";
const VAZIO: ReadonlySet<string> = new Set();
let atual: ReadonlySet<string> | null = null;
const ouvintes = new Set<() => void>();

function ler(): ReadonlySet<string> {
  if (atual) return atual;
  try {
    atual = new Set(JSON.parse(localStorage.getItem(CHAVE) ?? "[]") as string[]);
  } catch {
    atual = VAZIO;
  }
  return atual;
}

function gravar(s: ReadonlySet<string>) {
  atual = s;
  try {
    localStorage.setItem(CHAVE, JSON.stringify([...s]));
  } catch {
    // modo privado: o progresso vale só para esta visita
  }
  ouvintes.forEach((f) => f());
}

export function alternar(id: string) {
  const s = new Set(ler());
  if (!s.delete(id)) s.add(id);
  gravar(s);
}

export function limpar(ids: string[]) {
  gravar(new Set([...ler()].filter((x) => !ids.includes(x))));
}

function assinar(f: () => void) {
  const outraAba = (e: StorageEvent) => {
    if (e.key !== CHAVE) return;
    atual = null;
    f();
  };
  ouvintes.add(f);
  window.addEventListener("storage", outraAba);
  return () => {
    ouvintes.delete(f);
    window.removeEventListener("storage", outraAba);
  };
}

export const useFeitas = () => useSyncExternalStore(assinar, ler, () => VAZIO);
