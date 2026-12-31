import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  formatCompactMinor,
  formatMinor,
  parseAmountToMinor,
} from "../../src/lib/money.ts";

describe("KODE FLEETS money math (integer minor units)", () => {
  it("parses valid decimal and comma-separated amounts accurately", () => {
    assert.equal(parseAmountToMinor("12500"), 1_250_000);
    assert.equal(parseAmountToMinor("12,500.50"), 1_250_050);
    assert.equal(parseAmountToMinor("0.05"), 5);
    assert.equal(parseAmountToMinor("19.99"), 1_999);
  });

  it("rejects zero, negative, malformed, and >2-decimal inputs", () => {
    assert.equal(parseAmountToMinor(""), null);
    assert.equal(parseAmountToMinor("0"), null);
    assert.equal(parseAmountToMinor("0.00"), null);
    assert.equal(parseAmountToMinor("-500"), null);
    assert.equal(parseAmountToMinor("12.345"), null);
    assert.equal(parseAmountToMinor("abc"), null);
  });

  it("formats KES and USD values without floating-point drift", () => {
    assert.equal(formatMinor(1_250_000, "KES"), "KSh 12,500");
    assert.equal(formatMinor(1_250_050, "KES"), "KSh 12,500.50");
    assert.equal(formatMinor(-50_000, "KES", { signed: true }), "− KSh 500");
    assert.equal(formatMinor(50_000, "KES", { signed: true }), "+ KSh 500");
    assert.equal(formatMinor(250_000, "USD"), "$ 2,500");
    assert.equal(formatCompactMinor(1_500_000_00, "KES"), "KSh 1.5M");
    assert.equal(formatCompactMinor(85_000_00, "KES"), "KSh 85k");
  });
});
