import Decimal from "decimal.js";
Decimal.set({ precision: 30, rounding: Decimal.ROUND_HALF_UP });
export const D = (v: unknown) => new Decimal(typeof v === "number" ? v : String(v));
export const r2 = (v: Decimal.Value) => new Decimal(v).toDecimalPlaces(2, Decimal.ROUND_HALF_UP);
export const sum = (xs: Decimal.Value[]) => xs.reduce<Decimal>((a, b) => a.plus(b), new Decimal(0));
export const s2 = (v: Decimal.Value) => r2(v).toFixed(2);
export const toPaise = (v: Decimal.Value) => new Decimal(v).times(100).toDecimalPlaces(0, Decimal.ROUND_HALF_UP).toNumber();
