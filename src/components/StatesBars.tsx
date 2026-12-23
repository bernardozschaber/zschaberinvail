import { EMPREGADORES, TEMPORADAS } from "@/data/estados";

const ULTIMA = TEMPORADAS[TEMPORADAS.length - 1];

const NOMES: Record<string, string> = {
  WI: "Wisconsin",
  CO: "Colorado",
  AZ: "Arizona",
  TN: "Tennessee",
  UT: "Utah",
  VA: "Virginia",
  ID: "Idaho",
  MI: "Michigan",
  MN: "Minnesota",
  MT: "Montana",
};

function barra(n: number, max: number, largura = 18) {
  const cheio = Math.round((n / max) * largura);
  return ["█".repeat(cheio), "░".repeat(largura - cheio)];
}

/** Gráfico de barras em ASCII: empregadores por estado, inverno 2025/26. */
export default function StatesBars() {
  const linhas = Object.entries(EMPREGADORES[ULTIMA])
    .sort((a, b) => b[1] - a[1])
    .slice(0, 10);
  const max = linhas[0][1];
  return (
    <figure className="bars">
      <figcaption>Empregadores por estado, inverno {ULTIMA}</figcaption>
      <pre
        aria-label={`Gráfico de barras: ${linhas.map(([uf, n]) => `${NOMES[uf] ?? uf} ${n}`).join(", ")}.`}
      >
        {linhas.map(([uf, n]) => {
          const [cheio, vazio] = barra(n, max);
          return (
            <span key={uf}>
              {(NOMES[uf] ?? uf).padEnd(11, " ")}{" "}
              <span className="bar">{cheio}</span>
              <span className="bar-empty">{vazio}</span> {n}
              {"\n"}
            </span>
          );
        })}
      </pre>
    </figure>
  );
}
