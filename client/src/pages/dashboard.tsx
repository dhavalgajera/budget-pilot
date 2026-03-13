import { useQuery } from "@tanstack/react-query";
import { Card } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Wallet, TrendingDown, TrendingUp, Target, CreditCard, ArrowUpRight, ArrowDownRight, Minus,
} from "lucide-react";
import { formatCurrency, formatDate } from "@/lib/utils";
import {
  BarChart, Bar, XAxis, YAxis, ResponsiveContainer, Tooltip, Cell, PieChart, Pie,
} from "recharts";

interface DashboardData {
  totalBalance: number;
  totalDebt: number;
  totalEmi: number;
  totalGoalTarget: number;
  totalGoalSaved: number;
  monthIncome: number;
  monthExpense: number;
  netWorth: number;
  expenseCategories: Record<string, number>;
  monthlyTrend: Array<{ month: string; income: number; expense: number }>;
  recentTransactions: Array<{
    id: string;
    type: string;
    amount: number;
    category: string;
    description: string;
    date: string;
  }>;
}

const CATEGORY_COLORS: Record<string, string> = {
  Housing: "#6366F1",
  Groceries: "#10B981",
  Transport: "#F59E0B",
  Utilities: "#8B5CF6",
  Entertainment: "#EC4899",
  "Dining Out": "#F97316",
  Shopping: "#14B8A6",
  Health: "#EF4444",
  Education: "#3B82F6",
};

function KPICard({
  label,
  value,
  icon: Icon,
  trend,
  color,
}: {
  label: string;
  value: string;
  icon: React.ElementType;
  trend?: "up" | "down" | "flat";
  color?: string;
}) {
  return (
    <Card className="p-4 bg-card border-card-border" data-testid={`card-kpi-${label.toLowerCase().replace(/\s/g, "-")}`}>
      <div className="flex items-start justify-between mb-3">
        <div
          className="w-9 h-9 rounded-lg flex items-center justify-center"
          style={{ backgroundColor: `${color || "hsl(var(--primary))"}20` }}
        >
          <Icon size={18} style={{ color: color || "hsl(var(--primary))" }} />
        </div>
        {trend && (
          <div className={`flex items-center gap-0.5 text-xs font-medium ${
            trend === "up" ? "text-emerald-500" : trend === "down" ? "text-red-500" : "text-muted-foreground"
          }`}>
            {trend === "up" ? <ArrowUpRight size={14} /> : trend === "down" ? <ArrowDownRight size={14} /> : <Minus size={14} />}
          </div>
        )}
      </div>
      <p className="text-xs text-muted-foreground font-medium mb-1">{label}</p>
      <p className="text-lg font-semibold tabular-nums tracking-tight">{value}</p>
    </Card>
  );
}

function CustomBarTooltip({ active, payload, label }: any) {
  if (!active || !payload) return null;
  return (
    <div className="bg-popover border border-popover-border rounded-lg px-3 py-2 shadow-lg text-xs">
      <p className="font-medium mb-1">{label}</p>
      {payload.map((p: any) => (
        <p key={p.name} className="flex items-center gap-2" style={{ color: p.color }}>
          <span className="w-2 h-2 rounded-full" style={{ backgroundColor: p.color }} />
          {p.name}: {formatCurrency(p.value)}
        </p>
      ))}
    </div>
  );
}

export default function Dashboard() {
  const { data, isLoading } = useQuery<DashboardData>({
    queryKey: ["/api/dashboard"],
  });

  if (isLoading || !data) {
    return (
      <div className="p-6 space-y-6">
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          {[1, 2, 3, 4].map(i => (
            <Skeleton key={i} className="h-28 rounded-xl" />
          ))}
        </div>
        <div className="grid lg:grid-cols-2 gap-4">
          <Skeleton className="h-72 rounded-xl" />
          <Skeleton className="h-72 rounded-xl" />
        </div>
      </div>
    );
  }

  const pieData = Object.entries(data.expenseCategories).map(([name, value]) => ({
    name,
    value,
    color: CATEGORY_COLORS[name] || "#64748B",
  }));

  const savings = data.monthIncome - data.monthExpense;

  return (
    <div className="p-4 lg:p-6 space-y-6 max-w-[1400px]">
      {/* Header */}
      <div>
        <h2 className="text-xl font-semibold tracking-tight" data-testid="text-page-title">Dashboard</h2>
        <p className="text-sm text-muted-foreground mt-0.5">Financial overview for March 2026</p>
      </div>

      {/* KPI Grid */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 lg:gap-4">
        <KPICard label="Net Worth" value={formatCurrency(data.netWorth)} icon={Wallet} color="#10B981" />
        <KPICard label="Month Income" value={formatCurrency(data.monthIncome)} icon={TrendingUp} trend="up" color="#22C55E" />
        <KPICard label="Month Expenses" value={formatCurrency(data.monthExpense)} icon={TrendingDown} trend="down" color="#EF4444" />
        <KPICard label="Total EMIs" value={formatCurrency(data.totalEmi)} icon={CreditCard} color="#F59E0B" />
      </div>

      {/* Second row KPIs */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 lg:gap-4">
        <KPICard label="Total Balance" value={formatCurrency(data.totalBalance)} icon={Wallet} color="#3B82F6" />
        <KPICard label="Total Debt" value={formatCurrency(data.totalDebt)} icon={CreditCard} color="#EF4444" />
        <KPICard label="Goals Saved" value={formatCurrency(data.totalGoalSaved)} icon={Target} color="#8B5CF6" />
        <KPICard
          label="Month Savings"
          value={formatCurrency(savings)}
          icon={savings >= 0 ? TrendingUp : TrendingDown}
          trend={savings >= 0 ? "up" : "down"}
          color={savings >= 0 ? "#10B981" : "#EF4444"}
        />
      </div>

      {/* Charts row */}
      <div className="grid lg:grid-cols-5 gap-4">
        {/* Income vs Expense Trend */}
        <Card className="lg:col-span-3 p-4 bg-card border-card-border">
          <h3 className="text-sm font-semibold mb-4" data-testid="text-chart-title-trend">Income vs Expenses</h3>
          <div className="h-56">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={data.monthlyTrend} barGap={2}>
                <XAxis
                  dataKey="month"
                  tick={{ fontSize: 11, fill: "hsl(var(--muted-foreground))" }}
                  axisLine={false}
                  tickLine={false}
                />
                <YAxis
                  tick={{ fontSize: 11, fill: "hsl(var(--muted-foreground))" }}
                  axisLine={false}
                  tickLine={false}
                  tickFormatter={(v: number) => `₹${(v / 1000).toFixed(0)}k`}
                  width={50}
                />
                <Tooltip content={<CustomBarTooltip />} />
                <Bar dataKey="income" name="Income" fill="hsl(var(--chart-1))" radius={[4, 4, 0, 0]} maxBarSize={32} />
                <Bar dataKey="expense" name="Expense" fill="hsl(var(--chart-5))" radius={[4, 4, 0, 0]} maxBarSize={32} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </Card>

        {/* Spending Breakdown */}
        <Card className="lg:col-span-2 p-4 bg-card border-card-border">
          <h3 className="text-sm font-semibold mb-4" data-testid="text-chart-title-spending">Spending Breakdown</h3>
          <div className="h-40 mb-2">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={pieData}
                  cx="50%"
                  cy="50%"
                  innerRadius={40}
                  outerRadius={65}
                  paddingAngle={2}
                  dataKey="value"
                  stroke="none"
                >
                  {pieData.map((entry, i) => (
                    <Cell key={i} fill={entry.color} />
                  ))}
                </Pie>
                <Tooltip
                  formatter={(value: number) => formatCurrency(value)}
                  contentStyle={{
                    background: "hsl(var(--popover))",
                    border: "1px solid hsl(var(--popover-border))",
                    borderRadius: "8px",
                    fontSize: "12px",
                  }}
                />
              </PieChart>
            </ResponsiveContainer>
          </div>
          <div className="space-y-1.5 max-h-28 overflow-y-auto">
            {pieData.sort((a, b) => b.value - a.value).map(item => (
              <div key={item.name} className="flex items-center justify-between text-xs">
                <div className="flex items-center gap-2">
                  <span className="w-2 h-2 rounded-full flex-shrink-0" style={{ backgroundColor: item.color }} />
                  <span className="text-muted-foreground">{item.name}</span>
                </div>
                <span className="font-medium tabular-nums">{formatCurrency(item.value)}</span>
              </div>
            ))}
          </div>
        </Card>
      </div>

      {/* Recent Transactions */}
      <Card className="p-4 bg-card border-card-border">
        <h3 className="text-sm font-semibold mb-4" data-testid="text-recent-transactions">Recent Transactions</h3>
        <div className="space-y-2">
          {data.recentTransactions.map(txn => (
            <div
              key={txn.id}
              className="flex items-center justify-between py-2 border-b border-border last:border-0"
              data-testid={`row-transaction-${txn.id}`}
            >
              <div className="flex items-center gap-3 min-w-0">
                <div
                  className={`w-8 h-8 rounded-lg flex items-center justify-center flex-shrink-0 ${
                    txn.type === "income" ? "bg-emerald-500/10" : "bg-red-500/10"
                  }`}
                >
                  {txn.type === "income" ? (
                    <ArrowUpRight size={16} className="text-emerald-500" />
                  ) : (
                    <ArrowDownRight size={16} className="text-red-500" />
                  )}
                </div>
                <div className="min-w-0">
                  <p className="text-sm font-medium truncate">{txn.description}</p>
                  <p className="text-xs text-muted-foreground">
                    {txn.category} &middot; {formatDate(txn.date)}
                  </p>
                </div>
              </div>
              <span
                className={`text-sm font-semibold tabular-nums flex-shrink-0 ml-3 ${
                  txn.type === "income" ? "text-emerald-500" : "text-red-500"
                }`}
              >
                {txn.type === "income" ? "+" : "-"}{formatCurrency(txn.amount)}
              </span>
            </div>
          ))}
        </div>
      </Card>
    </div>
  );
}
