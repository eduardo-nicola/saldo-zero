import { Placeholder } from "@/components/placeholder";
import { createFileRoute } from "@tanstack/react-router";

export const Route = createFileRoute("/")({
  component: Inicio,
});

function Inicio() {
  return (
    <Placeholder
      titulo="Saldo Zero"
      descricao="A SPA está de pé: React, Vite, TanStack Router e Query, Tailwind com shadcn/ui. As telas vêm das issues #36 a #41."
    />
  );
}
