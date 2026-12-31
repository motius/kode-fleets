import type {
  MoneyTransaction,
  TransactionType,
  WorkspaceState,
} from "@/types/workspace";

/**
 * Legacy browser-workspace compatibility boundary.
 *
 * Intentionally does not inspect, import, overwrite, or remove any existing
 * localStorage key. Previous browser-only records remain untouched and are not
 * authentication/session state or server-backed business records.
 */
export const EMPTY_WORKSPACE: WorkspaceState = {
  activeBusinessId: null,
  signedInEmail: null,
  businesses: [],
  assets: [],
  transactions: [],
};

export function loadWorkspace(): WorkspaceState {
  return EMPTY_WORKSPACE;
}

export function saveWorkspace(state: WorkspaceState): void {
  // Persistence is disabled until server-side tenant-backed services exist.
  void state;
}

export function createId(prefix: string): string {
  return `${prefix}_${crypto.randomUUID()}`;
}

export function todayIsoDate(): string {
  return new Date().toISOString().slice(0, 10);
}

export function generateReference(
  type: TransactionType | "REV",
  existingCount: number
): string {
  const seq = String(existingCount + 1001).padStart(4, "0");
  const tag = type === "IN" ? "INC" : type === "OUT" ? "EXP" : "REV";
  return `KF-${tag}-${seq}`;
}

/** Compatibility helper only; this never persists or mutates the original. */
export function buildReversalTransaction(
  original: MoneyTransaction,
  existingCount: number
): MoneyTransaction {
  return {
    id: createId("tx"),
    businessId: original.businessId,
    reference: generateReference("REV", existingCount),
    type: original.type === "IN" ? "OUT" : "IN",
    category: original.category,
    description: `Reversal of ${original.reference}: ${original.description}`,
    amountMinor: original.amountMinor,
    currency: original.currency,
    paymentMethod: original.paymentMethod,
    assetId: original.assetId,
    status: "POSTED",
    reversesTransactionId: original.id,
    date: todayIsoDate(),
    createdAt: new Date().toISOString(),
  };
}
