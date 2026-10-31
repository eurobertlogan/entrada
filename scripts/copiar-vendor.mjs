import { copyFileSync, mkdirSync, existsSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

/**
 * Copia a biblioteca e os três modelos usados para dentro de public/, para o
 * site funcionar offline e sem CDN.
 */

const raiz = join(dirname(fileURLToPath(import.meta.url)), "..");
const origem = join(raiz, "node_modules", "@vladmandic", "face-api");
const vendor = join(raiz, "public", "vendor");
const modelos = join(raiz, "public", "modelos");

mkdirSync(vendor, { recursive: true });
mkdirSync(modelos, { recursive: true });

copyFileSync(join(origem, "dist", "face-api.esm.js"), join(vendor, "face-api.esm.js"));
copyFileSync(join(origem, "LICENSE"), join(vendor, "LICENSE-face-api.txt"));

const usados = ["tiny_face_detector_model", "face_landmark_68_model", "face_recognition_model"];

for (const modelo of usados) {
  const manifesto = `${modelo}-weights_manifest.json`;
  const pesos = `${modelo}.bin`;
  for (const arquivo of [manifesto, pesos]) {
    const caminho = join(origem, "model", arquivo);
    if (!existsSync(caminho)) throw new Error(`modelo ausente: ${arquivo}`);
    copyFileSync(caminho, join(modelos, arquivo));
  }
  console.log(`modelo: ${modelo}`);
}

console.log("vendor pronto");
