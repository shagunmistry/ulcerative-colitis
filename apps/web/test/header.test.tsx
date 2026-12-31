import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import { Header } from "../components/Header";

const nav = vi.hoisted(() => ({ pathname: "/" }));
const theme = vi.hoisted(() => ({ resolvedTheme: undefined as string | undefined }));
vi.mock("next/navigation", () => ({ usePathname: () => nav.pathname }));
vi.mock("next-themes", () => ({ useTheme: () => ({ ...theme, setTheme: () => {} }) }));

const render = (pathname: string) => {
  nav.pathname = pathname;
  return renderToStaticMarkup(<Header />);
};

const navLinks = (html: string) => {
  const main = /<nav aria-label="Main"[\s\S]*?<\/nav>/.exec(html)![0];
  return [...main.matchAll(/<li><a [^>]*href="([^"]+)"[^>]*>([^<]+)<\/a><\/li>/g)].map((m) => ({
    href: m[1]!,
    label: m[2]!,
    markup: m[0]!,
  }));
};

const trigger = (html: string, label: string) => new RegExp(`<button[^>]*>${label}<`).exec(html)![0];

describe("main menu", () => {
  it("keeps the wordmark and names the navigation", () => {
    const html = render("/");
    expect(html).toMatch(/<a[^>]*href="\/"[^>]*>Ulcerative Colitis</);
    expect(html).toContain('aria-label="Main"');
  });

  it("puts every route under six top-level items, in order", () => {
    const html = render("/");
    const triggers = [...html.matchAll(/<button[^>]*aria-haspopup="true"[^>]*>([^<]+)</g)].map((m) => m[1]!);
    expect(triggers).toEqual(["Learn", "Tools"]);
    // The dropdown groups come first, so the DOM reads Learn's children, then Treatments, etc.
    expect(navLinks(html).map((l) => l.label)).toEqual([
      "Understand",
      "Eating",
      "Treatments",
      "Simulator",
      "Tracker",
      "Journal",
      "Data",
      "Model lab",
      "Strain-level lab",
      "Research",
      "About",
      "Search",
    ]);
    expect(navLinks(html).map((l) => l.href)).toEqual([
      "/understand",
      "/eating",
      "/treatments",
      "/simulator",
      "/tools/tracker",
      "/journal",
      "/data",
      "/lab",
      "/lab/subspecies",
      "/research",
      "/about",
      "/search",
    ]);
  });

  it("marks the active child and its group on a child route", () => {
    const html = render("/simulator");
    const simulator = navLinks(html).find((l) => l.href === "/simulator")!;
    expect(simulator.markup).toContain('aria-current="page"');
    expect(simulator.markup).toContain("border-[var(--source)]");
    expect(trigger(html, "Tools")).toContain("text-[var(--source)]");
    expect(trigger(html, "Learn")).not.toContain("text-[var(--source)]");
  });

  it("marks the group active for a route beneath a child", () => {
    const html = render("/tools/tracker/history");
    expect(trigger(html, "Tools")).toContain("text-[var(--source)]");
    // Only an exact match is the current page.
    expect(html).not.toContain('aria-current="page"');
  });
});

describe("theme button", () => {
  it("renders first as the server did, whatever theme the browser has saved", () => {
    const server = render("/");
    // React keeps a mismatched label after hydration, so the saved theme must wait until mounted.
    for (const saved of ["light", "dark"]) {
      theme.resolvedTheme = saved;
      expect(render("/"), saved).toBe(server);
    }
    theme.resolvedTheme = undefined;
  });

  it("is a compact, link-sized trigger with the same honest label", () => {
    const html = render("/");
    const button = /<button[^>]*aria-label="Switch to light theme"[^>]*>[^<]*<\/button>/.exec(html)![0];
    expect(button).not.toContain("button w-16");
    expect(button).toContain("slug");
    expect(button).toContain("py-1");
    expect(button).not.toContain("border-[var(--source)]");
  });
});
