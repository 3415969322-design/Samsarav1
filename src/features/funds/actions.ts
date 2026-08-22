"use server";

import Decimal from "decimal.js";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import type {
  FundRiskLevel,
  PortfolioTransactionType,
} from "@/generated/prisma/enums";
import { calculateMonthlyBacktest } from "@/lib/funds/analytics";
import { requireSession } from "@/lib/auth/server";
import { prisma } from "@/lib/db/prisma";

const riskLevels: FundRiskLevel[] = [
  "LOW",
  "MEDIUM_LOW",
  "MEDIUM",
  "MEDIUM_HIGH",
  "HIGH",
];
const transactionTypes: PortfolioTransactionType[] = ["BUY", "SELL", "DIVIDEND", "FEE"];

function stringValue(formData: FormData, key: string) {
  return String(formData.get(key) ?? "").trim();
}

function parseDate(value: string) {
  const date = new Date(`${value}T12:00:00.000Z`);

  return Number.isNaN(date.getTime()) ? null : date;
}

function fundsRedirect(path: string, status: string): never {
  redirect(`${path}?status=${encodeURIComponent(status)}`);
}

export async function addFundWatchAction(formData: FormData) {
  const session = await requireSession();
  const fundId = stringValue(formData, "fundId");
  const fund = await prisma.fund.findFirst({ select: { id: true }, where: { active: true, id: fundId } });

  if (!fund) fundsRedirect("/fund", "fund-not-found");

  await prisma.userFundWatch.upsert({
    create: { fundId: fund.id, userId: session.userId },
    update: {},
    where: { userId_fundId: { fundId: fund.id, userId: session.userId } },
  });

  revalidatePath("/fund");
  revalidatePath("/fund-analysis");
}

export async function removeFundWatchAction(formData: FormData) {
  const session = await requireSession();
  const fundId = stringValue(formData, "fundId");

  await prisma.userFundWatch.deleteMany({ where: { fundId, userId: session.userId } });
  revalidatePath("/fund");
  revalidatePath("/fund-analysis");
}

export async function createFundPlanAction(formData: FormData) {
  const session = await requireSession();
  const parsed = z
    .object({
      investmentCycleMonths: z.coerce.number().int().min(1).max(600),
      monthlyAmount: z.coerce.number().positive().max(100000000),
      name: z.string().trim().min(1).max(100),
    })
    .safeParse({
      investmentCycleMonths: stringValue(formData, "investmentCycleMonths"),
      monthlyAmount: stringValue(formData, "monthlyAmount"),
      name: stringValue(formData, "name"),
    });
  const risk = stringValue(formData, "riskPreference") as FundRiskLevel;

  if (!parsed.success || !riskLevels.includes(risk)) {
    fundsRedirect("/fund-plan", "invalid-plan");
  }

  await prisma.userFundPlan.create({
    data: {
      investmentCycleMonths: parsed.data.investmentCycleMonths,
      monthlyAmount: parsed.data.monthlyAmount.toFixed(2),
      name: parsed.data.name,
      riskPreference: risk,
      userId: session.userId,
    },
  });
  revalidatePath("/fund-plan");
  fundsRedirect("/fund-plan", "plan-created");
}

export async function deleteFundPlanAction(formData: FormData) {
  const session = await requireSession();
  const id = stringValue(formData, "id");

  await prisma.userFundPlan.deleteMany({ where: { id, userId: session.userId } });
  revalidatePath("/fund-plan");
}

export async function recordPortfolioTransactionAction(formData: FormData) {
  const session = await requireSession();
  const fundId = stringValue(formData, "fundId");
  const type = stringValue(formData, "type") as PortfolioTransactionType;
  const tradeDate = parseDate(stringValue(formData, "tradeDate"));
  const amount = new Decimal(stringValue(formData, "amount") || 0);
  const enteredUnits = new Decimal(stringValue(formData, "units") || 0);

  if (
    !fundId ||
    !tradeDate ||
    !transactionTypes.includes(type) ||
    !amount.isFinite() ||
    amount.isNegative()
  ) {
    fundsRedirect("/my-assets", "invalid-transaction");
  }

  const [fund, account] = await Promise.all([
    prisma.fund.findFirst({ where: { active: true, id: fundId } }),
    prisma.portfolioAccount.upsert({
      create: { name: "Default", userId: session.userId },
      update: {},
      where: { userId_name: { name: "Default", userId: session.userId } },
    }),
  ]);

  if (!fund) fundsRedirect("/my-assets", "fund-not-found");

  const navRecord = await prisma.fundNavDaily.findFirst({
    orderBy: { tradeDate: "desc" },
    where: { fundId, tradeDate: { lte: tradeDate } },
  });
  const nav = navRecord ? new Decimal(navRecord.unitNav.toString()) : null;
  let units: Decimal | null = enteredUnits.greaterThan(0) ? enteredUnits : null;

  if (type === "BUY" && !units && nav?.greaterThan(0)) units = amount.div(nav);
  if ((type === "BUY" || type === "SELL") && !units) {
    fundsRedirect("/my-assets", "missing-nav-or-units");
  }

  await prisma.portfolioTransaction.create({
    data: {
      accountId: account.id,
      amount: amount.toFixed(2),
      fundId,
      nav: nav?.toString(),
      tradeDate,
      type,
      units: units?.toFixed(8),
      userId: session.userId,
    },
  });

  revalidatePath("/my-assets");
  revalidatePath("/fund");
  fundsRedirect("/my-assets", "transaction-created");
}

export async function deletePortfolioTransactionAction(formData: FormData) {
  const session = await requireSession();
  const id = stringValue(formData, "id");

  await prisma.portfolioTransaction.deleteMany({ where: { id, userId: session.userId } });
  revalidatePath("/my-assets");
}

export async function createFundBacktestAction(formData: FormData) {
  const session = await requireSession();
  const fundId = stringValue(formData, "fundId");
  const startDate = parseDate(stringValue(formData, "startDate"));
  const endDate = parseDate(stringValue(formData, "endDate"));
  const monthlyAmount = new Decimal(stringValue(formData, "monthlyAmount") || 0);

  if (!fundId || !startDate || !endDate || startDate >= endDate || !monthlyAmount.isPositive()) {
    fundsRedirect("/backtest", "invalid-backtest");
  }

  const [fund, navHistory] = await Promise.all([
    prisma.fund.findUnique({ where: { id: fundId } }),
    prisma.fundNavDaily.findMany({
      orderBy: { tradeDate: "asc" },
      where: { fundId, tradeDate: { gte: startDate, lte: endDate } },
    }),
  ]);

  if (!fund || navHistory.length < 2) fundsRedirect("/backtest", "insufficient-data");

  const result = calculateMonthlyBacktest({
    monthlyAmount: monthlyAmount.toString(),
    navHistory: navHistory.map((item) => ({
      date: item.tradeDate,
      nav: Number(item.unitNav.toString()),
    })),
  });

  await prisma.fundBacktest.create({
    data: {
      allocations: { create: { fundId, weight: "1" } },
      completedAt: new Date(),
      endDate,
      monthlyAmount: monthlyAmount.toFixed(2),
      name: `${fund.name} 定投回测`,
      resultJson: result,
      startDate,
      status: "COMPLETED",
      strategyJson: { cadence: "monthly", execution: "first_available_nav" },
      userId: session.userId,
    },
  });

  revalidatePath("/backtest");
  fundsRedirect("/backtest", "backtest-created");
}

export async function updateFundNotificationAction(formData: FormData) {
  const session = await requireSession();
  const emailAddress = stringValue(formData, "emailAddress");
  const minimumBuyScore = Number(stringValue(formData, "minimumBuyScore") || 80);
  const minimumSellRisk = Number(stringValue(formData, "minimumSellRisk") || 80);
  const emailEnabled = formData.get("emailEnabled") === "on";

  if (
    (emailEnabled && !z.email().safeParse(emailAddress).success) ||
    !Number.isInteger(minimumBuyScore) ||
    !Number.isInteger(minimumSellRisk) ||
    minimumBuyScore < 0 ||
    minimumBuyScore > 100 ||
    minimumSellRisk < 0 ||
    minimumSellRisk > 100
  ) {
    fundsRedirect("/fund-report", "invalid-notification");
  }

  await prisma.notificationPreference.upsert({
    create: {
      emailAddress: emailAddress || session.email,
      emailEnabled,
      minimumBuyScore,
      minimumSellRisk,
      userId: session.userId,
    },
    update: {
      emailAddress: emailAddress || session.email,
      emailEnabled,
      minimumBuyScore,
      minimumSellRisk,
    },
    where: { userId: session.userId },
  });

  revalidatePath("/fund-report");
  fundsRedirect("/fund-report", "notification-saved");
}
