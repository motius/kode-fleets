import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  buildReversalTransaction,
  buildSeededMotiusWorkspace,
} from "../../src/lib/workspace-store.ts";

describe("MOTIUS fleet ledger integrity", () => {
  it("matches exact screenshot totals for the 5 Isuzu FRR 90 vehicles", () => {
    const ws = buildSeededMotiusWorkspace();
    const fleetTx = ws.transactions.filter(
      (t) => t.businessId === "biz_motius_fleet"
    );

    const moneyIn = fleetTx
      .filter((t) => t.type === "IN")
      .reduce((acc, t) => acc + t.amountMinor, 0);
    const costs = fleetTx
      .filter((t) => t.type === "OUT")
      .reduce((acc, t) => acc + t.amountMinor, 0);
    const profit = moneyIn - costs;
    const margin = ((profit / moneyIn) * 100).toFixed(1);

    assert.equal(moneyIn, 974_000 * 100);
    assert.equal(costs, 289_700 * 100);
    assert.equal(profit, 684_300 * 100);
    assert.equal(margin, "70.3");
  });

  it("reverses a posted entry with an exact offsetting compensating entry", () => {
    const ws = buildSeededMotiusWorkspace();
    const original = ws.transactions[0]!;
    const reversal = buildReversalTransaction(original, ws.transactions.length);

    assert.equal(reversal.reversesTransactionId, original.id);
    assert.equal(reversal.amountMinor, original.amountMinor);
    assert.notEqual(reversal.type, original.type);
    assert.match(reversal.reference, /^KF-REV-/);
  });
});
