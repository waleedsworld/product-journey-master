import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";

const selectResult = vi.fn();
const insert = vi.fn(() => ({ select: selectResult }));
const from = vi.fn(() => ({ insert }));

vi.mock("@/integrations/supabase/client", () => ({
  supabase: { from: (...args: unknown[]) => from(...args) },
}));

import { createCategory } from "./categoryUtils";

beforeEach(() => {
  vi.clearAllMocks();
  vi.spyOn(console, "log").mockImplementation(() => undefined);
  vi.spyOn(console, "error").mockImplementation(() => undefined);
});

afterEach(() => {
  vi.restoreAllMocks();
});

describe("createCategory", () => {
  it("inserts into the categories table and returns the created row", async () => {
    const row = { id: "cat_1", name: "Shoes", slug: "shoes" };
    selectResult.mockResolvedValue({ data: [row], error: null });

    const result = await createCategory("Shoes", "shoes");

    expect(from).toHaveBeenCalledWith("categories");
    expect(insert).toHaveBeenCalledWith([
      {
        name: "Shoes",
        slug: "shoes",
        description: "This is a sample category for Shoes",
      },
    ]);
    expect(result).toEqual(row);
  });

  it("throws when Supabase returns an error", async () => {
    selectResult.mockResolvedValue({ data: null, error: new Error("duplicate slug") });

    await expect(createCategory("Shoes", "shoes")).rejects.toThrow("duplicate slug");
  });
});
