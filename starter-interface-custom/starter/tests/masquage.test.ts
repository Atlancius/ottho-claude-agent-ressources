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

  // Valeurs fabriquées par morceaux : aucune n'est une vraie clé, et aucun scanner ne doit y croire.
  const suite = (n: number) => "aB3dE5gH7jK9mN1pQ".repeat(5).slice(0, n);
  const secrets: [string, string][] = [
    ["jeton GitHub à droits fins", "github" + "_pat_" + suite(40)],
    ["clé Google", "AI" + "za" + suite(35)],
    ["identifiant AWS", "AK" + "IA" + "ABCDEFGHIJKLMNOP"],
    ["jeton Hugging Face", "h" + "f_" + suite(34)],
    ["jeton d'application Slack", "xa" + "pp-1-" + suite(30)],
    ["jeton de bot Telegram", "1234567890" + ":" + suite(35)],
    ["jeton JWT", "ey" + "J" + suite(20) + "." + suite(24) + "." + suite(30)],
    ["mot de passe en français", "Mot de passe : " + "Tulipe-42"],
    ["mot de passe en minuscules", "password: " + "Tulipe-42"],
    ["clé d'API en minuscules", '"api_key": "' + "Tulipe-4242" + '"'],
  ];
  test.each(secrets)("masque : %s", (_nom, secret) => {
    const masque = masquerSecrets(`Voici ${secret} fin`);
    const valeur = secret.split(" ").at(-1)?.replaceAll('"', "") ?? secret;
    expect(masque).toContain(MASQUE);
    expect(masque).not.toContain(valeur);
    expect(masque).toEndWith("fin");
  });

  test("masque les identifiants d'une adresse de base de données, pas l'hôte", () => {
    const masque = masquerSecrets("DSN postgres://" + "agent" + ":" + "Tulipe-42" + "@db.exemple.fr/base");
    expect(masque).not.toContain("Tulipe-42");
    expect(masque).toContain("db.exemple.fr/base");
  });

  test("masque une clé privée, même coupée avant la fin", () => {
    const debut = "-----BEGIN " + "OPENSSH PRIVATE KEY-----";
    expect(masquerSecrets(`Fichier :\n${debut}\n${suite(30)}\n${suite(20)}`)).toBe(`Fichier :\n${MASQUE}`);
  });

  test.each([
    "Le secret : une pâte froide et un four très chaud.",
    "Tokens : 3000 en entrée, 120 en sortie.",
    "Ouvre https://exemple.fr:8443/page puis lance basic-tests à 10:30.",
    "Change ton mot de passe :\nouvre les réglages.",
  ])("laisse intacte : %s", (phrase) => {
    expect(masquerSecrets(phrase)).toBe(phrase);
  });

  test("laisse une phrase normale intacte", () => {
    const phrase = "La boutique ouvre demain à 6 h 30, fraisier pour 12 personnes.";
    expect(masquerSecrets(phrase)).toBe(phrase);
  });
});
