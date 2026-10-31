export type TipoPessoa = "morador" | "aluno" | "funcionario" | "visitante";
export type Resultado = "liberado" | "negado" | "desconhecido";

export interface Pessoa {
  id: string;
  nome: string;
  documento: string;
  unidade: string;
  tipo: TipoPessoa;
  /** Miniatura do rosto em data URL, opcional. */
  foto: string | null;
  /** Vetores de 128 dimensões, um por captura do cadastro. */
  descritores: number[][];
  criadoEm: string;
  ativo: boolean;
}

export interface Evento {
  id: string;
  pessoaId: string | null;
  nome: string | null;
  quando: string;
  resultado: Resultado;
  distancia: number | null;
  confianca: number | null;
  motivo: string | null;
  origem: "verificacao" | "manual";
}

export interface Ajustes {
  /** Distância máxima para considerar a mesma pessoa. Menor é mais rígido. */
  limiar: number;
  /** Exige piscar antes de liberar. */
  provaDeVida: boolean;
  /** Dias que os registros ficam guardados. */
  retencaoDias: number;
  local: string;
}

export const AJUSTES_INICIAIS: Ajustes = {
  limiar: 0.55,
  provaDeVida: true,
  retencaoDias: 90,
  local: "Portaria principal",
};
