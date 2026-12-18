type PlaceholderProps = {
  titulo: string;
  descricao: string;
};

// Casca da issue #5: prova de que o toolchain renderiza. Some quando a primeira
// tela real do domínio entrar (#36..#41).
export function Placeholder({ titulo, descricao }: PlaceholderProps) {
  return (
    <section className="flex flex-col gap-2">
      <h1 className="text-2xl font-semibold">{titulo}</h1>
      <p className="text-muted-foreground text-sm">{descricao}</p>
    </section>
  );
}
