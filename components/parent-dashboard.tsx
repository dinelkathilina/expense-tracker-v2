"use client";

import { useMemo } from "react";
import { 
  TrendingUp, 
  ShieldCheck, 
  PieChart, 
  AlertCircle, 
  Coffee, 
  Car, 
  BookOpen, 
  Tv, 
  ShoppingBag, 
  Activity, 
  Sparkles,
  Lock
} from "lucide-react";

interface ParentDashboardProps {
  parentUser: {
    id: string;
    name: string;
  };
  childUser: {
    id: string;
    name: string;
    dailyLimit: number | null;
  } | null;
  childExpenses: {
    id: string;
    amount: number;
    category: string;
    date: Date;
  }[];
  childBudgets: {
    id: string;
    category: string;
    limitAmount: number;
  }[];
}

const CATEGORIES = ["Food", "Transport", "Entertainment", "Books", "Shopping", "Utilities", "Others"];

const CATEGORY_ICONS: Record<string, any> = {
  Food: Coffee,
  Transport: Car,
  Books: BookOpen,
  Entertainment: Tv,
  Shopping: ShoppingBag,
  Utilities: Activity,
  Others: Sparkles,
};

const CATEGORY_COLORS: Record<string, string> = {
  Food: "bg-emerald-500",
  Transport: "bg-blue-500",
  Books: "bg-indigo-500",
  Entertainment: "bg-purple-500",
  Shopping: "bg-pink-500",
  Utilities: "bg-orange-500",
  Others: "bg-zinc-400",
};

export default function ParentDashboard({ parentUser, childUser, childExpenses, childBudgets }: ParentDashboardProps) {
  
  // 1. Calculate weekly total spent by the child
  const weeklySpent = useMemo(() => {
    const oneWeekAgo = new Date();
    oneWeekAgo.setDate(oneWeekAgo.getDate() - 7);
    return childExpenses
      .filter((e) => new Date(e.date) >= oneWeekAgo)
      .reduce((sum, e) => sum + e.amount, 0);
  }, [childExpenses]);

  // 2. Calculate child's monthly spending total
  const monthlySpent = useMemo(() => {
    const startOfMonth = new Date();
    startOfMonth.setDate(1);
    startOfMonth.setHours(0, 0, 0, 0);
    return childExpenses
      .filter((e) => new Date(e.date) >= startOfMonth)
      .reduce((sum, e) => sum + e.amount, 0);
  }, [childExpenses]);

  // 3. Aggregate spent per category this month
  const categorySpending = useMemo(() => {
    const startOfMonth = new Date();
    startOfMonth.setDate(1);
    startOfMonth.setHours(0, 0, 0, 0);
    
    const totals: Record<string, number> = {};
    CATEGORIES.forEach(cat => { totals[cat] = 0; });

    childExpenses
      .filter((e) => new Date(e.date) >= startOfMonth)
      .forEach((e) => {
        if (totals[e.category] !== undefined) {
          totals[e.category] += e.amount;
        } else {
          totals[e.category] = e.amount;
        }
      });
    return totals;
  }, [childExpenses]);

  // 4. Compile category budget display items and adherence count
  const budgetCompliance = useMemo(() => {
    let totalBudgetsCount = 0;
    let compliantBudgetsCount = 0;

    const list = CATEGORIES.map((cat) => {
      const budgetRecord = childBudgets.find((b) => b.category === cat);
      const limit = budgetRecord ? budgetRecord.limitAmount : 0;
      const spent = categorySpending[cat] || 0;
      const percentage = limit > 0 ? Math.min((spent / limit) * 100, 100) : 0;
      const isSet = limit > 0;

      if (isSet) {
        totalBudgetsCount++;
        if (spent <= limit) {
          compliantBudgetsCount++;
        }
      }

      return {
        category: cat,
        limit,
        spent,
        percentage,
        isSet,
        isOverBudget: isSet && spent > limit,
      };
    });

    const adherenceRate = totalBudgetsCount > 0 
      ? Math.round((compliantBudgetsCount / totalBudgetsCount) * 100) 
      : 100;

    return {
      list,
      adherenceRate,
      totalBudgetsCount,
      compliantBudgetsCount
    };
  }, [childBudgets, categorySpending]);

  if (!childUser) {
    return (
      <div className="text-center py-12 bg-white border border-zinc-200 shadow-sm rounded-3xl p-8">
        <Lock className="w-12 h-12 text-zinc-300 mx-auto mb-3" />
        <h3 className="text-lg font-bold text-zinc-700">No Student Account Linked</h3>
        <p className="text-sm text-zinc-500 mt-1">We couldn't locate any student linked to this family account.</p>
      </div>
    );
  }

  // 5. Build category distribution metrics
  const categoryPercentages = useMemo(() => {
    const list: { category: string; amount: number; percent: number; color: string }[] = [];
    if (monthlySpent === 0) return [];

    Object.entries(categorySpending).forEach(([cat, amount]) => {
      if (amount > 0) {
        list.push({
          category: cat,
          amount,
          percent: Math.round((amount / monthlySpent) * 100),
          color: CATEGORY_COLORS[cat] || "bg-zinc-400",
        });
      }
    });

    return list.sort((a, b) => b.amount - a.amount);
  }, [categorySpending, monthlySpent]);

  return (
    <div className="space-y-6">
      {/* Upper header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 border-b border-zinc-100 pb-5">
        <div>
          <h2 className="text-2xl font-bold tracking-tight text-zinc-900">Parent Dashboard</h2>
          <p className="text-sm text-zinc-500">Welcome back, {parentUser.name}. Tracking financial health for {childUser.name}.</p>
        </div>
        <div className="flex gap-4">
          <div className="bg-white border border-zinc-200 rounded-2xl p-4 shadow-sm flex items-center gap-3">
            <div className="w-10 h-10 rounded-full bg-indigo-50 text-indigo-600 flex items-center justify-center">
              <TrendingUp className="w-5 h-5" />
            </div>
            <div>
              <div className="text-[11px] font-semibold text-zinc-400 uppercase">Child Spent (Month)</div>
              <div className="text-lg font-bold text-zinc-800">LKR {monthlySpent.toLocaleString()}</div>
            </div>
          </div>
          <div className="bg-white border border-zinc-200 rounded-2xl p-4 shadow-sm flex items-center gap-3">
            <div className="w-10 h-10 rounded-full bg-emerald-50 text-emerald-600 flex items-center justify-center">
              <ShieldCheck className="w-5 h-5" />
            </div>
            <div>
              <div className="text-[11px] font-semibold text-zinc-400 uppercase">Budget Adherence</div>
              <div className="text-lg font-bold text-zinc-800">{budgetCompliance.adherenceRate}%</div>
            </div>
          </div>
        </div>
      </div>

      {/* Main Grid Panels */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        
        {/* Weekly Summary Card (Lg: 4 cols) */}
        <div className="lg:col-span-4 space-y-6">
          <div className="bg-white border border-zinc-200 shadow-sm rounded-3xl p-6">
            <h3 className="text-base font-bold text-zinc-800 mb-4">Weekly Family Report</h3>
            
            <div className="space-y-4">
              <div className="p-4 bg-zinc-50 border border-zinc-100 rounded-2xl">
                <div className="text-xs font-semibold text-zinc-400 uppercase">Total Weekly Spend</div>
                <div className="text-2xl font-black text-zinc-800 mt-1">LKR {weeklySpent.toLocaleString()}</div>
                <p className="text-[10px] text-zinc-400 mt-1 font-medium">Aggregated over the last 7 calendar days</p>
              </div>

              <div className="space-y-3">
                <h4 className="text-xs font-bold text-zinc-400 uppercase tracking-wider">Highlights</h4>
                
                <div className="flex items-start gap-2 text-xs text-zinc-600">
                  <ShieldCheck className="w-4 h-4 text-emerald-500 shrink-0 mt-0.5" />
                  <span>
                    {childUser.name}'s budget adherence is <strong>{budgetCompliance.adherenceRate}%</strong>.
                    ({budgetCompliance.compliantBudgetsCount} of {budgetCompliance.totalBudgetsCount} active budgets are on track).
                  </span>
                </div>

                {budgetCompliance.list.some(b => b.isOverBudget) ? (
                  <div className="flex items-start gap-2 text-xs text-zinc-600">
                    <AlertCircle className="w-4 h-4 text-rose-500 shrink-0 mt-0.5" />
                    <span>
                      Notice: Overspent categories detected: <strong>
                        {budgetCompliance.list.filter(b => b.isOverBudget).map(b => b.category).join(", ")}
                      </strong>.
                    </span>
                  </div>
                ) : (
                  <div className="flex items-start gap-2 text-xs text-zinc-600">
                    <ShieldCheck className="w-4 h-4 text-indigo-500 shrink-0 mt-0.5" />
                    <span>All configured category budgets are strictly within their limit parameters. Great work!</span>
                  </div>
                )}
              </div>
            </div>
          </div>

          {/* Privacy Note */}
          <div className="bg-zinc-50 border border-zinc-200 rounded-3xl p-5 flex items-start gap-3">
            <Lock className="w-5 h-5 text-indigo-500 shrink-0 mt-0.5" />
            <div>
              <h4 className="text-xs font-bold text-zinc-800">Merchant-Level Privacy Active</h4>
              <p className="text-[11px] text-zinc-500 mt-1 leading-relaxed">
                To build healthy trust and promote financial autonomy, individual transaction details (descriptions, store locations, and merchant names) are hidden. Only aggregated totals and categories are visible.
              </p>
            </div>
          </div>
        </div>

        {/* Right Side: Category distributions and limits progress (Lg: 8 cols) */}
        <div className="lg:col-span-8 space-y-6">
          
          {/* Monthly category distribution chart */}
          <div className="bg-white border border-zinc-200 shadow-sm rounded-3xl p-6">
            <div className="flex items-center gap-2 mb-4">
              <PieChart className="w-5 h-5 text-indigo-600" />
              <h3 className="text-lg font-bold text-zinc-800">Monthly Category Distribution</h3>
            </div>

            {categoryPercentages.length === 0 ? (
              <div className="text-center py-10 bg-zinc-50/50 border border-zinc-100 rounded-2xl">
                <Lock className="w-8 h-8 text-zinc-300 mx-auto mb-2" />
                <p className="text-xs text-zinc-500">No student expenses logged this month yet.</p>
              </div>
            ) : (
              <div className="space-y-4">
                {/* Horizontal Stacked Bar representing percentages */}
                <div className="w-full bg-zinc-100 rounded-full h-4 overflow-hidden flex border border-zinc-100 shadow-inner">
                  {categoryPercentages.map((item) => (
                    <div
                      key={item.category}
                      className={`h-full ${item.color} first:rounded-l-full last:rounded-r-full transition-all duration-300`}
                      style={{ width: `${item.percent}%` }}
                      title={`${item.category}: ${item.percent}%`}
                    />
                  ))}
                </div>

                {/* Legend list */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 mt-4">
                  {categoryPercentages.map((item) => {
                    const Icon = CATEGORY_ICONS[item.category] || Sparkles;
                    return (
                      <div
                        key={item.category}
                        className="flex items-center justify-between p-3 bg-zinc-50 border border-zinc-100 rounded-2xl"
                      >
                        <div className="flex items-center gap-2.5">
                          <div className={`w-3 h-3 rounded-full ${item.color}`} />
                          <div className="w-6 h-6 rounded-lg bg-white flex items-center justify-center text-zinc-400">
                            <Icon className="w-3.5 h-3.5" />
                          </div>
                          <span className="text-xs font-bold text-zinc-700">{item.category}</span>
                        </div>
                        <div className="text-right">
                          <div className="text-xs font-bold text-zinc-900">LKR {item.amount.toLocaleString()}</div>
                          <div className="text-[10px] text-zinc-400 font-bold">{item.percent}%</div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}
          </div>

          {/* Child budget status monitors */}
          <div className="bg-white border border-zinc-200 shadow-sm rounded-3xl p-6">
            <h3 className="text-lg font-bold text-zinc-800 mb-4">Child Category Budgets</h3>

            <div className="space-y-4">
              {budgetCompliance.list.map((item) => {
                const Icon = CATEGORY_ICONS[item.category] || Sparkles;
                
                return (
                  <div key={item.category} className="border-b border-zinc-50 pb-3 last:border-0 last:pb-0">
                    <div className="flex items-center justify-between mb-1">
                      <div className="flex items-center gap-2">
                        <div className="w-7 h-7 rounded-lg bg-zinc-50 flex items-center justify-center text-zinc-400">
                          <Icon className="w-3.5 h-3.5" />
                        </div>
                        <span className="text-xs font-bold text-zinc-700">{item.category}</span>
                      </div>
                      
                      <div className="text-right">
                        <span className="text-xs font-bold text-zinc-700">
                          LKR {item.spent.toLocaleString()}
                        </span>
                        {item.isSet && (
                          <span className="text-xs text-zinc-400"> / LKR {item.limit.toLocaleString()} limit</span>
                        )}
                        {!item.isSet && (
                          <span className="text-xs text-zinc-400"> (No limit set)</span>
                        )}
                      </div>
                    </div>

                    {/* Progress indicator */}
                    {item.isSet ? (
                      <div className="flex items-center gap-3">
                        <div className="w-full bg-zinc-50 rounded-full h-1.5 overflow-hidden">
                          <div
                            className={`h-full rounded-full transition-all duration-300 ${
                              item.isOverBudget 
                                ? "bg-rose-500" 
                                : item.percentage >= 70 
                                ? "bg-amber-400" 
                                : "bg-emerald-500"
                            }`}
                            style={{ width: `${item.percentage}%` }}
                          />
                        </div>
                        <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${
                          item.isOverBudget 
                            ? "bg-rose-50 text-rose-700 border border-rose-100" 
                            : "bg-emerald-50 text-emerald-700 border border-emerald-100"
                        }`}>
                          {item.isOverBudget ? "Overlimit" : "On Track"}
                        </span>
                      </div>
                    ) : (
                      <div className="w-full h-1.5 bg-dashed border-b border-zinc-150" />
                    )}
                  </div>
                );
              })}
            </div>
          </div>

        </div>
      </div>
    </div>
  );
}
