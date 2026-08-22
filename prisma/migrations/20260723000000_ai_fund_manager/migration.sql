-- CreateEnum
CREATE TYPE "FundMarket" AS ENUM ('CN_OTC', 'CN_EXCHANGE', 'HK', 'US', 'GLOBAL');

-- CreateEnum
CREATE TYPE "FundType" AS ENUM ('EQUITY', 'BOND', 'MIXED', 'INDEX', 'ETF', 'QDII', 'MONEY', 'COMMODITY', 'FOF', 'OTHER');

-- CreateEnum
CREATE TYPE "FundRiskLevel" AS ENUM ('LOW', 'MEDIUM_LOW', 'MEDIUM', 'MEDIUM_HIGH', 'HIGH', 'UNKNOWN');

-- CreateEnum
CREATE TYPE "FundSignal" AS ENUM ('STRONG_BUY', 'BUY', 'HOLD', 'REDUCE', 'SELL');

-- CreateEnum
CREATE TYPE "ForecastHorizon" AS ENUM ('DAY_7', 'DAY_30', 'DAY_90');

-- CreateEnum
CREATE TYPE "MarketInstrumentType" AS ENUM ('INDEX', 'COMMODITY', 'FX', 'RATE');

-- CreateEnum
CREATE TYPE "NewsSentiment" AS ENUM ('POSITIVE', 'NEUTRAL', 'NEGATIVE');

-- CreateEnum
CREATE TYPE "PortfolioTransactionType" AS ENUM ('BUY', 'SELL', 'DIVIDEND', 'FEE', 'ADJUSTMENT');

-- CreateEnum
CREATE TYPE "ProviderHealthStatus" AS ENUM ('UNKNOWN', 'HEALTHY', 'DEGRADED', 'FAILED');

-- CreateEnum
CREATE TYPE "FundJobType" AS ENUM ('FUND_SYNC', 'NEWS_SYNC', 'MARKET_SYNC', 'ANALYSIS', 'REPORT', 'NOTIFICATION', 'BACKTEST');

-- CreateEnum
CREATE TYPE "FundJobStatus" AS ENUM ('PENDING', 'RUNNING', 'COMPLETED', 'FAILED');

-- CreateEnum
CREATE TYPE "NotificationChannel" AS ENUM ('EMAIL');

-- CreateEnum
CREATE TYPE "NotificationDeliveryStatus" AS ENUM ('PENDING', 'SENT', 'FAILED', 'SKIPPED');

-- CreateEnum
CREATE TYPE "BacktestStatus" AS ENUM ('PENDING', 'RUNNING', 'COMPLETED', 'FAILED');

-- AlterEnum
ALTER TYPE "AIModule" ADD VALUE 'FUNDS';

-- AlterEnum
-- This migration adds more than one value to an enum.
-- With PostgreSQL versions 11 and earlier, this is not possible
-- in a single migration. This can be worked around by creating
-- multiple migrations, each migration adding only one value to
-- the enum.


ALTER TYPE "AIIntent" ADD VALUE 'ANALYZE_FUND';
ALTER TYPE "AIIntent" ADD VALUE 'ANALYZE_FINANCIAL_NEWS';
ALTER TYPE "AIIntent" ADD VALUE 'GENERATE_FUND_REPORT';

-- CreateTable
CREATE TABLE "Fund" (
    "id" TEXT NOT NULL,
    "code" TEXT NOT NULL,
    "market" "FundMarket" NOT NULL DEFAULT 'CN_OTC',
    "name" TEXT NOT NULL,
    "type" "FundType" NOT NULL DEFAULT 'OTHER',
    "company" TEXT,
    "riskLevel" "FundRiskLevel" NOT NULL DEFAULT 'UNKNOWN',
    "currency" TEXT NOT NULL DEFAULT 'CNY',
    "benchmarkCode" TEXT,
    "provider" TEXT NOT NULL,
    "providerId" TEXT,
    "metadataJson" JSONB,
    "active" BOOLEAN NOT NULL DEFAULT true,
    "lastSyncedAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Fund_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "FundNavDaily" (
    "id" TEXT NOT NULL,
    "fundId" TEXT NOT NULL,
    "tradeDate" TIMESTAMP(3) NOT NULL,
    "unitNav" DECIMAL(20,8) NOT NULL,
    "accumulatedNav" DECIMAL(20,8),
    "adjustedNav" DECIMAL(20,8),
    "dailyReturnPct" DECIMAL(12,6),
    "weeklyReturnPct" DECIMAL(12,6),
    "monthlyReturnPct" DECIMAL(12,6),
    "yearlyReturnPct" DECIMAL(12,6),
    "totalNetAssets" DECIMAL(28,4),
    "source" TEXT NOT NULL,
    "rawJson" JSONB,
    "fetchedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "FundNavDaily_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "MarketInstrument" (
    "id" TEXT NOT NULL,
    "symbol" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "type" "MarketInstrumentType" NOT NULL,
    "currency" TEXT NOT NULL,
    "provider" TEXT NOT NULL,
    "providerId" TEXT,
    "metadataJson" JSONB,
    "active" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "MarketInstrument_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "MarketQuoteDaily" (
    "id" TEXT NOT NULL,
    "instrumentId" TEXT NOT NULL,
    "tradeDate" TIMESTAMP(3) NOT NULL,
    "open" DECIMAL(20,8),
    "high" DECIMAL(20,8),
    "low" DECIMAL(20,8),
    "close" DECIMAL(20,8) NOT NULL,
    "changePct" DECIMAL(12,6),
    "volume" DECIMAL(28,4),
    "source" TEXT NOT NULL,
    "rawJson" JSONB,
    "fetchedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "MarketQuoteDaily_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "NewsArticle" (
    "id" TEXT NOT NULL,
    "source" TEXT NOT NULL,
    "externalId" TEXT,
    "url" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "summary" TEXT,
    "content" TEXT,
    "language" TEXT NOT NULL DEFAULT 'zh-CN',
    "publishedAt" TIMESTAMP(3) NOT NULL,
    "contentHash" TEXT NOT NULL,
    "metadataJson" JSONB,
    "fetchedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "analyzedAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "NewsArticle_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "NewsFundImpact" (
    "id" TEXT NOT NULL,
    "articleId" TEXT NOT NULL,
    "fundId" TEXT NOT NULL,
    "sentiment" "NewsSentiment" NOT NULL,
    "impactScore" INTEGER NOT NULL,
    "confidence" DECIMAL(6,5) NOT NULL,
    "rationale" TEXT NOT NULL,
    "aiModel" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "NewsFundImpact_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "FundMetricSnapshot" (
    "id" TEXT NOT NULL,
    "fundId" TEXT NOT NULL,
    "asOfDate" TIMESTAMP(3) NOT NULL,
    "return7dPct" DECIMAL(12,6),
    "return30dPct" DECIMAL(12,6),
    "return90dPct" DECIMAL(12,6),
    "volatility30dPct" DECIMAL(12,6),
    "maxDrawdown90dPct" DECIMAL(12,6),
    "historicalPercentile" DECIMAL(6,5),
    "valuationScore" INTEGER,
    "sentimentScore" INTEGER,
    "flowScore" INTEGER,
    "trendScore" INTEGER NOT NULL,
    "calculationVersion" TEXT NOT NULL,
    "evidenceJson" JSONB NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "FundMetricSnapshot_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "FundAnalysis" (
    "id" TEXT NOT NULL,
    "fundId" TEXT NOT NULL,
    "asOfDate" TIMESTAMP(3) NOT NULL,
    "buyScore" INTEGER NOT NULL,
    "sellRiskScore" INTEGER NOT NULL,
    "trendScore" INTEGER NOT NULL,
    "signal" "FundSignal" NOT NULL,
    "riskLevel" "FundRiskLevel" NOT NULL,
    "summary" TEXT NOT NULL,
    "rationaleJson" JSONB NOT NULL,
    "evidenceJson" JSONB NOT NULL,
    "provider" TEXT NOT NULL,
    "model" TEXT NOT NULL,
    "modelVersion" TEXT NOT NULL,
    "dataCutoff" TIMESTAMP(3) NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "FundAnalysis_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "FundForecast" (
    "id" TEXT NOT NULL,
    "fundId" TEXT NOT NULL,
    "metricSnapshotId" TEXT,
    "asOfDate" TIMESTAMP(3) NOT NULL,
    "horizon" "ForecastHorizon" NOT NULL,
    "upProbability" DECIMAL(6,5) NOT NULL,
    "downProbability" DECIMAL(6,5) NOT NULL,
    "expectedLowPct" DECIMAL(12,6),
    "expectedHighPct" DECIMAL(12,6),
    "confidence" DECIMAL(6,5) NOT NULL,
    "signal" "FundSignal" NOT NULL,
    "modelVersion" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "FundForecast_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "PredictionEvaluation" (
    "id" TEXT NOT NULL,
    "forecastId" TEXT NOT NULL,
    "evaluatedAt" TIMESTAMP(3) NOT NULL,
    "realizedReturnPct" DECIMAL(12,6) NOT NULL,
    "directionCorrect" BOOLEAN NOT NULL,
    "brierScore" DECIMAL(8,7),
    "actualSignal" "FundSignal" NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "PredictionEvaluation_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "UserFundWatch" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "fundId" TEXT NOT NULL,
    "notes" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "UserFundWatch_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "UserFundPlan" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "monthlyAmount" DECIMAL(20,2) NOT NULL,
    "investmentCycleMonths" INTEGER NOT NULL,
    "riskPreference" "FundRiskLevel" NOT NULL,
    "active" BOOLEAN NOT NULL DEFAULT true,
    "recommendationJson" JSONB,
    "nextReviewAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "UserFundPlan_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "FundPlanAllocation" (
    "id" TEXT NOT NULL,
    "planId" TEXT NOT NULL,
    "fundId" TEXT NOT NULL,
    "targetWeight" DECIMAL(6,5) NOT NULL,
    "recommendedAmount" DECIMAL(20,2),
    "reason" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "FundPlanAllocation_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "PortfolioAccount" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "currency" TEXT NOT NULL DEFAULT 'CNY',
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "PortfolioAccount_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "PortfolioTransaction" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "accountId" TEXT NOT NULL,
    "fundId" TEXT NOT NULL,
    "type" "PortfolioTransactionType" NOT NULL,
    "tradeDate" TIMESTAMP(3) NOT NULL,
    "amount" DECIMAL(20,2) NOT NULL,
    "units" DECIMAL(24,8),
    "nav" DECIMAL(20,8),
    "fee" DECIMAL(20,2) NOT NULL DEFAULT 0,
    "notes" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "PortfolioTransaction_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "PortfolioSnapshot" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "accountId" TEXT NOT NULL,
    "fundId" TEXT NOT NULL,
    "snapshotDate" TIMESTAMP(3) NOT NULL,
    "units" DECIMAL(24,8) NOT NULL,
    "costAmount" DECIMAL(20,2) NOT NULL,
    "currentValue" DECIMAL(20,2) NOT NULL,
    "profitLoss" DECIMAL(20,2) NOT NULL,
    "profitLossPct" DECIMAL(12,6) NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "PortfolioSnapshot_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "DailyFundReport" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "reportDate" TIMESTAMP(3) NOT NULL,
    "marketSummary" TEXT NOT NULL,
    "newsSummary" TEXT NOT NULL,
    "portfolioSummary" TEXT NOT NULL,
    "riskAlertsJson" JSONB NOT NULL,
    "recommendationsJson" JSONB NOT NULL,
    "provider" TEXT NOT NULL,
    "model" TEXT NOT NULL,
    "generatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "DailyFundReport_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "NotificationPreference" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "emailEnabled" BOOLEAN NOT NULL DEFAULT false,
    "emailAddress" TEXT,
    "dailyReportEnabled" BOOLEAN NOT NULL DEFAULT true,
    "minimumBuyScore" INTEGER NOT NULL DEFAULT 80,
    "minimumSellRisk" INTEGER NOT NULL DEFAULT 80,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "NotificationPreference_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "NotificationDelivery" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "reportId" TEXT,
    "channel" "NotificationChannel" NOT NULL,
    "recipient" TEXT NOT NULL,
    "subject" TEXT NOT NULL,
    "status" "NotificationDeliveryStatus" NOT NULL DEFAULT 'PENDING',
    "errorMessage" TEXT,
    "sentAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "NotificationDelivery_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "DataProviderState" (
    "id" TEXT NOT NULL,
    "provider" TEXT NOT NULL,
    "dataType" TEXT NOT NULL,
    "status" "ProviderHealthStatus" NOT NULL DEFAULT 'UNKNOWN',
    "lastAttemptAt" TIMESTAMP(3),
    "lastSuccessAt" TIMESTAMP(3),
    "lastError" TEXT,
    "recordCount" INTEGER NOT NULL DEFAULT 0,
    "lastCursor" TEXT,
    "metadataJson" JSONB,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "DataProviderState_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "FundJobRun" (
    "id" TEXT NOT NULL,
    "type" "FundJobType" NOT NULL,
    "status" "FundJobStatus" NOT NULL DEFAULT 'PENDING',
    "idempotencyKey" TEXT NOT NULL,
    "scheduledFor" TIMESTAMP(3) NOT NULL,
    "startedAt" TIMESTAMP(3),
    "finishedAt" TIMESTAMP(3),
    "attempts" INTEGER NOT NULL DEFAULT 0,
    "errorMessage" TEXT,
    "statsJson" JSONB,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "FundJobRun_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "FundBacktest" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "status" "BacktestStatus" NOT NULL DEFAULT 'PENDING',
    "startDate" TIMESTAMP(3) NOT NULL,
    "endDate" TIMESTAMP(3) NOT NULL,
    "monthlyAmount" DECIMAL(20,2) NOT NULL,
    "initialAmount" DECIMAL(20,2) NOT NULL DEFAULT 0,
    "strategyJson" JSONB NOT NULL,
    "resultJson" JSONB,
    "errorMessage" TEXT,
    "startedAt" TIMESTAMP(3),
    "completedAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "FundBacktest_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "FundBacktestAllocation" (
    "id" TEXT NOT NULL,
    "backtestId" TEXT NOT NULL,
    "fundId" TEXT NOT NULL,
    "weight" DECIMAL(6,5) NOT NULL,

    CONSTRAINT "FundBacktestAllocation_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "Fund_name_idx" ON "Fund"("name");

-- CreateIndex
CREATE INDEX "Fund_type_active_idx" ON "Fund"("type", "active");

-- CreateIndex
CREATE UNIQUE INDEX "Fund_market_code_key" ON "Fund"("market", "code");

-- CreateIndex
CREATE INDEX "FundNavDaily_tradeDate_idx" ON "FundNavDaily"("tradeDate");

-- CreateIndex
CREATE INDEX "FundNavDaily_fundId_fetchedAt_idx" ON "FundNavDaily"("fundId", "fetchedAt");

-- CreateIndex
CREATE UNIQUE INDEX "FundNavDaily_fundId_tradeDate_key" ON "FundNavDaily"("fundId", "tradeDate");

-- CreateIndex
CREATE UNIQUE INDEX "MarketInstrument_symbol_key" ON "MarketInstrument"("symbol");

-- CreateIndex
CREATE INDEX "MarketInstrument_type_active_idx" ON "MarketInstrument"("type", "active");

-- CreateIndex
CREATE INDEX "MarketQuoteDaily_tradeDate_idx" ON "MarketQuoteDaily"("tradeDate");

-- CreateIndex
CREATE UNIQUE INDEX "MarketQuoteDaily_instrumentId_tradeDate_key" ON "MarketQuoteDaily"("instrumentId", "tradeDate");

-- CreateIndex
CREATE UNIQUE INDEX "NewsArticle_contentHash_key" ON "NewsArticle"("contentHash");

-- CreateIndex
CREATE INDEX "NewsArticle_publishedAt_idx" ON "NewsArticle"("publishedAt");

-- CreateIndex
CREATE INDEX "NewsArticle_analyzedAt_publishedAt_idx" ON "NewsArticle"("analyzedAt", "publishedAt");

-- CreateIndex
CREATE INDEX "NewsArticle_source_publishedAt_idx" ON "NewsArticle"("source", "publishedAt");

-- CreateIndex
CREATE UNIQUE INDEX "NewsArticle_source_externalId_key" ON "NewsArticle"("source", "externalId");

-- CreateIndex
CREATE INDEX "NewsFundImpact_fundId_createdAt_idx" ON "NewsFundImpact"("fundId", "createdAt");

-- CreateIndex
CREATE UNIQUE INDEX "NewsFundImpact_articleId_fundId_key" ON "NewsFundImpact"("articleId", "fundId");

-- CreateIndex
CREATE INDEX "FundMetricSnapshot_asOfDate_idx" ON "FundMetricSnapshot"("asOfDate");

-- CreateIndex
CREATE UNIQUE INDEX "FundMetricSnapshot_fundId_asOfDate_calculationVersion_key" ON "FundMetricSnapshot"("fundId", "asOfDate", "calculationVersion");

-- CreateIndex
CREATE INDEX "FundAnalysis_asOfDate_buyScore_idx" ON "FundAnalysis"("asOfDate", "buyScore");

-- CreateIndex
CREATE INDEX "FundAnalysis_asOfDate_sellRiskScore_idx" ON "FundAnalysis"("asOfDate", "sellRiskScore");

-- CreateIndex
CREATE UNIQUE INDEX "FundAnalysis_fundId_asOfDate_modelVersion_key" ON "FundAnalysis"("fundId", "asOfDate", "modelVersion");

-- CreateIndex
CREATE INDEX "FundForecast_asOfDate_horizon_idx" ON "FundForecast"("asOfDate", "horizon");

-- CreateIndex
CREATE UNIQUE INDEX "FundForecast_fundId_asOfDate_horizon_modelVersion_key" ON "FundForecast"("fundId", "asOfDate", "horizon", "modelVersion");

-- CreateIndex
CREATE UNIQUE INDEX "PredictionEvaluation_forecastId_key" ON "PredictionEvaluation"("forecastId");

-- CreateIndex
CREATE INDEX "UserFundWatch_userId_createdAt_idx" ON "UserFundWatch"("userId", "createdAt");

-- CreateIndex
CREATE UNIQUE INDEX "UserFundWatch_userId_fundId_key" ON "UserFundWatch"("userId", "fundId");

-- CreateIndex
CREATE INDEX "UserFundPlan_userId_active_idx" ON "UserFundPlan"("userId", "active");

-- CreateIndex
CREATE INDEX "FundPlanAllocation_fundId_idx" ON "FundPlanAllocation"("fundId");

-- CreateIndex
CREATE UNIQUE INDEX "FundPlanAllocation_planId_fundId_key" ON "FundPlanAllocation"("planId", "fundId");

-- CreateIndex
CREATE UNIQUE INDEX "PortfolioAccount_userId_name_key" ON "PortfolioAccount"("userId", "name");

-- CreateIndex
CREATE INDEX "PortfolioTransaction_userId_tradeDate_idx" ON "PortfolioTransaction"("userId", "tradeDate");

-- CreateIndex
CREATE INDEX "PortfolioTransaction_accountId_fundId_tradeDate_idx" ON "PortfolioTransaction"("accountId", "fundId", "tradeDate");

-- CreateIndex
CREATE INDEX "PortfolioSnapshot_userId_snapshotDate_idx" ON "PortfolioSnapshot"("userId", "snapshotDate");

-- CreateIndex
CREATE UNIQUE INDEX "PortfolioSnapshot_accountId_fundId_snapshotDate_key" ON "PortfolioSnapshot"("accountId", "fundId", "snapshotDate");

-- CreateIndex
CREATE INDEX "DailyFundReport_reportDate_idx" ON "DailyFundReport"("reportDate");

-- CreateIndex
CREATE UNIQUE INDEX "DailyFundReport_userId_reportDate_key" ON "DailyFundReport"("userId", "reportDate");

-- CreateIndex
CREATE UNIQUE INDEX "NotificationPreference_userId_key" ON "NotificationPreference"("userId");

-- CreateIndex
CREATE INDEX "NotificationDelivery_userId_status_createdAt_idx" ON "NotificationDelivery"("userId", "status", "createdAt");

-- CreateIndex
CREATE INDEX "DataProviderState_status_lastSuccessAt_idx" ON "DataProviderState"("status", "lastSuccessAt");

-- CreateIndex
CREATE UNIQUE INDEX "DataProviderState_provider_dataType_key" ON "DataProviderState"("provider", "dataType");

-- CreateIndex
CREATE UNIQUE INDEX "FundJobRun_idempotencyKey_key" ON "FundJobRun"("idempotencyKey");

-- CreateIndex
CREATE INDEX "FundJobRun_status_scheduledFor_idx" ON "FundJobRun"("status", "scheduledFor");

-- CreateIndex
CREATE INDEX "FundJobRun_type_createdAt_idx" ON "FundJobRun"("type", "createdAt");

-- CreateIndex
CREATE INDEX "FundBacktest_userId_createdAt_idx" ON "FundBacktest"("userId", "createdAt");

-- CreateIndex
CREATE INDEX "FundBacktest_status_createdAt_idx" ON "FundBacktest"("status", "createdAt");

-- CreateIndex
CREATE INDEX "FundBacktestAllocation_fundId_idx" ON "FundBacktestAllocation"("fundId");

-- CreateIndex
CREATE UNIQUE INDEX "FundBacktestAllocation_backtestId_fundId_key" ON "FundBacktestAllocation"("backtestId", "fundId");

-- AddForeignKey
ALTER TABLE "FundNavDaily" ADD CONSTRAINT "FundNavDaily_fundId_fkey" FOREIGN KEY ("fundId") REFERENCES "Fund"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "MarketQuoteDaily" ADD CONSTRAINT "MarketQuoteDaily_instrumentId_fkey" FOREIGN KEY ("instrumentId") REFERENCES "MarketInstrument"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "NewsFundImpact" ADD CONSTRAINT "NewsFundImpact_articleId_fkey" FOREIGN KEY ("articleId") REFERENCES "NewsArticle"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "NewsFundImpact" ADD CONSTRAINT "NewsFundImpact_fundId_fkey" FOREIGN KEY ("fundId") REFERENCES "Fund"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "FundMetricSnapshot" ADD CONSTRAINT "FundMetricSnapshot_fundId_fkey" FOREIGN KEY ("fundId") REFERENCES "Fund"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "FundAnalysis" ADD CONSTRAINT "FundAnalysis_fundId_fkey" FOREIGN KEY ("fundId") REFERENCES "Fund"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "FundForecast" ADD CONSTRAINT "FundForecast_fundId_fkey" FOREIGN KEY ("fundId") REFERENCES "Fund"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "FundForecast" ADD CONSTRAINT "FundForecast_metricSnapshotId_fkey" FOREIGN KEY ("metricSnapshotId") REFERENCES "FundMetricSnapshot"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "PredictionEvaluation" ADD CONSTRAINT "PredictionEvaluation_forecastId_fkey" FOREIGN KEY ("forecastId") REFERENCES "FundForecast"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "UserFundWatch" ADD CONSTRAINT "UserFundWatch_fundId_fkey" FOREIGN KEY ("fundId") REFERENCES "Fund"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "UserFundWatch" ADD CONSTRAINT "UserFundWatch_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "UserFundPlan" ADD CONSTRAINT "UserFundPlan_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "FundPlanAllocation" ADD CONSTRAINT "FundPlanAllocation_fundId_fkey" FOREIGN KEY ("fundId") REFERENCES "Fund"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "FundPlanAllocation" ADD CONSTRAINT "FundPlanAllocation_planId_fkey" FOREIGN KEY ("planId") REFERENCES "UserFundPlan"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "PortfolioAccount" ADD CONSTRAINT "PortfolioAccount_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "PortfolioTransaction" ADD CONSTRAINT "PortfolioTransaction_accountId_fkey" FOREIGN KEY ("accountId") REFERENCES "PortfolioAccount"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "PortfolioTransaction" ADD CONSTRAINT "PortfolioTransaction_fundId_fkey" FOREIGN KEY ("fundId") REFERENCES "Fund"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "PortfolioTransaction" ADD CONSTRAINT "PortfolioTransaction_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "PortfolioSnapshot" ADD CONSTRAINT "PortfolioSnapshot_accountId_fkey" FOREIGN KEY ("accountId") REFERENCES "PortfolioAccount"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "PortfolioSnapshot" ADD CONSTRAINT "PortfolioSnapshot_fundId_fkey" FOREIGN KEY ("fundId") REFERENCES "Fund"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "PortfolioSnapshot" ADD CONSTRAINT "PortfolioSnapshot_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "DailyFundReport" ADD CONSTRAINT "DailyFundReport_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "NotificationPreference" ADD CONSTRAINT "NotificationPreference_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "NotificationDelivery" ADD CONSTRAINT "NotificationDelivery_reportId_fkey" FOREIGN KEY ("reportId") REFERENCES "DailyFundReport"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "NotificationDelivery" ADD CONSTRAINT "NotificationDelivery_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "FundBacktest" ADD CONSTRAINT "FundBacktest_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "FundBacktestAllocation" ADD CONSTRAINT "FundBacktestAllocation_backtestId_fkey" FOREIGN KEY ("backtestId") REFERENCES "FundBacktest"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "FundBacktestAllocation" ADD CONSTRAINT "FundBacktestAllocation_fundId_fkey" FOREIGN KEY ("fundId") REFERENCES "Fund"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
