import { useQuery, useMutation } from "@tanstack/react-query";
import { queryClient, apiRequest } from "@/lib/queryClient";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Skeleton } from "@/components/ui/skeleton";
import { Badge } from "@/components/ui/badge";
import { Plus, ArrowUpRight, ArrowDownRight, Trash2, Search, Filter } from "lucide-react";
import { formatCurrency, formatDate } from "@/lib/utils";
import { useState, useMemo } from "react";
import { useToast } from "@/hooks/use-toast";
import type { Transaction, Account, BudgetCategory } from "@shared/schema";

function TransactionForm({ accounts, categories, onClose }: {
  accounts: Account[];
  categories: BudgetCategory[];
  onClose: () => void;
}) {
  const { toast } = useToast();
  const [type, setType] = useState("expense");
  const [accountId, setAccountId] = useState(accounts[0]?.id || "");
  const [amount, setAmount] = useState("");
  const [category, setCategory] = useState("");
  const [description, setDescription] = useState("");
  const [date, setDate] = useState(new Date().toISOString().split("T")[0]);

  const filteredCategories = categories.filter(c => c.type === type);

  const createMutation = useMutation({
    mutationFn: async (data: any) => {
      const res = await apiRequest("POST", "/api/transactions", data);
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/transactions"] });
      queryClient.invalidateQueries({ queryKey: ["/api/accounts"] });
      queryClient.invalidateQueries({ queryKey: ["/api/dashboard"] });
      toast({ title: "Transaction added" });
      onClose();
    },
  });

  return (
    <form onSubmit={(e) => { e.preventDefault(); createMutation.mutate({ type, accountId, amount: parseFloat(amount), category, description, date, isRecurring: false }); }} className="space-y-4">
      <div className="grid grid-cols-3 gap-2">
        {["income", "expense", "transfer"].map(t => (
          <button
            key={t}
            type="button"
            onClick={() => { setType(t); setCategory(""); }}
            className={`py-2 px-3 rounded-lg text-sm font-medium capitalize transition-colors ${
              type === t
                ? t === "income" ? "bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 border border-emerald-500/30"
                : t === "expense" ? "bg-red-500/15 text-red-600 dark:text-red-400 border border-red-500/30"
                : "bg-blue-500/15 text-blue-600 dark:text-blue-400 border border-blue-500/30"
                : "bg-accent text-muted-foreground border border-transparent"
            }`}
            data-testid={`button-type-${t}`}
          >
            {t}
          </button>
        ))}
      </div>
      <div>
        <Label>Account</Label>
        <Select value={accountId} onValueChange={setAccountId}>
          <SelectTrigger data-testid="select-txn-account"><SelectValue /></SelectTrigger>
          <SelectContent>
            {accounts.map(a => (
              <SelectItem key={a.id} value={a.id}>{a.name}</SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>
      <div>
        <Label>Amount (₹)</Label>
        <Input type="number" step="0.01" value={amount} onChange={e => setAmount(e.target.value)} placeholder="0" required data-testid="input-txn-amount" />
      </div>
      <div>
        <Label>Category</Label>
        <Select value={category} onValueChange={setCategory}>
          <SelectTrigger data-testid="select-txn-category"><SelectValue placeholder="Select category" /></SelectTrigger>
          <SelectContent>
            {filteredCategories.map(c => (
              <SelectItem key={c.id} value={c.name}>{c.name}</SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>
      <div>
        <Label>Description</Label>
        <Input value={description} onChange={e => setDescription(e.target.value)} placeholder="What was this for?" data-testid="input-txn-description" />
      </div>
      <div>
        <Label>Date</Label>
        <Input type="date" value={date} onChange={e => setDate(e.target.value)} data-testid="input-txn-date" />
      </div>
      <Button type="submit" className="w-full" disabled={createMutation.isPending} data-testid="button-save-txn">
        Add Transaction
      </Button>
    </form>
  );
}

export default function Transactions() {
  const { data: transactions, isLoading: txnLoading } = useQuery<Transaction[]>({ queryKey: ["/api/transactions"] });
  const { data: accounts } = useQuery<Account[]>({ queryKey: ["/api/accounts"] });
  const { data: categories } = useQuery<BudgetCategory[]>({ queryKey: ["/api/budget-categories"] });
  const { toast } = useToast();
  const [dialogOpen, setDialogOpen] = useState(false);
  const [search, setSearch] = useState("");
  const [filterType, setFilterType] = useState<string>("all");

  const deleteMutation = useMutation({
    mutationFn: async (id: string) => {
      await apiRequest("DELETE", `/api/transactions/${id}`);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/transactions"] });
      queryClient.invalidateQueries({ queryKey: ["/api/accounts"] });
      queryClient.invalidateQueries({ queryKey: ["/api/dashboard"] });
      toast({ title: "Transaction deleted" });
    },
  });

  const accountMap = useMemo(() => {
    const map: Record<string, Account> = {};
    accounts?.forEach(a => { map[a.id] = a; });
    return map;
  }, [accounts]);

  const filtered = useMemo(() => {
    if (!transactions) return [];
    return transactions.filter(t => {
      if (filterType !== "all" && t.type !== filterType) return false;
      if (search && !t.description.toLowerCase().includes(search.toLowerCase()) && !t.category.toLowerCase().includes(search.toLowerCase())) return false;
      return true;
    });
  }, [transactions, filterType, search]);

  return (
    <div className="p-4 lg:p-6 space-y-6 max-w-[1400px]">
      <div className="flex items-center justify-between flex-wrap gap-3">
        <div>
          <h2 className="text-xl font-semibold tracking-tight" data-testid="text-page-title">Transactions</h2>
          <p className="text-sm text-muted-foreground mt-0.5">{filtered.length} transactions</p>
        </div>
        <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
          <DialogTrigger asChild>
            <Button size="sm" data-testid="button-add-transaction">
              <Plus size={16} className="mr-1" /> Add Transaction
            </Button>
          </DialogTrigger>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Add Transaction</DialogTitle>
            </DialogHeader>
            {accounts && categories && (
              <TransactionForm accounts={accounts} categories={categories} onClose={() => setDialogOpen(false)} />
            )}
          </DialogContent>
        </Dialog>
      </div>

      {/* Filters */}
      <div className="flex items-center gap-3 flex-wrap">
        <div className="relative flex-1 max-w-sm">
          <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" />
          <Input
            placeholder="Search transactions..."
            value={search}
            onChange={e => setSearch(e.target.value)}
            className="pl-9"
            data-testid="input-search-transactions"
          />
        </div>
        <div className="flex gap-1.5">
          {["all", "income", "expense"].map(t => (
            <button
              key={t}
              onClick={() => setFilterType(t)}
              className={`px-3 py-1.5 rounded-lg text-xs font-medium capitalize transition-colors ${
                filterType === t ? "bg-primary text-primary-foreground" : "bg-accent text-muted-foreground hover:text-foreground"
              }`}
              data-testid={`button-filter-${t}`}
            >
              {t}
            </button>
          ))}
        </div>
      </div>

      {/* Transaction List */}
      {txnLoading ? (
        <div className="space-y-2">
          {[1, 2, 3, 4, 5].map(i => <Skeleton key={i} className="h-16 rounded-xl" />)}
        </div>
      ) : (
        <Card className="bg-card border-card-border divide-y divide-border">
          {filtered.length === 0 ? (
            <div className="p-8 text-center text-muted-foreground">
              <Filter size={32} className="mx-auto mb-2 opacity-50" />
              <p className="text-sm">No transactions found</p>
            </div>
          ) : (
            filtered.map(txn => (
              <div key={txn.id} className="flex items-center justify-between px-4 py-3 hover:bg-accent/50 transition-colors group" data-testid={`row-transaction-${txn.id}`}>
                <div className="flex items-center gap-3 min-w-0">
                  <div className={`w-9 h-9 rounded-lg flex items-center justify-center flex-shrink-0 ${
                    txn.type === "income" ? "bg-emerald-500/10" : "bg-red-500/10"
                  }`}>
                    {txn.type === "income" ? <ArrowUpRight size={16} className="text-emerald-500" /> : <ArrowDownRight size={16} className="text-red-500" />}
                  </div>
                  <div className="min-w-0">
                    <p className="text-sm font-medium truncate">{txn.description || txn.category}</p>
                    <div className="flex items-center gap-2 mt-0.5">
                      <Badge variant="secondary" className="text-[10px] px-1.5 py-0 font-medium">{txn.category}</Badge>
                      <span className="text-xs text-muted-foreground">{formatDate(txn.date)}</span>
                      {accountMap[txn.accountId] && (
                        <span className="text-xs text-muted-foreground">&middot; {accountMap[txn.accountId].name}</span>
                      )}
                    </div>
                  </div>
                </div>
                <div className="flex items-center gap-2 flex-shrink-0 ml-3">
                  <span className={`text-sm font-semibold tabular-nums ${txn.type === "income" ? "text-emerald-500" : "text-red-500"}`}>
                    {txn.type === "income" ? "+" : "-"}{formatCurrency(txn.amount)}
                  </span>
                  <button
                    className="p-1.5 rounded-md opacity-0 group-hover:opacity-100 hover:bg-destructive/10 text-muted-foreground hover:text-destructive transition-all"
                    onClick={() => deleteMutation.mutate(txn.id)}
                    data-testid={`button-delete-txn-${txn.id}`}
                  >
                    <Trash2 size={14} />
                  </button>
                </div>
              </div>
            ))
          )}
        </Card>
      )}
    </div>
  );
}
