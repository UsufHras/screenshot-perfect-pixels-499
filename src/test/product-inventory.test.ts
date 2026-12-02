import { describe, expect, it } from "vitest";
import { getStockState, isValidStockQuantity, parseStockQuantity } from "@/lib/product-inventory";

describe("product inventory quantities", () => {
  it("keeps an empty quantity unrecorded", () => {
    expect(parseStockQuantity("")).toBeNull();
    expect(getStockState(null)).toBe("unrecorded");
  });

  it("accepts zero and positive whole-unit quantities", () => {
    expect(parseStockQuantity("0")).toBe(0);
    expect(parseStockQuantity("7")).toBe(7);
    expect(getStockState(0)).toBe("empty");
    expect(getStockState(7)).toBe("in-stock");
  });

  it("rejects negative and fractional quantities", () => {
    expect(() => parseStockQuantity("-1")).toThrow();
    expect(() => parseStockQuantity("1.5")).toThrow();
    expect(isValidStockQuantity(-1)).toBe(false);
    expect(isValidStockQuantity(1.5)).toBe(false);
  });
});