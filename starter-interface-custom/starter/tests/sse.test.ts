import { describe, expect, test } from "bun:test";
import { analyserSse, creerDecoupeurSse, lireFluxSse, type MessageSse } from "../src/shared/sse";

describe("lecteur SSE", () => {
  test("lit id, event et data, ignore les commentaires keepalive", () => {
    const messages = analyserSse(': open\n\nid: 0\ndata: {"event":"message.delta"}\n\n: keepalive\n\nevent: hermes.tool.progress\ndata: {"tool":"terminal"}\n\n');
    expect(messages).toEqual([
      { event: null, data: '{"event":"message.delta"}', id: "0" },
      { event: "hermes.tool.progress", data: '{"tool":"terminal"}', id: null },
    ]);
  });

  test("assemble les data sur plusieurs lignes et accepte les fins de ligne CRLF", () => {
    expect(analyserSse("data: ligne 1\r\ndata: ligne 2\r\n\r\n")).toEqual([{ event: null, data: "ligne 1\nligne 2", id: null }]);
  });

  test("recolle un message coupé au milieu d'une ligne", () => {
    const recus: MessageSse[] = [];
    const d = creerDecoupeurSse((m) => recus.push(m));
    d.pousser('data: {"delta":"Bon');
    expect(recus).toHaveLength(0);
    d.pousser('jour"}\n');
    d.pousser("\n");
    expect(recus).toEqual([{ event: null, data: '{"delta":"Bonjour"}', id: null }]);
  });

  test("lit un flux d'octets découpé n'importe où", async () => {
    const texte = "data: un\n\ndata: deux\n\n";
    const octets = new TextEncoder().encode(texte);
    const flux = new ReadableStream<Uint8Array>({
      start(c) {
        for (const o of octets) c.enqueue(new Uint8Array([o]));
        c.close();
      },
    });
    const lus: string[] = [];
    for await (const m of lireFluxSse(flux)) lus.push(m.data);
    expect(lus).toEqual(["un", "deux"]);
  });
});
