import type { TransactionMaster, TransactionSplit } from './transactionStore';

export interface CategoryData {
  category: string;
  amount: number;
  percentage: number;
}

export interface MonthlyTrendData {
  month: string; // YYYY-MM
  amount: number;
}

export interface AnalyticsSummary {
  totalPersonalSpend: number;
  topCategory: string;
  largestExpense: number;
  averageDailySpend: number;
  categoryData: CategoryData[];
  monthlyTrendData: MonthlyTrendData[];
  filteredSplits: {
    split: TransactionSplit;
    master: TransactionMaster;
    personalShare: number;
  }[];
}

export type AnalyticsTimeframe = 'day' | 'week' | '30days' | 'month' | '3months' | 'custom' | 'all';

export interface AnalyticsDateRange {
  startDate?: string;
  endDate?: string;
}

const parseLocalDate = (dateStr: string): Date | null => {
  const [year, month, day] = dateStr.split('-').map(Number);
  if (!year || !month || !day) return null;

  const date = new Date(year, month - 1, day);
  return isNaN(date.getTime()) ? null : date;
};

const startOfDay = (date: Date): Date => new Date(date.getFullYear(), date.getMonth(), date.getDate());

/**
 * Compiles analytics summary from master transactions and splits based on filters
 */
export function getAnalyticsSummary(
  masters: TransactionMaster[],
  splits: TransactionSplit[],
  timeframe: AnalyticsTimeframe,
  friendFilter: 'all' | 'self-only' | string, // friend name
  dateRange: AnalyticsDateRange = {}
): AnalyticsSummary {
  const masterMap = new Map<string, TransactionMaster>();
  masters.forEach((m) => {
    masterMap.set(m.Transaction_ID, m);
  });

  const now = startOfDay(new Date());
  
  // 1. Date Range filters helper
  const isWithinTimeframe = (dateStr: string): boolean => {
    const txnDate = parseLocalDate(dateStr);
    if (!txnDate) return false;

    if (timeframe === 'day') {
      return txnDate.getTime() === now.getTime();
    } else if (timeframe === 'week') {
      const diffTime = now.getTime() - txnDate.getTime();
      const diffDays = Math.floor(diffTime / (1000 * 60 * 60 * 24));
      return diffDays >= 0 && diffDays <= 6;
    } else if (timeframe === '30days') {
      const diffTime = now.getTime() - txnDate.getTime();
      const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
      return diffDays >= 0 && diffDays <= 30;
    } else if (timeframe === 'month') {
      return (
        txnDate.getFullYear() === now.getFullYear() &&
        txnDate.getMonth() === now.getMonth()
      );
    } else if (timeframe === '3months') {
      const diffTime = now.getTime() - txnDate.getTime();
      const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
      return diffDays >= 0 && diffDays <= 90;
    } else if (timeframe === 'custom') {
      const start = dateRange.startDate ? parseLocalDate(dateRange.startDate) : null;
      const end = dateRange.endDate ? parseLocalDate(dateRange.endDate) : null;

      if (start && txnDate < start) return false;
      if (end && txnDate > end) return false;
      return Boolean(start || end);
    }
    return true; // all
  };

  // 2. Filter splits and map them to their masters
  const matchedSplits = splits
    .map((split) => {
      const master = masterMap.get(split.Master_TXN_ID);
      let personalShare = 0;
      let owedBy: { [name: string]: number } = {};

      try {
        owedBy = JSON.parse(split.Owed_By);
        personalShare = owedBy['Self'] || 0;
      } catch (e) {
        // failed parse
      }

      return { split, master, personalShare, owedBy };
    })
    .filter((item): item is typeof item & { master: TransactionMaster } => {
      // Must have a valid master txn, not be a settlement payment or income deposit, and match date range
      if (!item.master) return false;
      if (item.split.Parent_Category === 'Settlement' || item.split.Parent_Category === 'Income') return false;
      return isWithinTimeframe(item.master.Date);
    });

  // 3. Apply friend filters
  const filteredItems = matchedSplits.filter((item) => {
    if (friendFilter === 'all') return true;

    const participants = Object.keys(item.owedBy);
    if (friendFilter === 'self-only') {
      return participants.length === 1 && participants[0] === 'Self';
    }

    // specific friend: filter splits where they owe a share
    return participants.includes(friendFilter);
  });

  // 4. Calculate summary metrics
  let totalPersonalSpend = 0;
  let largestExpense = 0;
  const categoryMap: { [cat: string]: number } = {};
  const monthlyTrendMap: { [month: string]: number } = {};
  
  let oldestDate = now;
  let newestDate = new Date(0);
  let hasDates = false;

  filteredItems.forEach((item) => {
    const share = item.personalShare;
    totalPersonalSpend += share;

    if (share > largestExpense) {
      largestExpense = share;
    }

    // Category accumulation
    const cat = item.split.Parent_Category;
    categoryMap[cat] = parseFloat(((categoryMap[cat] || 0) + share).toFixed(2));

    // Monthly trend accumulation (YYYY-MM)
    const month = item.master.Date.substring(0, 7);
    monthlyTrendMap[month] = parseFloat(((monthlyTrendMap[month] || 0) + share).toFixed(2));

    // Track date range bounds for daily average
    const d = parseLocalDate(item.master.Date);
    if (d) {
      hasDates = true;
      if (d < oldestDate) oldestDate = d;
      if (d > newestDate) newestDate = d;
    }
  });

  totalPersonalSpend = parseFloat(totalPersonalSpend.toFixed(2));

  // Determine number of days for Daily Average Spend
  let daysCount = 30; // default for 30days
  if (timeframe === 'day') {
    daysCount = 1;
  } else if (timeframe === 'week') {
    daysCount = 7;
  } else if (timeframe === 'month') {
    // days in current month so far
    daysCount = now.getDate();
  } else if (timeframe === '3months') {
    daysCount = 90;
  } else if (timeframe === 'custom') {
    const start = dateRange.startDate ? parseLocalDate(dateRange.startDate) : null;
    const end = dateRange.endDate ? parseLocalDate(dateRange.endDate) : null;
    if (start && end) {
      const diffTime = Math.abs(end.getTime() - start.getTime());
      daysCount = Math.max(1, Math.ceil(diffTime / (1000 * 60 * 60 * 24)) + 1);
    } else {
      daysCount = hasDates ? 1 : 30;
    }
  } else if (timeframe === 'all') {
    if (hasDates) {
      const diffTime = Math.abs(newestDate.getTime() - oldestDate.getTime());
      daysCount = Math.max(1, Math.ceil(diffTime / (1000 * 60 * 60 * 24)));
    } else {
      daysCount = 1;
    }
  }

  const averageDailySpend = parseFloat((totalPersonalSpend / daysCount).toFixed(2));

  // 5. Format Category breakdown list
  const categoryData: CategoryData[] = Object.entries(categoryMap)
    .map(([category, amount]) => ({
      category,
      amount,
      percentage: totalPersonalSpend > 0 ? parseFloat(((amount / totalPersonalSpend) * 100).toFixed(1)) : 0
    }))
    .sort((a, b) => b.amount - a.amount);

  // Determine top category
  const topCategory = categoryData[0]?.category || 'None';

  // 6. Format Monthly trend list (sorted chronologically)
  const monthlyTrendData: MonthlyTrendData[] = Object.entries(monthlyTrendMap)
    .map(([month, amount]) => ({
      month,
      amount
    }))
    .sort((a, b) => a.month.localeCompare(b.month));

  return {
    totalPersonalSpend,
    topCategory,
    largestExpense,
    averageDailySpend,
    categoryData,
    monthlyTrendData,
    filteredSplits: filteredItems.map(item => ({
      split: item.split,
      master: item.master,
      personalShare: item.personalShare
    }))
  };
}
