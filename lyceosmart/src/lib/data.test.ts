import { describe, it, expect, vi, beforeEach } from "vitest";

// On mocke api.ts pour intercepter l'appel réseau et inspecter l'URL construite.
vi.mock("./api", () => ({
  apiFetch: vi.fn(),
  downloadFile: vi.fn().mockResolvedValue(undefined),
}));

import { downloadReport } from "./data";
import { downloadFile } from "./api";

describe("downloadReport — construction de l'URL et du nom de fichier", () => {
  beforeEach(() => {
    vi.mocked(downloadFile).mockClear();
  });

  it("PDF sans filtre : URL minimale + extension .pdf", async () => {
    await downloadReport("synthese", { format: "pdf" });
    const [url, filename] = vi.mocked(downloadFile).mock.calls[0];
    expect(url).toContain("/api/data/reports/synthese");
    expect(url).toContain("format=pdf");
    expect(filename).toMatch(/^lyceosmart_synthese_\d{4}-\d{2}-\d{2}\.pdf$/);
  });

  it("Excel avec classe + dates : tous les paramètres présents", async () => {
    await downloadReport("presence-mensuelle", {
      format: "excel",
      classe: "2nde A",
      dateDebut: "2026-01-01",
      dateFin: "2026-02-01",
    });
    const [url, filename] = vi.mocked(downloadFile).mock.calls[0];
    expect(url).toContain("format=excel");
    expect(url).toContain("classe=2nde+A");
    expect(url).toContain("dateDebut=2026-01-01");
    expect(url).toContain("dateFin=2026-02-01");
    expect(filename).toMatch(/\.xlsx$/);
  });

  it("classe='all' n'est pas ajoutée à l'URL", async () => {
    await downloadReport("presence-mensuelle", { format: "pdf", classe: "all" });
    const [url] = vi.mocked(downloadFile).mock.calls[0];
    expect(url).not.toContain("classe=");
  });
});
