import { createHash } from "node:crypto";
import { describe, expect, it } from "vitest";
import { conParametri, leggiRichiesta, metadatiRisorsa, pkceGiusto, richiestaDiAccesso, ritornoAmmesso, ritornoDopoLAccesso, taglia, versioneDaUsare } from "../regole";

const b64 = (b: Buffer) => b.toString("base64").replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
const verificatore = "a".repeat(43) + "-._~xyz";
const sfida = b64(createHash("sha256").update(verificatore).digest());
const BASE = "https://crm.karalisdemo.it";

describe("connettore: regole", () => {
  it("ammette solo i ritorni di Claude in https", () => {
    expect(ritornoAmmesso("https://claude.ai/api/mcp/auth_callback")).toBe(true);
    expect(ritornoAmmesso("https://claude.com/x")).toBe(true);
    expect(ritornoAmmesso("http://claude.ai/x")).toBe(false);
    expect(ritornoAmmesso("https://claude.ai.evil.com/x")).toBe(false);
    expect(ritornoAmmesso("https://user@claude.ai/x")).toBe(false);
    expect(ritornoAmmesso("https://claude.ai:8443/x")).toBe(false);
    expect(ritornoAmmesso(42)).toBe(false);
  });

  it("PKCE: solo S256 e verificatore giusto", () => {
    expect(pkceGiusto(verificatore, sfida)).toBe(true);
    expect(pkceGiusto(verificatore + "x", sfida)).toBe(false);
    expect(pkceGiusto("corto", sfida)).toBe(false);
    expect(pkceGiusto(verificatore, null)).toBe(false);
  });

  it("legge la richiesta di permesso", () => {
    const giusta = { response_type: "code", client_id: "abc", redirect_uri: "https://claude.ai/cb", code_challenge: sfida, code_challenge_method: "S256", state: "s1" };
    const r = leggiRichiesta(giusta, BASE);
    expect(r.ok && r.richiesta.state).toBe("s1");
    expect(leggiRichiesta({ ...giusta, code_challenge_method: "plain" }, BASE).ok).toBe(false);
    expect(leggiRichiesta({ ...giusta, redirect_uri: "https://evil.com/cb" }, BASE).ok).toBe(false);
    expect(leggiRichiesta({ ...giusta, resource: `${BASE}/api/mcp/` }, BASE).ok).toBe(true);
    expect(leggiRichiesta({ ...giusta, resource: "https://altro.it/mcp" }, BASE).ok).toBe(false);
  });

  it("dopo l'accesso si torna solo a /collega", () => {
    expect(ritornoDopoLAccesso("/collega?client_id=1")).toBe("/collega?client_id=1");
    expect(ritornoDopoLAccesso("/leads")).toBeNull();
    expect(ritornoDopoLAccesso("//evil.com")).toBeNull();
  });

  it("metadati, intestazione, versioni, tetto", () => {
    expect(metadatiRisorsa(BASE).resource).toBe(`${BASE}/api/mcp`);
    expect(richiestaDiAccesso(BASE, "invalid_token")).toContain('error="invalid_token"');
    expect(versioneDaUsare("2025-06-18")).toBe("2025-06-18");
    expect(versioneDaUsare("1999-01-01")).toBe("2025-11-25");
    expect(taglia("x".repeat(20), 10)).toContain("TAGLIATO");
    expect(conParametri("https://claude.ai/cb?a=1", { code: "c", state: null })).toBe("https://claude.ai/cb?a=1&code=c");
  });
});
