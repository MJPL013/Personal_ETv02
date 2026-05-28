import React, { useState, useEffect } from 'react';
import { 
  BarChart2, 
  Calendar, 
  TrendingUp, 
  IndianRupee, 
  Tag, 
  ShoppingBag, 
  PieChart
} from 'lucide-react';
import type { TransactionMaster, TransactionSplit } from '../utils/transactionStore';
import { 
  getTransactionsMaster, 
  getTransactionSplits, 
  getFriends
} from '../utils/transactionStore';
import type { AnalyticsSummary, CategoryData, AnalyticsTimeframe } from '../utils/analyticsEngine';
import { getAnalyticsSummary } from '../utils/analyticsEngine';

// Colors list for visual categories charts (Sage-green theme, taupe, ochre, neutral, slate)
const PALETTE_COLORS = [
  '#4A7C59', // primary forest green
  '#C4A66A', // tertiary golden ochre
  '#6B6358', // secondary taupe
  '#4A4E4A', // neutral dark
  '#6B9D79', // light primary
  '#D9C293', // light tertiary
  '#8A8276', // light secondary
  '#8F998F', // sage slate
  '#D1D6D1', // pale sage
];

export const AnalyticsView: React.FC = () => {
  // Config state
  const [masters, setMasters] = useState<TransactionMaster[]>([]);
  const [splits, setSplits] = useState<TransactionSplit[]>([]);
  const [friends, setFriends] = useState<string[]>([]);

  // Filter states
  const [timeframe, setTimeframe] = useState<AnalyticsTimeframe>('week');
  const [friendFilter, setFriendFilter] = useState<string>('all');
  const [customStartDate, setCustomStartDate] = useState(new Date().toISOString().substring(0, 10));
  const [customEndDate, setCustomEndDate] = useState(new Date().toISOString().substring(0, 10));

  // Summary dataset state
  const [summary, setSummary] = useState<AnalyticsSummary | null>(null);
  
  // Chart interaction states
  const [hoveredCategory, setHoveredCategory] = useState<CategoryData | null>(null);
  const [hoveredBarIndex, setHoveredBarIndex] = useState<number | null>(null);

  // Initial load
  useEffect(() => {
    const fr = getFriends();
    const m = getTransactionsMaster();
    const s = getTransactionSplits();
    setFriends(fr);
    setMasters(m);
    setSplits(s);

    const sum = getAnalyticsSummary(m, s, timeframe, friendFilter, {
      startDate: customStartDate,
      endDate: customEndDate,
    });
    setSummary(sum);
  }, []);

  // Recalculate when filters change
  useEffect(() => {
    const sum = getAnalyticsSummary(masters, splits, timeframe, friendFilter, {
      startDate: customStartDate,
      endDate: customEndDate,
    });
    setSummary(sum);
    setHoveredCategory(null);
  }, [timeframe, friendFilter, customStartDate, customEndDate, masters, splits]);

  if (!summary) return <div>Compiling Analytics...</div>;

  // Render SVG Doughnut segment parameters helper
  const renderDoughnutSegments = () => {
    const data = summary.categoryData;
    if (data.length === 0) {
      return (
        <circle cx="100" cy="100" r="60" fill="none" stroke="#222522" strokeWidth="20" />
      );
    }

    const radius = 60;
    const circumference = 2 * Math.PI * radius; // ~376.99
    let accumulatedPercentage = 0;

    return data.map((item, idx) => {
      const color = PALETTE_COLORS[idx % PALETTE_COLORS.length];
      const strokeLength = (item.percentage / 100) * circumference;
      const strokeOffset = circumference - (accumulatedPercentage / 100) * circumference;
      accumulatedPercentage += item.percentage;

      return (
        <circle
          key={item.category}
          cx="100"
          cy="100"
          r={radius}
          fill="none"
          stroke={color}
          strokeWidth="20"
          strokeDasharray={`${strokeLength} ${circumference}`}
          strokeDashoffset={strokeOffset}
          transform="rotate(-90 100 100)" // Start at the top
          strokeLinecap={item.percentage === 100 ? 'butt' : 'round'}
          className="transition-all duration-500 cursor-pointer hover:stroke-[24px]"
          onMouseEnter={() => setHoveredCategory(item)}
          onMouseLeave={() => setHoveredCategory(null)}
        />
      );
    });
  };

  // Render SVG Bar chart parameters helper
  const renderBarChart = () => {
    const data = summary.monthlyTrendData;
    const chartHeight = 150;
    const chartWidth = 320;
    const paddingLeft = 40;
    const paddingRight = 10;
    const paddingTop = 20;
    const paddingBottom = 20;
    
    const drawWidth = chartWidth - paddingLeft - paddingRight;
    const drawHeight = chartHeight - paddingTop - paddingBottom;

    if (data.length === 0) {
      return (
        <div className="h-full flex items-center justify-center text-slate-500 text-xs italic">
          No historical spend trends found.
        </div>
      );
    }

    const maxAmount = Math.max(...data.map(d => d.amount), 50); // Min axis ceiling of 50
    const barWidth = Math.max(10, Math.min(40, (drawWidth / data.length) - 15));
    const stepX = drawWidth / data.length;

    return (
      <svg className="w-full h-full" viewBox={`0 0 ${chartWidth} ${chartHeight}`}>
        {/* Draw Horizontal Grid lines */}
        {[0, 0.5, 1].map((ratio, idx) => {
          const y = paddingTop + drawHeight * (1 - ratio);
          const gridVal = maxAmount * ratio;
          return (
            <g key={idx} className="opacity-30">
              <line 
                x1={paddingLeft} 
                y1={y} 
                x2={chartWidth - paddingRight} 
                y2={y} 
                stroke="rgba(255, 255, 255, 0.1)" 
                strokeDasharray="2 2"
              />
              <text 
                x={paddingLeft - 8} 
                y={y + 3} 
                fill="#8f9f8f" 
                fontSize="8" 
                textAnchor="end"
                className="font-mono"
              >
                ₹{gridVal.toFixed(0)}
              </text>
            </g>
          );
        })}

        {/* Draw Bars */}
        {data.map((item, idx) => {
          const height = (item.amount / maxAmount) * drawHeight;
          const x = paddingLeft + (idx * stepX) + (stepX - barWidth) / 2;
          const y = paddingTop + drawHeight - height;

          const isHovered = hoveredBarIndex === idx;

          return (
            <g key={item.month}>
              {/* Rounded top rect */}
              <rect
                x={x}
                y={y}
                width={barWidth}
                height={Math.max(1, height)}
                fill="url(#barGradient)"
                rx="4"
                className="transition-all duration-300 cursor-pointer hover:opacity-90"
                onMouseEnter={() => setHoveredBarIndex(idx)}
                onMouseLeave={() => setHoveredBarIndex(null)}
              />
              
              {/* Month label underneath */}
              <text
                x={x + barWidth / 2}
                y={chartHeight - 4}
                fill="#8f9f8f"
                fontSize="7"
                textAnchor="middle"
                className="font-mono opacity-80"
              >
                {item.month.substring(5, 7)}/{item.month.substring(2, 4)} {/* e.g. 05/26 */}
              </text>

              {/* Hover Tooltip */}
              {isHovered && (
                <g>
                  {/* Tooltip Background */}
                  <rect
                    x={Math.max(10, Math.min(chartWidth - 70, x - 25))}
                    y={y - 25}
                    width="60"
                    height="18"
                    rx="4"
                    fill="#141614"
                    stroke="#4A7C59"
                    strokeWidth="1"
                    className="shadow-md"
                  />
                  <text
                    x={Math.max(10, Math.min(chartWidth - 70, x - 25)) + 30}
                    y={y - 13}
                    fill="#ffffff"
                    fontSize="8"
                    fontWeight="bold"
                    textAnchor="middle"
                    className="font-mono"
                  >
                    ₹{item.amount.toFixed(2)}
                  </text>
                </g>
              )}
            </g>
          );
        })}
        
        {/* Gradient Definition */}
        <defs>
          <linearGradient id="barGradient" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#4A7C59" stopOpacity="0.85" />
            <stop offset="100%" stopColor="#4A7C59" stopOpacity="0.2" />
          </linearGradient>
        </defs>
      </svg>
    );
  };

  return (
    <div className="space-y-8 animate-fade-in pb-12">
      {/* Filters & Header Bar */}
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
        <div>
          <h3 className="font-headline font-bold text-3xl text-slate-50">Analytics Dashboard</h3>
          <p className="text-slate-400 text-sm mt-1">
            Visual reports displaying details of your net personal spend shares.
          </p>
        </div>

        {/* Filter Widget controls */}
        <div className="flex flex-col gap-3 w-full md:w-auto">
          {/* Timeframe Presets */}
          <div className="grid grid-cols-4 rounded-xl bg-slate-900 border border-white/5 p-1 select-none text-[11px] font-bold w-full md:w-auto">
            {(['day', 'week', 'month', 'custom'] as const).map((preset) => (
              <button
                key={preset}
                type="button"
                onClick={() => setTimeframe(preset)}
                className={`px-2.5 py-2 rounded-lg transition-colors text-center ${
                  timeframe === preset
                    ? 'bg-primary/20 text-primary-light font-extrabold'
                    : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                {preset === 'day' && 'Today'}
                {preset === 'week' && 'Week'}
                {preset === 'month' && 'This Month'}
                {preset === 'custom' && 'Custom'}
              </button>
            ))}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-[1fr_auto] gap-3">
            {timeframe === 'custom' && (
              <div className="grid grid-cols-2 gap-2">
                <input
                  type="date"
                  value={customStartDate}
                  onChange={(e) => setCustomStartDate(e.target.value)}
                  className="min-w-0 px-3 py-2.5 rounded-xl text-xs glass-input text-slate-200 focus:outline-none font-semibold"
                  aria-label="Custom analytics start date"
                />
                <input
                  type="date"
                  value={customEndDate}
                  onChange={(e) => setCustomEndDate(e.target.value)}
                  className="min-w-0 px-3 py-2.5 rounded-xl text-xs glass-input text-slate-200 focus:outline-none font-semibold"
                  aria-label="Custom analytics end date"
                />
              </div>
            )}

            {/* Friend filter selector */}
            <div className="relative">
              <select
                value={friendFilter}
                onChange={(e) => setFriendFilter(e.target.value)}
                className="w-full px-4 py-2.5 rounded-xl text-xs glass-input text-slate-200 focus:outline-none appearance-none pr-8 font-semibold"
              >
                <option value="all" className="bg-obsidian-900 text-slate-50">All Transactions</option>
                <option value="self-only" className="bg-obsidian-900 text-slate-50">Self Expenses Only</option>
                {friends.map(friend => (
                  <option key={friend} value={friend} className="bg-obsidian-900 text-slate-50">With {friend}</option>
                ))}
              </select>
              <div className="absolute right-3 top-3.5 pointer-events-none w-0 h-0 border-l-[4px] border-l-transparent border-r-[4px] border-r-transparent border-t-[4px] border-t-slate-400"></div>
            </div>
          </div>
        </div>
      </div>

      {/* SECTION 1: Aggregate stats cards */}
      <section className="grid grid-cols-2 lg:grid-cols-4 gap-6">
        {/* Card 1: Total personal spend */}
        <div className="glass-card rounded-2xl p-5 border border-white/5 flex items-center justify-between relative overflow-hidden">
          <div className="absolute top-0 right-0 w-20 h-20 bg-primary/5 rounded-full blur-2xl"></div>
          <div className="space-y-1">
            <span className="text-[10px] font-semibold uppercase tracking-wider text-slate-500">Net Personal Spend</span>
            <div className="text-2xl font-bold font-headline text-slate-50">₹{summary.totalPersonalSpend.toFixed(2)}</div>
          </div>
          <div className="p-2.5 bg-primary/10 rounded-xl text-primary">
            <IndianRupee className="h-5 w-5" />
          </div>
        </div>

        {/* Card 2: Top Category */}
        <div className="glass-card rounded-2xl p-5 border border-white/5 flex items-center justify-between relative overflow-hidden">
          <div className="absolute top-0 right-0 w-20 h-20 bg-tertiary/5 rounded-full blur-2xl"></div>
          <div className="space-y-1">
            <span className="text-[10px] font-semibold uppercase tracking-wider text-slate-500">Top Category</span>
            <div className="text-2xl font-bold font-headline text-tertiary truncate max-w-[120px]">{summary.topCategory}</div>
          </div>
          <div className="p-2.5 bg-tertiary/10 rounded-xl text-tertiary">
            <Tag className="h-5 w-5" />
          </div>
        </div>

        {/* Card 3: Largest Expense */}
        <div className="glass-card rounded-2xl p-5 border border-white/5 flex items-center justify-between relative overflow-hidden">
          <div className="absolute top-0 right-0 w-20 h-20 bg-secondary/15 rounded-full blur-2xl"></div>
          <div className="space-y-1">
            <span className="text-[10px] font-semibold uppercase tracking-wider text-slate-500">Largest Expense</span>
            <div className="text-2xl font-bold font-headline text-slate-50">₹{summary.largestExpense.toFixed(2)}</div>
          </div>
          <div className="p-2.5 bg-slate-800 rounded-xl text-slate-400">
            <ShoppingBag className="h-5 w-5" />
          </div>
        </div>

        {/* Card 4: Daily Average */}
        <div className="glass-card rounded-2xl p-5 border border-white/5 flex items-center justify-between relative overflow-hidden">
          <div className="absolute top-0 right-0 w-20 h-20 bg-primary/5 rounded-full blur-2xl"></div>
          <div className="space-y-1">
            <span className="text-[10px] font-semibold uppercase tracking-wider text-slate-500">Daily Burn Rate</span>
            <div className="text-2xl font-bold font-headline text-primary-light">₹{summary.averageDailySpend.toFixed(2)}</div>
          </div>
          <div className="p-2.5 bg-white/5 rounded-xl text-slate-400">
            <Calendar className="h-5 w-5" />
          </div>
        </div>
      </section>

      {/* SECTION 2: Graphic Chart Visualization Widgets */}
      <section className="grid grid-cols-1 lg:grid-cols-2 gap-8">
        {/* Doughnut Category Chart */}
        <div className="glass-card rounded-2xl p-6 border border-white/5 flex flex-col items-center justify-between min-h-[320px] relative">
          <div className="absolute top-4 left-6 flex items-center gap-2">
            <PieChart className="h-4.5 w-4.5 text-primary" />
            <h5 className="font-headline font-semibold text-slate-50">Category Allocation</h5>
          </div>

          {summary.categoryData.length === 0 ? (
            <div className="flex-1 flex items-center justify-center text-slate-500 text-sm italic py-12">
              No expense allocations found matching filter range.
            </div>
          ) : (
            <div className="flex flex-col md:flex-row items-center justify-center gap-8 w-full h-full pt-10">
              {/* SVG Ring container */}
              <div className="relative w-44 h-44 flex items-center justify-center shrink-0">
                <svg className="w-full h-full" viewBox="0 0 200 200">
                  {renderDoughnutSegments()}
                </svg>

                {/* Ring center tooltip details */}
                <div className="absolute inset-0 flex flex-col items-center justify-center text-center p-4">
                  {hoveredCategory ? (
                    <>
                      <span className="text-[10px] text-slate-400 uppercase tracking-widest font-semibold truncate max-w-[80px]">
                        {hoveredCategory.category}
                      </span>
                      <span className="text-lg font-bold font-headline text-slate-50 mt-0.5">
                        ₹{hoveredCategory.amount.toFixed(0)}
                      </span>
                      <span className="text-[10px] text-primary-light font-bold">
                        {hoveredCategory.percentage}%
                      </span>
                    </>
                  ) : (
                    <>
                      <span className="text-[9px] text-slate-500 uppercase tracking-widest font-semibold">
                        Total share
                      </span>
                      <span className="text-xl font-black font-headline text-slate-50 mt-0.5">
                        ₹{summary.totalPersonalSpend.toFixed(0)}
                      </span>
                      <span className="text-[8px] text-slate-400 font-medium mt-0.5">
                        Hover slices
                      </span>
                    </>
                  )}
                </div>
              </div>

              {/* Legends list */}
              <div className="flex-1 space-y-2 w-full max-w-xs md:max-w-none">
                {summary.categoryData.slice(0, 5).map((item, idx) => {
                  const color = PALETTE_COLORS[idx % PALETTE_COLORS.length];
                  return (
                    <div 
                      key={item.category}
                      className="flex items-center justify-between text-xs p-1 px-2.5 rounded-lg hover:bg-white/5 transition-colors"
                      onMouseEnter={() => setHoveredCategory(item)}
                      onMouseLeave={() => setHoveredCategory(null)}
                    >
                      <div className="flex items-center gap-2.5">
                        <span className="h-2.5 w-2.5 rounded-full" style={{ backgroundColor: color }}></span>
                        <span className="text-slate-300 font-medium">{item.category}</span>
                      </div>
                      <div className="flex items-center gap-3">
                        <span className="text-slate-200 font-bold">₹{item.amount.toFixed(0)}</span>
                        <span className="text-[10px] text-slate-500 w-8 text-right font-semibold">{item.percentage}%</span>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </div>

        {/* Burn Rate Bar Trend Chart */}
        <div className="glass-card rounded-2xl p-6 border border-white/5 flex flex-col justify-between min-h-[320px] relative">
          <div className="absolute top-4 left-6 flex items-center gap-2">
            <BarChart2 className="h-4.5 w-4.5 text-primary" />
            <h5 className="font-headline font-semibold text-slate-50">Monthly Spend Trend</h5>
          </div>

          <div className="flex-1 flex flex-col justify-end pt-16 w-full">
            <div className="h-48 w-full max-w-md mx-auto">
              {renderBarChart()}
            </div>
          </div>
        </div>
      </section>

      {/* SECTION 3: Detailed scrollable list of contributing transaction splits */}
      <section className="space-y-4">
        <h4 className="font-headline font-semibold text-lg text-slate-50 flex items-center gap-2">
          <TrendingUp className="h-5 w-5 text-primary" />
          Contributing Splits Ledger
        </h4>

        <div className="glass-card rounded-2xl border border-white/5 overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs border-collapse">
              <thead>
                <tr className="border-b border-white/5 text-slate-500 uppercase tracking-wider font-semibold bg-white/[0.01]">
                  <th className="py-3 px-4">Date</th>
                  <th className="py-3 px-4">Vendor / Item</th>
                  <th className="py-3 px-4">Category</th>
                  <th className="py-3 px-4 text-right">Your Share</th>
                </tr>
              </thead>
              <tbody>
                {summary.filteredSplits.length === 0 ? (
                  <tr>
                    <td colSpan={4} className="py-10 text-center text-slate-500 text-sm italic">
                      No expense records matching active filters.
                    </td>
                  </tr>
                ) : (
                  summary.filteredSplits.slice(0, 10).map((item, idx) => (
                    <tr 
                      key={item.split.Split_ID + idx}
                      className="border-b border-white/5 hover:bg-white/[0.02] transition-colors"
                    >
                      <td className="py-3.5 px-4 text-slate-400 font-mono">{item.master.Date}</td>
                      <td className="py-3.5 px-4">
                        <span className="font-medium text-slate-200">{item.master.Global_Description}</span>
                        <span className="text-[10px] text-slate-500 ml-1 italic">({item.split.Sub_Tag})</span>
                      </td>
                      <td className="py-3.5 px-4">
                        <span className="px-2 py-0.5 rounded bg-white/5 text-slate-400 text-[10px]">
                          {item.split.Parent_Category}
                        </span>
                      </td>
                      <td className="py-3.5 px-4 text-right font-bold text-slate-100 font-mono">
                        ₹{item.personalShare.toFixed(2)}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
          
          {summary.filteredSplits.length > 10 && (
            <div className="p-3.5 text-center border-t border-white/5 text-[11px] text-slate-500 font-semibold bg-white/[0.01]">
              Showing 10 of {summary.filteredSplits.length} transactions splits
            </div>
          )}
        </div>
      </section>
    </div>
  );
};
