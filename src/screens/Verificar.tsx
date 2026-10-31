import { motion } from "motion/react";
import { Check, ScanFace, X } from "lucide-react";
import { useCallback, useEffect, useRef, useState } from "react";
import { Alert, AlertContent, AlertDescription, AlertTitle } from "@/components/motion/alert";
import { Avatar } from "@/components/motion/avatar-group";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/motion/card";
import { Botao, Selo, TituloPagina, tomDoResultado } from "@/components/ui/base";
import { ErroCamera, ligar, type Camera } from "@/lib/camera";
import { useLoja } from "@/lib/estado";
import { decidir, melhorMatch, type Achado } from "@/lib/limiar";
import * as motor from "@/lib/motor";
import type { Pessoa } from "@/lib/tipos";
import { cn } from "@/lib/utils";

interface Leitura {
  achado: Achado | null;
  pessoa: Pessoa | null;
  decisao: "liberado" | "desconhecido";
  confianca: number;
  qualidade: number;
  caixa: { x: number; y: number; largura: number; altura: number } | null;
}

export function Verificar() {
  const { pessoas, ajustes, registrar } = useLoja();
  const videoRef = useRef<HTMLVideoElement>(null);
  const cameraRef = useRef<Camera | null>(null);
  const lendoRef = useRef(false);

  const [estado, setEstado] = useState<string>("abrindo câmera");
  const [erro, setErro] = useState<string | null>(null);
  const [leitura, setLeitura] = useState<Leitura | null>(null);
  const [ocupado, setOcupado] = useState(false);

  const detectar = useCallback(async () => {
    const video = videoRef.current;
    if (!video || lendoRef.current || video.readyState < 2) return;
    if (!motor.pronto()) return;
    lendoRef.current = true;
    try {
      const rosto = await motor.lerRosto(video, { tamanho: 320, minimo: 0.4 });
      if (!rosto) {
        setLeitura(null);
        return;
      }

      const candidatos = pessoas.filter((pessoa) => pessoa.ativo).map((pessoa) => ({ id: pessoa.id, nome: pessoa.nome, descritores: pessoa.descritores }));
      const achado = melhorMatch(rosto.descritor, candidatos);
      const decisao = achado ? decidir(achado.distancia, ajustes.limiar) : "desconhecido";
      const pessoa = decisao === "liberado" && achado ? pessoas.find((item) => item.id === achado.id) ?? null : null;
      const confianca = achado ? Math.max(0.02, Math.min(1, 1 - achado.distancia / 0.9)) : 0;

      setLeitura({ achado, pessoa, decisao, confianca, qualidade: rosto.confianca, caixa: rosto.caixa });
    } finally {
      lendoRef.current = false;
    }
  }, [pessoas, ajustes.limiar]);

  useEffect(() => {
    const video = videoRef.current;
    if (!video) return;
    let ativo = true;

    void (async () => {
      try {
        setEstado("carregando motor");
        await motor.carregar();
        if (!ativo) return;
        setEstado("abrindo câmera");
        const camera = await ligar(video);
        if (!ativo) {
          camera.parar();
          return;
        }
        cameraRef.current = camera;
        setEstado("procurando rosto");
      } catch (falha) {
        if (!ativo) return;
        setErro(falha instanceof ErroCamera ? falha.message : "Não foi possível iniciar a leitura.");
        setEstado("indisponível");
      }
    })();

    const timer = setInterval(() => void detectar(), 500);

    return () => {
      ativo = false;
      clearInterval(timer);
      cameraRef.current?.parar();
      cameraRef.current = null;
    };
  }, [detectar]);

  async function registrarDecisao(resultado: "liberado" | "negado") {
    if (ocupado) return;
    setOcupado(true);
    try {
      await registrar({
        id: crypto.randomUUID(),
        pessoaId: leitura?.pessoa?.id ?? null,
        nome: leitura?.pessoa?.nome ?? null,
        quando: new Date().toISOString(),
        resultado,
        distancia: leitura?.achado?.distancia ?? null,
        confianca: leitura ? leitura.confianca : null,
        motivo: resultado === "negado" ? "decisão do operador" : null,
        origem: "verificacao",
      });
      setLeitura(null);
    } finally {
      setOcupado(false);
    }
  }

  const caixa = leitura?.caixa;

  return (
    <div>
      <TituloPagina
        titulo="Verificar"
        descricao="Olhe para a câmera. A decisão é registrada com hora e distância."
        acoes={
          <Botao onClick={() => (location.hash = "#/pessoas/nova")}>
            <ScanFace className="size-4" strokeWidth={1.7} />
            Cadastrar pessoa
          </Botao>
        }
      />

      <div className="grid gap-4 xl:grid-cols-[1.45fr_1fr]">
        <Card className="bg-card">
          <CardHeader className="flex items-center justify-between">
            <CardTitle className="text-[13.5px] font-semibold">Leitura ao vivo</CardTitle>
            <div className="flex items-center gap-2">
              <Selo>{ajustes.local}</Selo>
              <span className="text-[11.5px] text-muted-foreground">{estado}</span>
            </div>
          </CardHeader>
          <CardContent className="grid gap-3">
            <div className="relative aspect-[16/10] overflow-hidden rounded-xl bg-[#1a1813]">
              <video ref={videoRef} playsInline muted className="size-full object-cover" />
              <div className="pointer-events-none absolute inset-3.5 rounded-lg border border-dashed border-white/20" />
              {caixa ? (
                <motion.div
                  initial={false}
                  animate={{ left: caixa.x, top: caixa.y, width: caixa.largura, height: caixa.altura }}
                  transition={{ type: "spring", stiffness: 380, damping: 30 }}
                  className={cn("pointer-events-none absolute rounded-lg border-2", leitura?.decisao === "liberado" ? "border-ok" : "border-marca")}
                  style={{ boxShadow: "0 0 0 999px rgba(20,18,13,.28)" }}
                />
              ) : null}
              <div className="pointer-events-none absolute inset-x-3.5 top-1/2 h-px bg-gradient-to-r from-transparent via-marca/70 to-transparent" />
              {erro ? (
                <div className="absolute inset-0 grid place-content-center justify-items-center gap-1.5 px-6 text-center">
                  <ScanFace className="size-5 text-marca" />
                  <strong className="text-[14px] font-medium text-[#e9e4d8]">Câmera indisponível</strong>
                  <span className="max-w-[340px] text-[12px] text-[#b6ae9f]">{erro}</span>
                </div>
              ) : null}
            </div>
            <div className="flex items-center justify-between gap-3">
              <span className="text-[11.5px] text-muted-foreground">limiar {ajustes.limiar.toFixed(2)}</span>
              <span className="text-[11.5px] text-muted-foreground">{ajustes.provaDeVida ? "prova de vida ligada" : "prova de vida desligada"}</span>
            </div>
          </CardContent>
        </Card>

        <Card className="bg-card">
          <CardHeader className="flex items-center justify-between">
            <CardTitle className="text-[13.5px] font-semibold">Resultado</CardTitle>
            <a href="#/ajustes" className="text-[11.5px] text-muted-foreground hover:text-foreground">
              ajustar limiar
            </a>
          </CardHeader>
          <CardContent className="grid gap-4">
            {!leitura ? (
              <div className="grid place-items-center gap-1.5 py-10 text-center">
                <ScanFace className="size-6 text-muted-foreground/60" strokeWidth={1.4} />
                <strong className="text-[13px] font-medium">Nenhum rosto no quadro</strong>
                <span className="text-[12px] text-muted-foreground">Aproxime o rosto da câmera e mantenha boa luz.</span>
              </div>
            ) : (
              <>
                <div className="flex items-center gap-3">
                  {leitura.pessoa ? (
                    <Avatar name={leitura.pessoa.nome} src={leitura.pessoa.foto ?? undefined} size="lg" />
                  ) : (
                    <span className="grid size-10 place-items-center rounded-full bg-secondary text-[12px] text-muted-foreground">?</span>
                  )}
                  <div className="min-w-0">
                    <h3 className="truncate text-[15px] font-semibold">{leitura.pessoa?.nome ?? "Desconhecido"}</h3>
                    <p className="text-[12px] text-muted-foreground">
                      {leitura.achado ? `distância ${leitura.achado.distancia.toFixed(3)}` : "nenhuma correspondência"}
                    </p>
                  </div>
                  <div className="ml-auto">
                    <Selo tom={tomDoResultado(leitura.decisao)}>{leitura.decisao === "liberado" ? "liberado" : "sem match"}</Selo>
                  </div>
                </div>

                <div className="grid gap-2">
                  {[
                    ["confiança", Math.round(leitura.confianca * 100), leitura.decisao === "liberado" ? "ok" : "ruim"],
                    ["qualidade", Math.round(leitura.qualidade * 100), ""],
                  ].map(([rotulo, valor, cor]) => (
                    <div key={String(rotulo)} className="grid grid-cols-[74px_1fr_42px] items-center gap-2.5 text-[11.5px] text-muted-foreground">
                      <span>{rotulo}</span>
                      <span className="h-1.5 overflow-hidden rounded-full bg-secondary">
                        <motion.i
                          initial={{ width: 0 }}
                          animate={{ width: `${valor}%` }}
                          transition={{ type: "spring", stiffness: 160, damping: 24 }}
                          className={cn("block h-full rounded-full", cor === "ok" ? "bg-ok" : cor === "ruim" ? "bg-ruim" : "bg-muted-foreground")}
                        />
                      </span>
                      <span className="num text-right">{valor}%</span>
                    </div>
                  ))}
                </div>

                <div className="flex gap-2">
                  <Botao variante="principal" tamanho="grande" className="flex-1" disabled={ocupado || leitura.decisao !== "liberado"} onClick={() => void registrarDecisao("liberado")}>
                    <Check className="size-4" strokeWidth={2} />
                    Liberar
                  </Botao>
                  <Botao variante="perigo" tamanho="grande" className="flex-1" disabled={ocupado} onClick={() => void registrarDecisao("negado")}>
                    <X className="size-4" strokeWidth={2} />
                    Negar
                  </Botao>
                </div>
              </>
            )}

            {erro ? (
              <Alert variant="warning" defaultOpen>
                <AlertContent>
                  <AlertTitle>Sem câmera</AlertTitle>
                  <AlertDescription>Você ainda pode cadastrar pessoas com fotos e revisar os registros.</AlertDescription>
                </AlertContent>
              </Alert>
            ) : null}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
