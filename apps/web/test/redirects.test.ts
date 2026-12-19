import { describe, expect, it } from "vitest";
import { REDIRECTS } from "../redirects.mjs";

describe("redirects", () => {
  it("sends every old address to its new page", () => {
    expect(REDIRECTS.map((r) => [r.source, r.destination])).toEqual([
      ["/causes", "/understand"],
      ["/alternatives", "/treatments/other"],
      ["/model", "/simulator/model"],
      ["/simulator/model-card", "/simulator/model"],
      ["/learn", "/understand"],
      ["/learn/about-uc", "/understand"],
      ["/learn/living-with-uc", "/understand"],
      ["/learn/treatments", "/treatments"],
      ["/terms", "/disclaimer"],
      ["/resources/emergency", "/disclaimer"],
      ["/resources/:path*", "/"],
    ]);
  });

  it("does not redirect /tools so real tools can ship", () => {
    expect(REDIRECTS.some((r) => r.source.startsWith("/tools/"))).toBe(false);
  });

  it("is permanent and never chains", () => {
    const sources = new Set(REDIRECTS.map((r) => r.source));
    for (const r of REDIRECTS) {
      expect(r.permanent).toBe(true);
      expect(sources.has(r.destination)).toBe(false);
    }
  });
});
