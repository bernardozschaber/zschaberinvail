import type { NextConfig } from "next";

// `npm run build:pages` gera o site estático para bernardozschaber.me/zschaberinvail
const pages = process.env.PAGES === "1";
const basePath = pages ? "/zschaberinvail" : "";

const nextConfig: NextConfig = {
  // esconde a bolinha "N" do modo de desenvolvimento (erros ainda aparecem)
  devIndicators: false,
  // <img> não recebe o basePath sozinho
  env: { NEXT_PUBLIC_BASE_PATH: basePath },
  ...(pages && {
    output: "export",
    basePath,
    trailingSlash: true,
  }),
};

export default nextConfig;
