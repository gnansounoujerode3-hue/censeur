import { describe, it, expect, vi } from "vitest";
import { render, screen, fireEvent } from "@testing-library/react";
import { Modal } from "./Modal";

describe("Modal", () => {
  it("ne rend rien quand open=false", () => {
    render(
      <Modal open={false} title="Titre" onClose={() => {}}>
        <p>Contenu</p>
      </Modal>
    );
    expect(screen.queryByText("Contenu")).toBeNull();
  });

  it("affiche le titre et le contenu quand open=true", () => {
    render(
      <Modal open title="Mon titre" onClose={() => {}}>
        <p>Contenu visible</p>
      </Modal>
    );
    expect(screen.getByText("Mon titre")).toBeInTheDocument();
    expect(screen.getByText("Contenu visible")).toBeInTheDocument();
  });

  it("appelle onClose au clic sur le bouton de fermeture", () => {
    const onClose = vi.fn();
    render(
      <Modal open title="T" onClose={onClose}>
        <p>x</p>
      </Modal>
    );
    fireEvent.click(screen.getByLabelText("Fermer"));
    expect(onClose).toHaveBeenCalledOnce();
  });
});
