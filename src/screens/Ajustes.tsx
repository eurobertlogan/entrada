import { AnimatePresence, motion } from "motion/react";
import { ChevronDown, Download, Eraser, FlaskConical, Save, ShieldCheck } from "lucide-react";
import { useState } from "react";
import {
  AdaptiveStepper,
  AdaptiveStepperDecrement,
  AdaptiveStepperIncrement,
  AdaptiveStepperValue,
} from "@/components/motion/adaptive-stepper";
import { Alert, AlertContent, AlertDescription, AlertTitle } from "@/components/motion/alert";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/motion/card";
import { Collapsible, CollapsibleContent, CollapsibleIndicator, CollapsibleTrigger } from "@/components/motion/collapsible";
import { Tooltip } from "@/components/motion/tooltip";
import { Input } from "@/components/motion/input";
import { Switch } from "@/components/motion/switch";
import { Botao, Selo, TituloPagina } from "@/components/ui/base";
import * as db from "@/lib/db";
import { useLoja } from "@/lib/estado";
import type { Ajustes as Configuracao, Evento, Pessoa } from "@/lib/tipos";

const NOMES = [
  ["Marina Alves", "Apto 302", "morador"],
  ["Rafael Costa", "Apto 1201", "morador"],
  ["Bianca Souza", "Unidade Centro", "aluno"],
  ["Diego Martins", "Turno manhã", "funcionario"],
  ["Helena Prado", "Apto 704", "morador"],
  ["Caio Ferreira", "Unidade Sul", "aluno"],
  ["Lúcia Ramos", "Turno tarde", "funcionario"],
  ["Otávio Lima", "Visitante", "visitante"],
] as const;

function vetorAleatorio(semente: number): number[] {
  let estado = semente;
  return Array.from({ length: 128 }, () => {
    estado = (estado * 1664525 + 1013904223) % 4294967296;
    return (estado / 4294967296) * 0.6 + 0.2;
  });
}

function Aviso({ texto, tom = "ok" }: { texto: string; tom?: "ok" | "ruim" }) {
  return (
    <AnimatePresence>
      <motion.div
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        exit={{ opacity: 0 }}
        className={`fixed bottom-24 left-1/2 z-50 -translate-x-1/2 rounded-[10px] px-3.5 py-2.5 text-[12.5px] text-white shadow-lg lg:bottom-8 ${
          tom === "ok" ? "bg-primary" : "bg-[#7d2b26]"
        }`}
      >
        {texto}
      </motion.div>
    </AnimatePresence>
  );
}

export function Ajustes() {
  const { ajustes, pessoas, salvarAjustes, apagarTudo, recarregar } = useLoja();
  const [form, setForm] = useState<Configuracao>(ajustes);
  const [aviso, setAviso] = useState<{ texto: string; tom: "ok" | "ruim" } | null>(null);
  const [confirmar, setConfirmar] = useState(false);

  function mostrar(texto: string, tom: "ok" | "ruim" = "ok") {
    setAviso({ texto, tom });
    setTimeout(() => setAviso(null), 3000);
  }

  async function carregarExemplo() {
    if (pessoas.length > 0) {
      mostrar("Já existem dados. Apague tudo antes de carregar o exemplo.", "ruim");
      return;
    }

    const lista: Pessoa[] = NOMES.map(([nome, unidade, tipo], indice) => ({
      id: crypto.randomUUID(),
      nome,
      documento: "",
      unidade,
      tipo,
      foto: null,
      descritores: [vetorAleatorio(indice + 7), vetorAleatorio(indice + 41), vetorAleatorio(indice + 97)],
      criadoEm: new Date(Date.now() - (indice + 1) * 86_400_000).toISOString(),
      ativo: true,
    }));

    for (const pessoa of lista) await db.salvarPessoa(pessoa);

    const movimentos = [7, 9, 6, 8, 5, 9, 6];
    let indice = 0;

    for (let dia = 0; dia < movimentos.length; dia += 1) {
      const quantidade = movimentos[dia] ?? 6;
      for (let n = 0; n < quantidade; n += 1) {
        const pessoa = lista[indice % lista.length];
        indice += 1;
        if (!pessoa) continue;

        const quando = new Date();
        quando.setDate(quando.getDate() - dia);
        quando.setHours(7 + ((n * 3 + dia) % 12), (n * 17) % 60, (n * 7) % 60, 0);
        if (quando.getTime() > Date.now()) quando.setTime(Date.now() - (n + 1) * 240_000);

        const sorteio = (indice * 37) % 10;
        const resultado: Evento["resultado"] = sorteio < 7 ? "liberado" : sorteio < 9 ? "desconhecido" : "negado";
        const distancia = resultado === "liberado" ? 0.28 + (indice % 7) * 0.02 : 0.62 + (indice % 9) * 0.02;

        await db.registrarEvento({
          id: crypto.randomUUID(),
          pessoaId: resultado === "desconhecido" ? null : pessoa.id,
          nome: resultado === "desconhecido" ? null : pessoa.nome,
          quando: quando.toISOString(),
          resultado,
          distancia,
          confianca: resultado === "desconhecido" ? null : Math.max(0.1, 1 - distancia / 0.88),
          motivo: null,
          origem: "verificacao",
        });
      }
    }

    await recarregar();
    mostrar("Dados de exemplo carregados");
    location.hash = "#/painel";
  }

  function exportar() {
    const conteudo = db.exportar(pessoas, [], ajustes);
    const url = URL.createObjectURL(new Blob([conteudo], { type: "application/json" }));
    const link = document.createElement("a");
    link.href = url;
    link.download = "entrada.json";
    link.click();
    URL.revokeObjectURL(url);
    mostrar("Arquivo exportado");
  }

  return (
    <div>
      <TituloPagina
        titulo="Ajustes"
        descricao="Limiar, operação e dados deste navegador."
        acoes={
          <>
            <Selo>local</Selo>
            <Selo>
              {pessoas.length} {pessoas.length === 1 ? "pessoa" : "pessoas"}
            </Selo>
          </>
        }
      />

      <div className="grid gap-4 xl:grid-cols-2">
        <Card className="bg-card">
          <CardHeader>
            <CardTitle className="text-[13.5px] font-semibold">Reconhecimento</CardTitle>
          </CardHeader>
          <CardContent className="grid gap-4">
            <div className="grid gap-2">
              <div className="flex items-center justify-between">
                <div className="grid gap-0.5">
                  <Tooltip content="Quanto menor, mais rígida a comparação. 0.55 libera a mesma pessoa e recusa rostos diferentes nos testes do projeto." side="top">
                    <strong className="w-fit cursor-help text-[13px] font-medium underline decoration-dotted decoration-muted-foreground/40 underline-offset-4">
                      Limiar de decisão
                    </strong>
                  </Tooltip>
                  <span className="text-[12px] text-muted-foreground">Distância máxima para considerar a mesma pessoa.</span>
                </div>
                <span className="num rounded-md bg-secondary px-2 py-1 text-[12px]">{form.limiar.toFixed(2)}</span>
              </div>
              <input
                type="range"
                min={0.3}
                max={0.8}
                step={0.01}
                value={form.limiar}
                onChange={(evento) => setForm({ ...form, limiar: Number(evento.target.value) })}
                className="h-6 w-full accent-primary"
                aria-label="Limiar de decisão"
              />
              <div className="flex justify-between text-[10.5px] text-muted-foreground">
                <span>rígido 0.30</span>
                <span>permissivo 0.80</span>
              </div>
            </div>

            <div className="flex items-center justify-between gap-4 border-t border-border pt-4">
              <div className="grid gap-0.5">
                <strong className="text-[13px] font-medium">Prova de vida</strong>
                <span className="text-[12px] text-muted-foreground">Exigir piscar antes de liberar. Reservado no formato, ainda não implementado.</span>
              </div>
              <Tooltip content="Reservado no formato do evento, mas ainda não há detecção de piscada nesta versão." side="top">
                <span>
                  <Switch checked={form.provaDeVida} onCheckedChange={(valor) => setForm({ ...form, provaDeVida: valor })} ariaLabel="Prova de vida" disabled />
                </span>
              </Tooltip>
            </div>
            <div className="flex justify-end border-t border-border pt-4">
              <Botao
                onClick={() => {
                  void salvarAjustes(form).then(() => mostrar("Ajustes salvos"));
                }}
              >
                <Save className="size-4" strokeWidth={1.7} />
                Salvar
              </Botao>
            </div>
          </CardContent>
        </Card>

        <Card className="bg-card">
          <CardHeader>
            <CardTitle className="text-[13.5px] font-semibold">Operação</CardTitle>
          </CardHeader>
          <CardContent className="grid gap-4">
            <Input label="Identificação do ponto" value={form.local} onChange={(valor) => setForm({ ...form, local: valor })} />
            <div className="flex items-center justify-between gap-4">
              <div className="grid gap-0.5">
                <strong className="text-[13px] font-medium">Retenção dos registros</strong>
                <span className="text-[12px] text-muted-foreground">Dias até o histórico ser limpo.</span>
              </div>
              <div className="flex items-center gap-2">
                <AdaptiveStepper value={form.retencaoDias} onValueChange={(valor) => setForm({ ...form, retencaoDias: valor })} min={7} max={365} step={7} aria-label="Dias de retenção">
                  <AdaptiveStepperDecrement />
                  <AdaptiveStepperValue />
                  <AdaptiveStepperIncrement />
                </AdaptiveStepper>
                <span className="text-[12px] text-muted-foreground">dias</span>
              </div>
            </div>
            <div className="flex justify-end border-t border-border pt-4">
              <Botao
                variante="principal"
                onClick={() => {
                  void salvarAjustes(form).then(() => mostrar("Ajustes salvos"));
                }}
              >
                <Save className="size-4" strokeWidth={1.7} />
                Salvar
              </Botao>
            </div>
          </CardContent>
        </Card>

        <Collapsible defaultOpen className="rounded-2xl border border-border bg-card xl:col-span-2">
          <CollapsibleTrigger className="flex w-full items-center justify-between gap-3 px-4.5 py-4 text-left">
            <span className="text-[13.5px] font-semibold">Dados</span>
            <CollapsibleIndicator className="text-muted-foreground">
              <ChevronDown className="size-4" />
            </CollapsibleIndicator>
          </CollapsibleTrigger>
          <CollapsibleContent contentClassName="grid gap-4 px-4.5 pb-4">
            <Alert variant="info" defaultOpen>
              <AlertContent>
                <AlertTitle>Nada sai deste navegador</AlertTitle>
                <AlertDescription>
                  Cadastros, vetores e registros ficam no IndexedDB. Exporte um JSON antes de apagar, não existe cópia em servidor.
                </AlertDescription>
              </AlertContent>
            </Alert>
            <div className="flex flex-wrap items-center gap-2">
              <Botao onClick={exportar}>
                <Download className="size-4" strokeWidth={1.7} />
                Exportar JSON
              </Botao>
              <Botao onClick={() => void carregarExemplo()}>
                <FlaskConical className="size-4" strokeWidth={1.7} />
                Carregar exemplo
              </Botao>
              <Botao variante="perigo" className="ml-auto" onClick={() => setConfirmar(true)}>
                <Eraser className="size-4" strokeWidth={1.7} />
                Apagar tudo
              </Botao>
            </div>
          </CollapsibleContent>
        </Collapsible>

        <Collapsible className="rounded-2xl border border-border bg-card xl:col-span-2">
          <CollapsibleTrigger className="flex w-full items-center justify-between gap-3 px-4.5 py-4 text-left">
            <span className="text-[13.5px] font-semibold">Sobre</span>
            <CollapsibleIndicator className="text-muted-foreground">
              <ChevronDown className="size-4" />
            </CollapsibleIndicator>
          </CollapsibleTrigger>
          <CollapsibleContent contentClassName="px-4.5 pb-4">
            <div className="flex flex-wrap gap-8">
              {[
                ["motor", "tiny face detector + 128d"],
                ["processamento", "no navegador"],
                ["armazenamento", "indexeddb"],
                ["versão", "0.1.0"],
              ].map(([rotulo, valor]) => (
                <div key={rotulo} className="grid gap-0.5">
                  <span className="text-[10.5px] tracking-[0.04em] text-muted-foreground uppercase">{rotulo}</span>
                  <span className="mono text-[12px]">{valor}</span>
                </div>
              ))}
            </div>
            <div className="mt-4 flex items-center gap-2 text-[11.5px] text-muted-foreground">
              <ShieldCheck className="size-4" strokeWidth={1.7} />
              LGPD: finalidade definida, aviso na portaria e alternativa de acesso sem biometria.
            </div>
          </CollapsibleContent>
        </Collapsible>
      </div>

      <AnimatePresence>{aviso ? <Aviso texto={aviso.texto} tom={aviso.tom} /> : null}</AnimatePresence>

      <AnimatePresence>
        {confirmar ? (
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="fixed inset-0 z-50 grid place-items-center bg-black/35 p-5">
            <motion.div initial={{ y: 10, opacity: 0 }} animate={{ y: 0, opacity: 1 }} className="w-full max-w-[420px] rounded-2xl bg-card p-5 shadow-xl">
              <h2 className="text-[15px] font-semibold">Apagar todos os dados?</h2>
              <p className="mt-1 text-[13px] text-muted-foreground">
                Remove cadastros, vetores e registros deste navegador. Não existe cópia em servidor, então não tem como desfazer.
              </p>
              <div className="mt-5 flex justify-end gap-2">
                <Botao onClick={() => setConfirmar(false)}>Cancelar</Botao>
                <Botao
                  variante="perigo"
                  onClick={() => {
                    void apagarTudo().then(() => {
                      setConfirmar(false);
                      mostrar("Dados apagados");
                    });
                  }}
                >
                  Apagar definitivamente
                </Botao>
              </div>
            </motion.div>
          </motion.div>
        ) : null}
      </AnimatePresence>
    </div>
  );
}
