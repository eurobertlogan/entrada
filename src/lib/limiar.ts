/**
 * Regras de comparação de rostos, sem DOM e sem dependência.
 *
 * O descritor é um vetor de 128 números. Duas fotos da mesma pessoa geram
 * vetores próximos, pessoas diferentes geram vetores distantes. A distância
 * euclidiana é a mesma que o modelo foi treinado para separar.
 */

export interface Candidato {
  id: string;
  nome: string;
  descritores: number[][];
}

export interface Achado {
  id: string;
  nome: string;
  distancia: number;
}

export function distancia(a: readonly number[], b: readonly number[]): number {
  if (a.length !== b.length) throw new Error("vetores de tamanhos diferentes");
  let soma = 0;
  for (let i = 0; i < a.length; i += 1) {
    const diferenca = (a[i] ?? 0) - (b[i] ?? 0);
    soma += diferenca * diferenca;
  }
  return Math.sqrt(soma);
}

/** Centro do conjunto de capturas: reduz ruído de uma foto ruim isolada. */
export function centroide(vetores: readonly number[][]): number[] {
  if (vetores.length === 0) throw new Error("sem vetores");
  const primeiro = vetores[0];
  if (!primeiro) throw new Error("sem vetores");
  const soma = new Array<number>(primeiro.length).fill(0);
  for (const vetor of vetores) {
    if (vetor.length !== primeiro.length) throw new Error("vetores de tamanhos diferentes");
    for (let i = 0; i < vetor.length; i += 1) soma[i] = (soma[i] ?? 0) + (vetor[i] ?? 0);
  }
  return soma.map((valor) => valor / vetores.length);
}

/**
 * Procura o candidato mais próximo comparando com cada captura e ficando com a
 * menor distância. Comparar com o centroide também funciona, mas a menor
 * distância erra menos quando a pessoa mudou de ângulo ou de luz.
 */
export function melhorMatch(descritor: readonly number[], galeria: readonly Candidato[]): Achado | null {
  let melhor: Achado | null = null;
  for (const pessoa of galeria) {
    for (const referencia of pessoa.descritores) {
      const d = distancia(descritor, referencia);
      if (!melhor || d < melhor.distancia) melhor = { id: pessoa.id, nome: pessoa.nome, distancia: d };
    }
  }
  return melhor;
}

export type Decisao = "liberado" | "desconhecido";

/** Limiar menor significa mais rígido: menos falso positivo, mais falso negativo. */
export function decidir(d: number, limiar: number): Decisao {
  if (!Number.isFinite(d)) return "desconhecido";
  return d <= limiar ? "liberado" : "desconhecido";
}

/** Confiança de 0 a 1 derivada da distância, só para exibição. */
export function confianca(d: number, limiar: number): number {
  const escala = limiar * 1.6;
  const valor = 1 - d / escala;
  return Math.max(0, Math.min(1, valor));
}

/** Média de distância entre capturas da mesma pessoa, para calibrar o limiar. */
export function dispersao(vetores: readonly number[][]): number {
  if (vetores.length < 2) return 0;
  let soma = 0;
  let pares = 0;
  for (let i = 0; i < vetores.length; i += 1) {
    for (let j = i + 1; j < vetores.length; j += 1) {
      const a = vetores[i];
      const b = vetores[j];
      if (!a || !b) continue;
      soma += distancia(a, b);
      pares += 1;
    }
  }
  return pares ? soma / pares : 0;
}
