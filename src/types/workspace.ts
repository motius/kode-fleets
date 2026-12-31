export type CurrencyCode = "KES" | "USD" | "UGX" | "TZS" | "GBP" | "EUR";

export type BusinessCategory =
  | "MIXED"
  | "VEHICLES"
  | "PROPERTIES"
  | "FARMS"
  | "GENERAL";

export type AssetCategory = "VEHICLE" | "PROPERTY" | "FARM" | "EQUIPMENT";

export type PaymentMethod =
  | "MPESA"
  | "BANK_TRANSFER"
  | "CASH"
  | "CHEQUE"
  | "CARD";

export type TransactionType = "IN" | "OUT";

export type TransactionStatus = "POSTED" | "PENDING" | "REVERSED";

export type RoomStatus =
  | "AVAILABLE"
  | "OCCUPIED"
  | "RESERVED"
  | "MAINTENANCE";

export interface Business {
  id: string;
  name: string;
  branch: string;
  category: BusinessCategory;
  currency: CurrencyCode;
  isExample?: boolean;
  createdAt: string;
}

export interface WorkspaceAsset {
  id: string;
  businessId: string;
  category: AssetCategory;
  name: string;
  code: string;
  detail: string;
  /** Vehicle driver info */
  driverName?: string;
  driverPhone?: string;
  /** Property / Room info */
  tenantName?: string;
  tenantPhone?: string;
  monthlyRentMinor?: number;
  roomStatus?: RoomStatus;
  /** Farm info */
  location?: string;
  acreage?: string;
  status: "ACTIVE" | "MAINTENANCE" | "INACTIVE";
  createdAt: string;
}

export interface MoneyTransaction {
  id: string;
  businessId: string;
  reference: string;
  type: TransactionType;
  category: string;
  description: string;
  /** Stored strictly as integer minor units (e.g. cents) — never floats. */
  amountMinor: number;
  currency: CurrencyCode;
  paymentMethod: PaymentMethod;
  assetId: string | null;
  status: TransactionStatus;
  reversesTransactionId: string | null;
  date: string; // YYYY-MM-DD
  createdAt: string;
}

export interface WorkspaceState {
  activeBusinessId: string | null;
  signedInEmail: string | null;
  businesses: Business[];
  assets: WorkspaceAsset[];
  transactions: MoneyTransaction[];
}

export type PeriodFilter =
  | "today"
  | "week"
  | "month"
  | "last_month"
  | "30d";
