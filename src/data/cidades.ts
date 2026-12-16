export type Cidade = {
  id: string;
  nome: string;
  estado: string;
  lat: number;
  lon: number;
  temporada: string;
  nota?: string;
};

/** Origem das rotas desenhadas no globo: Belo Horizonte (CNF). */
export const ORIGEM = { nome: "Belo Horizonte", lat: -19.92, lon: -43.94 };

/** Centro de "casa" do globo: EUA continental. */
export const CASA = { lat: 37, lon: -98 };

export const CIDADES: Cidade[] = [
  {
    id: "vail",
    nome: "Vail",
    estado: "Colorado",
    lat: 39.6403,
    lon: -106.3742,
    temporada: "Inverno 2026/27",
    nota: "Onde este site está sendo escrito",
  },
];
