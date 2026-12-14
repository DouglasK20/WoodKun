import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Os testes e2e sobem um servidor próprio com outra pasta de build (.next-e2e), para não
  // corromper a .next do `next dev` que estiver rodando
  distDir: process.env.NEXT_DIST_DIR || ".next",
};

export default nextConfig;
