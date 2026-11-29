import { describe, expect, it } from "vitest";
import { cueCatalog, cueStatsFromSlug } from "./catalog";

describe("cue catalog", () => {
  it("lists at least eight purchasable original cue names", () => {
    const purchasable = cueCatalog.filter((cue) => !cue.starter);
    expect(purchasable.length).toBeGreaterThanOrEqual(8);
  });

  it("applies power and aim multipliers to gameplay stats", () => {
    const stats = cueStatsFromSlug("nova-pulse");
    expect(stats.aimLineLength).toBeGreaterThan(105);
    expect(stats.powerMaxMultiplier).toBeGreaterThan(1);
  });
});