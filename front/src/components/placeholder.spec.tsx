import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { Placeholder } from "./placeholder";

describe("Placeholder", () => {
  it("apresenta título e descrição", () => {
    render(<Placeholder titulo="Saldo Zero" descricao="casca" />);

    expect(
      screen.getByRole("heading", { name: "Saldo Zero" }),
    ).toBeInTheDocument();
    expect(screen.getByText("casca")).toBeInTheDocument();
  });
});
