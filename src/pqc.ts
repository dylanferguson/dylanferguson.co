export interface CloudflareTrace {
  colo?: string;
  http?: string;
  kex?: string;
  sni?: string;
  tls?: string;
}

export interface SealCopy {
  primary: string;
  secondary: string;
}

const POST_QUANTUM_KEX = /mlkem|kyber/i;
const MLKEM_LEVEL = /mlkem(\d+)/i;

export function parseCloudflareTrace(body: string): CloudflareTrace {
  const trace: CloudflareTrace = {};

  for (const rawLine of body.split(/\r?\n/)) {
    const idx = rawLine.indexOf("=");
    if (idx === -1) continue;

    const key = rawLine.slice(0, idx).trim();
    const value = rawLine.slice(idx + 1).trim();
    if (!value) continue;

    switch (key) {
      case "colo":
      case "http":
      case "kex":
      case "sni":
      case "tls":
        trace[key] = value;
        break;
    }
  }

  return trace;
}

export function isPostQuantumKex(kex: string | undefined): boolean {
  return Boolean(kex && POST_QUANTUM_KEX.test(kex));
}

export function formatPostQuantumDetails(trace: CloudflareTrace): string {
  return [
    trace.tls,
    trace.kex,
    trace.sni === "encrypted" ? "ECH" : undefined,
    trace.http,
    trace.colo,
  ]
    .filter(Boolean)
    .join(" · ");
}

export function formatPostQuantumTitle(trace: CloudflareTrace): string {
  const details = formatPostQuantumDetails(trace);
  return details
    ? `Post-quantum key exchange: ${details}`
    : "Post-quantum key exchange";
}

export function postQuantumSealForTheme(
  themeId: string | undefined,
  kex?: string,
): SealCopy {
  switch (themeId) {
    case "cs-professor": {
      const level = kex?.match(MLKEM_LEVEL)?.[1];
      return {
        primary: level ? `ML-KEM-${level}` : "ML-KEM",
        secondary: "FIPS 203",
      };
    }
    case "geocities":
      return {
        primary: "Quantum",
        secondary: "SECURED!!",
      };
    default:
      return {
        primary: "Quantum",
        secondary: "SECURED",
      };
  }
}
