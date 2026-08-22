import type {
  FundMarket,
  FundRiskLevel,
  FundType,
  MarketInstrumentType,
} from "@/generated/prisma/enums";

export type FundCatalogItem = {
  code: string;
  company?: string;
  currency: string;
  market: FundMarket;
  metadata?: Record<string, unknown>;
  name: string;
  providerId?: string;
  riskLevel: FundRiskLevel;
  type: FundType;
};

export type FundNavPoint = {
  accumulatedNav?: string;
  adjustedNav?: string;
  dailyReturnPct?: string;
  source: string;
  tradeDate: Date;
  unitNav: string;
};

export type MarketQuotePoint = {
  changePct?: string;
  close: string;
  high?: string;
  low?: string;
  open?: string;
  source: string;
  tradeDate: Date;
  volume?: string;
};

export type MarketInstrumentDefinition = {
  currency: string;
  name: string;
  providerId?: string;
  symbol: string;
  type: MarketInstrumentType;
};

export interface FundDataProvider {
  readonly name: string;
  getCatalog(): Promise<FundCatalogItem[]>;
  getNavHistory(input: {
    code: string;
    endDate?: Date;
    market: FundMarket;
    startDate?: Date;
  }): Promise<FundNavPoint[]>;
}

export interface MarketDataProvider {
  readonly name: string;
  getDailyQuotes(input: {
    endDate?: Date;
    instrument: MarketInstrumentDefinition;
    startDate?: Date;
  }): Promise<MarketQuotePoint[]>;
}

export type ProviderStatusView = {
  dataType: string;
  lastError: string | null;
  lastSuccessAt: Date | null;
  provider: string;
  recordCount: number;
  status: "UNKNOWN" | "HEALTHY" | "DEGRADED" | "FAILED";
};
