import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { EMPTY_WORKSPACE, loadWorkspace, saveWorkspace } from "../../src/lib/workspace-store.ts";

describe("legacy browser-workspace isolation", () => {
  it("does not inspect or mutate any pre-existing browser storage", () => {
    const storage = {
      getItem() { throw new Error("unexpected browser storage read"); },
      setItem() { throw new Error("unexpected browser storage write"); },
      removeItem() { throw new Error("unexpected browser storage deletion"); },
      clear() { throw new Error("unexpected browser storage clear"); },
    };
    const priorWindow = Object.getOwnPropertyDescriptor(globalThis, "window");
    Object.defineProperty(globalThis, "window", {
      configurable: true,
      value: { localStorage: storage },
    });
    try {
      assert.equal(loadWorkspace(), EMPTY_WORKSPACE);
      saveWorkspace(EMPTY_WORKSPACE);
    } finally {
      if (priorWindow) Object.defineProperty(globalThis, "window", priorWindow);
      else Reflect.deleteProperty(globalThis, "window");
    }
  });

  it("starts without a browser identity or sample business records", () => {
    assert.equal(EMPTY_WORKSPACE.signedInEmail, null);
    assert.equal(EMPTY_WORKSPACE.businesses.length, 0);
    assert.equal(EMPTY_WORKSPACE.assets.length, 0);
    assert.equal(EMPTY_WORKSPACE.transactions.length, 0);
  });
});
