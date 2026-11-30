import { readFileSync } from "node:fs";
import { join } from "node:path";
import { getPage } from "@uc/evidence";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import Compare from "../app/treatments/compare/page";
import { MedicineResults } from "../components/MedicineCompare";
import { TreatmentsSwitch } from "../components/TreatmentsSwitch";

const page = () => renderToStaticMarkup(<Compare />);

describe("medicine comparison page", () => {
  it("is linked from the treatments tabs, saved for offline use and open to review", () => {
    expect(renderToStaticMarkup(<TreatmentsSwitch current="/treatments" />)).toContain('href="/treatments/compare"');
    expect(readFileSync(join(__dirname, "../public/sw.js"), "utf8")).toContain('"/treatments/compare"');
    expect(getPage("/treatments/compare").review.status).toBe("unreviewed");
    expect(page()).toContain("Not yet clinically reviewed");
  });

  it("warns against ranking the medicines", () => {
    expect(page()).toMatch(/cannot tell you which is better/i);
  });

  it("asks what the reader has already tried", () => {
    const html = page();
    expect(html).toContain("<fieldset");
    expect(html.match(/type="radio"/g)).toHaveLength(3);
    expect(html).toContain("<noscript>");
  });

  it("shows side effects, warnings and costs with their limits", () => {
    const html = page();
    expect(html).toContain("Nasopharyngitis");
    expect(html).toMatch(/includes people with Crohn/i);
    expect(html).toContain("Boxed warning");
    expect(html).toContain("$6,284.70");
    expect(html).toContain("$1,044.96");
    expect(html).toMatch(/not your bill/i);
  });

  it("shows results for someone whose anti-TNF medicine did not work", () => {
    const html = renderToStaticMarkup(<MedicineResults history="failed" />);
    expect(html).toContain("39.0%");
    expect(html).not.toContain("47.1%");
    expect(html).toMatch(/not reported/i);
  });
});
