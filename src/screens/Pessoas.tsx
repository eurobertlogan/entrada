import { AnimatePresence, motion } from "motion/react";
import { SearchX, Trash2, UserPlus, X } from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import { Alert, AlertContent, AlertDescription, AlertTitle } from "@/components/motion/alert";
import { Avatar } from "@/components/motion/avatar-group";
import { BottomSheet } from "@/components/motion/bottom-sheet";
import { Card } from "@/components/motion/card";
import { Input } from "@/components/motion/input";
import { MultiSelect, MultiSelectContent, MultiSelectItem, MultiSelectList, MultiSelectTrigger } from "@/components/motion/multi-select";
import { Tooltip } from "@/components/motion/tooltip";
import { Botao, Selo, TituloPagina, dataCurta } from "@/components/ui/base";
import { useLoja } from "@/lib/estado";
import type { Pessoa } from "@/lib/tipos";

const TIPOS = [
  { valor: "morador", rotulo: "Morador" },
  { valor: "aluno", rotulo: "Aluno" },
  { valor: "funcionario", rotulo: "Funcionário" },
  { valor: "visitante", rotulo: "Visitante" },
];

function Detalhe({ pessoa, aoFechar }: { pessoa: Pessoa; aoFechar: () => void }) {
  const { removerPessoa } = useLoja();
  return (
    <div className="grid gap-4">
      <div className="flex items-center gap-3">
        <Avatar name={pessoa.nome} src={pessoa.foto ?? undefined} size="lg" />
        <div className="min-w-0">
          <strong className="block truncate text-[15px] font-semibold">{pessoa.nome}</strong>
          <span className="text-[12px] text-muted-foreground">
            {pessoa.unidade} · {pessoa.tipo}
          </span>
          <span className="block text-[11.5px] text-muted-foreground">{pessoa.documento || "sem documento"}</span>
        </div>
      </div>

      <div className="grid grid-cols-3 gap-3 border-t border-border pt-3">
        {[
          ["capturas", String(pessoa.descritores.length)],
          ["cadastro", dataCurta(pessoa.criadoEm)],
          ["estado", pessoa.ativo ? "ativo" : "inativo"],
        ].map(([rotulo, valor]) => (
          <div key={rotulo} className="grid gap-0.5">
            <span className="text-[10.5px] tracking-[0.04em] text-muted-foreground uppercase">{rotulo}</span>
            <span className="num text-[13px]">{valor}</span>
          </div>
        ))}
      </div>

      {pessoa.foto ? <img src={pessoa.foto} alt={`Rosto de ${pessoa.nome}`} className="aspect-[4/3] w-full rounded-xl object-cover" /> : null}

      {pessoa.descritores.length < 3 ? (
        <Alert variant="warning" defaultOpen>
          <AlertContent>
            <AlertTitle>Poucas capturas</AlertTitle>
            <AlertDescription>Menos de três capturas reduz a precisão. Recapture em outro ângulo.</AlertDescription>
          </AlertContent>
        </Alert>
      ) : null}

      <div className="flex justify-end gap-2 border-t border-border pt-3">
        <Botao variante="perigo" onClick={() => void removerPessoa(pessoa.id).then(aoFechar)}>
          <Trash2 className="size-4" strokeWidth={1.7} />
          Remover
        </Botao>
        <Botao onClick={aoFechar}>Fechar</Botao>
      </div>
    </div>
  );
}

function Modal({ pessoa, aoFechar }: { pessoa: Pessoa; aoFechar: () => void }) {
  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      onClick={aoFechar}
      className="fixed inset-0 z-50 grid place-items-center bg-black/35 p-5 backdrop-blur-[2px]"
    >
      <motion.div
        initial={{ opacity: 0, y: 10, scale: 0.99 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        exit={{ opacity: 0, y: 6, scale: 0.99 }}
        transition={{ type: "spring", stiffness: 320, damping: 30 }}
        onClick={(evento) => evento.stopPropagation()}
        className="w-full max-w-[460px] overflow-hidden rounded-2xl bg-card shadow-[0_20px_60px_rgba(24,22,18,.22)]"
      >
        <div className="flex items-center justify-between border-b border-border px-5 py-3.5">
          <h2 className="text-[15px] font-semibold">Cadastro</h2>
          <Botao variante="fantasma" tamanho="icone" onClick={aoFechar} aria-label="Fechar">
            <X className="size-4" />
          </Botao>
        </div>
        <div className="p-5">
          <Detalhe pessoa={pessoa} aoFechar={aoFechar} />
        </div>
      </motion.div>
    </motion.div>
  );
}

export function Pessoas({ buscaInicial = "" }: { buscaInicial?: string }) {
  const { pessoas, carregando } = useLoja();
  const [busca, setBusca] = useState(buscaInicial);
  const [tipos, setTipos] = useState<string[]>([]);
  const [aberta, setAberta] = useState<Pessoa | null>(null);
  const [estreito, setEstreito] = useState(() => window.matchMedia("(max-width: 639px)").matches);

  useEffect(() => {
    const consulta = window.matchMedia("(max-width: 639px)");
    const aoMudar = () => setEstreito(consulta.matches);
    consulta.addEventListener("change", aoMudar);
    return () => consulta.removeEventListener("change", aoMudar);
  }, []);

  const filtradas = useMemo(() => {
    const termo = busca.trim().toLowerCase();
    return pessoas.filter((pessoa) => {
      const combinaTermo = !termo || pessoa.nome.toLowerCase().includes(termo) || pessoa.documento.toLowerCase().includes(termo);
      const combinaTipo = tipos.length === 0 || tipos.includes(pessoa.tipo);
      return combinaTermo && combinaTipo;
    });
  }, [pessoas, busca, tipos]);

  return (
    <div>
      <TituloPagina
        titulo="Pessoas"
        descricao="Rostos autorizados a entrar."
        acoes={
          <Botao variante="principal" onClick={() => (location.hash = "#/pessoas/nova")}>
            <UserPlus className="size-4" strokeWidth={1.8} />
            Nova pessoa
          </Botao>
        }
      />

      <div className="mb-4 flex flex-wrap items-center gap-2.5">
        <div className="w-full max-w-[300px]">
          <Input value={busca} onChange={setBusca} placeholder="Buscar por nome ou documento" leftIcon={<SearchX className="size-4" />} aria-label="Buscar pessoa" />
        </div>
        <div className="w-[220px]">
          <MultiSelect value={tipos} onValueChange={setTipos}>
            <MultiSelectTrigger>
              <span className="truncate text-[13px]">
                {tipos.length === 0
                  ? "Todos os tipos"
                  : tipos.map((valor) => TIPOS.find((item) => item.valor === valor)?.rotulo ?? valor).join(", ")}
              </span>
            </MultiSelectTrigger>
            <MultiSelectContent>
              <MultiSelectList>
                {TIPOS.map((item) => (
                  <MultiSelectItem key={item.valor} value={item.valor} textValue={item.rotulo}>
                    {item.rotulo}
                  </MultiSelectItem>
                ))}
              </MultiSelectList>
            </MultiSelectContent>
          </MultiSelect>
        </div>
        <span className="num ml-auto text-[11.5px] text-muted-foreground">
          {filtradas.length} de {pessoas.length}
        </span>
      </div>

      {!carregando && pessoas.length === 0 ? (
        <Alert variant="info" defaultOpen>
          <AlertContent>
            <AlertTitle>Nenhum rosto cadastrado</AlertTitle>
            <AlertDescription>Cadastre a primeira pessoa para o motor começar a reconhecer.</AlertDescription>
          </AlertContent>
        </Alert>
      ) : filtradas.length === 0 ? (
        <div className="grid place-items-center gap-2 rounded-2xl border border-dashed border-border py-14 text-center">
          <SearchX className="size-6 text-muted-foreground/60" strokeWidth={1.4} />
          <strong className="text-[13px] font-medium">Nada encontrado</strong>
          <span className="text-[12px] text-muted-foreground">Ajuste a busca ou o filtro de tipo.</span>
        </div>
      ) : (
        <motion.div layout className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-3">
          <AnimatePresence initial={false}>
            {filtradas.map((pessoa, indice) => (
              <motion.div
                key={pessoa.id}
                layout
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0, transition: { delay: Math.min(indice * 0.02, 0.18) } }}
                exit={{ opacity: 0, scale: 0.98 }}
              >
                <Card interactive className="bg-card" onClick={() => setAberta(pessoa)}>
                  <div className="flex items-center gap-3 px-4 py-3.5">
                    <Avatar name={pessoa.nome} src={pessoa.foto ?? undefined} />
                    <div className="min-w-0 flex-1">
                      <strong className="block truncate text-[13.5px] font-medium">{pessoa.nome}</strong>
                      <span className="block truncate text-[11.5px] text-muted-foreground">
                        {pessoa.unidade} · {pessoa.tipo}
                      </span>
                    </div>
                    <div className="grid justify-items-end gap-1">
                      <Tooltip content="Cada captura é um vetor de 128 números. Três ângulos diferentes aumentam a precisão." side="left">
                        <span>
                          <Selo tom={pessoa.descritores.length >= 3 ? "ok" : "atencao"}>{pessoa.descritores.length} capturas</Selo>
                        </span>
                      </Tooltip>
                      <span className="text-[10.5px] text-muted-foreground">{dataCurta(pessoa.criadoEm)}</span>
                    </div>
                  </div>
                </Card>
              </motion.div>
            ))}
          </AnimatePresence>
        </motion.div>
      )}

      {estreito ? (
        <BottomSheet
          open={aberta !== null}
          onOpenChange={(aberto) => {
            if (!aberto) setAberta(null);
          }}
          title={aberta?.nome}
          description={aberta ? `${aberta.unidade} · ${aberta.tipo}` : undefined}
          snapPoints={[0.62, 0.92]}
        >
          {aberta ? <Detalhe pessoa={aberta} aoFechar={() => setAberta(null)} /> : null}
        </BottomSheet>
      ) : (
        <AnimatePresence>{aberta ? <Modal pessoa={aberta} aoFechar={() => setAberta(null)} /> : null}</AnimatePresence>
      )}
    </div>
  );
}
