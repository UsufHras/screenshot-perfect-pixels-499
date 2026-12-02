export type StockQuantity = number | null;

export type StockState = "unrecorded" | "empty" | "in-stock";

export function isValidStockQuantity(quantity: unknown): quantity is StockQuantity {
  return quantity === null || (typeof quantity === "number" && Number.isSafeInteger(quantity) && quantity >= 0);
}

export function parseStockQuantity(value: string): StockQuantity {
  const trimmed = value.trim();
  if (!trimmed) return null;

  const quantity = Number(trimmed);
  if (!isValidStockQuantity(quantity)) {
    throw new Error("أدخل كمية صحيحة تساوي صفرًا أو أكثر.");
  }
  return quantity;
}

export function getStockState(quantity: StockQuantity | undefined): StockState {
  if (quantity == null) return "unrecorded";
  return quantity === 0 ? "empty" : "in-stock";
}