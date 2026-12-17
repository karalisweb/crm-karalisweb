import type { NextConfig } from "next";
import pkg from "./package.json";

const nextConfig: NextConfig = {
  // v3.170: il controllo dei tipi lo fa deploy-rapido.sh sul Mac prima di pubblicare: sul server finiva la memoria (17/12).
  typescript: { ignoreBuildErrors: process.env.TIPI_GIA_CONTROLLATI === "1" },
  // Una sola fonte per la versione mostrata nell'app: package.json.
  env: { NEXT_PUBLIC_APP_VERSION: pkg.version },
  // node:sqlite e un modulo interno di Node: non va impacchettato.
  serverExternalPackages: ['node:sqlite'],
  // Output standalone per Docker
  output: "standalone",
  // playwright-core legge browsers.json da disco (non con require): il tracing di Next
  // non lo vede e nello standalone manca → il fotografo fallisce. Lo copiamo intero.
  outputFileTracingIncludes: {
    "/**": ["./node_modules/playwright-core/**/*"],
  },

  // Disabilita powered by header
  poweredByHeader: false,

  // Ottimizzazioni immagini.
  // Allowlist esplicita degli host: niente "**", che trasformerebbe l'Image
  // Optimizer in un open-proxy (vettore SSRF/DoS). Aggiungere qui eventuali
  // nuovi host immagine al bisogno.
  images: {
    remotePatterns: [
      { protocol: "https", hostname: "i.ytimg.com" },
      { protocol: "https", hostname: "img.youtube.com" },
      { protocol: "https", hostname: "*.googleusercontent.com" },
      { protocol: "https", hostname: "*.gstatic.com" },
    ],
  },

  // v3.152.2-v3.153 (Alessio, 9/12): «Passi di oggi» → «Relazioni» → «Sviluppo LinkedIn». I vecchi link funzionano.
  async redirects() {
    return [
      { source: "/passi", destination: "/sviluppo-linkedin", permanent: true },
      { source: "/relazioni", destination: "/sviluppo-linkedin", permanent: true },
    ];
  },

  // Security headers
  async headers() {
    return [
      {
        source: "/(.*)",
        headers: [
          { key: "X-Content-Type-Options", value: "nosniff" },
          { key: "X-Frame-Options", value: "DENY" },
          { key: "X-XSS-Protection", value: "1; mode=block" },
          { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
          // HSTS: forza HTTPS per 2 anni (il sito è sempre dietro TLS sul proxy).
          {
            key: "Strict-Transport-Security",
            value: "max-age=63072000; includeSubDomains; preload",
          },
          // Disabilita API potenti non usate dall'app.
          {
            key: "Permissions-Policy",
            value: "camera=(), microphone=(), geolocation=(), interest-cohort=()",
          },
          // Content-Security-Policy: ultima linea di difesa contro XSS/clickjacking.
          // Baseline compatibile con Next (script/style inline ammessi); immagini,
          // font, iframe e media solo via HTTPS. object/base-uri/form-action blindati.
          // NB: irrigidire a nonce per gli script inline è un hardening futuro.
          {
            key: "Content-Security-Policy",
            value: [
              "default-src 'self'",
              "base-uri 'self'",
              "object-src 'none'",
              "frame-ancestors 'none'",
              "form-action 'self'",
              "script-src 'self' 'unsafe-inline' 'unsafe-eval'",
              "style-src 'self' 'unsafe-inline'",
              "img-src 'self' data: blob: https:",
              "font-src 'self' data:",
              "connect-src 'self' https:",
              "frame-src 'self' https:",
              "media-src 'self' https: blob:",
            ].join("; "),
          },
        ],
      },
    ];
  },
};

export default nextConfig;
