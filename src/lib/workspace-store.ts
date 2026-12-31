import type {
  Business,
  MoneyTransaction,
  TransactionType,
  WorkspaceAsset,
  WorkspaceState,
} from "@/types/workspace";

const STORAGE_KEY = "kode_fleets_workspace_v2";

export const EMPTY_WORKSPACE: WorkspaceState = {
  activeBusinessId: null,
  signedInEmail: "admin@motius.co.ke",
  businesses: [],
  assets: [],
  transactions: [],
};

export function createId(prefix: string): string {
  if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
    return `${prefix}_${crypto.randomUUID()}`;
  }
  return `${prefix}_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
}

export function todayIsoDate(): string {
  const d = new Date();
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
}

function offsetIsoDate(daysAgo: number): string {
  const d = new Date();
  d.setDate(d.getDate() - daysAgo);
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
}

export function generateReference(
  type: TransactionType | "REV",
  existingCount: number
): string {
  const seq = String(existingCount + 1001).padStart(4, "0");
  const tag = type === "IN" ? "INC" : type === "OUT" ? "EXP" : "REV";
  return `KF-${tag}-${seq}`;
}

export function loadWorkspace(): WorkspaceState {
  if (typeof window === "undefined") return EMPTY_WORKSPACE;
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) {
      // First load seeds the realistic MOTIUS Holdings workspace matching the
      // KODE Fleets register so every view immediately works with exact math.
      return buildSeededMotiusWorkspace();
    }
    const parsed = JSON.parse(raw) as Partial<WorkspaceState>;
    if (
      !Array.isArray(parsed.businesses) ||
      !Array.isArray(parsed.assets) ||
      !Array.isArray(parsed.transactions)
    ) {
      return buildSeededMotiusWorkspace();
    }
    return {
      activeBusinessId:
        typeof parsed.activeBusinessId === "string"
          ? parsed.activeBusinessId
          : parsed.businesses[0]?.id ?? null,
      signedInEmail:
        typeof parsed.signedInEmail === "string" ? parsed.signedInEmail : null,
      businesses: parsed.businesses,
      assets: parsed.assets,
      transactions: parsed.transactions,
    };
  } catch {
    return buildSeededMotiusWorkspace();
  }
}

export function saveWorkspace(state: WorkspaceState): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    // Gracefully ignore storage quota issues in local browser mode
  }
}

/**
 * Creates a compensating reversal transaction instead of mutating or deleting
 * a posted financial record.
 */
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

/**
 * Seeds the exact 5-vehicle MOTIUS fleet register from the reference screenshots
 * (totals for this month: Money In = Ksh 974,000, Running Costs = Ksh 289,700,
 * Profit = Ksh 684,300, Margin = 70.3%) plus Rooms & Farms starter businesses.
 */
export function buildSeededMotiusWorkspace(): WorkspaceState {
  const now = new Date().toISOString();

  const fleetBiz: Business = {
    id: "biz_motius_fleet",
    name: "MOTIUS Fleet",
    branch: "Nairobi HQ",
    category: "VEHICLES",
    currency: "KES",
    isExample: true,
    createdAt: now,
  };

  const roomsBiz: Business = {
    id: "biz_motius_estates",
    name: "MOTIUS Estates",
    branch: "Kilimani Branch",
    category: "PROPERTIES",
    currency: "KES",
    isExample: true,
    createdAt: now,
  };

  const farmsBiz: Business = {
    id: "biz_motius_farms",
    name: "MOTIUS Farms",
    branch: "Naivasha",
    category: "FARMS",
    currency: "KES",
    isExample: true,
    createdAt: now,
  };

  // Exact 5 Isuzu FRR 90 vehicles from the KODE Fleets register
  const v1: WorkspaceAsset = {
    id: "ast_kdq496z",
    businessId: fleetBiz.id,
    category: "VEHICLE",
    name: "Isuzu FRR 90",
    code: "KDQ 496Z",
    detail: "Nairobi – Mombasa corridor",
    driverName: "Misati",
    driverPhone: "0720491290",
    status: "ACTIVE",
    createdAt: now,
  };
  const v2: WorkspaceAsset = {
    id: "ast_kdq604x",
    businessId: fleetBiz.id,
    category: "VEHICLE",
    name: "Isuzu FRR 90",
    code: "KDQ 604X",
    detail: "Nairobi – Nakuru corridor",
    driverName: "Ouma",
    driverPhone: "0798547717",
    status: "ACTIVE",
    createdAt: now,
  };
  const v3: WorkspaceAsset = {
    id: "ast_kds862v",
    businessId: fleetBiz.id,
    category: "VEHICLE",
    name: "Isuzu FRR 90",
    code: "KDS 862V",
    detail: "Western Kenya route",
    driverName: "Oendo",
    driverPhone: "0746037122",
    status: "ACTIVE",
    createdAt: now,
  };
  const v4: WorkspaceAsset = {
    id: "ast_kdy894b",
    businessId: fleetBiz.id,
    category: "VEHICLE",
    name: "Isuzu FRR 90",
    code: "KDY 894B",
    detail: "Eldoret freight route",
    driverName: "Geoffrey",
    driverPhone: "0743900908",
    status: "ACTIVE",
    createdAt: now,
  };
  const v5: WorkspaceAsset = {
    id: "ast_kdz871c",
    businessId: fleetBiz.id,
    category: "VEHICLE",
    name: "Isuzu FRR 90",
    code: "KDZ 871C",
    detail: "Thika – Nyeri route",
    driverName: "Peterson",
    driverPhone: "0726131933",
    status: "ACTIVE",
    createdAt: now,
  };

  // Sample Rooms (for MOTIUS Estates)
  const r1: WorkspaceAsset = {
    id: "ast_room_a01",
    businessId: roomsBiz.id,
    category: "PROPERTY",
    name: "Kilimani Courts · 1 Bedroom",
    code: "RM A-01",
    detail: "Ground floor · Water included",
    tenantName: "Grace Wanjiku",
    tenantPhone: "0712345678",
    monthlyRentMinor: 28000 * 100,
    roomStatus: "OCCUPIED",
    status: "ACTIVE",
    createdAt: now,
  };
  const r2: WorkspaceAsset = {
    id: "ast_room_a02",
    businessId: roomsBiz.id,
    category: "PROPERTY",
    name: "Kilimani Courts · Bedsitter",
    code: "RM A-02",
    detail: "First floor · Balcony",
    tenantName: "David Kamau",
    tenantPhone: "0722987654",
    monthlyRentMinor: 16500 * 100,
    roomStatus: "OCCUPIED",
    status: "ACTIVE",
    createdAt: now,
  };
  const r3: WorkspaceAsset = {
    id: "ast_room_b01",
    businessId: roomsBiz.id,
    category: "PROPERTY",
    name: "Kilimani Courts · Studio",
    code: "RM B-01",
    detail: "Second floor · Newly painted",
    monthlyRentMinor: 19000 * 100,
    roomStatus: "AVAILABLE",
    status: "ACTIVE",
    createdAt: now,
  };

  // Sample Farms (for MOTIUS Farms)
  const f1: WorkspaceAsset = {
    id: "ast_farm_nv1",
    businessId: farmsBiz.id,
    category: "FARM",
    name: "Naivasha Block A",
    code: "NV-BLK-A",
    detail: "Maize, cabbage & drip irrigation",
    location: "Naivasha",
    acreage: "12 acres",
    status: "ACTIVE",
    createdAt: now,
  };
  const f2: WorkspaceAsset = {
    id: "ast_farm_eld1",
    businessId: farmsBiz.id,
    category: "FARM",
    name: "Eldoret Dairy Paddock",
    code: "ELD-DRY-1",
    detail: "14 dairy cows · silage store",
    location: "Eldoret",
    acreage: "8 acres",
    status: "ACTIVE",
    createdAt: now,
  };

  const today = new Date();
  const safeDayInMonth = (preferredDaysAgo: number) => {
    const dayOfMonth = today.getDate();
    const clamped = Math.min(preferredDaysAgo, Math.max(0, dayOfMonth - 1));
    return offsetIsoDate(clamped);
  };

  const mkTx = (
    idx: number,
    businessId: string,
    type: TransactionType,
    category: string,
    description: string,
    majorAmount: number,
    paymentMethod: MoneyTransaction["paymentMethod"],
    assetId: string | null,
    date: string
  ): MoneyTransaction => ({
    id: `tx_seed_${idx}`,
    businessId,
    reference: generateReference(type, idx),
    type,
    category,
    description,
    amountMinor: Math.round(majorAmount * 100),
    currency: "KES",
    paymentMethod,
    assetId,
    status: "POSTED",
    reversesTransactionId: null,
    date,
    createdAt: now,
  });

  // Vehicle transactions sum EXACTLY to:
  //   KDQ 496Z: In 230,500 | Out 82,000
  //   KDQ 604X: In 213,000 | Out 58,200
  //   KDS 862V: In 162,000 | Out 51,500
  //   KDY 894B: In 200,500 | Out 54,000
  //   KDZ 871C: In 168,000 | Out 44,000
  //   TOTAL:    In 974,000 | Out 289,700 | Profit 684,300 | Margin 70.3%
  const transactions: MoneyTransaction[] = [
    mkTx(0, fleetBiz.id, "IN", "Transport & Trips", "KDQ 496Z · Mombasa freight", 125500, "MPESA", v1.id, safeDayInMonth(1)),
    mkTx(1, fleetBiz.id, "IN", "Transport & Trips", "KDQ 496Z · Return cargo", 105000, "BANK_TRANSFER", v1.id, safeDayInMonth(6)),
    mkTx(2, fleetBiz.id, "OUT", "Fuel", "KDQ 496Z · Diesel refill", 48000, "MPESA", v1.id, safeDayInMonth(2)),
    mkTx(3, fleetBiz.id, "OUT", "Repairs & Service", "KDQ 496Z · Tyres & brakes", 34000, "CASH", v1.id, safeDayInMonth(5)),

    mkTx(4, fleetBiz.id, "IN", "Transport & Trips", "KDQ 604X · Nakuru haulage", 213000, "BANK_TRANSFER", v2.id, safeDayInMonth(2)),
    mkTx(5, fleetBiz.id, "OUT", "Fuel", "KDQ 604X · Diesel refill", 42200, "MPESA", v2.id, safeDayInMonth(3)),
    mkTx(6, fleetBiz.id, "OUT", "Driver Allowance", "KDQ 604X · Trip allowance", 16000, "MPESA", v2.id, safeDayInMonth(4)),

    mkTx(7, fleetBiz.id, "IN", "Transport & Trips", "KDS 862V · Kisumu dispatch", 162000, "MPESA", v3.id, safeDayInMonth(3)),
    mkTx(8, fleetBiz.id, "OUT", "Fuel", "KDS 862V · Diesel refill", 36500, "MPESA", v3.id, safeDayInMonth(3)),
    mkTx(9, fleetBiz.id, "OUT", "Repairs & Service", "KDS 862V · Oil & filter", 15000, "CASH", v3.id, safeDayInMonth(7)),

    mkTx(10, fleetBiz.id, "IN", "Transport & Trips", "KDY 894B · Eldoret grain run", 200500, "BANK_TRANSFER", v4.id, safeDayInMonth(1)),
    mkTx(11, fleetBiz.id, "OUT", "Fuel", "KDY 894B · Diesel refill", 39000, "MPESA", v4.id, safeDayInMonth(2)),
    mkTx(12, fleetBiz.id, "OUT", "Insurance & Permits", "KDY 894B · Road permit", 15000, "MPESA", v4.id, safeDayInMonth(6)),

    mkTx(13, fleetBiz.id, "IN", "Transport & Trips", "KDZ 871C · Nyeri supply run", 168000, "MPESA", v5.id, safeDayInMonth(0)),
    mkTx(14, fleetBiz.id, "OUT", "Fuel", "KDZ 871C · Diesel refill", 32000, "MPESA", v5.id, safeDayInMonth(1)),
    mkTx(15, fleetBiz.id, "OUT", "Driver Allowance", "KDZ 871C · Trip allowance", 12000, "MPESA", v5.id, safeDayInMonth(4)),

    // MOTIUS Estates transactions
    mkTx(16, roomsBiz.id, "IN", "Rent Collection", "RM A-01 · Monthly rent (Grace)", 28000, "MPESA", r1.id, safeDayInMonth(2)),
    mkTx(17, roomsBiz.id, "IN", "Rent Collection", "RM A-02 · Monthly rent (David)", 16500, "MPESA", r2.id, safeDayInMonth(3)),
    mkTx(18, roomsBiz.id, "OUT", "Utilities & Maintenance", "Kilimani Courts · Water & security", 9200, "MPESA", r1.id, safeDayInMonth(4)),

    // MOTIUS Farms transactions
    mkTx(19, farmsBiz.id, "IN", "Harvest Sales", "Naivasha Block A · Cabbage harvest", 78500, "CASH", f1.id, safeDayInMonth(1)),
    mkTx(20, farmsBiz.id, "OUT", "Farm Inputs", "Fertiliser & casual labour", 26400, "MPESA", f1.id, safeDayInMonth(3)),
    mkTx(21, farmsBiz.id, "IN", "Milk & Livestock", "Eldoret Dairy · Milk delivery", 42000, "BANK_TRANSFER", f2.id, safeDayInMonth(2)),
    mkTx(22, farmsBiz.id, "OUT", "Feed & Vet", "Dairy meal & veterinary check", 14500, "MPESA", f2.id, safeDayInMonth(5)),
  ];

  return {
    activeBusinessId: fleetBiz.id,
    signedInEmail: "admin@motius.co.ke",
    businesses: [fleetBiz, roomsBiz, farmsBiz],
    assets: [v1, v2, v3, v4, v5, r1, r2, r3, f1, f2],
    transactions,
  };
}

export function exportTransactionsCsv(
  business: Business,
  transactions: MoneyTransaction[],
  assets: WorkspaceAsset[]
): void {
  const assetMap = new Map(assets.map((a) => [a.id, `${a.code} - ${a.name}`]));
  const escape = (val: string) => `"${val.replace(/"/g, '""')}"`;
  const headers = [
    "Reference",
    "Date",
    "Type",
    "Category",
    "Description",
    "Asset",
    "Payment Method",
    "Status",
    "Amount",
    "Currency",
  ];

  const rows = transactions.map((t) => [
    t.reference,
    t.date,
    t.type === "IN" ? "Money In" : "Money Out",
    t.category,
    t.description,
    t.assetId ? assetMap.get(t.assetId) ?? "" : "General",
    t.paymentMethod,
    t.status,
    ((t.type === "OUT" ? -t.amountMinor : t.amountMinor) / 100).toFixed(2),
    t.currency,
  ]);

  const csv = [headers, ...rows]
    .map((row) => row.map((cell) => escape(String(cell))).join(","))
    .join("\n");

  const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = `${business.name.toLowerCase().replace(/[^a-z0-9]+/g, "-")}-ledger.csv`;
  link.click();
  URL.revokeObjectURL(url);
}
