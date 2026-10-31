import { AnimatePresence, motion } from "motion/react";
import { ArrowLeft, ArrowRight, Camera as IconeCamera, Check, ImagePlus } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { Alert, AlertContent, AlertDescription } from "@/components/motion/alert";
import { Avatar } from "@/components/motion/avatar-group";
import { Breadcrumb, BreadcrumbItem, BreadcrumbLink, BreadcrumbList, BreadcrumbPage, BreadcrumbSeparator } from "@/components/motion/breadcrumb";
import { RadioGroup, RadioGroupItem } from "@/components/motion/radio";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/motion/card";
import { Input } from "@/components/motion/input";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/motion/tabs";
import { Botao, TituloPagina } from "@/components/ui/base";
import { ErroCamera, ligar, quadro, type Camera } from "@/lib/camera";
import { useLoja } from "@/lib/estado";
import * as motor from "@/lib/motor";
import type { TipoPessoa } from "@/lib/tipos";

const TIPOS: { valor: TipoPessoa; rotulo: string }[] = [
  { valor: "morador", rotulo: "Morador" },
  { valor: "aluno", rotulo: "Aluno" },
  { valor: "funcionario", rotulo: "Funcionário" },
  { valor: "visitante", rotulo: "Visitante" },
];

interface Captura {
  foto: string;
  descritor: number[];
}

export function Cadastro() {
  const { salvarPessoa } = useLoja();
  const videoRef = useRef<HTMLVideoElement>(null);
  const cameraRef = useRef<Camera | null>(null);

  const [passo, setPasso] = useState("dados");
  const [nome, setNome] = useState("");
  const [documento, setDocumento] = useState("");
  const [unidade, setUnidade] = useState("");
  const [tipo, setTipo] = useState<TipoPessoa>("morador");
  const [capturas, setCapturas] = useState<Captura[]>([]);
  const [estado, setEstado] = useState("carregando motor");
  const [camera, setCamera] = useState<Camera | null>(null);
  const [erro, setErro] = useState<string | null>(null);
  const [ocupado, setOcupado] = useState(false);
  const [salvando, setSalvando] = useState(false);

  useEffect(() => {
    if (passo !== "captura") return;
    const video = videoRef.current;
    if (!video) return;
    let ativo = true;

    void (async () => {
      try {
        await motor.carregar();
        if (!ativo) return;
        setEstado("abrindo câmera");
        const aberta = await ligar(video);
        if (!ativo) {
          aberta.parar();
          return;
        }
        cameraRef.current = aberta;
        setCamera(aberta);
        setEstado("câmera pronta");
      } catch (falha) {
        if (!ativo) return;
        setErro(falha instanceof ErroCamera ? falha.message : "Não foi possível abrir a câmera.");
        setEstado("sem câmera");
      }
    })();

    return () => {
      ativo = false;
      cameraRef.current?.parar();
      cameraRef.current = null;
      setCamera(null);
    };
  }, [passo]);

  async function capturar() {
    const video = videoRef.current;
    if (!video || ocupado) return;
    setOcupado(true);
    try {
      const tela = quadro(video);
      const rosto = await motor.lerRosto(tela, { tamanho: 416, minimo: 0.4 });
      if (!rosto) {
        setErro("Nenhum rosto no quadro. Centralize o rosto e tente de novo.");
        return;
      }
      setErro(null);
      setCapturas((lista) => [...lista, { foto: motor.miniatura(tela, rosto.caixa, 320), descritor: rosto.descritor }]);
    } finally {
      setOcupado(false);
    }
  }

  function usarFoto(arquivo: File) {
    const leitor = new FileReader();
    leitor.onload = () => {
      const imagem = new Image();
      imagem.onload = async () => {
        await motor.carregar();
        const rosto = await motor.lerRosto(imagem, { tamanho: 416, minimo: 0.4 });
        if (!rosto) {
          setErro("Não encontrei um rosto nessa foto.");
          return;
        }
        setErro(null);
        setCapturas((lista) => [...lista, { foto: motor.miniatura(imagem, rosto.caixa, 320), descritor: rosto.descritor }]);
      };
      imagem.src = String(leitor.result);
    };
    leitor.readAsDataURL(arquivo);
  }

  async function salvar() {
    if (!nome.trim() || capturas.length === 0) return;
    setSalvando(true);
    try {
      await salvarPessoa({
        id: crypto.randomUUID(),
        nome: nome.trim(),
        documento: documento.trim(),
        unidade: unidade.trim() || "sem unidade",
        tipo,
        foto: capturas[0]?.foto ?? null,
        descritores: capturas.map((captura) => captura.descritor),
        criadoEm: new Date().toISOString(),
        ativo: true,
      });
      location.hash = "#/pessoas";
    } finally {
      setSalvando(false);
    }
  }

  return (
    <div>
      <Breadcrumb className="mb-3">
        <BreadcrumbList>
          <BreadcrumbItem>
            <BreadcrumbLink href="#/pessoas">Pessoas</BreadcrumbLink>
          </BreadcrumbItem>
          <BreadcrumbSeparator />
          <BreadcrumbItem>
            <BreadcrumbPage>Nova pessoa</BreadcrumbPage>
          </BreadcrumbItem>
        </BreadcrumbList>
      </Breadcrumb>

      <TituloPagina
        titulo="Nova pessoa"
        descricao="Três capturas em ângulos diferentes bastam."
        acoes={<Botao onClick={() => (location.hash = "#/pessoas")}>Cancelar</Botao>}
      />

      <Tabs
        value={passo}
        onValueChange={(valor) => {
          if (valor === "dados") setPasso("dados");
          else if (valor === "captura" && nome.trim()) setPasso("captura");
          else if (valor === "revisao" && capturas.length > 0) setPasso("revisao");
        }}
        className="mb-5"
      >
        <TabsList>
          <TabsTrigger value="dados">Quem é</TabsTrigger>
          <TabsTrigger value="captura">Captura</TabsTrigger>
          <TabsTrigger value="revisao">Revisão</TabsTrigger>
        </TabsList>

        <TabsContent value="dados">
          <Card className="bg-card">
            <CardHeader>
              <CardTitle className="text-[13.5px] font-semibold">Quem é a pessoa</CardTitle>
            </CardHeader>
            <CardContent className="grid max-w-[640px] gap-4">
              <Input label="Nome completo" value={nome} onChange={setNome} placeholder="Nome completo" />
              <Input label="Documento" value={documento} onChange={setDocumento} placeholder="CPF ou matrícula" />
              <div className="grid gap-2">
                <span className="text-[12px] font-medium text-muted-foreground">Tipo</span>
                <RadioGroup value={tipo} onValueChange={(valor) => setTipo(valor as TipoPessoa)} orientation="horizontal" aria-label="Tipo de pessoa">
                  {TIPOS.map((item) => (
                    <RadioGroupItem key={item.valor} value={item.valor} label={item.rotulo} />
                  ))}
                </RadioGroup>
              </div>
              <Input label="Unidade ou observação" value={unidade} onChange={setUnidade} placeholder="Apto 302, turno manhã, visitante" />
              <div className="flex justify-end pt-1">
                <Botao variante="principal" tamanho="grande" disabled={!nome.trim()} onClick={() => setPasso("captura")}>
                  Continuar
                  <ArrowRight className="size-4" />
                </Botao>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="captura">
          <div className="grid gap-4 xl:grid-cols-[1.45fr_1fr]">
            <Card className="bg-card">
              <CardHeader className="flex items-center justify-between">
                <CardTitle className="text-[13.5px] font-semibold">{nome || "Sem nome"}</CardTitle>
                <span className="text-[11.5px] text-muted-foreground">{estado}</span>
              </CardHeader>
              <CardContent className="grid gap-3">
                <div className="relative aspect-[16/10] overflow-hidden rounded-xl bg-[#1a1813]">
                  <video ref={videoRef} playsInline muted className="size-full object-cover" />
                  <div className="pointer-events-none absolute inset-3.5 rounded-lg border border-dashed border-white/20" />
                  <div className="pointer-events-none absolute inset-x-3.5 top-1/2 h-px bg-gradient-to-r from-transparent via-marca/70 to-transparent" />
                  {!camera ? (
                    <div className="absolute inset-0 grid place-content-center justify-items-center gap-1.5 text-center">
                      <IconeCamera className="size-5 text-marca" />
                      <span className="max-w-[300px] px-6 text-[12px] text-[#b6ae9f]">
                        {erro ?? "Abrindo a câmera. Se não houver câmera, use uma foto."}
                      </span>
                    </div>
                  ) : null}
                </div>

                <div className="flex gap-2">
                  {[0, 1, 2].map((indice) => {
                    const captura = capturas[indice];
                    return (
                      <div key={indice} className="grid aspect-[4/3] flex-1 place-items-center overflow-hidden rounded-lg border border-dashed border-border bg-secondary/50">
                        {captura ? (
                          <img src={captura.foto} alt={`Captura ${indice + 1}`} className="size-full object-cover" />
                        ) : (
                          <span className="num text-[11px] text-muted-foreground">{indice + 1}</span>
                        )}
                      </div>
                    );
                  })}
                </div>

                <div className="flex flex-wrap items-center justify-between gap-2">
                  <label className="inline-flex h-9 cursor-pointer items-center gap-2 rounded-[10px] border border-border bg-card px-3.5 text-[13px] font-medium hover:bg-secondary">
                    <ImagePlus className="size-4" strokeWidth={1.7} />
                    Usar foto
                    <input
                      type="file"
                      accept="image/*"
                      className="hidden"
                      onChange={(evento) => {
                        const arquivo = evento.target.files?.[0];
                        if (arquivo) usarFoto(arquivo);
                        evento.target.value = "";
                      }}
                    />
                  </label>
                  <div className="flex gap-2">
                    <Botao variante="principal" tamanho="grande" disabled={!camera || ocupado} onClick={() => void capturar()}>
                      <IconeCamera className="size-4" strokeWidth={1.7} />
                      Capturar
                    </Botao>
                    <Botao tamanho="grande" disabled={capturas.length === 0} onClick={() => setPasso("revisao")}>
                      Revisar
                      <ArrowRight className="size-4" />
                    </Botao>
                  </div>
                </div>
              </CardContent>
            </Card>

            <Card className="h-fit bg-card">
              <CardHeader>
                <CardTitle className="text-[13.5px] font-semibold">Como capturar</CardTitle>
              </CardHeader>
              <CardContent className="grid gap-3 text-[12.5px] text-muted-foreground">
                <p>Olhe de frente para a câmera, depois vire levemente para a direita e para a esquerda.</p>
                <p>Evite contraluz e mantenha o rosto inteiro dentro da moldura.</p>
                <p className="num">{capturas.length} de 3 capturas</p>
                <AnimatePresence>
                  {erro ? (
                    <motion.div initial={{ opacity: 0, y: -4 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }}>
                      <Alert variant="warning" defaultOpen>
                        <AlertContent>
                          <AlertDescription>{erro}</AlertDescription>
                        </AlertContent>
                      </Alert>
                    </motion.div>
                  ) : null}
                </AnimatePresence>
              </CardContent>
            </Card>
          </div>
        </TabsContent>

        <TabsContent value="revisao">
          <Card className="bg-card">
            <CardHeader>
              <CardTitle className="text-[13.5px] font-semibold">Revisão</CardTitle>
            </CardHeader>
            <CardContent className="grid max-w-[640px] gap-4">
              <div className="flex items-center gap-3">
                <Avatar name={nome || "?"} src={capturas[0]?.foto} size="lg" />
                <div>
                  <strong className="block text-[15px] font-semibold">{nome}</strong>
                  <span className="text-[12px] text-muted-foreground">
                    {unidade || "sem unidade"} · {tipo}
                  </span>
                  <span className="block text-[11.5px] text-muted-foreground">
                    {capturas.length} {capturas.length === 1 ? "captura válida" : "capturas válidas"}
                  </span>
                </div>
              </div>
              <Alert variant="info" defaultOpen>
                <AlertContent>
                  <AlertDescription>
                    O rosto fica guardado como vetor matemático e uma miniatura, neste navegador. Nada é enviado.
                  </AlertDescription>
                </AlertContent>
              </Alert>
              <div className="flex justify-between pt-1">
                <Botao onClick={() => setPasso("captura")}>
                  <ArrowLeft className="size-4" />
                  Voltar
                </Botao>
                <Botao variante="principal" tamanho="grande" disabled={salvando || !nome.trim()} onClick={() => void salvar()}>
                  <Check className="size-4" strokeWidth={2} />
                  Salvar cadastro
                </Botao>
              </div>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
}
