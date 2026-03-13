import { useQuery, useMutation } from "@tanstack/react-query";
import { queryClient, apiRequest } from "@/lib/queryClient";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Skeleton } from "@/components/ui/skeleton";
import { Plus, Landmark, CreditCard, Banknote, Wallet, Trash2, Pencil } from "lucide-react";
import { formatCurrency } from "@/lib/utils";
import { useState } from "react";
import { useToast } from "@/hooks/use-toast";
import type { Account } from "@shared/schema";

const ACCOUNT_ICONS: Record<string, React.ElementType> = {
  bank: Landmark,
  credit_card: CreditCard,
  cash: Banknote,
  wallet: Wallet,
};

const ACCOUNT_COLORS = ["#3B82F6", "#F97316", "#EF4444", "#10B981", "#8B5CF6", "#EC4899", "#F59E0B", "#14B8A6"];

function AccountForm({ account, onClose }: { account?: Account; onClose: () => void }) {
  const { toast } = useToast();
  const [name, setName] = useState(account?.name || "");
  const [type, setType] = useState(account?.type || "bank");
  const [balance, setBalance] = useState(String(account?.balance || 0));
  const [color, setColor] = useState(account?.color || "#3B82F6");

  const createMutation = useMutation({
    mutationFn: async (data: any) => {
      const res = await apiRequest("POST", "/api/accounts", data);
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/accounts"] });
      queryClient.invalidateQueries({ queryKey: ["/api/dashboard"] });
      toast({ title: "Account created" });
      onClose();
    },
  });

  const updateMutation = useMutation({
    mutationFn: async (data: any) => {
      const res = await apiRequest("PATCH", `/api/accounts/${account!.id}`, data);
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/accounts"] });
      queryClient.invalidateQueries({ queryKey: ["/api/dashboard"] });
      toast({ title: "Account updated" });
      onClose();
    },
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const iconMap: Record<string, string> = { bank: "landmark", credit_card: "credit-card", cash: "banknote", wallet: "wallet" };
    const data = { name, type, balance: parseFloat(balance), currency: "INR", color, icon: iconMap[type] || "wallet" };
    if (account) {
      updateMutation.mutate(data);
    } else {
      createMutation.mutate(data);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <div>
        <Label htmlFor="name">Account Name</Label>
        <Input id="name" value={name} onChange={e => setName(e.target.value)} placeholder="e.g. ICICI Savings" required data-testid="input-account-name" />
      </div>
      <div>
        <Label htmlFor="type">Type</Label>
        <Select value={type} onValueChange={setType}>
          <SelectTrigger data-testid="select-account-type">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="bank">Bank Account</SelectItem>
            <SelectItem value="credit_card">Credit Card</SelectItem>
            <SelectItem value="cash">Cash</SelectItem>
            <SelectItem value="wallet">Digital Wallet</SelectItem>
          </SelectContent>
        </Select>
      </div>
      <div>
        <Label htmlFor="balance">Current Balance (₹)</Label>
        <Input id="balance" type="number" step="0.01" value={balance} onChange={e => setBalance(e.target.value)} data-testid="input-account-balance" />
      </div>
      <div>
        <Label>Color</Label>
        <div className="flex gap-2 mt-1">
          {ACCOUNT_COLORS.map(c => (
            <button
              key={c}
              type="button"
              className={`w-7 h-7 rounded-full border-2 transition-all ${color === c ? "border-foreground scale-110" : "border-transparent"}`}
              style={{ backgroundColor: c }}
              onClick={() => setColor(c)}
              data-testid={`button-color-${c}`}
            />
          ))}
        </div>
      </div>
      <Button type="submit" className="w-full" disabled={createMutation.isPending || updateMutation.isPending} data-testid="button-save-account">
        {account ? "Update" : "Add"} Account
      </Button>
    </form>
  );
}

export default function Accounts() {
  const { data: accounts, isLoading } = useQuery<Account[]>({ queryKey: ["/api/accounts"] });
  const { toast } = useToast();
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editAccount, setEditAccount] = useState<Account | undefined>();

  const deleteMutation = useMutation({
    mutationFn: async (id: string) => {
      await apiRequest("DELETE", `/api/accounts/${id}`);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/accounts"] });
      queryClient.invalidateQueries({ queryKey: ["/api/dashboard"] });
      toast({ title: "Account deleted" });
    },
  });

  const totalBalance = accounts?.reduce((s, a) => s + a.balance, 0) || 0;

  return (
    <div className="p-4 lg:p-6 space-y-6 max-w-[1400px]">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-xl font-semibold tracking-tight" data-testid="text-page-title">Accounts</h2>
          <p className="text-sm text-muted-foreground mt-0.5">Total balance: {formatCurrency(totalBalance)}</p>
        </div>
        <Dialog open={dialogOpen} onOpenChange={(open) => { setDialogOpen(open); if (!open) setEditAccount(undefined); }}>
          <DialogTrigger asChild>
            <Button size="sm" data-testid="button-add-account">
              <Plus size={16} className="mr-1" /> Add Account
            </Button>
          </DialogTrigger>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>{editAccount ? "Edit" : "Add"} Account</DialogTitle>
            </DialogHeader>
            <AccountForm account={editAccount} onClose={() => setDialogOpen(false)} />
          </DialogContent>
        </Dialog>
      </div>

      {isLoading ? (
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {[1, 2, 3].map(i => <Skeleton key={i} className="h-36 rounded-xl" />)}
        </div>
      ) : (
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {accounts?.map(account => {
            const Icon = ACCOUNT_ICONS[account.type] || Wallet;
            return (
              <Card key={account.id} className="p-4 bg-card border-card-border relative group" data-testid={`card-account-${account.id}`}>
                <div className="absolute top-3 right-3 flex gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                  <button
                    className="p-1.5 rounded-md hover:bg-accent text-muted-foreground"
                    onClick={() => { setEditAccount(account); setDialogOpen(true); }}
                    data-testid={`button-edit-account-${account.id}`}
                  >
                    <Pencil size={14} />
                  </button>
                  <button
                    className="p-1.5 rounded-md hover:bg-destructive/10 text-muted-foreground hover:text-destructive"
                    onClick={() => deleteMutation.mutate(account.id)}
                    data-testid={`button-delete-account-${account.id}`}
                  >
                    <Trash2 size={14} />
                  </button>
                </div>
                <div className="flex items-center gap-3 mb-4">
                  <div
                    className="w-10 h-10 rounded-lg flex items-center justify-center"
                    style={{ backgroundColor: `${account.color}20` }}
                  >
                    <Icon size={20} style={{ color: account.color }} />
                  </div>
                  <div>
                    <p className="text-sm font-medium">{account.name}</p>
                    <p className="text-xs text-muted-foreground capitalize">{account.type.replace("_", " ")}</p>
                  </div>
                </div>
                <p className={`text-lg font-semibold tabular-nums ${account.balance < 0 ? "text-red-500" : ""}`}>
                  {formatCurrency(account.balance)}
                </p>
              </Card>
            );
          })}
        </div>
      )}
    </div>
  );
}
