/** Acesso à câmera com mensagens de erro em português. */

export interface Camera {
  stream: MediaStream;
  parar: () => void;
}

export class ErroCamera extends Error {}

export async function ligar(video: HTMLVideoElement): Promise<Camera> {
  if (!navigator.mediaDevices?.getUserMedia) {
    throw new ErroCamera("Este navegador não expõe a câmera.");
  }

  let stream: MediaStream;
  try {
    stream = await navigator.mediaDevices.getUserMedia({
      video: { facingMode: "user", width: { ideal: 1280 }, height: { ideal: 720 } },
      audio: false,
    });
  } catch (erro) {
    const nome = (erro as DOMException).name;
    if (nome === "NotAllowedError") throw new ErroCamera("Permissão de câmera negada. Libere no cadeado da barra de endereço.");
    if (nome === "NotFoundError") throw new ErroCamera("Nenhuma câmera encontrada neste aparelho.");
    throw new ErroCamera("Não foi possível abrir a câmera.");
  }

  video.srcObject = stream;
  video.muted = true;
  video.playsInline = true;
  await video.play().catch(() => undefined);

  return {
    stream,
    parar: () => {
      for (const faixa of stream.getTracks()) faixa.stop();
      video.srcObject = null;
    },
  };
}

/** Desenha o quadro atual do vídeo em um canvas, para recortar a miniatura. */
export function quadro(video: HTMLVideoElement): HTMLCanvasElement {
  const canvas = document.createElement("canvas");
  canvas.width = video.videoWidth || 640;
  canvas.height = video.videoHeight || 480;
  const contexto = canvas.getContext("2d");
  contexto?.drawImage(video, 0, 0, canvas.width, canvas.height);
  return canvas;
}
