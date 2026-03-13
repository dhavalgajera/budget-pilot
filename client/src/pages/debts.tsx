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
import { Plus, Trash2, Pencil, Home, Car, User, CreditCard, MoreHorizontal, CalendarDays, Percent, IndianRupee } from "lucide-react";
import { formatCurrency } from "@/lib/utils";
import { useState } from "react";
import { useToast } from "@/hooks/use-toast";
import type { Debt } from "@shared/schema";

const DEBT_ICONS: Record<string, React.ElementType> = {
  home_loan: Home,
  vehicle_loan: Car,
  personal_loan: User,
  credit_card: CreditCard,
  other: MoreHorizontal,
};

const DEBT_COLORS: Record<string, string> = {
  home_loan: "#6366F1",
  vehicle_loan: "#F59E0B",
  personal_loan: "#EC4899",
  credit_card: "#EF4444",
  other: "#8B5CF6",
};

function DebtForm({ debt, onClose }: { debt?: Debt; onClose: () => void }) {
  const { toast } = useToast();
  const [name, setName] = useState(debt?.name || "");
  const [type, setType] = useState(debt?.type || "personal_loan");
  const [totalAmount, setTotalAmount] = useState(String(debt?.totalAmount || ""));
  const [remainingAmount, setRemainingAmount] = useState(String(debt?.remainingAmount || ""));
  const [interestRate, setInterestRate] = useState(String(debt?.interestRate || ""));
  const [emiAmount, setEmiAmount] = useState(String(debt?.emiAmount || ""));
  const [dueDate, setDueDate] = useState(String(debt?.dueDate || 1));
  const [lender, setLender] = useState(debt?.lender || "");
  const [startDate, setStartDate] = useState(debt?.startDate || new Date().toISOString().split("T")[0]);
  const [endDate, setEndDate] = useState(debt?.endDate || "");

  const createMutation = useMutation({
    mutationFn: async (data: any) => {
      const res = await apiRequest("POST", "/api/debts", data);
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/debts"] });
      queryClient.invalidateQueries({ queryKey: ["/api/dashboard"] });
      toast({ title: "Debt added" });
      onClose();
    },
  });

  const updateMutation = useMutation({
    mutationFn: async (data: any) => {
      const res = await apiRequest("PATCH", `/api/debts/${debt!.id}`, data);
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/debts"] });
      queryClient.invalidateQueries({ queryKey: ["/api/dashboard"] });
      toast({ title: "Debt updated" });
      onClose();
    },
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const data = {
      name, type,
      totalAmount: parseFloat(totalAmount),
      remainingAmount: parseFloat(remainingAmount),
      interestRate: parseFloat(interestRate),
      emiAmount: parseFloat(emiAmount),
      dueDate: parseInt(dueDate),
      lender, startDate, endDate,
    };
    debt ? updateMutation.mutate(data) : createMutation.mutate(data);
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-4 max-h-[70vh] overflow-y-auto pr-1">
      <div>
        <Label>Name</Label>
        <Input value={name} onChange={e => setName(e.target.value)} placeholder="e.g. Home Loan" required data-testid="input-debt-name" />
      </div>
      <div>
        <Label>Type</Label>
        <Select value={type} onValueChange={setType}>
          <SelectTrigger data-testid="select-debt-type"><SelectValue /></SelectTrigger>
          <SelectContent>
            <SelectItem value="home_loan">Home Loan</SelectItem>
            <SelectItem value="vehicle_loan">Vehicle Loan</SelectItem>
            <SelectItem value="personal_loan">Personal Loan</SelectItem>
            <SelectItem value="credit_card">Credit Card</SelectItem>
            <SelectItem value="other">Other</SelectItem>
          </SelectContent>
        </Select>
      </div>
      <div className="grid grid-cols-2 gap-3">
        <div>
          <Label>Total Amount (₹)</Label>
          <Input type="number" value={totalAmount} onChange={e => setTotalAmount(e.target.value)} required data-testid="input-debt-total" />
        </div>
        <div>
          <Label>Remaining (₹)</Label>
          <Input type="number" value={remainingAmount} onChange={e => setRemainingAmount(e.target.value)} required data-testid="input-debt-remaining" />
        </div>
      </div>
      <div className="grid grid-cols-2 gap-3">
        <div>
          <Label>Interest Rate (%)</Label>
          <Input type="number" step="0.01" value={interestRate} onChange={e => setInterestRate(e.target.value)} data-testid="input-debt-rate" />
        </div>
        <div>
          <Label>EMI Amount (₹)</Label>
          <Input type="number" value={emiAmount} onChange={e => setEmiAmount(e.target.value)} data-testid="input-debt-emi" />
        </div>
      </div>
      <div className="grid grid-cols-2 gap-3">
        <div>
          <Label>Due Day of Month</Label>
          <Input type="number" min={1} max={31} value={dueDate} onChange={e => setDueDate(e.target.value)} data-testid="input-debt-due" />
        </div>
        <div>
          <Label>Lender</Label>
          <Input value={lender} onChange={e => setLender(e.target.value)} placeholder="e.g. SBI" data-testid="input-debt-lender" />
        </div>
      </div>
      <div className="grid grid-cols-2 gap-3">
        <div>
          <Label>Start Date</Label>
          <Input type="date" value={startDate} onChange={e => setStartDate(e.target.value)} data-testid="input-debt-start" />
        </div>
        <div>
          <Label>End Date</Label>
          <Input type="date" value={endDate} onChange={e => setEndDate(e.target.value)} data-testid="input-debt-end" />
        </div>
      </div>
      <Button type="submit" className="w-full" disabled={createMutation.isPending || updateMutation.isPending} data-testid="button-save-debt">
        {debt ? "Update" : "Add"} Debt
      </Button>
    </form>
  );
}

export default function Debts() {
  const { data: debts, isLoading } = useQuery<Debt[]>({ queryKey: ["/api/debts"] });
  const { toast } = useToast();
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editDebt, setEditDebt] = useState<Debt | undefined>();

  const deleteMutation = useMutation({
    mutationFn: async (id: string) => { await apiRequest("DELETE", `/api/debts/${id}`); },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/debts"] });
      queryClient.invalidateQueries({ queryKey: ["/api/dashboard"] });
      toast({ title: "Debt deleted" });
    },
  });

  const totalDebt = debts?.reduce((s, d) => s + d.remainingAmount, 0) || 0;
  const totalOriginal = debts?.reduce((s, d) => s + d.totalAmount, 0) || 0;
  const totalEmi = debts?.reduce((s, d) => s + d.emiAmount, 0) || 0;
  const paidOff = totalOriginal - totalDebt;

  return (
    <div className="p-4 lg:p-6 space-y-6 max-w-[1400px]">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-xl font-semibold tracking-tight" data-testid="text-page-title">Debts & Loans</h2>
          <p className="text-sm text-muted-foreground mt-0.5">
            {formatCurrency(totalDebt)} remaining &middot; {formatCurrency(totalEmi)}/month EMIs
          </p>
        </div>
        <Dialog open={dialogOpen} onOpenChange={(open) => { setDialogOpen(open); if (!open) setEditDebt(undefined); }}>
          <DialogTrigger asChild>
            <Button size="sm" data-testid="button-add-debt">
              <Plus size={16} className="mr-1" /> Add Debt
            </Button>
          </DialogTrigger>
          <DialogContent className="max-w-lg">
            <DialogHeader>
              <DialogTitle>{editDebt ? "Edit" : "Add"} Debt</DialogTitle>
            </DialogHeader>
            <DebtForm debt={editDebt} onClose={() => setDialogOpen(false)} />
          </DialogContent>
        </Dialog>
      </div>

      {/* Summary Cards */}
      <div className="grid grid-cols-3 gap-3">
        <Card className="p-4 bg-card border-card-border">
          <p className="text-xs text-muted-foreground mb-1">Total Remaining</p>
          <p className="text-lg font-semibold tabular-nums text-red-500">{formatCurrency(totalDebt)}</p>
        </Card>
        <Card className="p-4 bg-card border-card-border">
          <p className="text-xs text-muted-foreground mb-1">Paid Off</p>
          <p className="text-lg font-semibold tabular-nums text-emerald-500">{formatCurrency(paidOff)}</p>
        </Card>
        <Card className="p-4 bg-card border-card-border">
          <p className="text-xs text-muted-foreground mb-1">Monthly EMIs</p>
          <p className="text-lg font-semibold tabular-nums">{formatCurrency(totalEmi)}</p>
        </Card>
      </div>

      {/* Overall Progress */}
      <Card className="p-4 bg-card border-card-border">
        <div className="flex items-center justify-between mb-2">
          <span className="text-sm font-medium">Overall Payoff Progress</span>
          <span className="text-sm tabular-nums font-semibold">{totalOriginal > 0 ? Math.round((paidOff / totalOriginal) * 100) : 0}%</span>
        </div>
        <Progress value={totalOriginal > 0 ? (paidOff / totalOriginal) * 100 : 0} className="h-2.5" />
      </Card>

      {isLoading ? (
        <div className="space-y-4">
          {[1, 2, 3].map(i => <Skeleton key={i} className="h-40 rounded-xl" />)}
        </div>
      ) : (
        <div className="space-y-4">
          {debts?.map(debt => {
            const Icon = DEBT_ICONS[debt.type] || MoreHorizontal;
            const color = DEBT_COLORS[debt.type] || "#8B5CF6";
            const paid = debt.totalAmount - debt.remainingAmount;
            const progress = debt.totalAmount > 0 ? (paid / debt.totalAmount) * 100 : 0;
            return (
              <Card key={debt.id} className="p-5 bg-card border-card-border group relative" data-testid={`card-debt-${debt.id}`}>
                <div className="absolute top-4 right-4 flex gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                  <button className="p-1.5 rounded-md hover:bg-accent text-muted-foreground" onClick={() => { setEditDebt(debt); setDialogOpen(true); }}>
                    <Pencil size={14} />
                  </button>
                  <button className="p-1.5 rounded-md hover:bg-destructive/10 text-muted-foreground hover:text-destructive" onClick={() => deleteMutation.mutate(debt.id)}>
                    <Trash2 size={14} />
                  </button>
                </div>

                <div className="flex items-start gap-4 mb-4">
                  <div className="w-11 h-11 rounded-xl flex items-center justify-center flex-shrink-0" style={{ backgroundColor: `${color}20` }}>
                    <Icon size={22} style={{ color }} />
                  </div>
                  <div className="flex-1 min-w-0">
                    <h3 className="text-base font-semibold">{debt.name}</h3>
                    <p className="text-xs text-muted-foreground">{debt.lender} &middot; {debt.type.replace("_", " ")}</p>
                  </div>
                  <div className="text-right">
                    <p className="text-base font-semibold tabular-nums">{formatCurrency(debt.remainingAmount)}</p>
                    <p className="text-xs text-muted-foreground">remaining</p>
                  </div>
                </div>

                <div className="mb-3">
                  <div className="flex justify-between text-xs text-muted-foreground mb-1.5">
                    <span>{formatCurrency(paid)} paid</span>
                    <span>{Math.round(progress)}%</span>
                  </div>
                  <div className="w-full h-2 rounded-full bg-accent overflow-hidden">
                    <div className="h-full rounded-full transition-all duration-500" style={{ width: `${progress}%`, backgroundColor: color }} />
                  </div>
                </div>

                <div className="grid grid-cols-3 gap-3">
                  <div className="flex items-center gap-2 text-xs text-muted-foreground">
                    <IndianRupee size={13} className="flex-shrink-0" />
                    <span className="tabular-nums">{formatCurrency(debt.emiAmount)}/mo</span>
                  </div>
                  <div className="flex items-center gap-2 text-xs text-muted-foreground">
                    <Percent size={13} className="flex-shrink-0" />
                    <span className="tabular-nums">{debt.interestRate}% p.a.</span>
                  </div>
                  <div className="flex items-center gap-2 text-xs text-muted-foreground">
                    <CalendarDays size={13} className="flex-shrink-0" />
                    <span>Due: {debt.dueDate}th</span>
                  </div>
                </div>
              </Card>
            );
          })}
        </div>
      )}
    </div>
  );
}
