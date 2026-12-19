import { describe, expect, it } from "vitest";
import { DEFAULT_SCENARIO, encodeScenario, decodeScenario, THERAPIES, type Scenario } from "../src";

const fixtures: { name: string; scenario: Scenario }[] = [
  { name: "default", scenario: DEFAULT_SCENARIO },
  {
    name: "susceptibility 0, no triggers",
    scenario: { days: 365, susceptibility: 0, triggers: [], treatments: [] },
  },
  {
    name: "susceptibility 1, maximal trigger",
    scenario: { days: 365, susceptibility: 1, triggers: [{ day: 0, size: 1 }], treatments: [] },
  },
  {
    name: "3 triggers, 5 treatments, stop day, strength 0.5",
    scenario: {
      days: 365,
      susceptibility: 0.5,
      triggers: [
        { day: 10, size: 0.3 },
        { day: 60, size: 0.9 },
        { day: 200, size: 0.15 },
      ],
      treatments: [
        { id: "aminosalicylate", strength: 0.85, startDay: 20 },
        { id: "corticosteroid", strength: 0.5, startDay: 40, stopDay: 70 },
        { id: "cytokine", strength: 0.85, startDay: 60 },
        { id: "trafficking", strength: 0.5, startDay: 100, stopDay: 365 },
        { id: "microbial", strength: 0.85, startDay: 150 },
      ],
    },
  },
];

describe("encodeScenario / decodeScenario", () => {
  it.each(fixtures)("round-trips the %s scenario", ({ scenario }) => {
    const encoded = encodeScenario(scenario);
    expect(decodeScenario(encoded)).toEqual(scenario);
  });

  it("is deterministic and stable for the default scenario", () => {
    expect(encodeScenario(DEFAULT_SCENARIO)).toBe(encodeScenario(DEFAULT_SCENARIO));
    expect(encodeScenario(DEFAULT_SCENARIO)).toBe("1d365u0700g20.0700");
  });

  it("keeps encoded scenarios compact", () => {
    for (const { scenario } of fixtures) {
      expect(encodeScenario(scenario).length).toBeLessThanOrEqual(250);
    }
  });

  it("produces URL-safe strings that survive encodeURIComponent unchanged", () => {
    for (const { scenario } of fixtures) {
      const encoded = encodeScenario(scenario);
      expect(encoded).not.toMatch(/[&#?%/\\]/);
      expect(encodeURIComponent(encoded)).toBe(encoded);
    }
  });

  it("returns null for empty or garbage input, never throws", () => {
    for (const bad of ["", "garbage", "s0.6d365t1500.4", "1", "1d", "1x", "hello world"]) {
      expect(decodeScenario(bad)).toBeNull();
    }
  });

  it("returns null for malformed-but-prefixed strings", () => {
    for (const bad of [
      "1d365", // missing susceptibility
      "1d365u", // empty susceptibility
      "1d365u0700g20", // trigger missing its size
      "1d365u0700g20.0700x", // treatment cut off
      "1d365u0700g20.0700xq90.0850", // unknown therapy code
      "1d365u0700g20.0700xc90.0850-", // stop day cut off
      "1d365u0700g20.0700 trailing", // trailing junk
      "1d-365u0700", // negative days
      "1d99999u0700g20.0700x", // absurd days still parses the prefix, but junk tail
      "1d365u9999", // susceptibility permille out of 0..1000
      "1d365u0700g20.2000", // trigger size out of range
      "1d365u0700g20.0700xc90.2000", // strength out of range
    ]) {
      expect(decodeScenario(bad)).toBeNull();
    }
  });

  it("covers every therapy id in a round trip", () => {
    const scenario: Scenario = {
      days: 100,
      susceptibility: 0.5,
      triggers: [],
      treatments: THERAPIES.map((t) => ({ id: t.id, strength: 0.5, startDay: 10 })),
    };
    const decoded = decodeScenario(encodeScenario(scenario));
    expect(decoded?.treatments.map((t) => t.id).sort()).toEqual(
      THERAPIES.map((t) => t.id).sort(),
    );
  });
});
