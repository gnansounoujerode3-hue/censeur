import { describe, it, expect } from "vitest";
import { cn } from "./cn";

describe("cn (fusion de classes Tailwind)", () => {
  it("concatène les classes simples", () => {
    expect(cn("a", "b")).toBe("a b");
  });

  it("ignore les valeurs falsy", () => {
    expect(cn("a", false, undefined, null, "b")).toBe("a b");
  });

  it("résout les conflits Tailwind (dernière classe gagne)", () => {
    expect(cn("p-2", "p-4")).toBe("p-4");
  });

  it("gère les conditions", () => {
    expect(cn("base", true && "actif", false && "inactif")).toBe("base actif");
  });
});
