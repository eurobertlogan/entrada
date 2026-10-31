/**
 * Motor de reconhecimento: três redes pequenas carregadas do próprio site.
 *
 * tiny_face_detector acha o rosto, face_landmark_68 marca os pontos e
 * face_recognition transforma o rosto alinhado em 128 números. Nada sai daqui.
 */

export interface Rosto {
  descritor: number[];
  caixa: { x: number; y: number; largura: number; altura: number };
  confianca: number;
}

type Fonte = HTMLImageElement | HTMLVideoElement | HTMLCanvasElement;

interface ApiFace {
  nets: {
    tinyFaceDetector: { loadFromUri: (uri: string) => Promise<void> };
    faceLandmark68Net: { loadFromUri: (uri: string) => Promise<void> };
    faceRecognitionNet: { loadFromUri: (uri: string) => Promise<void> };
  };
  TinyFaceDetectorOptions: new (opcoes: Record<string, number>) => unknown;
  detectSingleFace: (fonte: Fonte, opcoes: unknown) => ResultadoDeteccao;
  matchDimensions?: (canvas: unknown, fonte: unknown) => unknown;
}

interface ResultadoDeteccao {
  withFaceLandmarks: () => { withFaceDescriptor: () => Promise<AchadoFace | undefined> };
}

interface AchadoFace {
  descriptor: Float32Array;
  detection: { box: { x: number; y: number; width: number; height: number }; score: number };
}

let api: ApiFace | null = null;
let carregando: Promise<void> | null = null;

export function pronto(): boolean {
  return api !== null;
}

export function carregar(aoAndar?: (etapa: string, fracao: number) => void): Promise<void> {
  if (api) return Promise.resolve();
  if (carregando) return carregando;

  carregando = (async () => {
    const caminho = new URL("./vendor/face-api.esm.js", document.baseURI).href;
    aoAndar?.("carregando a biblioteca", 0.1);
    const modulo = (await import(/* @vite-ignore */ caminho)) as unknown as ApiFace;

    const base = new URL("./modelos", document.baseURI).href;
    aoAndar?.("detector de rosto", 0.3);
    await modulo.nets.tinyFaceDetector.loadFromUri(base);
    aoAndar?.("pontos do rosto", 0.6);
    await modulo.nets.faceLandmark68Net.loadFromUri(base);
    aoAndar?.("reconhecimento", 0.8);
    await modulo.nets.faceRecognitionNet.loadFromUri(base);

    api = modulo;
    aoAndar?.("pronto", 1);
  })();

  return carregando;
}

/** Lê um rosto da imagem ou do quadro da câmera. */
export async function lerRosto(fonte: Fonte, opcoes?: { tamanho?: number; minimo?: number }): Promise<Rosto | null> {
  if (!api) throw new Error("motor não carregado");
  const detector = new api.TinyFaceDetectorOptions({
    inputSize: opcoes?.tamanho ?? 416,
    scoreThreshold: opcoes?.minimo ?? 0.35,
  });
  const achado = await api.detectSingleFace(fonte, detector).withFaceLandmarks().withFaceDescriptor();
  if (!achado) return null;

  const caixa = achado.detection.box;
  return {
    descritor: Array.from(achado.descriptor),
    caixa: { x: caixa.x, y: caixa.y, largura: caixa.width, altura: caixa.height },
    confianca: achado.detection.score,
  };
}

/** Recorta o rosto em uma miniatura quadrada, para exibir no cadastro. */
export function miniatura(fonte: Fonte, caixa: Rosto["caixa"], tamanho = 160): string {
  const canvas = document.createElement("canvas");
  canvas.width = tamanho;
  canvas.height = tamanho;
  const contexto = canvas.getContext("2d");
  if (!contexto) return "";

  const lado = Math.max(caixa.largura, caixa.altura) * 1.35;
  const centroX = caixa.x + caixa.largura / 2;
  const centroY = caixa.y + caixa.altura / 2;
  const origemX = Math.max(0, centroX - lado / 2);
  const origemY = Math.max(0, centroY - lado / 2);
  const larguraFonte = "naturalWidth" in fonte ? fonte.naturalWidth : fonte.width;
  const alturaFonte = "naturalHeight" in fonte ? fonte.naturalHeight : fonte.height;

  contexto.drawImage(
    fonte,
    origemX,
    origemY,
    Math.min(lado, larguraFonte - origemX),
    Math.min(lado, alturaFonte - origemY),
    0,
    0,
    tamanho,
    tamanho,
  );
  return canvas.toDataURL("image/jpeg", 0.82);
}
