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
import {
  Plus, Trash2, Pencil, Target, Shield, Laptop, Plane,
  TrendingUp, Gem, GraduationCap, Heart, PiggyBank,
} from "lucide-react";
import { formatCurrency } from "@/lib/utils";
import { useState } from "react";
import { useToast } from "@/hooks/use-toast";
import type { Goal } from "@shared/schema";

const GOAL_ICONS: Record<string, React.ElementType> = {
  target: Target,
  shield: Shield,
  laptop: Laptop,
  plane: Plane,
  "trending-up": TrendingUp,
  gem: Gem,
  "graduation-cap": GraduationCap,
  heart: Heart,
  "piggy-bank": PiggyBank,
};

const GOAL_COLORS = ["#10B981", "#3B82F6", "#F59E0B", "#EF4444", "#8B5CF6", "#EC4899", "#14B8A6", "#6366F1"];
const ICON_OPTIONS = ["target", "shield", "laptop", "plane", "trending-up", "gem", "graduation-cap", "heart", "piggy-bank"];

function GoalForm({ goal, onClose }: { goal?: Goal; onClose: () => void }) {
  const { toast } = useToast();
  const [name, setName] = useState(goal?.name || "");
  const [targetAmount, setTargetAmount] = useState(String(goal?.targetAmount || ""));
  const [currentAmount, setCurrentAmount] = useState(String(goal?.currentAmount || 0));
  const [deadline, setDeadline] = useState(goal?.deadline || "");
  const [icon, setIcon] = useState(goal?.icon || "target");
  const [color, setColor] = useState(goal?.color || "#10B981");
  const [priority, setPriority] = useState(goal?.priority || "medium");

  const createMutation = useMutation({
    mutationFn: async (data: any) => {
      const res = await apiRequest("POST", "/api/goals", data);
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/goals"] });
      queryClient.invalidateQueries({ queryKey: ["/api/dashboard"] });
      toast({ title: "Goal created" });
      onClose();
    },
  });

  const updateMutation = useMutation({
    mutationFn: async (data: any) => {
      const res = await apiRequest("PATCH", `/api/goals/${goal!.id}`, data);
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/goals"] });
      queryClient.invalidateQueries({ queryKey: ["/api/dashboard"] });
      toast({ title: "Goal updated" });
      onClose();
    },
  });

  return (
    <form onSubmit={(e) => { e.preventDefault(); const data = { name, targetAmount: parseFloat(targetAmount), currentAmount: parseFloat(currentAmount), deadline, icon, color, priority }; goal ? updateMutation.mutate(data) : createMutation.mutate(data); }} className="space-y-4">
      <div>
        <Label>Goal Name</Label>
        <Input value={name} onChange={e => setName(e.target.value)} placeholder="e.g. Emergency Fund" required data-testid="input-goal-name" />
      </div>
      <div className="grid grid-cols-2 gap-3">
        <div>
          <Label>Target (₹)</Label>
          <Input type="number" value={targetAmount} onChange={e => setTargetAmount(e.target.value)} required data-testid="input-goal-target" />
        </div>
        <div>
          <Label>Saved So Far (₹)</Label>
          <Input type="number" value={currentAmount} onChange={e => setCurrentAmount(e.target.value)} data-testid="input-goal-current" />
        </div>
      </div>
      <div className="grid grid-cols-2 gap-3">
        <div>
          <Label>Deadline</Label>
          <Input type="date" value={deadline} onChange={e => setDeadline(e.target.value)} data-testid="input-goal-deadline" />
        </div>
        <div>
          <Label>Priority</Label>
          <Select value={priority} onValueChange={setPriority}>
            <SelectTrigger data-testid="select-goal-priority"><SelectValue /></SelectTrigger>
            <SelectContent>
              <SelectItem value="high">High</SelectItem>
              <SelectItem value="medium">Medium</SelectItem>
              <SelectItem value="low">Low</SelectItem>
            </SelectContent>
          </Select>
        </div>
      </div>
      <div>
        <Label>Icon</Label>
        <div className="flex gap-2 mt-1 flex-wrap">
          {ICON_OPTIONS.map(i => {
            const IconComp = GOAL_ICONS[i] || Target;
            return (
              <button
                key={i}
                type="button"
                className={`w-9 h-9 rounded-lg flex items-center justify-center transition-all ${icon === i ? "bg-primary/15 text-primary ring-1 ring-primary/50" : "bg-accent text-muted-foreground"}`}
                onClick={() => setIcon(i)}
              >
                <IconComp size={16} />
              </button>
            );
          })}
        </div>
      </div>
      <div>
        <Label>Color</Label>
        <div className="flex gap-2 mt-1">
          {GOAL_COLORS.map(c => (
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
      <Button type="submit" className="w-full" disabled={createMutation.isPending || updateMutation.isPending} data-testid="button-save-goal">
        {goal ? "Update" : "Add"} Goal
      </Button>
    </form>
  );
}

export default function Goals() {
  const { data: goals, isLoading } = useQuery<Goal[]>({ queryKey: ["/api/goals"] });
  const { toast } = useToast();
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editGoal, setEditGoal] = useState<Goal | undefined>();

  const deleteMutation = useMutation({
    mutationFn: async (id: string) => { await apiRequest("DELETE", `/api/goals/${id}`); },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/goals"] });
      queryClient.invalidateQueries({ queryKey: ["/api/dashboard"] });
      toast({ title: "Goal deleted" });
    },
  });

  const addToGoalMutation = useMutation({
    mutationFn: async ({ id, amount }: { id: string; amount: number }) => {
      const goal = goals?.find(g => g.id === id);
      if (!goal) return;
      const res = await apiRequest("PATCH", `/api/goals/${id}`, { currentAmount: goal.currentAmount + amount });
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/goals"] });
      queryClient.invalidateQueries({ queryKey: ["/api/dashboard"] });
      toast({ title: "Savings updated" });
    },
  });

  const totalTarget = goals?.reduce((s, g) => s + g.targetAmount, 0) || 0;
  const totalSaved = goals?.reduce((s, g) => s + g.currentAmount, 0) || 0;

  const priorityOrder: Record<string, number> = { high: 0, medium: 1, low: 2 };
  const sortedGoals = goals?.slice().sort((a, b) => (priorityOrder[a.priority] ?? 1) - (priorityOrder[b.priority] ?? 1));

  return (
    <div className="p-4 lg:p-6 space-y-6 max-w-[1400px]">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-xl font-semibold tracking-tight" data-testid="text-page-title">Savings Goals</h2>
          <p className="text-sm text-muted-foreground mt-0.5">
            {formatCurrency(totalSaved)} saved of {formatCurrency(totalTarget)} target
          </p>
        </div>
        <Dialog open={dialogOpen} onOpenChange={(open) => { setDialogOpen(open); if (!open) setEditGoal(undefined); }}>
          <DialogTrigger asChild>
            <Button size="sm" data-testid="button-add-goal">
              <Plus size={16} className="mr-1" /> Add Goal
            </Button>
          </DialogTrigger>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>{editGoal ? "Edit" : "Add"} Goal</DialogTitle>
            </DialogHeader>
            <GoalForm goal={editGoal} onClose={() => setDialogOpen(false)} />
          </DialogContent>
        </Dialog>
      </div>

      {isLoading ? (
        <div className="grid sm:grid-cols-2 gap-4">
          {[1, 2, 3, 4].map(i => <Skeleton key={i} className="h-44 rounded-xl" />)}
        </div>
      ) : (
        <div className="grid sm:grid-cols-2 gap-4">
          {sortedGoals?.map(goal => {
            const Icon = GOAL_ICONS[goal.icon] || Target;
            const progress = goal.targetAmount > 0 ? (goal.currentAmount / goal.targetAmount) * 100 : 0;
            const remaining = goal.targetAmount - goal.currentAmount;
            const daysLeft = goal.deadline
              ? Math.max(0, Math.ceil((new Date(goal.deadline).getTime() - Date.now()) / (1000 * 60 * 60 * 24)))
              : null;

            return (
              <Card key={goal.id} className="p-5 bg-card border-card-border group relative" data-testid={`card-goal-${goal.id}`}>
                <div className="absolute top-4 right-4 flex gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                  <button className="p-1.5 rounded-md hover:bg-accent text-muted-foreground" onClick={() => { setEditGoal(goal); setDialogOpen(true); }}>
                    <Pencil size={14} />
                  </button>
                  <button className="p-1.5 rounded-md hover:bg-destructive/10 text-muted-foreground hover:text-destructive" onClick={() => deleteMutation.mutate(goal.id)}>
                    <Trash2 size={14} />
                  </button>
                </div>

                <div className="flex items-start gap-3 mb-4">
                  <div className="w-11 h-11 rounded-xl flex items-center justify-center flex-shrink-0" style={{ backgroundColor: `${goal.color}20` }}>
                    <Icon size={22} style={{ color: goal.color }} />
                  </div>
                  <div className="flex-1">
                    <div className="flex items-center gap-2">
                      <h3 className="text-base font-semibold">{goal.name}</h3>
                      <Badge variant={goal.priority === "high" ? "destructive" : "secondary"} className="text-[10px] px-1.5 py-0">
                        {goal.priority}
                      </Badge>
                    </div>
                    {daysLeft !== null && (
                      <p className="text-xs text-muted-foreground mt-0.5">{daysLeft > 0 ? `${daysLeft} days left` : "Deadline passed"}</p>
                    )}
                  </div>
                </div>

                <div className="flex items-baseline justify-between mb-2">
                  <span className="text-lg font-semibold tabular-nums" style={{ color: goal.color }}>{formatCurrency(goal.currentAmount)}</span>
                  <span className="text-xs text-muted-foreground tabular-nums">/ {formatCurrency(goal.targetAmount)}</span>
                </div>

                <div className="mb-3">
                  <div className="w-full h-2 rounded-full bg-accent overflow-hidden">
                    <div
                      className="h-full rounded-full transition-all duration-500"
                      style={{ width: `${Math.min(progress, 100)}%`, backgroundColor: goal.color }}
                    />
                  </div>
                  <div className="flex justify-between mt-1.5 text-xs text-muted-foreground">
                    <span>{Math.round(progress)}% complete</span>
                    <span>{formatCurrency(remaining)} to go</span>
                  </div>
                </div>

                {/* Quick add buttons */}
                <div className="flex gap-2 mt-3">
                  {[1000, 5000, 10000].map(amt => (
                    <button
                      key={amt}
                      onClick={() => addToGoalMutation.mutate({ id: goal.id, amount: amt })}
                      className="flex-1 py-1.5 rounded-md text-xs font-medium bg-accent hover:bg-primary/10 hover:text-primary transition-colors"
                      data-testid={`button-add-${amt}-${goal.id}`}
                    >
                      +₹{amt >= 1000 ? `${amt / 1000}k` : amt}
                    </button>
                  ))}
                </div>
              </Card>
            );
          })}
        </div>
      )}
    </div>
  );
}
