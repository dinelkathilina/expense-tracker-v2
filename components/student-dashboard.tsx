"use client";

import { useState, useTransition, useMemo } from "react";
import { addExpenseAction, updateBudgetLimitAction } from "@/app/actions";
import FormattedDate from "@/components/formatted-date";
import { 
  Plus, 
  TrendingUp, 
  DollarSign, 
  AlertTriangle, 
  Calendar, 
  Tag, 
  Edit2, 
  X, 
  Check, 
  Coffee, 
  Car, 
  BookOpen, 
  Tv, 
  ShoppingBag, 
  Activity, 
  Sparkles 
} from "lucide-react";

interface StudentDashboardProps {
  user: {
    id: string;
    name: string;
    dailyLimit: number | null;
  };
  expenses: {
    id: string;
    amount: number;
    category: string;
    description: string;
    date: Date;
  }[];
  budgets: {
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
  Food: "bg-emerald-50 text-emerald-700 border-emerald-100",
  Transport: "bg-blue-50 text-blue-700 border-blue-100",
  Books: "bg-indigo-50 text-indigo-700 border-indigo-100",
  Entertainment: "bg-purple-50 text-purple-700 border-purple-100",
  Shopping: "bg-pink-50 text-pink-700 border-pink-100",
  Utilities: "bg-orange-50 text-orange-700 border-orange-100",
  Others: "bg-zinc-100 text-zinc-700 border-zinc-200",
};

export default function StudentDashboard({ user, expenses, budgets }: StudentDashboardProps) {
  const [isPending, startTransition] = useTransition();
  const [amount, setAmount] = useState("");
  const [category, setCategory] = useState("Food");
  const [description, setDescription] = useState("");
  
  // Budget editing state
  const [editingCategory, setEditingCategory] = useState<string | null>(null);
  const [newLimitVal, setNewLimitVal] = useState("");

  // Error/Success messages
  const [formError, setFormError] = useState("");

  // 1. Calculate spending today
  const todaySpent = useMemo(() => {
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    return expenses
      .filter((e) => new Date(e.date) >= today)
      .reduce((sum, e) => sum + e.amount, 0);
  }, [expenses]);

  // 2. Calculate monthly spending total
  const monthlySpent = useMemo(() => {
    const startOfMonth = new Date();
    startOfMonth.setDate(1);
    startOfMonth.setHours(0, 0, 0, 0);
    return expenses
      .filter((e) => new Date(e.date) >= startOfMonth)
      .reduce((sum, e) => sum + e.amount, 0);
  }, [expenses]);

  // 3. Calculate spent per category this month
  const categorySpending = useMemo(() => {
    const startOfMonth = new Date();
    startOfMonth.setDate(1);
    startOfMonth.setHours(0, 0, 0, 0);
    
    const totals: Record<string, number> = {};
    CATEGORIES.forEach(cat => { totals[cat] = 0; });

    expenses
      .filter((e) => new Date(e.date) >= startOfMonth)
      .forEach((e) => {
        if (totals[e.category] !== undefined) {
          totals[e.category] += e.amount;
        } else {
          totals[e.category] = e.amount;
        }
      });
    return totals;
  }, [expenses]);

  // 4. Compile category budget display items
  const budgetList = useMemo(() => {
    return CATEGORIES.map((cat) => {
      const budgetRecord = budgets.find((b) => b.category === cat);
      const limit = budgetRecord ? budgetRecord.limitAmount : 0;
      const spent = categorySpending[cat] || 0;
      const percentage = limit > 0 ? Math.min((spent / limit) * 100, 100) : 0;
      return {
        category: cat,
        limit,
        spent,
        percentage,
        isSet: limit > 0,
      };
    });
  }, [budgets, categorySpending]);

  // 5. Detect warnings
  const alerts = useMemo(() => {
    const list: string[] = [];
    
    // Daily limit warning
    if (user.dailyLimit && todaySpent > user.dailyLimit) {
      list.push(`Alert: Daily spending (LKR ${todaySpent.toLocaleString()}) has exceeded your limit of LKR ${user.dailyLimit.toLocaleString()}!`);
    } else if (user.dailyLimit && todaySpent > user.dailyLimit * 0.8) {
      list.push(`Warning: You've used 80% of your daily limit today.`);
    }

    // Category threshold warning (>70%)
    budgetList.forEach((b) => {
      if (b.limit > 0) {
        if (b.spent > b.limit) {
          list.push(`Critical: Budget for '${b.category}' is exceeded! (${b.spent.toLocaleString()} / ${b.limit.toLocaleString()})`);
        } else if (b.spent >= b.limit * 0.7) {
          list.push(`Warning: You've spent over 70% of your '${b.category}' budget (${Math.round(b.spent/b.limit*100)}% used).`);
        }
      }
    });

    return list;
  }, [todaySpent, user.dailyLimit, budgetList]);

  // Submit new expense
  const handleAddExpense = (e: React.FormEvent) => {
    e.preventDefault();
    setFormError("");

    const parsedAmount = parseFloat(amount);
    if (isNaN(parsedAmount) || parsedAmount <= 0) {
      setFormError("Please enter a valid amount greater than 0");
      return;
    }

    startTransition(async () => {
      const res = await addExpenseAction({
        amount: parsedAmount,
        category,
        description,
      });

      if (res.success) {
        setAmount("");
        setDescription("");
      } else {
        setFormError(res.error || "An error occurred");
      }
    });
  };

  // Save budget limit edit
  const handleSaveBudget = (cat: string) => {
    const parsedLimit = parseFloat(newLimitVal);
    if (isNaN(parsedLimit) || parsedLimit < 0) {
      alert("Please enter a valid positive number for limit");
      return;
    }

    startTransition(async () => {
      const res = await updateBudgetLimitAction(cat, parsedLimit);
      if (res.success) {
        setEditingCategory(null);
        setNewLimitVal("");
      } else {
        alert("Failed to update budget: " + res.error);
      }
    });
  };

  return (
    <div className="space-y-6">
      {/* Upper header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 border-b border-zinc-100 pb-5">
        <div>
          <h2 className="text-2xl font-bold tracking-tight text-zinc-900">Student Dashboard</h2>
          <p className="text-sm text-zinc-500">Welcome back, {user.name}. Manage your daily budgets and track logs.</p>
        </div>
        <div className="flex gap-4">
          <div className="bg-white border border-zinc-200 rounded-2xl p-4 shadow-sm flex items-center gap-3">
            <div className="w-10 h-10 rounded-full bg-emerald-50 text-emerald-600 flex items-center justify-center">
              <TrendingUp className="w-5 h-5" />
            </div>
            <div>
              <div className="text-[11px] font-semibold text-zinc-400 uppercase">Spent This Month</div>
              <div className="text-lg font-bold text-zinc-800">LKR {monthlySpent.toLocaleString()}</div>
            </div>
          </div>
        </div>
      </div>

      {/* Alert Banner System */}
      {alerts.length > 0 && (
        <div className="bg-amber-50 border border-amber-200 rounded-2xl p-4 space-y-2 shadow-sm animate-fade-in">
          <div className="flex items-center gap-2 text-amber-800 font-semibold text-sm">
            <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0" />
            <span>Budget Notifications & Smart Alerts</span>
          </div>
          <ul className="list-disc list-inside text-xs text-amber-700 space-y-1 pl-1">
            {alerts.map((alertText, idx) => (
              <li key={idx}>{alertText}</li>
            ))}
          </ul>
        </div>
      )}

      {/* Grid of Main Dashboard Layout */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        
        {/* Left Side: Add Expense (Lg: 5 cols) */}
        <div className="lg:col-span-5 space-y-6">
          <div className="bg-white border border-zinc-200 shadow-sm rounded-3xl p-6">
            <div className="flex items-center gap-2 mb-4">
              <Plus className="w-5 h-5 text-indigo-600" />
              <h3 className="text-lg font-bold text-zinc-800">Quick Expense Entry</h3>
            </div>

            <form onSubmit={handleAddExpense} className="space-y-4">
              {formError && (
                <div className="text-xs font-medium text-red-600 bg-red-50 border border-red-100 rounded-xl p-2.5">
                  {formError}
                </div>
              )}

              <div>
                <label className="block text-xs font-semibold text-zinc-500 uppercase tracking-wider mb-1">
                  Amount (LKR)
                </label>
                <div className="relative">
                  <span className="absolute left-3 top-2.5 text-zinc-400 text-sm font-semibold">LKR</span>
                  <input
                    type="number"
                    step="0.01"
                    placeholder="250.00"
                    value={amount}
                    onChange={(e) => setAmount(e.target.value)}
                    required
                    className="w-full pl-12 pr-4 py-2 border border-zinc-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 text-zinc-800 bg-zinc-50/50"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-zinc-500 uppercase tracking-wider mb-1">
                  Category
                </label>
                <select
                  value={category}
                  onChange={(e) => setCategory(e.target.value)}
                  className="w-full px-3 py-2 border border-zinc-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 text-zinc-800 bg-zinc-50/50"
                >
                  {CATEGORIES.map((cat) => (
                    <option key={cat} value={cat}>
                      {cat}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold text-zinc-500 uppercase tracking-wider mb-1">
                  Description
                </label>
                <input
                  type="text"
                  placeholder="e.g. Lunch at canteen"
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  className="w-full px-3 py-2 border border-zinc-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 text-zinc-800 bg-zinc-50/50"
                />
              </div>

              <button
                type="submit"
                disabled={isPending}
                className="w-full flex items-center justify-center gap-2 bg-indigo-600 hover:bg-indigo-700 active:scale-[0.99] text-white font-semibold py-2 px-4 rounded-xl text-sm transition-all disabled:opacity-50"
              >
                {isPending ? "Adding..." : "Log Expense"}
              </button>
            </form>
          </div>

          {/* Daily spending card */}
          <div className="bg-white border border-zinc-200 shadow-sm rounded-3xl p-6">
            <h3 className="text-sm font-bold text-zinc-700 mb-3 uppercase tracking-wider text-zinc-400">Daily Spending Status</h3>
            <div className="flex items-baseline justify-between mb-2">
              <span className="text-3xl font-extrabold text-zinc-800">LKR {todaySpent.toLocaleString()}</span>
              {user.dailyLimit && (
                <span className="text-sm text-zinc-400">of LKR {user.dailyLimit.toLocaleString()} limit</span>
              )}
            </div>

            {user.dailyLimit && (
              <div className="w-full bg-zinc-100 rounded-full h-3.5 overflow-hidden border border-zinc-200">
                <div
                  className={`h-full rounded-full transition-all duration-500 ${
                    todaySpent > user.dailyLimit
                      ? "bg-rose-500"
                      : todaySpent > user.dailyLimit * 0.8
                      ? "bg-amber-400"
                      : "bg-emerald-500"
                  }`}
                  style={{ width: `${Math.min((todaySpent / user.dailyLimit) * 100, 100)}%` }}
                />
              </div>
            )}
            <p className="text-[11px] text-zinc-400 mt-2 font-medium">
              Daily budget resets at midnight. Remaining: LKR {Math.max((user.dailyLimit || 0) - todaySpent, 0).toLocaleString()}
            </p>
          </div>
        </div>

        {/* Right Side: Budgets and Logs (Lg: 7 cols) */}
        <div className="lg:col-span-7 space-y-6">
          {/* Monthly Budget Category configuration */}
          <div className="bg-white border border-zinc-200 shadow-sm rounded-3xl p-6">
            <div className="flex items-center justify-between mb-4">
              <div className="flex items-center gap-2">
                <DollarSign className="w-5 h-5 text-indigo-600" />
                <h3 className="text-lg font-bold text-zinc-800">Monthly Budget Limits</h3>
              </div>
              <span className="text-xs font-semibold text-zinc-400 bg-zinc-50 border border-zinc-150 px-2.5 py-1 rounded-full uppercase tracking-wider">
                Category Limits
              </span>
            </div>

            <div className="space-y-4">
              {budgetList.map((item) => {
                const isEditing = editingCategory === item.category;
                const Icon = CATEGORY_ICONS[item.category] || Sparkles;
                
                return (
                  <div key={item.category} className="border-b border-zinc-50 pb-3 last:border-0 last:pb-0">
                    <div className="flex items-center justify-between mb-1.5">
                      <div className="flex items-center gap-2.5">
                        <div className="w-8 h-8 rounded-xl bg-zinc-50 border border-zinc-150 flex items-center justify-center text-zinc-500">
                          <Icon className="w-4 h-4" />
                        </div>
                        <div>
                          <span className="text-sm font-bold text-zinc-700">{item.category}</span>
                          <span className="text-xs text-zinc-400 ml-2">
                            LKR {item.spent.toLocaleString()} spent
                          </span>
                        </div>
                      </div>

                      {/* Budget Editing View */}
                      {isEditing ? (
                        <div className="flex items-center gap-1.5">
                          <div className="relative">
                            <span className="absolute left-2 top-1.5 text-[10px] font-bold text-zinc-400">LKR</span>
                            <input
                              type="number"
                              className="w-24 pl-8 pr-2 py-1 text-xs border border-zinc-300 rounded-lg text-zinc-800 focus:outline-none focus:border-indigo-500"
                              placeholder="Limit"
                              value={newLimitVal}
                              onChange={(e) => setNewLimitVal(e.target.value)}
                              autoFocus
                            />
                          </div>
                          <button
                            onClick={() => handleSaveBudget(item.category)}
                            disabled={isPending}
                            className="p-1 text-emerald-600 bg-emerald-50 border border-emerald-100 rounded-lg hover:bg-emerald-100"
                          >
                            <Check className="w-3.5 h-3.5" />
                          </button>
                          <button
                            onClick={() => setEditingCategory(null)}
                            className="p-1 text-rose-600 bg-rose-50 border border-rose-100 rounded-lg hover:bg-rose-100"
                          >
                            <X className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      ) : (
                        <div className="flex items-center gap-2">
                          <span className="text-xs font-semibold text-zinc-600">
                            {item.isSet ? `Limit: LKR ${item.limit.toLocaleString()}` : "No Limit Set"}
                          </span>
                          <button
                            onClick={() => {
                              setEditingCategory(item.category);
                              setNewLimitVal(item.limit.toString());
                            }}
                            className="p-1.5 text-zinc-400 hover:text-indigo-600 hover:bg-indigo-50 rounded-lg transition-colors border border-transparent hover:border-indigo-100"
                            title="Set/Edit budget limit"
                          >
                            <Edit2 className="w-3 h-3" />
                          </button>
                        </div>
                      )}
                    </div>

                    {/* Progress Bar */}
                    {item.isSet ? (
                      <div className="w-full bg-zinc-50 border border-zinc-100 rounded-full h-2 overflow-hidden">
                        <div
                          className={`h-full rounded-full transition-all duration-300 ${
                            item.percentage >= 100
                              ? "bg-rose-500"
                              : item.percentage >= 70
                              ? "bg-amber-400"
                              : "bg-emerald-500"
                          }`}
                          style={{ width: `${item.percentage}%` }}
                        />
                      </div>
                    ) : (
                      <div className="w-full h-2 bg-dashed border-b border-zinc-150" />
                    )}
                  </div>
                );
              })}
            </div>
          </div>

          {/* Chronological Recent Expense Log */}
          <div className="bg-white border border-zinc-200 shadow-sm rounded-3xl p-6">
            <div className="flex items-center justify-between mb-4">
              <div className="flex items-center gap-2">
                <Calendar className="w-5 h-5 text-indigo-600" />
                <h3 className="text-lg font-bold text-zinc-800">Recent Expense Log</h3>
              </div>
              <span className="text-xs text-zinc-400 font-semibold">{expenses.length} logs recorded</span>
            </div>

            {expenses.length === 0 ? (
              <div className="text-center py-8 bg-zinc-50/50 border border-zinc-100 rounded-2xl">
                <Tag className="w-8 h-8 text-zinc-300 mx-auto mb-2" />
                <p className="text-xs text-zinc-500 font-medium">No expenses logged yet. Add your first item!</p>
              </div>
            ) : (
              <div className="space-y-3 max-h-[350px] overflow-y-auto pr-1">
                {expenses.map((expense) => {
                  const IconComponent = CATEGORY_ICONS[expense.category] || Sparkles;
                  const catStyle = CATEGORY_COLORS[expense.category] || "bg-zinc-50 text-zinc-600 border-zinc-100";
                  
                  return (
                    <div
                      key={expense.id}
                      className="flex items-center justify-between p-3.5 bg-zinc-50/50 hover:bg-zinc-50 border border-zinc-100 hover:border-zinc-200 rounded-2xl transition-all duration-200 shadow-sm"
                    >
                      <div className="flex items-center gap-3">
                        <div className="w-9 h-9 rounded-xl bg-white border border-zinc-150 flex items-center justify-center text-indigo-500 shadow-sm">
                          <IconComponent className="w-4 h-4" />
                        </div>
                        <div>
                          <div className="text-sm font-semibold text-zinc-800">{expense.description}</div>
                          <div className="flex items-center gap-2 mt-0.5">
                            <span className={`text-[10px] font-bold px-2 py-0.5 rounded-md border uppercase ${catStyle}`}>
                              {expense.category}
                            </span>
                            <FormattedDate date={expense.date} />
                          </div>
                        </div>
                      </div>
                      <div className="text-sm font-bold text-zinc-900">
                        LKR {expense.amount.toLocaleString()}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>

        </div>
      </div>
    </div>
  );
}
