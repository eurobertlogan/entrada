import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { centroide, confianca, decidir, dispersao, distancia, melhorMatch } from "../lib/limiar.js";

const vetor = (...valores: number[]) => valores;

describe("distancia", () => {
  it("é zero para o mesmo vetor", () => {
    assert.equal(distancia([1, 2, 3], [1, 2, 3]), 0);
  });

  it("segue o teorema de Pitágoras", () => {
    assert.equal(distancia([0, 0], [3, 4]), 5);
  });

  it("recusa vetores de tamanhos diferentes", () => {
    assert.throws(() => distancia([1, 2], [1]), /tamanhos diferentes/);
  });
});

describe("centroide", () => {
  it("fica no meio do conjunto", () => {
    assert.deepEqual(centroide([vetor(0, 0), vetor(2, 4)]), [1, 2]);
  });

  it("recusa conjunto vazio", () => {
    assert.throws(() => centroide([]), /sem vetores/);
  });

  it("recusa vetores de tamanhos diferentes", () => {
    assert.throws(() => centroide([vetor(1, 2), vetor(1)]), /tamanhos diferentes/);
  });
});

describe("melhorMatch", () => {
  const galeria = [
    { id: "a", nome: "Ana", descritores: [vetor(0, 0), vetor(0.1, 0)] },
    { id: "b", nome: "Bia", descritores: [vetor(5, 5)] },
  ];

  it("escolhe a captura mais próxima, não a primeira", () => {
    const achado = melhorMatch(vetor(0.05, 0), galeria);
    assert.equal(achado?.id, "a");
    assert.ok((achado?.distancia ?? 1) < 0.1);
  });

  it("devolve null sem galeria", () => {
    assert.equal(melhorMatch(vetor(1, 1), []), null);
  });
});

describe("decidir", () => {
  it("libera no limite exato", () => {
    assert.equal(decidir(0.55, 0.55), "liberado");
  });

  it("recusa acima do limite", () => {
    assert.equal(decidir(0.56, 0.55), "desconhecido");
  });

  it("trata distância inválida como desconhecido", () => {
    assert.equal(decidir(Number.NaN, 0.55), "desconhecido");
  });
});

describe("confianca", () => {
  it("é máxima na distância zero", () => {
    assert.equal(confianca(0, 0.55), 1);
  });

  it("zera quando a distância passa da escala", () => {
    assert.equal(confianca(0.9, 0.55), 0);
  });

  it("cai conforme a distância cresce", () => {
    assert.ok(confianca(0.2, 0.55) > confianca(0.4, 0.55));
  });
});

describe("dispersao", () => {
  it("é zero com menos de duas capturas", () => {
    assert.equal(dispersao([vetor(1, 1)]), 0);
  });

  it("mede a média dos pares", () => {
    assert.equal(dispersao([vetor(0, 0), vetor(3, 4)]), 5);
  });
});
