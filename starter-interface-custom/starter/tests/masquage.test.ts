import { describe, expect, test } from "bun:test";
import { MASQUE, masquerSecrets } from "../src/shared/masquage";

describe("masquage des secrets avant la voix", () => {
  test("masque une clé de fournisseur, un Bearer et une ligne de .env", () => {
    const texte = [
      "Ta clé est sk-abcdefghijklmnop1234 et",
      "Authorization: Bearer abcdefghijklmnopqrstuvwx",
      "API_SERVER_KEY=9f8e7d6c5b4a",
    ].join("\n");
    const masque = masquerSecrets(texte);
    expect(masque).not.toContain("sk-abcdefghijklmnop1234");
    expect(masque).not.toContain("abcdefghijklmnopqrstuvwx");
    expect(masque).not.toContain("9f8e7d6c5b4a");
    expect(masque).toContain(MASQUE);
  });

  test("masque une longue suite hexadécimale", () => {
    expect(masquerSecrets("jeton 0123456789abcdef0123456789abcdef fin")).toBe(`jeton ${MASQUE} fin`);
  });

  test("laisse une phrase normale intacte", () => {
    const phrase = "La Boulangerie Durand ouvre demain à 6 h 30, fraisier pour 12 personnes.";
    expect(masquerSecrets(phrase)).toBe(phrase);
  });
});
