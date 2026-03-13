import { useQuery, useMutation } from "@tanstack/react-query";
import { queryClient, apiRequest } from "@/lib/queryClient";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Progress } from "@/components/ui/progress";
import { Skeleton } from "@/components/ui/skeleton";
import { Plus, Trash2, Pencil, AlertTriangle } from "lucide-react";
import { formatCurrency } from "@/lib/utils";
import { useState, useMemo } from "react";
import { useToast } from "@/hooks/use-toast";
import type { BudgetCategory, Transaction } from "@shared/schema";

const BUDGET_COLORS = ["#6366F1", "#10B981", "#F59E0B", "#8B5CF6", "#EC4899", "#F97316", "#14B8A6", "#EF4444", "#3B82F6"];

function CategoryForm({ category, onClose }: { category?: BudgetCategory; onClose: () => void }) {
  const { toast } = useToast();
  const [name, setName] = useState(category?.name || "");
  const [budgetLimit, setBudgetLimit] = useState(String(category?.budgetLimit || 0));
  const [type, setType] = useState(category?.type || "expense");
  const [color, setColor] = useState(category?.color || "#6366F1");

  const createMutation = useMutation({
    mutationFn: async (data: any) => {
      const res = await apiRequest("POST", "/api/budget-categories", data);
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/budget-categories"] });
      toast({ title: "Category created" });
      onClose();
    },
  });

  const updateMutation = useMutation({
    mutationFn: async (data: any) => {
      const res = await apiRequest("PATCH", `/api/budget-categories/${category!.id}`, data);
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/budget-categories"] });
      toast({ title: "Category updated" });
      onClose();
    },
  });

  return (
    <form onSubmit={(e) => { e.preventDefault(); const data = { name, budgetLimit: parseFloat(budgetLimit), type, color, icon: "tag" }; category ? updateMutation.mutate(data) : createMutation.mutate(data); }} className="space-y-4">
      <div>
        <Label>Name</Label>
        <Input value={name} onChange={e => setName(e.target.value)} placeholder="e.g. Groceries" required data-testid="input-category-name" />
      </div>
      <div>
        <Label>Type</Label>
        <Select value={type} onValueChange={setType}>
          <SelectTrigger data-testid="select-category-type"><SelectValue /></SelectTrigger>
          <SelectContent>
            <SelectItem value="expense">Expense</SelectItem>
            <SelectItem value="income">Income</SelectItem>
          </SelectContent>
        </Select>
      </div>
      <div>
        <Label>Monthly Budget Limit (₹)</Label>
        <Input type="number" value={budgetLimit} onChange={e => setBudgetLimit(e.target.value)} data-testid="input-budget-limit" />
      </div>
      <div>
        <Label>Color</Label>
        <div className="flex gap-2 mt-1">
          {BUDGET_COLORS.map(c => (
            <button
              key={c}
              type="button"
              className={`w-7 h-7 rounded-full border-2 transition-all ${color === c ? "border-foreground scale-110" : "border-transparent"}`}
              style={{ backgroundColor: c }}
              onClick={() => setColor(c)}
            />
          ))}
        </div>
      </div>
      <Button type="submit" className="w-full" disabled={createMutation.isPending || updateMutation.isPending} data-testid="button-save-category">
        {category ? "Update" : "Add"} Category
      </Button>
    </form>
  );
}

export default function Budgets() {
  const { data: categories, isLoading } = useQuery<BudgetCategory[]>({ queryKey: ["/api/budget-categories"] });
  const { data: transactions } = useQuery<Transaction[]>({ queryKey: ["/api/transactions"] });
  const { toast } = useToast();
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editCat, setEditCat] = useState<BudgetCategory | undefined>();

  const deleteMutation = useMutation({
    mutationFn: async (id: string) => { await apiRequest("DELETE", `/api/budget-categories/${id}`); },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/budget-categories"] });
      toast({ title: "Category deleted" });
    },
  });

  // Calculate current month spending per category
  const currentMonthSpending = useMemo(() => {
    if (!transactions) return {};
    const now = new Date();
    const monthKey = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}`;
    const spending: Record<string, number> = {};
    transactions
      .filter(t => t.type === "expense" && t.date.startsWith(monthKey))
      .forEach(t => {
        spending[t.category] = (spending[t.category] || 0) + t.amount;
      });
    return spending;
  }, [transactions]);

  const totalBudget = categories?.filter(c => c.type === "expense").reduce((s, c) => s + c.budgetLimit, 0) || 0;
  const totalSpent = Object.values(currentMonthSpending).reduce((s, v) => s + v, 0);

  const expenseCategories = categories?.filter(c => c.type === "expense") || [];
  const incomeCategories = categories?.filter(c => c.type === "income") || [];

  return (
    <div className="p-4 lg:p-6 space-y-6 max-w-[1400px]">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-xl font-semibold tracking-tight" data-testid="text-page-title">Budget Categories</h2>
          <p className="text-sm text-muted-foreground mt-0.5">
            {formatCurrency(totalSpent)} spent of {formatCurrency(totalBudget)} budget this month
          </p>
        </div>
        <Dialog open={dialogOpen} onOpenChange={(open) => { setDialogOpen(open); if (!open) setEditCat(undefined); }}>
          <DialogTrigger asChild>
            <Button size="sm" data-testid="button-add-category">
              <Plus size={16} className="mr-1" /> Add Category
            </Button>
          </DialogTrigger>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>{editCat ? "Edit" : "Add"} Category</DialogTitle>
            </DialogHeader>
            <CategoryForm category={editCat} onClose={() => setDialogOpen(false)} />
          </DialogContent>
        </Dialog>
      </div>

      {/* Overall budget progress */}
      <Card className="p-4 bg-card border-card-border">
        <div className="flex items-center justify-between mb-2">
          <span className="text-sm font-medium">Overall Budget Usage</span>
          <span className="text-sm tabular-nums font-semibold">
            {totalBudget > 0 ? Math.round((totalSpent / totalBudget) * 100) : 0}%
          </span>
        </div>
        <Progress value={totalBudget > 0 ? Math.min((totalSpent / totalBudget) * 100, 100) : 0} className="h-2.5" />
        <div className="flex justify-between mt-2 text-xs text-muted-foreground">
          <span>{formatCurrency(totalSpent)} spent</span>
          <span>{formatCurrency(Math.max(totalBudget - totalSpent, 0))} remaining</span>
        </div>
      </Card>

      {isLoading ? (
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {[1, 2, 3, 4].map(i => <Skeleton key={i} className="h-32 rounded-xl" />)}
        </div>
      ) : (
        <>
          {/* Expense Categories */}
          <div>
            <h3 className="text-sm font-semibold text-muted-foreground mb-3">Expense Categories</h3>
            <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-3">
              {expenseCategories.map(cat => {
                const spent = currentMonthSpending[cat.name] || 0;
                const percentage = cat.budgetLimit > 0 ? (spent / cat.budgetLimit) * 100 : 0;
                const isOver = percentage > 100;
                return (
                  <Card key={cat.id} className="p-4 bg-card border-card-border relative group" data-testid={`card-budget-${cat.id}`}>
                    <div className="absolute top-3 right-3 flex gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                      <button className="p-1.5 rounded-md hover:bg-accent text-muted-foreground" onClick={() => { setEditCat(cat); setDialogOpen(true); }}>
                        <Pencil size={14} />
                      </button>
                      <button className="p-1.5 rounded-md hover:bg-destructive/10 text-muted-foreground hover:text-destructive" onClick={() => deleteMutation.mutate(cat.id)}>
                        <Trash2 size={14} />
                      </button>
                    </div>
                    <div className="flex items-center gap-2 mb-3">
                      <div className="w-3 h-3 rounded-full" style={{ backgroundColor: cat.color }} />
                      <span className="text-sm font-medium">{cat.name}</span>
                      {isOver && <AlertTriangle size={14} className="text-amber-500 ml-auto" />}
                    </div>
                    <div className="flex items-baseline justify-between mb-2">
                      <span className="text-base font-semibold tabular-nums">{formatCurrency(spent)}</span>
                      <span className="text-xs text-muted-foreground tabular-nums">/ {formatCurrency(cat.budgetLimit)}</span>
                    </div>
                    <div className="w-full h-1.5 rounded-full bg-accent overflow-hidden">
                      <div
                        className="h-full rounded-full transition-all duration-500"
                        style={{
                          width: `${Math.min(percentage, 100)}%`,
                          backgroundColor: isOver ? "#EF4444" : percentage > 80 ? "#F59E0B" : cat.color,
                        }}
                      />
                    </div>
                  </Card>
                );
              })}
            </div>
          </div>

          {/* Income Categories */}
          {incomeCategories.length > 0 && (
            <div>
              <h3 className="text-sm font-semibold text-muted-foreground mb-3">Income Categories</h3>
              <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-3">
                {incomeCategories.map(cat => (
                  <Card key={cat.id} className="p-4 bg-card border-card-border group relative" data-testid={`card-budget-${cat.id}`}>
                    <div className="absolute top-3 right-3 flex gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                      <button className="p-1.5 rounded-md hover:bg-accent text-muted-foreground" onClick={() => { setEditCat(cat); setDialogOpen(true); }}>
                        <Pencil size={14} />
                      </button>
                      <button className="p-1.5 rounded-md hover:bg-destructive/10 text-muted-foreground hover:text-destructive" onClick={() => deleteMutation.mutate(cat.id)}>
                        <Trash2 size={14} />
                      </button>
                    </div>
                    <div className="flex items-center gap-2">
                      <div className="w-3 h-3 rounded-full" style={{ backgroundColor: cat.color }} />
                      <span className="text-sm font-medium">{cat.name}</span>
                    </div>
                  </Card>
                ))}
              </div>
            </div>
          )}
        </>
      )}
    </div>
  );
}
