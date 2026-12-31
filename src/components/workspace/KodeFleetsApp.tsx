"use client";

import { useEffect, useMemo, useState } from "react";
import {
  Gauge,
  Truck,
  DoorOpen,
  Sprout,
  ArrowDown,
  ArrowUp,
  BarChart3,
  User as UserIcon,
  Plus,
  Search,
  Download,
  RotateCcw,
  ChevronDown,
  Check,
  X,
  Trash2,
} from "lucide-react";
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
} from "recharts";
import { FleetScaleCard } from "@/components/brand/FleetScaleCard";
import { SignInScreen } from "@/components/auth/SignInScreen";
import {
  CURRENCY_META,
  formatCompactMinor,
  formatMinor,
  parseAmountToMinor,
} from "@/lib/money";
import {
  EMPTY_WORKSPACE,
  buildReversalTransaction,
  buildSeededMotiusWorkspace,
  createId,
  exportTransactionsCsv,
  generateReference,
  loadWorkspace,
  saveWorkspace,
  todayIsoDate,
} from "@/lib/workspace-store";
import type {
  AssetCategory,
  Business,
  BusinessCategory,
  CurrencyCode,
  MoneyTransaction,
  PaymentMethod,
  PeriodFilter,
  RoomStatus,
  TransactionType,
  WorkspaceAsset,
  WorkspaceState,
} from "@/types/workspace";

type TabId =
  | "overview"
  | "vehicles"
  | "rooms"
  | "farms"
  | "money-in"
  | "expenses"
  | "reports";

type ModalMode =
  | null
  | { kind: "transaction"; defaultType: TransactionType; defaultAssetId?: string }
  | { kind: "vehicle" }
  | { kind: "room" }
  | { kind: "farm" }
  | { kind: "business" }
  | { kind: "switcher" };

const NAV_ITEMS: { id: TabId; label: string; icon: typeof Gauge }[] = [
  { id: "overview", label: "Overview", icon: Gauge },
  { id: "vehicles", label: "Vehicles", icon: Truck },
  { id: "rooms", label: "Rooms", icon: DoorOpen },
  { id: "farms", label: "Farms", icon: Sprout },
  { id: "money-in", label: "Money In", icon: ArrowDown },
  { id: "expenses", label: "Expenses", icon: ArrowUp },
  { id: "reports", label: "Reports", icon: BarChart3 },
];

const PERIOD_OPTIONS: { id: PeriodFilter; label: string; heading: string }[] = [
  { id: "today", label: "Today", heading: "Today" },
  { id: "week", label: "This week", heading: "This week" },
  { id: "month", label: "This month", heading: "This month" },
  { id: "last_month", label: "Last month", heading: "Last month" },
  { id: "30d", label: "30 days", heading: "Last 30 days" },
];

const INCOME_CATEGORIES = [
  "Transport & Trips",
  "Rent Collection",
  "Harvest Sales",
  "Milk & Livestock",
  "Service Revenue",
  "Other Income",
];

const EXPENSE_CATEGORIES = [
  "Fuel",
  "Repairs & Service",
  "Driver Allowance",
  "Insurance & Permits",
  "Utilities & Maintenance",
  "Farm Inputs",
  "Feed & Vet",
  "Salaries & Labour",
  "Other Expense",
];

const PAYMENT_METHODS: { id: PaymentMethod; label: string }[] = [
  { id: "MPESA", label: "M-Pesa" },
  { id: "BANK_TRANSFER", label: "Bank Transfer" },
  { id: "CASH", label: "Cash" },
  { id: "CHEQUE", label: "Cheque" },
  { id: "CARD", label: "Card" },
];

function formatDateRangeLabel(period: PeriodFilter): string {
  const now = new Date();
  const fmt = (d: Date) =>
    d.toLocaleDateString("en-GB", {
      day: "numeric",
      month: "short",
      year: "numeric",
    });

  if (period === "today") return fmt(now);
  if (period === "week") {
    const start = new Date(now);
    const day = now.getDay();
    const diff = day === 0 ? 6 : day - 1;
    start.setDate(now.getDate() - diff);
    return `${fmt(start)} — ${fmt(now)}`;
  }
  if (period === "month") {
    const start = new Date(now.getFullYear(), now.getMonth(), 1);
    return `${fmt(start)} — ${fmt(now)}`;
  }
  if (period === "last_month") {
    const start = new Date(now.getFullYear(), now.getMonth() - 1, 1);
    const end = new Date(now.getFullYear(), now.getMonth(), 0);
    return `${fmt(start)} — ${fmt(end)}`;
  }
  const start = new Date(now);
  start.setDate(now.getDate() - 29);
  return `${fmt(start)} — ${fmt(now)}`;
}

function isInPeriod(dateStr: string, period: PeriodFilter): boolean {
  const todayStr = todayIsoDate();
  if (period === "today") return dateStr === todayStr;

  const now = new Date(`${todayStr}T00:00:00`);
  const txDate = new Date(`${dateStr}T00:00:00`);
  const diffDays = Math.floor((now.getTime() - txDate.getTime()) / 86_400_000);

  if (period === "week") {
    const day = now.getDay();
    const sinceMonday = day === 0 ? 6 : day - 1;
    return diffDays >= 0 && diffDays <= sinceMonday;
  }
  if (period === "month") {
    return dateStr.slice(0, 7) === todayStr.slice(0, 7);
  }
  if (period === "last_month") {
    const lm = new Date(now.getFullYear(), now.getMonth() - 1, 1);
    const lmPrefix = `${lm.getFullYear()}-${String(lm.getMonth() + 1).padStart(
      2,
      "0"
    )}`;
    return dateStr.slice(0, 7) === lmPrefix;
  }
  return diffDays >= 0 && diffDays < 30;
}

function paymentLabel(method: PaymentMethod): string {
  return PAYMENT_METHODS.find((m) => m.id === method)?.label ?? method;
}

function formatKshStyle(
  amountMinor: number,
  currency: CurrencyCode,
  signed?: boolean
): string {
  if (currency === "KES") {
    const isNeg = amountMinor < 0;
    const abs = Math.abs(amountMinor);
    const cents = abs % 100;
    const num =
      cents === 0
        ? Math.floor(abs / 100).toLocaleString("en-KE")
        : (abs / 100).toLocaleString("en-KE", {
            minimumFractionDigits: 2,
            maximumFractionDigits: 2,
          });
    const prefix = isNeg ? "− " : signed && abs > 0 ? "+ " : "";
    return `${prefix}Ksh ${num}`;
  }
  return formatMinor(amountMinor, currency, { signed });
}

export function KodeFleetsApp() {
  const [hydrated, setHydrated] = useState(false);
  const [state, setState] = useState<WorkspaceState>(EMPTY_WORKSPACE);
  const [activeTab, setActiveTab] = useState<TabId>("overview");
  const [period, setPeriod] = useState<PeriodFilter>("month");
  const [searchQuery, setSearchQuery] = useState("");
  const [modal, setModal] = useState<ModalMode>(null);
  const [toast, setToast] = useState<string | null>(null);

  useEffect(() => {
    setState(loadWorkspace());
    setHydrated(true);
  }, []);

  useEffect(() => {
    if (!hydrated) return;
    saveWorkspace(state);
  }, [hydrated, state]);

  useEffect(() => {
    if (!toast) return;
    const t = window.setTimeout(() => setToast(null), 3000);
    return () => window.clearTimeout(t);
  }, [toast]);

  const activeBusiness = useMemo<Business | null>(() => {
    if (!state.businesses.length) return null;
    return (
      state.businesses.find((b) => b.id === state.activeBusinessId) ??
      state.businesses[0] ??
      null
    );
  }, [state.activeBusinessId, state.businesses]);

  // All assets across active business (Vehicles tab can see fleet across businesses too if none in current)
  const businessAssets = useMemo(
    () =>
      activeBusiness
        ? state.assets.filter((a) => a.businessId === activeBusiness.id)
        : [],
    [activeBusiness, state.assets]
  );

  // Scoped transactions for active business
  const businessTransactions = useMemo(
    () =>
      activeBusiness
        ? state.transactions
            .filter((t) => t.businessId === activeBusiness.id)
            .sort((a, b) =>
              a.date === b.date
                ? b.createdAt.localeCompare(a.createdAt)
                : b.date.localeCompare(a.date)
            )
        : [],
    [activeBusiness, state.transactions]
  );

  // Global assets per category (for odoo-style seamless cross-business asset tabs)
  const allVehicles = useMemo(
    () => state.assets.filter((a) => a.category === "VEHICLE"),
    [state.assets]
  );
  const allRooms = useMemo(
    () => state.assets.filter((a) => a.category === "PROPERTY"),
    [state.assets]
  );
  const allFarms = useMemo(
    () => state.assets.filter((a) => a.category === "FARM"),
    [state.assets]
  );

  const assetMap = useMemo(
    () => new Map(state.assets.map((a) => [a.id, a])),
    [state.assets]
  );

  const periodTransactions = useMemo(
    () => businessTransactions.filter((t) => isInPeriod(t.date, period)),
    [businessTransactions, period]
  );

  const reversedIds = useMemo(() => {
    const s = new Set<string>();
    for (const t of state.transactions) {
      if (t.reversesTransactionId) s.add(t.reversesTransactionId);
    }
    return s;
  }, [state.transactions]);

  // Exact integer minor-unit totals for active business & period
  const totals = useMemo(() => {
    let inMinor = 0;
    let outMinor = 0;
    for (const t of periodTransactions) {
      if (t.status === "PENDING") continue;
      if (t.type === "IN") inMinor += t.amountMinor;
      else outMinor += t.amountMinor;
    }
    const profitMinor = inMinor - outMinor;
    const margin =
      inMinor > 0 ? ((profitMinor / inMinor) * 100).toFixed(1) : "0.0";
    return { inMinor, outMinor, profitMinor, margin };
  }, [periodTransactions]);

  // Per-asset totals for the selected period (for Vehicles, Rooms, Farms cards)
  const periodAssetTotals = useMemo(() => {
    const map = new Map<string, { inMinor: number; outMinor: number }>();
    for (const t of state.transactions) {
      if (!t.assetId || t.status === "PENDING") continue;
      if (!isInPeriod(t.date, period)) continue;
      const cur = map.get(t.assetId) ?? { inMinor: 0, outMinor: 0 };
      if (t.type === "IN") cur.inMinor += t.amountMinor;
      else cur.outMinor += t.amountMinor;
      map.set(t.assetId, cur);
    }
    return map;
  }, [state.transactions, period]);

  // Daily money flow trend for Recharts
  const trendData = useMemo(() => {
    const byDate = new Map<
      string,
      { date: string; moneyIn: number; moneyOut: number }
    >();
    for (const t of periodTransactions) {
      if (t.status === "PENDING") continue;
      const cur = byDate.get(t.date) ?? {
        date: t.date,
        moneyIn: 0,
        moneyOut: 0,
      };
      if (t.type === "IN") cur.moneyIn += t.amountMinor;
      else cur.moneyOut += t.amountMinor;
      byDate.set(t.date, cur);
    }
    return Array.from(byDate.values())
      .sort((a, b) => a.date.localeCompare(b.date))
      .map((row) => {
        const [, m = "01", d = "01"] = row.date.split("-");
        const monthShort = new Date(
          2026,
          Math.max(0, Number(m) - 1),
          1
        ).toLocaleString("en-US", { month: "short" });
        return {
          label: `${Number(d)} ${monthShort}`,
          moneyIn: row.moneyIn / 100,
          moneyOut: row.moneyOut / 100,
          profit: (row.moneyIn - row.moneyOut) / 100,
        };
      });
  }, [periodTransactions]);

  // Consolidated multi-business summary for Reports tab
  const businessSummaries = useMemo(() => {
    return state.businesses.map((biz) => {
      let inMinor = 0;
      let outMinor = 0;
      for (const t of state.transactions) {
        if (t.businessId !== biz.id || t.status === "PENDING") continue;
        if (!isInPeriod(t.date, period)) continue;
        if (t.type === "IN") inMinor += t.amountMinor;
        else outMinor += t.amountMinor;
      }
      return {
        biz,
        inMinor,
        outMinor,
        profitMinor: inMinor - outMinor,
        inMajor: inMinor / 100,
        outMajor: outMinor / 100,
      };
    });
  }, [state.businesses, state.transactions, period]);

  function handleSignIn(email: string) {
    setState((prev) => ({ ...prev, signedInEmail: email }));
    setToast(`Signed in as ${email}`);
  }

  function handleSignOut() {
    setState((prev) => ({ ...prev, signedInEmail: null }));
  }

  function handleCreateBusiness(input: {
    name: string;
    branch: string;
    category: BusinessCategory;
    currency: CurrencyCode;
  }) {
    const newBiz: Business = {
      id: createId("biz"),
      name: input.name.trim(),
      branch: input.branch.trim() || "Main Branch",
      category: input.category,
      currency: input.currency,
      createdAt: new Date().toISOString(),
    };
    setState((prev) => ({
      ...prev,
      activeBusinessId: newBiz.id,
      businesses: [...prev.businesses, newBiz],
    }));
    setModal(null);
    setActiveTab("overview");
    setToast(`Created "${newBiz.name}"`);
  }

  function handleDeleteBusiness(id: string) {
    const biz = state.businesses.find((b) => b.id === id);
    if (!biz) return;
    if (!window.confirm(`Remove "${biz.name}" from this local workspace?`)) {
      return;
    }
    setState((prev) => {
      const remaining = prev.businesses.filter((b) => b.id !== id);
      return {
        ...prev,
        activeBusinessId:
          prev.activeBusinessId === id
            ? remaining[0]?.id ?? null
            : prev.activeBusinessId,
        businesses: remaining,
        assets: prev.assets.filter((a) => a.businessId !== id),
        transactions: prev.transactions.filter((t) => t.businessId !== id),
      };
    });
    setToast(`Removed "${biz.name}"`);
  }

  function handleResetSampleData() {
    if (!window.confirm("Restore the default MOTIUS Fleet, Estates & Farms ledger?")) {
      return;
    }
    setState(buildSeededMotiusWorkspace());
    setModal(null);
    setToast("Restored default MOTIUS ledger");
  }

  function handleAddAsset(assetInput: {
    category: AssetCategory;
    code: string;
    name: string;
    detail: string;
    driverName?: string;
    driverPhone?: string;
    tenantName?: string;
    tenantPhone?: string;
    monthlyRentMinor?: number;
    roomStatus?: RoomStatus;
    location?: string;
    acreage?: string;
  }) {
    // Pick matching business if active business differs, otherwise active business
    const matchingBiz =
      state.businesses.find((b) =>
        assetInput.category === "VEHICLE"
          ? b.category === "VEHICLES"
          : assetInput.category === "PROPERTY"
          ? b.category === "PROPERTIES"
          : assetInput.category === "FARM"
          ? b.category === "FARMS"
          : false
      ) ?? activeBusiness;
    if (!matchingBiz) return;

    const created: WorkspaceAsset = {
      id: createId("ast"),
      businessId: matchingBiz.id,
      category: assetInput.category,
      code: assetInput.code.trim().toUpperCase(),
      name: assetInput.name.trim(),
      detail: assetInput.detail.trim(),
      driverName: assetInput.driverName?.trim(),
      driverPhone: assetInput.driverPhone?.trim(),
      tenantName: assetInput.tenantName?.trim(),
      tenantPhone: assetInput.tenantPhone?.trim(),
      monthlyRentMinor: assetInput.monthlyRentMinor,
      roomStatus: assetInput.roomStatus,
      location: assetInput.location?.trim(),
      acreage: assetInput.acreage?.trim(),
      status: "ACTIVE",
      createdAt: new Date().toISOString(),
    };
    setState((prev) => ({ ...prev, assets: [created, ...prev.assets] }));
    setModal(null);
    setToast(`Added ${created.code}`);
  }

  function handleRecordTransaction(input: {
    type: TransactionType;
    amountMinor: number;
    category: string;
    description: string;
    paymentMethod: PaymentMethod;
    assetId: string | null;
    date: string;
  }) {
    const targetAsset = input.assetId ? assetMap.get(input.assetId) : undefined;
    const targetBizId = targetAsset?.businessId ?? activeBusiness?.id;
    const targetBiz = state.businesses.find((b) => b.id === targetBizId);
    if (!targetBiz) return;

    const tx: MoneyTransaction = {
      id: createId("tx"),
      businessId: targetBiz.id,
      reference: generateReference(input.type, state.transactions.length),
      type: input.type,
      category: input.category,
      description: input.description.trim(),
      amountMinor: input.amountMinor,
      currency: targetBiz.currency,
      paymentMethod: input.paymentMethod,
      assetId: input.assetId,
      status: "POSTED",
      reversesTransactionId: null,
      date: input.date,
      createdAt: new Date().toISOString(),
    };
    setState((prev) => ({ ...prev, transactions: [tx, ...prev.transactions] }));
    setModal(null);
    setToast(
      `Logged ${tx.type === "IN" ? "money in" : "expense"} · ${formatKshStyle(
        tx.amountMinor,
        tx.currency
      )}`
    );
  }

  function handleReverseTransaction(original: MoneyTransaction) {
    if (reversedIds.has(original.id) || original.reversesTransactionId) return;
    if (
      !window.confirm(
        `Reverse ${original.reference} (${formatKshStyle(
          original.amountMinor,
          original.currency
        )})? Posted entries are never deleted — a compensating reversal entry will be created.`
      )
    ) {
      return;
    }
    const reversal = buildReversalTransaction(original, state.transactions.length);
    setState((prev) => ({
      ...prev,
      transactions: [
        reversal,
        ...prev.transactions.map((t) =>
          t.id === original.id ? { ...t, status: "REVERSED" as const } : t
        ),
      ],
    }));
    setToast(`Reversed with ${reversal.reference}`);
  }

  if (!hydrated) {
    return (
      <div className="min-h-screen bg-warm-ivory flex items-center justify-center">
        <span className="font-serif text-xl text-imperial-deep tracking-tight">
          KODE Fleets
        </span>
      </div>
    );
  }

  // Exact Screenshot 1 Sign-in Screen when signed out
  if (!state.signedInEmail) {
    return <SignInScreen onSignIn={handleSignIn} />;
  }

  const currency = activeBusiness?.currency ?? "KES";
  const periodMeta =
    PERIOD_OPTIONS.find((p) => p.id === period) ?? PERIOD_OPTIONS[2]!;

  // Filter helper for Vehicles / Rooms / Farms
  const q = searchQuery.trim().toLowerCase();
  const filteredVehicles = allVehicles.filter(
    (v) =>
      !q ||
      v.code.toLowerCase().includes(q) ||
      v.name.toLowerCase().includes(q) ||
      (v.driverName?.toLowerCase().includes(q) ?? false) ||
      (v.driverPhone?.toLowerCase().includes(q) ?? false)
  );
  const filteredRooms = allRooms.filter(
    (r) =>
      !q ||
      r.code.toLowerCase().includes(q) ||
      r.name.toLowerCase().includes(q) ||
      (r.tenantName?.toLowerCase().includes(q) ?? false)
  );
  const filteredFarms = allFarms.filter(
    (f) =>
      !q ||
      f.code.toLowerCase().includes(q) ||
      f.name.toLowerCase().includes(q) ||
      (f.location?.toLowerCase().includes(q) ?? false)
  );

  return (
    <div className="min-h-screen bg-warm-ivory text-imperial-deep flex flex-col">
      {/* Top Imperial Blue App Bar — exact Rolls-Royce restraint */}
      <header className="sticky top-0 z-30 bg-imperial-deep text-white h-[58px] px-4 sm:px-6 lg:px-8 flex items-center justify-between border-b border-white/10">
        <div className="flex items-center gap-3 min-w-0">
          <button
            type="button"
            onClick={() => setActiveTab("overview")}
            className="flex items-center gap-2.5 shrink-0"
          >
            <img
              src="/branding/kode-fleets-mark.svg"
              alt=""
              width={28}
              height={28}
              className="h-7 w-7 rounded-md shrink-0"
            />
            <span className="font-serif text-[19px] font-semibold tracking-tight text-white">
              KODE Fleets
            </span>
          </button>

          {/* Subtle Business Switcher */}
          <button
            type="button"
            onClick={() => setModal({ kind: "switcher" })}
            className="hidden sm:inline-flex items-center gap-1.5 rounded-lg bg-white/10 hover:bg-white/15 px-2.5 py-1 text-xs font-medium text-white/90 transition-colors"
          >
            <span className="truncate max-w-[160px]">
              {activeBusiness?.name ?? "Select business"}
            </span>
            <ChevronDown className="h-3.5 w-3.5 text-metallic-gold" />
          </button>
        </div>

        <div className="flex items-center gap-2.5 shrink-0">
          <button
            type="button"
            onClick={() => setModal({ kind: "switcher" })}
            aria-label="Switch business"
            className="p-1.5 rounded-lg text-white/80 hover:text-white hover:bg-white/10"
          >
            <UserIcon className="h-[18px] w-[18px]" />
          </button>
          <button
            type="button"
            onClick={handleSignOut}
            className="rounded-lg border border-white/25 hover:border-white/50 px-3 py-1.5 text-xs font-medium text-white transition-colors"
          >
            Sign out
          </button>
        </div>
      </header>

      {/* Desktop Secondary Navigation Strip */}
      <div className="hidden lg:block bg-surface-white border-b border-border-ivory">
        <div className="max-w-[1160px] mx-auto px-8 flex items-center gap-1">
          {NAV_ITEMS.map(({ id, label, icon: Icon }) => {
            const active = activeTab === id;
            return (
              <button
                key={id}
                type="button"
                onClick={() => {
                  setActiveTab(id);
                  setSearchQuery("");
                }}
                className={`relative inline-flex items-center gap-2 px-4 py-3.5 text-sm font-medium transition-colors ${
                  active
                    ? "text-imperial-deep font-semibold"
                    : "text-muted-grey hover:text-imperial-deep"
                }`}
              >
                <Icon
                  className={`h-4 w-4 ${
                    active ? "text-metallic-gold" : "text-muted-grey"
                  }`}
                />
                <span>{label}</span>
                {active && (
                  <span className="absolute bottom-0 inset-x-3 h-[2px] bg-imperial-deep rounded-t" />
                )}
              </button>
            );
          })}
        </div>
      </div>

      {/* Main Content */}
      <main className="flex-1 w-full max-w-[1160px] mx-auto px-4 sm:px-6 lg:px-8 pt-6 pb-24 lg:pb-12 space-y-5">
        {/* OVERVIEW MODULE (Exact Screenshot 2 + Recharts Performance Graphs) */}
        {activeTab === "overview" && (
          <>
            {/* Header & Primary Action Buttons */}
            <div className="space-y-4">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-muted-grey">
                    {activeBusiness?.category === "PROPERTIES"
                      ? "Property Overview"
                      : activeBusiness?.category === "FARMS"
                      ? "Farm Overview"
                      : "Fleet Overview"}
                  </p>
                  <h1 className="mt-1 font-serif text-[30px] sm:text-[36px] font-semibold tracking-tight text-imperial-deep leading-tight">
                    {periodMeta.heading}
                  </h1>
                  <p className="mt-1 text-[13px] text-muted-grey">
                    {formatDateRangeLabel(period)}
                    {activeBusiness ? ` · ${activeBusiness.name}` : ""}
                  </p>
                </div>

                <button
                  type="button"
                  onClick={() => setModal({ kind: "switcher" })}
                  className="sm:hidden inline-flex items-center gap-1 rounded-full bg-surface-white border border-border-ivory px-3 py-1.5 text-[11px] font-medium text-imperial-blue shrink-0"
                >
                  <span className="truncate max-w-[96px]">
                    {activeBusiness?.name ?? "Business"}
                  </span>
                  <ChevronDown className="h-3 w-3 text-metallic-gold" />
                </button>
              </div>

              <div className="flex items-center gap-2.5">
                <button
                  type="button"
                  onClick={() =>
                    setModal({ kind: "transaction", defaultType: "IN" })
                  }
                  className="rounded-lg bg-metallic-gold hover:bg-[#9c7929] text-white px-5 py-2.5 text-sm font-semibold transition-colors shadow-[0_1px_2px_rgba(11,27,43,0.08)]"
                >
                  Log money in
                </button>
                <button
                  type="button"
                  onClick={() =>
                    setModal({ kind: "transaction", defaultType: "OUT" })
                  }
                  className="rounded-lg bg-surface-white hover:bg-warm-ivory border border-border-ivory text-imperial-deep px-5 py-2.5 text-sm font-medium transition-colors"
                >
                  Log expense
                </button>
              </div>
            </div>

            <hr className="border-border-ivory" />

            {/* Unclipped Segmented Period Filter Bar (Fixes Screenshot 2's clipped "30 day") */}
            <div
              className="w-full overflow-x-auto no-scrollbar"
              role="tablist"
              aria-label="Period filter"
            >
              <div className="inline-flex min-w-full sm:min-w-0 rounded-lg border border-border-ivory bg-surface-white overflow-hidden">
                {PERIOD_OPTIONS.map((opt, idx) => {
                  const active = period === opt.id;
                  return (
                    <button
                      key={opt.id}
                      type="button"
                      role="tab"
                      aria-selected={active}
                      onClick={() => setPeriod(opt.id)}
                      className={`flex-1 sm:flex-none px-2.5 sm:px-4 py-2 text-[12px] font-medium whitespace-nowrap transition-colors ${
                        idx > 0 ? "border-l border-border-ivory" : ""
                      } ${
                        active
                          ? "bg-imperial-deep text-white font-semibold"
                          : "text-imperial-deep/80 hover:bg-warm-ivory/60"
                      }`}
                    >
                      {opt.label}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* 2×2 KPI Grid (Exact Screenshot 2 Hierarchy) */}
            <section className="grid grid-cols-2 lg:grid-cols-4 gap-3.5 sm:gap-4">
              <article className="rounded-2xl bg-surface-white border border-border-ivory p-4 sm:p-5">
                <p className="text-[11px] font-medium uppercase tracking-[0.14em] text-muted-grey">
                  Money In
                </p>
                <p className="mt-2 font-serif text-[21px] sm:text-[26px] font-semibold text-financial-green tabular-nums leading-tight">
                  {formatKshStyle(totals.inMinor, currency)}
                </p>
              </article>

              <article className="rounded-2xl bg-surface-white border border-border-ivory p-4 sm:p-5">
                <p className="text-[11px] font-medium uppercase tracking-[0.14em] text-muted-grey">
                  Running Costs
                </p>
                <p className="mt-2 font-serif text-[21px] sm:text-[26px] font-semibold text-financial-red tabular-nums leading-tight">
                  {formatKshStyle(totals.outMinor, currency)}
                </p>
              </article>

              <article className="rounded-2xl bg-surface-white border border-border-ivory p-4 sm:p-5">
                <p className="text-[11px] font-medium uppercase tracking-[0.14em] text-muted-grey">
                  Profit
                </p>
                <p
                  className={`mt-2 font-serif text-[21px] sm:text-[26px] font-semibold tabular-nums leading-tight ${
                    totals.profitMinor >= 0
                      ? "text-financial-green"
                      : "text-financial-red"
                  }`}
                >
                  {formatKshStyle(totals.profitMinor, currency)}
                </p>
              </article>

              <article className="rounded-2xl bg-surface-white border border-border-ivory p-4 sm:p-5">
                <p className="text-[11px] font-medium uppercase tracking-[0.14em] text-muted-grey">
                  Margin
                </p>
                <p className="mt-2 font-serif text-[21px] sm:text-[26px] font-semibold text-imperial-deep tabular-nums leading-tight">
                  {totals.margin}%
                </p>
                <p className="mt-1 text-[11px] text-muted-grey leading-snug">
                  Share of money in that you keep
                </p>
              </article>
            </section>

            {/* Signature Dynamic Scale + Recharts Performance Graph */}
            <section className="grid grid-cols-1 lg:grid-cols-12 gap-4">
              <div className="lg:col-span-5 flex">
                <div className="w-full">
                  <FleetScaleCard
                    moneyInMinor={totals.inMinor}
                    runningCostsMinor={totals.outMinor}
                    currency={currency}
                    caption={
                      activeBusiness?.category === "PROPERTIES"
                        ? "THE PORTFOLIO, WEIGHED"
                        : activeBusiness?.category === "FARMS"
                        ? "THE FARMS, WEIGHED"
                        : "THE FLEET, WEIGHED"
                    }
                  />
                </div>
              </div>

              <article className="lg:col-span-7 rounded-2xl bg-surface-white border border-border-ivory p-5">
                <div className="flex items-center justify-between gap-2 mb-3">
                  <div>
                    <h2 className="font-serif text-lg font-semibold text-imperial-deep">
                      Performance Graph
                    </h2>
                    <p className="text-xs text-muted-grey">
                      Money in vs running costs ({currency})
                    </p>
                  </div>
                </div>

                {trendData.length === 0 ? (
                  <div className="h-[188px] rounded-xl border border-dashed border-border-ivory bg-warm-ivory/40 flex items-center justify-center text-xs text-muted-grey px-4 text-center">
                    No entries in this period yet. Log money in or an expense to
                    plot performance.
                  </div>
                ) : (
                  <div className="h-[200px] w-full">
                    <ResponsiveContainer width="100%" height="100%">
                      <AreaChart
                        data={trendData}
                        margin={{ top: 8, right: 6, left: -14, bottom: 0 }}
                      >
                        <defs>
                          <linearGradient
                            id="rrGreen"
                            x1="0"
                            y1="0"
                            x2="0"
                            y2="1"
                          >
                            <stop
                              offset="5%"
                              stopColor="#216B4D"
                              stopOpacity={0.22}
                            />
                            <stop
                              offset="95%"
                              stopColor="#216B4D"
                              stopOpacity={0.01}
                            />
                          </linearGradient>
                          <linearGradient
                            id="rrRed"
                            x1="0"
                            y1="0"
                            x2="0"
                            y2="1"
                          >
                            <stop
                              offset="5%"
                              stopColor="#A13C3C"
                              stopOpacity={0.18}
                            />
                            <stop
                              offset="95%"
                              stopColor="#A13C3C"
                              stopOpacity={0.01}
                            />
                          </linearGradient>
                        </defs>
                        <CartesianGrid
                          strokeDasharray="3 3"
                          stroke="#E5DFD0"
                          vertical={false}
                        />
                        <XAxis
                          dataKey="label"
                          tick={{ fill: "#7B858D", fontSize: 11 }}
                          axisLine={{ stroke: "#E5DFD0" }}
                          tickLine={false}
                        />
                        <YAxis
                          tick={{ fill: "#7B858D", fontSize: 11 }}
                          axisLine={false}
                          tickLine={false}
                          tickFormatter={(v: number) =>
                            formatCompactMinor(v * 100, currency)
                          }
                        />
                        <Tooltip
                          formatter={(val) =>
                            formatKshStyle(
                              Math.round(Number(val ?? 0) * 100),
                              currency
                            )
                          }
                          contentStyle={{
                            backgroundColor: "#0B1B2B",
                            borderColor: "#B18B32",
                            borderRadius: 10,
                            color: "#FFFFFF",
                            fontSize: 12,
                          }}
                          labelStyle={{ color: "#B18B32", fontWeight: 600 }}
                        />
                        <Legend
                          wrapperStyle={{ fontSize: 11, paddingTop: 6 }}
                        />
                        <Area
                          type="monotone"
                          dataKey="moneyIn"
                          name="Money In"
                          stroke="#216B4D"
                          strokeWidth={2}
                          fill="url(#rrGreen)"
                        />
                        <Area
                          type="monotone"
                          dataKey="moneyOut"
                          name="Running Costs"
                          stroke="#A13C3C"
                          strokeWidth={2}
                          fill="url(#rrRed)"
                        />
                      </AreaChart>
                    </ResponsiveContainer>
                  </div>
                )}
              </article>
            </section>
          </>
        )}

        {/* VEHICLES REGISTER (Exact Screenshot 3 — ZERO mobile clipping!) */}
        {activeTab === "vehicles" && (
          <div className="space-y-4">
            <div>
              <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-muted-grey">
                Fleet Register
              </p>
              <h1 className="mt-1 font-serif text-[30px] font-semibold text-imperial-deep leading-tight">
                Vehicles
              </h1>
              <p className="mt-1 text-[13px] text-muted-grey">
                {allVehicles.length} on the register · figures below are for{" "}
                {periodMeta.label.toLowerCase()}
              </p>
            </div>

            <hr className="border-border-ivory" />

            <div className="flex flex-col sm:flex-row sm:items-center gap-3 justify-between">
              <button
                type="button"
                onClick={() => setModal({ kind: "vehicle" })}
                className="self-start inline-flex items-center gap-2 rounded-lg bg-imperial-deep hover:bg-imperial-blue text-white px-5 py-2.5 text-sm font-semibold transition-colors"
              >
                <Plus className="h-4 w-4" /> Register a vehicle
              </button>

              <div className="flex items-center gap-2 w-full sm:w-auto">
                <div className="flex items-center gap-2 rounded-lg bg-surface-white border border-border-ivory px-3 py-2 flex-1 sm:w-72">
                  <Search className="h-4 w-4 text-muted-grey shrink-0" />
                  <input
                    type="search"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="Search reg, make, model or driver"
                    className="w-full bg-transparent text-sm outline-none placeholder:text-muted-grey"
                  />
                </div>
              </div>
            </div>

            {/* Mobile Rolls-Royce Vehicle Cards (Zero Horizontal Overflow!) */}
            <div className="space-y-3 md:hidden">
              {filteredVehicles.map((v) => {
                const t = periodAssetTotals.get(v.id) ?? {
                  inMinor: 0,
                  outMinor: 0,
                };
                const profit = t.inMinor - t.outMinor;
                return (
                  <article
                    key={v.id}
                    className="rounded-2xl bg-surface-white border border-border-ivory p-4 space-y-3"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <p className="font-semibold text-[15px] text-imperial-deep tracking-tight">
                          {v.code}
                        </p>
                        <p className="text-xs text-muted-grey">{v.name}</p>
                      </div>
                      <div className="text-right">
                        <p className="text-xs font-medium text-imperial-deep">
                          {v.driverName || "Unassigned"}
                        </p>
                        <p className="text-[11px] text-muted-grey tabular-nums">
                          {v.driverPhone || "—"}
                        </p>
                      </div>
                    </div>

                    <div className="grid grid-cols-3 gap-2 pt-2.5 border-t border-border-ivory">
                      <div>
                        <p className="text-[10px] uppercase tracking-[0.12em] text-muted-grey">
                          In
                        </p>
                        <p className="text-xs font-semibold text-financial-green tabular-nums mt-0.5">
                          {formatKshStyle(t.inMinor, currency)}
                        </p>
                      </div>
                      <div>
                        <p className="text-[10px] uppercase tracking-[0.12em] text-muted-grey">
                          Out
                        </p>
                        <p className="text-xs font-semibold text-financial-red tabular-nums mt-0.5">
                          {formatKshStyle(t.outMinor, currency)}
                        </p>
                      </div>
                      <div className="text-right">
                        <p className="text-[10px] uppercase tracking-[0.12em] text-muted-grey">
                          Profit
                        </p>
                        <p
                          className={`text-xs font-semibold tabular-nums mt-0.5 ${
                            profit >= 0
                              ? "text-imperial-deep"
                              : "text-financial-red"
                          }`}
                        >
                          {formatKshStyle(profit, currency)}
                        </p>
                      </div>
                    </div>
                  </article>
                );
              })}
            </div>

            {/* Desktop Crisp Fleet Table */}
            <div className="hidden md:block rounded-2xl bg-surface-white border border-border-ivory overflow-hidden">
              <table className="w-full text-left text-sm">
                <thead className="border-b border-border-ivory text-[11px] uppercase tracking-[0.14em] text-muted-grey bg-warm-ivory/40">
                  <tr>
                    <th className="px-5 py-3.5 font-medium">Vehicle</th>
                    <th className="px-5 py-3.5 font-medium">Driver</th>
                    <th className="px-5 py-3.5 font-medium text-right">
                      In ({periodMeta.label})
                    </th>
                    <th className="px-5 py-3.5 font-medium text-right">
                      Out ({periodMeta.label})
                    </th>
                    <th className="px-5 py-3.5 font-medium text-right">
                      Profit
                    </th>
                    <th className="px-5 py-3.5 font-medium text-right">
                      Quick Log
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border-ivory">
                  {filteredVehicles.map((v) => {
                    const t = periodAssetTotals.get(v.id) ?? {
                      inMinor: 0,
                      outMinor: 0,
                    };
                    const profit = t.inMinor - t.outMinor;
                    return (
                      <tr
                        key={v.id}
                        className="hover:bg-warm-ivory/30 transition-colors"
                      >
                        <td className="px-5 py-4">
                          <p className="font-semibold text-imperial-deep">
                            {v.code}
                          </p>
                          <p className="text-xs text-muted-grey">{v.name}</p>
                        </td>
                        <td className="px-5 py-4">
                          <p className="text-imperial-deep">
                            {v.driverName || "Unassigned"}
                          </p>
                          <p className="text-xs text-muted-grey tabular-nums">
                            {v.driverPhone || "—"}
                          </p>
                        </td>
                        <td className="px-5 py-4 text-right font-semibold text-financial-green tabular-nums">
                          {formatKshStyle(t.inMinor, currency)}
                        </td>
                        <td className="px-5 py-4 text-right font-semibold text-financial-red tabular-nums">
                          {formatKshStyle(t.outMinor, currency)}
                        </td>
                        <td className="px-5 py-4 text-right font-semibold text-imperial-deep tabular-nums">
                          {formatKshStyle(profit, currency)}
                        </td>
                        <td className="px-5 py-4 text-right whitespace-nowrap">
                          <button
                            type="button"
                            onClick={() =>
                              setModal({
                                kind: "transaction",
                                defaultType: "IN",
                                defaultAssetId: v.id,
                              })
                            }
                            className="text-xs font-semibold text-metallic-gold hover:underline mr-3"
                          >
                            + In
                          </button>
                          <button
                            type="button"
                            onClick={() =>
                              setModal({
                                kind: "transaction",
                                defaultType: "OUT",
                                defaultAssetId: v.id,
                              })
                            }
                            className="text-xs font-medium text-imperial-secondary hover:underline"
                          >
                            + Cost
                          </button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* ROOMS & PROPERTIES MODULE */}
        {activeTab === "rooms" && (
          <div className="space-y-4">
            <div className="flex items-end justify-between gap-3">
              <div>
                <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-muted-grey">
                  Property Register
                </p>
                <h1 className="mt-1 font-serif text-[30px] font-semibold text-imperial-deep leading-tight">
                  Rooms
                </h1>
                <p className="mt-1 text-[13px] text-muted-grey">
                  {allRooms.length} rental units tracked ·{" "}
                  {allRooms.filter((r) => r.roomStatus === "OCCUPIED").length}{" "}
                  occupied
                </p>
              </div>
              <button
                type="button"
                onClick={() => setModal({ kind: "room" })}
                className="inline-flex items-center gap-1.5 rounded-lg bg-imperial-deep text-white px-4 py-2.5 text-xs font-semibold shrink-0"
              >
                <Plus className="h-4 w-4" /> Add room
              </button>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3.5">
              {filteredRooms.map((r) => {
                const t = periodAssetTotals.get(r.id) ?? {
                  inMinor: 0,
                  outMinor: 0,
                };
                return (
                  <article
                    key={r.id}
                    className="rounded-2xl bg-surface-white border border-border-ivory p-5 space-y-3"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <p className="font-semibold text-imperial-deep">
                          {r.code}
                        </p>
                        <p className="text-xs text-muted-grey">{r.name}</p>
                      </div>
                      <span
                        className={`rounded-full px-2.5 py-0.5 text-[10px] font-semibold uppercase ${
                          r.roomStatus === "OCCUPIED"
                            ? "bg-financial-green/10 text-financial-green"
                            : r.roomStatus === "AVAILABLE"
                            ? "bg-metallic-gold-soft text-imperial-deep"
                            : "bg-financial-red/10 text-financial-red"
                        }`}
                      >
                        {r.roomStatus ?? "ACTIVE"}
                      </span>
                    </div>

                    <div className="text-xs text-muted-grey space-y-0.5">
                      <p>
                        Tenant:{" "}
                        <span className="text-imperial-deep font-medium">
                          {r.tenantName || "Vacant"}
                        </span>
                      </p>
                      {r.monthlyRentMinor ? (
                        <p className="tabular-nums">
                          Rent:{" "}
                          <span className="text-imperial-deep font-medium">
                            {formatKshStyle(r.monthlyRentMinor, currency)} / mo
                          </span>
                        </p>
                      ) : null}
                    </div>

                    <div className="grid grid-cols-2 gap-2 pt-3 border-t border-border-ivory">
                      <div>
                        <p className="text-[10px] uppercase text-muted-grey">
                          Collected
                        </p>
                        <p className="text-sm font-semibold text-financial-green tabular-nums">
                          {formatKshStyle(t.inMinor, currency)}
                        </p>
                      </div>
                      <div className="text-right">
                        <p className="text-[10px] uppercase text-muted-grey">
                          Expenses
                        </p>
                        <p className="text-sm font-semibold text-financial-red tabular-nums">
                          {formatKshStyle(t.outMinor, currency)}
                        </p>
                      </div>
                    </div>
                  </article>
                );
              })}
            </div>
          </div>
        )}

        {/* FARMS MODULE */}
        {activeTab === "farms" && (
          <div className="space-y-4">
            <div className="flex items-end justify-between gap-3">
              <div>
                <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-muted-grey">
                  Agriculture Register
                </p>
                <h1 className="mt-1 font-serif text-[30px] font-semibold text-imperial-deep leading-tight">
                  Farms
                </h1>
                <p className="mt-1 text-[13px] text-muted-grey">
                  {allFarms.length} active farms &amp; paddocks
                </p>
              </div>
              <button
                type="button"
                onClick={() => setModal({ kind: "farm" })}
                className="inline-flex items-center gap-1.5 rounded-lg bg-imperial-deep text-white px-4 py-2.5 text-xs font-semibold shrink-0"
              >
                <Plus className="h-4 w-4" /> Add farm
              </button>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
              {filteredFarms.map((f) => {
                const t = periodAssetTotals.get(f.id) ?? {
                  inMinor: 0,
                  outMinor: 0,
                };
                const profit = t.inMinor - t.outMinor;
                return (
                  <article
                    key={f.id}
                    className="rounded-2xl bg-surface-white border border-border-ivory p-5 space-y-3"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <p className="text-[11px] font-mono text-imperial-secondary font-semibold">
                          {f.code}
                        </p>
                        <h2 className="font-serif text-lg font-semibold text-imperial-deep">
                          {f.name}
                        </h2>
                        <p className="text-xs text-muted-grey mt-0.5">
                          {f.location || "Kenya"}
                          {f.acreage ? ` · ${f.acreage}` : ""}
                        </p>
                      </div>
                      <span className="rounded-full bg-financial-green/10 text-financial-green px-2.5 py-0.5 text-[10px] font-semibold">
                        ACTIVE
                      </span>
                    </div>

                    {f.detail && (
                      <p className="text-xs text-muted-grey">{f.detail}</p>
                    )}

                    <div className="grid grid-cols-3 gap-2 pt-3 border-t border-border-ivory">
                      <div>
                        <p className="text-[10px] uppercase text-muted-grey">
                          Sales
                        </p>
                        <p className="text-xs font-semibold text-financial-green tabular-nums">
                          {formatKshStyle(t.inMinor, currency)}
                        </p>
                      </div>
                      <div>
                        <p className="text-[10px] uppercase text-muted-grey">
                          Inputs
                        </p>
                        <p className="text-xs font-semibold text-financial-red tabular-nums">
                          {formatKshStyle(t.outMinor, currency)}
                        </p>
                      </div>
                      <div className="text-right">
                        <p className="text-[10px] uppercase text-muted-grey">
                          Net
                        </p>
                        <p className="text-xs font-semibold text-imperial-deep tabular-nums">
                          {formatKshStyle(profit, currency)}
                        </p>
                      </div>
                    </div>
                  </article>
                );
              })}
            </div>
          </div>
        )}

        {/* MONEY IN & EXPENSES MODULES */}
        {(activeTab === "money-in" || activeTab === "expenses") && (
          <div className="space-y-4">
            <div className="flex items-end justify-between gap-3">
              <div>
                <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-muted-grey">
                  {activeTab === "money-in" ? "Income Ledger" : "Expense Ledger"}
                </p>
                <h1 className="mt-1 font-serif text-[30px] font-semibold text-imperial-deep leading-tight">
                  {activeTab === "money-in" ? "Money In" : "Expenses"}
                </h1>
              </div>
              <button
                type="button"
                onClick={() =>
                  setModal({
                    kind: "transaction",
                    defaultType: activeTab === "money-in" ? "IN" : "OUT",
                  })
                }
                className={`rounded-lg px-4 py-2.5 text-xs font-semibold text-white shrink-0 ${
                  activeTab === "money-in"
                    ? "bg-metallic-gold"
                    : "bg-imperial-deep"
                }`}
              >
                {activeTab === "money-in" ? "+ Log money in" : "+ Log expense"}
              </button>
            </div>

            <div className="rounded-2xl bg-surface-white border border-border-ivory overflow-hidden divide-y divide-border-ivory">
              {periodTransactions
                .filter((t) =>
                  activeTab === "money-in" ? t.type === "IN" : t.type === "OUT"
                )
                .map((tx) => {
                  const asset = tx.assetId ? assetMap.get(tx.assetId) : undefined;
                  const canReverse =
                    tx.status === "POSTED" &&
                    !reversedIds.has(tx.id) &&
                    !tx.reversesTransactionId;
                  return (
                    <div
                      key={tx.id}
                      className="p-4 flex items-center justify-between gap-3"
                    >
                      <div className="min-w-0">
                        <p className="text-sm font-medium text-imperial-deep truncate">
                          {tx.description}
                        </p>
                        <p className="text-[11px] text-muted-grey mt-0.5 tabular-nums">
                          {tx.reference} · {tx.date} ·{" "}
                          {paymentLabel(tx.paymentMethod)}
                          {asset ? ` · ${asset.code}` : ""}
                        </p>
                      </div>
                      <div className="text-right shrink-0 space-y-1">
                        <p
                          className={`text-sm font-semibold tabular-nums ${
                            tx.type === "IN"
                              ? "text-financial-green"
                              : "text-financial-red"
                          }`}
                        >
                          {formatKshStyle(
                            tx.type === "OUT" ? -tx.amountMinor : tx.amountMinor,
                            tx.currency,
                            true
                          )}
                        </p>
                        {canReverse ? (
                          <button
                            type="button"
                            onClick={() => handleReverseTransaction(tx)}
                            className="inline-flex items-center gap-1 text-[11px] font-medium text-imperial-secondary hover:underline"
                          >
                            <RotateCcw className="h-3 w-3" /> Reverse
                          </button>
                        ) : (
                          <span className="text-[10px] uppercase font-semibold text-muted-grey">
                            {tx.status}
                          </span>
                        )}
                      </div>
                    </div>
                  );
                })}
            </div>
          </div>
        )}

        {/* REPORTS MODULE (Multi-business Odoo-style comparison) */}
        {activeTab === "reports" && (
          <div className="space-y-4">
            <div className="flex items-end justify-between gap-3">
              <div>
                <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-muted-grey">
                  Executive Reports
                </p>
                <h1 className="mt-1 font-serif text-[30px] font-semibold text-imperial-deep leading-tight">
                  Reports
                </h1>
                <p className="mt-1 text-[13px] text-muted-grey">
                  All businesses compared for {periodMeta.label.toLowerCase()}
                </p>
              </div>
              {activeBusiness && (
                <button
                  type="button"
                  onClick={() =>
                    exportTransactionsCsv(
                      activeBusiness,
                      periodTransactions,
                      businessAssets
                    )
                  }
                  className="inline-flex items-center gap-1.5 rounded-lg bg-surface-white border border-border-ivory px-3.5 py-2 text-xs font-semibold text-imperial-deep shrink-0"
                >
                  <Download className="h-3.5 w-3.5" /> CSV
                </button>
              )}
            </div>

            <article className="rounded-2xl bg-surface-white border border-border-ivory p-5">
              <h2 className="font-serif text-lg font-semibold text-imperial-deep">
                Business Comparison
              </h2>
              <p className="text-xs text-muted-grey mb-4">
                Income vs running costs across all businesses
              </p>
              <div className="h-64 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart
                    data={businessSummaries.map((s) => ({
                      name: s.biz.name,
                      moneyIn: s.inMajor,
                      moneyOut: s.outMajor,
                    }))}
                    margin={{ top: 8, right: 6, left: -12, bottom: 0 }}
                  >
                    <CartesianGrid
                      strokeDasharray="3 3"
                      stroke="#E5DFD0"
                      vertical={false}
                    />
                    <XAxis
                      dataKey="name"
                      tick={{ fill: "#7B858D", fontSize: 11 }}
                      axisLine={{ stroke: "#E5DFD0" }}
                      tickLine={false}
                    />
                    <YAxis
                      tick={{ fill: "#7B858D", fontSize: 11 }}
                      axisLine={false}
                      tickLine={false}
                      tickFormatter={(v: number) =>
                        formatCompactMinor(v * 100, "KES")
                      }
                    />
                    <Tooltip
                      formatter={(val) =>
                        formatKshStyle(Math.round(Number(val ?? 0) * 100), "KES")
                      }
                      contentStyle={{
                        backgroundColor: "#0B1B2B",
                        borderColor: "#B18B32",
                        borderRadius: 10,
                        color: "#FFFFFF",
                        fontSize: 12,
                      }}
                      labelStyle={{ color: "#B18B32", fontWeight: 600 }}
                    />
                    <Legend wrapperStyle={{ fontSize: 11, paddingTop: 8 }} />
                    <Bar
                      dataKey="moneyIn"
                      name="Money In"
                      fill="#102A43"
                      radius={[5, 5, 0, 0]}
                    />
                    <Bar
                      dataKey="moneyOut"
                      name="Running Costs"
                      fill="#B18B32"
                      radius={[5, 5, 0, 0]}
                    />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </article>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-3.5">
              {businessSummaries.map((s) => (
                <article
                  key={s.biz.id}
                  className="rounded-2xl bg-surface-white border border-border-ivory p-4 space-y-2"
                >
                  <p className="font-serif text-base font-semibold text-imperial-deep">
                    {s.biz.name}
                  </p>
                  <div className="flex justify-between text-xs">
                    <span className="text-muted-grey">Money In</span>
                    <span className="font-semibold text-financial-green tabular-nums">
                      {formatKshStyle(s.inMinor, s.biz.currency)}
                    </span>
                  </div>
                  <div className="flex justify-between text-xs">
                    <span className="text-muted-grey">Running Costs</span>
                    <span className="font-semibold text-financial-red tabular-nums">
                      {formatKshStyle(s.outMinor, s.biz.currency)}
                    </span>
                  </div>
                  <div className="flex justify-between text-xs pt-2 border-t border-border-ivory">
                    <span className="font-medium text-imperial-deep">Net</span>
                    <span className="font-semibold text-imperial-deep tabular-nums">
                      {formatKshStyle(s.profitMinor, s.biz.currency)}
                    </span>
                  </div>
                </article>
              ))}
            </div>
          </div>
        )}

        <footer className="pt-4 text-center text-[10px] font-medium uppercase tracking-[0.2em] text-muted-grey/75">
          KODE · Fleet Ledger · Local browser storage (connect PostgreSQL in
          Phase 1 for cloud sync)
        </footer>
      </main>

      {/* Mobile Bottom Navigation Bar — Exact 7 items from screenshots, balanced cleanly */}
      <nav
        aria-label="Primary navigation"
        className="fixed bottom-0 inset-x-0 z-40 lg:hidden bg-surface-white border-t border-border-ivory grid grid-cols-7 h-[60px] px-0.5"
      >
        {NAV_ITEMS.map(({ id, label, icon: Icon }) => {
          const active = activeTab === id;
          return (
            <button
              key={id}
              type="button"
              onClick={() => {
                setActiveTab(id);
                setSearchQuery("");
              }}
              className={`flex flex-col items-center justify-center gap-0.5 transition-colors ${
                active ? "text-imperial-deep" : "text-muted-grey"
              }`}
            >
              <Icon
                className={`h-[18px] w-[18px] ${
                  active ? "stroke-[2.2]" : "stroke-[1.6]"
                }`}
              />
              <span
                className={`text-[9.5px] leading-none tracking-tight ${
                  active ? "font-semibold" : "font-normal"
                }`}
              >
                {label}
              </span>
            </button>
          );
        })}
      </nav>

      {/* Business Switcher Modal */}
      {modal?.kind === "switcher" && (
        <ModalSheet
          title="Your Businesses"
          subtitle="Switch between businesses or add a new workspace."
          onClose={() => setModal(null)}
        >
          <div className="space-y-2.5">
            {state.businesses.map((biz) => {
              const selected = biz.id === activeBusiness?.id;
              return (
                <div
                  key={biz.id}
                  className={`flex items-center justify-between gap-2 rounded-xl border p-3 ${
                    selected
                      ? "border-metallic-gold bg-warm-ivory/60"
                      : "border-border-ivory bg-surface-white"
                  }`}
                >
                  <button
                    type="button"
                    onClick={() => {
                      setState((prev) => ({
                        ...prev,
                        activeBusinessId: biz.id,
                      }));
                      setModal(null);
                    }}
                    className="flex-1 text-left min-w-0"
                  >
                    <p className="font-medium text-sm text-imperial-deep truncate">
                      {biz.name}
                    </p>
                    <p className="text-[11px] text-muted-grey">
                      {biz.branch} · {biz.currency}
                    </p>
                  </button>
                  {selected ? (
                    <Check className="h-4 w-4 text-metallic-gold shrink-0" />
                  ) : (
                    <button
                      type="button"
                      onClick={() => handleDeleteBusiness(biz.id)}
                      aria-label={`Delete ${biz.name}`}
                      className="p-1.5 text-muted-grey hover:text-financial-red"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  )}
                </div>
              );
            })}

            <div className="pt-2 flex flex-col gap-2">
              <button
                type="button"
                onClick={() => setModal({ kind: "business" })}
                className="w-full rounded-xl bg-imperial-deep text-white py-3 text-sm font-semibold"
              >
                + Add new business
              </button>
              <button
                type="button"
                onClick={handleResetSampleData}
                className="w-full rounded-xl border border-border-ivory py-2.5 text-xs font-medium text-muted-grey hover:text-imperial-deep"
              >
                Restore default MOTIUS ledger
              </button>
            </div>
          </div>
        </ModalSheet>
      )}

      {modal?.kind === "business" && (
        <ModalSheet
          title="Add Business"
          subtitle="Create an independent workspace for another business."
          onClose={() => setModal(null)}
        >
          <AddBusinessForm
            onCancel={() => setModal(null)}
            onSubmit={handleCreateBusiness}
          />
        </ModalSheet>
      )}

      {modal?.kind === "vehicle" && (
        <ModalSheet
          title="Register a Vehicle"
          subtitle="Add a truck, bus, car, or motorcycle to the register."
          onClose={() => setModal(null)}
        >
          <AddVehicleForm
            onCancel={() => setModal(null)}
            onSubmit={(data) =>
              handleAddAsset({
                category: "VEHICLE",
                code: data.reg,
                name: data.model,
                detail: data.route,
                driverName: data.driverName,
                driverPhone: data.driverPhone,
              })
            }
          />
        </ModalSheet>
      )}

      {modal?.kind === "room" && (
        <ModalSheet
          title="Add Rental Room"
          subtitle="Track tenant, rent amount, and occupancy."
          onClose={() => setModal(null)}
        >
          <AddRoomForm
            onCancel={() => setModal(null)}
            onSubmit={(data) =>
              handleAddAsset({
                category: "PROPERTY",
                code: data.code,
                name: data.name,
                detail: data.detail,
                tenantName: data.tenantName,
                tenantPhone: data.tenantPhone,
                monthlyRentMinor: data.monthlyRentMinor,
                roomStatus: data.roomStatus,
              })
            }
          />
        </ModalSheet>
      )}

      {modal?.kind === "farm" && (
        <ModalSheet
          title="Add Farm"
          subtitle="Track acreage, inputs, harvests, and sales."
          onClose={() => setModal(null)}
        >
          <AddFarmForm
            onCancel={() => setModal(null)}
            onSubmit={(data) =>
              handleAddAsset({
                category: "FARM",
                code: data.code,
                name: data.name,
                detail: data.detail,
                location: data.location,
                acreage: data.acreage,
              })
            }
          />
        </ModalSheet>
      )}

      {modal?.kind === "transaction" && (
        <ModalSheet
          title={modal.defaultType === "IN" ? "Log money in" : "Log expense"}
          subtitle="Stored in exact integer minor units — never floating point."
          onClose={() => setModal(null)}
        >
          <RecordTransactionForm
            defaultType={modal.defaultType}
            defaultAssetId={modal.defaultAssetId ?? ""}
            currency={currency}
            assets={state.assets}
            onCancel={() => setModal(null)}
            onSubmit={handleRecordTransaction}
          />
        </ModalSheet>
      )}

      {toast && (
        <div
          role="status"
          className="fixed bottom-20 lg:bottom-6 right-4 left-4 sm:left-auto sm:max-w-sm z-50 rounded-xl bg-imperial-deep text-white border border-metallic-gold/50 px-4 py-3 text-xs font-medium shadow-xl flex items-center gap-2"
        >
          <span className="h-2 w-2 rounded-full bg-metallic-gold shrink-0" />
          <span>{toast}</span>
        </div>
      )}
    </div>
  );
}

function ModalSheet({
  title,
  subtitle,
  onClose,
  children,
}: {
  title: string;
  subtitle?: string;
  onClose: () => void;
  children: React.ReactNode;
}) {
  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center">
      <div
        className="fixed inset-0 bg-imperial-deep/65 backdrop-blur-[2px]"
        onClick={onClose}
      />
      <div className="relative z-10 w-full sm:max-w-md rounded-t-3xl sm:rounded-2xl bg-surface-white shadow-2xl border border-border-ivory max-h-[90vh] overflow-y-auto">
        <div className="sticky top-0 bg-surface-white px-5 pt-5 pb-3 border-b border-border-ivory flex items-start justify-between gap-3">
          <div>
            <h2 className="font-serif text-xl font-semibold text-imperial-deep">
              {title}
            </h2>
            {subtitle && (
              <p className="text-xs text-muted-grey mt-0.5">{subtitle}</p>
            )}
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close"
            className="p-1.5 rounded-lg text-muted-grey hover:bg-warm-ivory"
          >
            <X className="h-5 w-5" />
          </button>
        </div>
        <div className="p-5">{children}</div>
      </div>
    </div>
  );
}

function InputField({
  label,
  value,
  onChange,
  placeholder,
  type = "text",
  inputMode,
}: {
  label: string;
  value: string;
  onChange: (v: string) => void;
  placeholder?: string;
  type?: string;
  inputMode?: "decimal" | "tel" | "text";
}) {
  return (
    <div>
      <label className="block text-[11px] font-semibold uppercase tracking-[0.12em] text-imperial-secondary mb-1.5">
        {label}
      </label>
      <input
        type={type}
        inputMode={inputMode}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        className="w-full rounded-xl border border-border-ivory bg-warm-ivory/35 px-3.5 py-2.5 text-sm outline-none focus:border-imperial-blue"
      />
    </div>
  );
}

function AddBusinessForm({
  onCancel,
  onSubmit,
}: {
  onCancel: () => void;
  onSubmit: (d: {
    name: string;
    branch: string;
    category: BusinessCategory;
    currency: CurrencyCode;
  }) => void;
}) {
  const [name, setName] = useState("");
  const [branch, setBranch] = useState("Nairobi HQ");
  const [category, setCategory] = useState<BusinessCategory>("VEHICLES");
  const [currency, setCurrency] = useState<CurrencyCode>("KES");
  const [error, setError] = useState<string | null>(null);

  return (
    <form
      className="space-y-3.5"
      onSubmit={(e) => {
        e.preventDefault();
        if (!name.trim()) return setError("Enter a business name.");
        onSubmit({ name, branch, category, currency });
      }}
    >
      <InputField
        label="Business Name"
        value={name}
        onChange={(v) => {
          setName(v);
          setError(null);
        }}
        placeholder="e.g. Rift Valley Logistics"
      />
      <InputField
        label="Branch / Location"
        value={branch}
        onChange={setBranch}
      />
      <div className="grid grid-cols-2 gap-3">
        <div>
          <label className="block text-[11px] font-semibold uppercase tracking-[0.12em] text-imperial-secondary mb-1.5">
            Type
          </label>
          <select
            value={category}
            onChange={(e) => setCategory(e.target.value as BusinessCategory)}
            className="w-full rounded-xl border border-border-ivory bg-warm-ivory/35 px-3 py-2.5 text-sm outline-none"
          >
            <option value="VEHICLES">Vehicles</option>
            <option value="PROPERTIES">Properties</option>
            <option value="FARMS">Farms</option>
            <option value="MIXED">Mixed</option>
          </select>
        </div>
        <div>
          <label className="block text-[11px] font-semibold uppercase tracking-[0.12em] text-imperial-secondary mb-1.5">
            Currency
          </label>
          <select
            value={currency}
            onChange={(e) => setCurrency(e.target.value as CurrencyCode)}
            className="w-full rounded-xl border border-border-ivory bg-warm-ivory/35 px-3 py-2.5 text-sm outline-none"
          >
            {(Object.keys(CURRENCY_META) as CurrencyCode[]).map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
          </select>
        </div>
      </div>
      {error && <p className="text-xs text-financial-red">{error}</p>}
      <div className="flex gap-2.5 pt-2">
        <button
          type="button"
          onClick={onCancel}
          className="flex-1 rounded-xl border border-border-ivory py-2.5 text-sm font-medium text-muted-grey"
        >
          Cancel
        </button>
        <button
          type="submit"
          className="flex-1 rounded-xl bg-imperial-deep text-white py-2.5 text-sm font-semibold"
        >
          Create
        </button>
      </div>
    </form>
  );
}

function AddVehicleForm({
  onCancel,
  onSubmit,
}: {
  onCancel: () => void;
  onSubmit: (d: {
    reg: string;
    model: string;
    driverName: string;
    driverPhone: string;
    route: string;
  }) => void;
}) {
  const [reg, setReg] = useState("");
  const [model, setModel] = useState("Isuzu FRR 90");
  const [driverName, setDriverName] = useState("");
  const [driverPhone, setDriverPhone] = useState("");
  const [route, setRoute] = useState("");
  const [error, setError] = useState<string | null>(null);

  return (
    <form
      className="space-y-3.5"
      onSubmit={(e) => {
        e.preventDefault();
        if (!reg.trim()) return setError("Enter registration plate.");
        onSubmit({ reg, model, driverName, driverPhone, route });
      }}
    >
      <InputField
        label="Registration Plate"
        value={reg}
        onChange={(v) => {
          setReg(v);
          setError(null);
        }}
        placeholder="e.g. KEA 123A"
      />
      <InputField label="Make & Model" value={model} onChange={setModel} />
      <div className="grid grid-cols-2 gap-3">
        <InputField
          label="Driver Name"
          value={driverName}
          onChange={setDriverName}
          placeholder="e.g. Kamau"
        />
        <InputField
          label="Driver Phone"
          value={driverPhone}
          onChange={setDriverPhone}
          placeholder="07..."
          inputMode="tel"
        />
      </div>
      <InputField
        label="Route / Notes"
        value={route}
        onChange={setRoute}
        placeholder="Optional"
      />
      {error && <p className="text-xs text-financial-red">{error}</p>}
      <div className="flex gap-2.5 pt-2">
        <button
          type="button"
          onClick={onCancel}
          className="flex-1 rounded-xl border border-border-ivory py-2.5 text-sm font-medium text-muted-grey"
        >
          Cancel
        </button>
        <button
          type="submit"
          className="flex-1 rounded-xl bg-imperial-deep text-white py-2.5 text-sm font-semibold"
        >
          Register
        </button>
      </div>
    </form>
  );
}

function AddRoomForm({
  onCancel,
  onSubmit,
}: {
  onCancel: () => void;
  onSubmit: (d: {
    code: string;
    name: string;
    detail: string;
    tenantName: string;
    tenantPhone: string;
    monthlyRentMinor: number | undefined;
    roomStatus: RoomStatus;
  }) => void;
}) {
  const [code, setCode] = useState("");
  const [name, setName] = useState("");
  const [detail, setDetail] = useState("");
  const [tenantName, setTenantName] = useState("");
  const [tenantPhone, setTenantPhone] = useState("");
  const [rent, setRent] = useState("");
  const [roomStatus, setRoomStatus] = useState<RoomStatus>("AVAILABLE");

  return (
    <form
      className="space-y-3.5"
      onSubmit={(e) => {
        e.preventDefault();
        if (!code.trim() || !name.trim()) return;
        const parsedRent = parseAmountToMinor(rent) ?? undefined;
        onSubmit({
          code,
          name,
          detail,
          tenantName,
          tenantPhone,
          monthlyRentMinor: parsedRent,
          roomStatus,
        });
      }}
    >
      <div className="grid grid-cols-2 gap-3">
        <InputField
          label="Room Code"
          value={code}
          onChange={setCode}
          placeholder="RM B-02"
        />
        <InputField
          label="Monthly Rent"
          value={rent}
          onChange={setRent}
          placeholder="25000"
          inputMode="decimal"
        />
      </div>
      <InputField
        label="Property & Type"
        value={name}
        onChange={setName}
        placeholder="e.g. Kilimani Courts · 1BR"
      />
      <div className="grid grid-cols-2 gap-3">
        <InputField
          label="Tenant Name"
          value={tenantName}
          onChange={setTenantName}
          placeholder="Optional"
        />
        <InputField
          label="Tenant Phone"
          value={tenantPhone}
          onChange={setTenantPhone}
          placeholder="07..."
          inputMode="tel"
        />
      </div>
      <div>
        <label className="block text-[11px] font-semibold uppercase tracking-[0.12em] text-imperial-secondary mb-1.5">
          Status
        </label>
        <select
          value={roomStatus}
          onChange={(e) => setRoomStatus(e.target.value as RoomStatus)}
          className="w-full rounded-xl border border-border-ivory bg-warm-ivory/35 px-3 py-2.5 text-sm outline-none"
        >
          <option value="AVAILABLE">Available</option>
          <option value="OCCUPIED">Occupied</option>
          <option value="RESERVED">Reserved</option>
          <option value="MAINTENANCE">Maintenance</option>
        </select>
      </div>
      <InputField
        label="Notes"
        value={detail}
        onChange={setDetail}
        placeholder="Optional"
      />
      <div className="flex gap-2.5 pt-2">
        <button
          type="button"
          onClick={onCancel}
          className="flex-1 rounded-xl border border-border-ivory py-2.5 text-sm font-medium text-muted-grey"
        >
          Cancel
        </button>
        <button
          type="submit"
          className="flex-1 rounded-xl bg-imperial-deep text-white py-2.5 text-sm font-semibold"
        >
          Save room
        </button>
      </div>
    </form>
  );
}

function AddFarmForm({
  onCancel,
  onSubmit,
}: {
  onCancel: () => void;
  onSubmit: (d: {
    code: string;
    name: string;
    location: string;
    acreage: string;
    detail: string;
  }) => void;
}) {
  const [code, setCode] = useState("");
  const [name, setName] = useState("");
  const [location, setLocation] = useState("");
  const [acreage, setAcreage] = useState("");
  const [detail, setDetail] = useState("");

  return (
    <form
      className="space-y-3.5"
      onSubmit={(e) => {
        e.preventDefault();
        if (!code.trim() || !name.trim()) return;
        onSubmit({ code, name, location, acreage, detail });
      }}
    >
      <div className="grid grid-cols-2 gap-3">
        <InputField
          label="Code"
          value={code}
          onChange={setCode}
          placeholder="FRM-02"
        />
        <InputField
          label="Acreage"
          value={acreage}
          onChange={setAcreage}
          placeholder="5 acres"
        />
      </div>
      <InputField
        label="Farm Name"
        value={name}
        onChange={setName}
        placeholder="e.g. Nakuru Maize Plot"
      />
      <InputField
        label="Location"
        value={location}
        onChange={setLocation}
        placeholder="e.g. Nakuru"
      />
      <InputField
        label="Crops / Livestock Notes"
        value={detail}
        onChange={setDetail}
        placeholder="Optional"
      />
      <div className="flex gap-2.5 pt-2">
        <button
          type="button"
          onClick={onCancel}
          className="flex-1 rounded-xl border border-border-ivory py-2.5 text-sm font-medium text-muted-grey"
        >
          Cancel
        </button>
        <button
          type="submit"
          className="flex-1 rounded-xl bg-imperial-deep text-white py-2.5 text-sm font-semibold"
        >
          Save farm
        </button>
      </div>
    </form>
  );
}

function RecordTransactionForm({
  defaultType,
  defaultAssetId,
  currency,
  assets,
  onCancel,
  onSubmit,
}: {
  defaultType: TransactionType;
  defaultAssetId: string;
  currency: CurrencyCode;
  assets: WorkspaceAsset[];
  onCancel: () => void;
  onSubmit: (d: {
    type: TransactionType;
    amountMinor: number;
    category: string;
    description: string;
    paymentMethod: PaymentMethod;
    assetId: string | null;
    date: string;
  }) => void;
}) {
  const [type, setType] = useState<TransactionType>(defaultType);
  const categories = type === "IN" ? INCOME_CATEGORIES : EXPENSE_CATEGORIES;
  const [amount, setAmount] = useState("");
  const [category, setCategory] = useState(categories[0] ?? "Other");
  const [description, setDescription] = useState("");
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>("MPESA");
  const [assetId, setAssetId] = useState(defaultAssetId);
  const [date, setDate] = useState(todayIsoDate());
  const [error, setError] = useState<string | null>(null);

  return (
    <form
      className="space-y-3.5"
      onSubmit={(e) => {
        e.preventDefault();
        const minor = parseAmountToMinor(amount);
        if (!minor) return setError("Enter a valid positive amount.");
        if (!description.trim()) return setError("Add a short description.");
        onSubmit({
          type,
          amountMinor: minor,
          category,
          description,
          paymentMethod,
          assetId: assetId || null,
          date,
        });
      }}
    >
      <div className="grid grid-cols-2 gap-1.5 p-1 rounded-xl bg-warm-ivory border border-border-ivory">
        <button
          type="button"
          onClick={() => {
            setType("IN");
            setCategory(INCOME_CATEGORIES[0] ?? "Other");
          }}
          className={`rounded-lg py-2 text-xs font-semibold ${
            type === "IN" ? "bg-metallic-gold text-white" : "text-muted-grey"
          }`}
        >
          Money In
        </button>
        <button
          type="button"
          onClick={() => {
            setType("OUT");
            setCategory(EXPENSE_CATEGORIES[0] ?? "Other");
          }}
          className={`rounded-lg py-2 text-xs font-semibold ${
            type === "OUT" ? "bg-imperial-deep text-white" : "text-muted-grey"
          }`}
        >
          Expense
        </button>
      </div>

      <InputField
        label={`Amount (${currency === "KES" ? "Ksh" : currency})`}
        value={amount}
        onChange={(v) => {
          setAmount(v);
          setError(null);
        }}
        placeholder="0.00"
        inputMode="decimal"
      />
      <InputField
        label="Description"
        value={description}
        onChange={(v) => {
          setDescription(v);
          setError(null);
        }}
        placeholder={
          type === "IN"
            ? "e.g. KDQ 496Z · Mombasa trip"
            : "e.g. Fuel refill or repairs"
        }
      />
      <div className="grid grid-cols-2 gap-3">
        <div>
          <label className="block text-[11px] font-semibold uppercase tracking-[0.12em] text-imperial-secondary mb-1.5">
            Category
          </label>
          <select
            value={category}
            onChange={(e) => setCategory(e.target.value)}
            className="w-full rounded-xl border border-border-ivory bg-warm-ivory/35 px-3 py-2.5 text-sm outline-none"
          >
            {categories.map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
          </select>
        </div>
        <div>
          <label className="block text-[11px] font-semibold uppercase tracking-[0.12em] text-imperial-secondary mb-1.5">
            Method
          </label>
          <select
            value={paymentMethod}
            onChange={(e) => setPaymentMethod(e.target.value as PaymentMethod)}
            className="w-full rounded-xl border border-border-ivory bg-warm-ivory/35 px-3 py-2.5 text-sm outline-none"
          >
            {PAYMENT_METHODS.map((m) => (
              <option key={m.id} value={m.id}>
                {m.label}
              </option>
            ))}
          </select>
        </div>
      </div>
      <div className="grid grid-cols-2 gap-3">
        <InputField
          label="Date"
          type="date"
          value={date}
          onChange={setDate}
        />
        <div>
          <label className="block text-[11px] font-semibold uppercase tracking-[0.12em] text-imperial-secondary mb-1.5">
            Asset
          </label>
          <select
            value={assetId}
            onChange={(e) => setAssetId(e.target.value)}
            className="w-full rounded-xl border border-border-ivory bg-warm-ivory/35 px-3 py-2.5 text-sm outline-none"
          >
            <option value="">General</option>
            {assets.map((a) => (
              <option key={a.id} value={a.id}>
                {a.code} — {a.name}
              </option>
            ))}
          </select>
        </div>
      </div>

      {error && <p className="text-xs text-financial-red">{error}</p>}

      <div className="flex gap-2.5 pt-2">
        <button
          type="button"
          onClick={onCancel}
          className="flex-1 rounded-xl border border-border-ivory py-2.5 text-sm font-medium text-muted-grey"
        >
          Cancel
        </button>
        <button
          type="submit"
          className={`flex-1 rounded-xl text-white py-2.5 text-sm font-semibold ${
            type === "IN" ? "bg-metallic-gold" : "bg-imperial-deep"
          }`}
        >
          Save
        </button>
      </div>
    </form>
  );
}
