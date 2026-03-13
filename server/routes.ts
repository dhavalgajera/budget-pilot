import type { Express } from "express";
import { createServer, type Server } from "http";
import { storage } from "./storage";
import { insertAccountSchema, insertTransactionSchema, insertBudgetCategorySchema, insertDebtSchema, insertGoalSchema } from "@shared/schema";

export async function registerRoutes(
  httpServer: Server,
  app: Express
): Promise<Server> {

  // --- Accounts ---
  app.get("/api/accounts", async (_req, res) => {
    const accounts = await storage.getAccounts();
    res.json(accounts);
  });

  app.post("/api/accounts", async (req, res) => {
    const parsed = insertAccountSchema.safeParse(req.body);
    if (!parsed.success) return res.status(400).json({ error: parsed.error.message });
    const account = await storage.createAccount(parsed.data);
    res.status(201).json(account);
  });

  app.patch("/api/accounts/:id", async (req, res) => {
    const updated = await storage.updateAccount(req.params.id, req.body);
    if (!updated) return res.status(404).json({ error: "Account not found" });
    res.json(updated);
  });

  app.delete("/api/accounts/:id", async (req, res) => {
    const deleted = await storage.deleteAccount(req.params.id);
    if (!deleted) return res.status(404).json({ error: "Account not found" });
    res.json({ success: true });
  });

  // --- Transactions ---
  app.get("/api/transactions", async (_req, res) => {
    const transactions = await storage.getTransactions();
    res.json(transactions);
  });

  app.get("/api/transactions/account/:accountId", async (req, res) => {
    const transactions = await storage.getTransactionsByAccount(req.params.accountId);
    res.json(transactions);
  });

  app.post("/api/transactions", async (req, res) => {
    const parsed = insertTransactionSchema.safeParse(req.body);
    if (!parsed.success) return res.status(400).json({ error: parsed.error.message });
    const transaction = await storage.createTransaction(parsed.data);
    res.status(201).json(transaction);
  });

  app.patch("/api/transactions/:id", async (req, res) => {
    const updated = await storage.updateTransaction(req.params.id, req.body);
    if (!updated) return res.status(404).json({ error: "Transaction not found" });
    res.json(updated);
  });

  app.delete("/api/transactions/:id", async (req, res) => {
    const deleted = await storage.deleteTransaction(req.params.id);
    if (!deleted) return res.status(404).json({ error: "Transaction not found" });
    res.json({ success: true });
  });

  // --- Budget Categories ---
  app.get("/api/budget-categories", async (_req, res) => {
    const categories = await storage.getBudgetCategories();
    res.json(categories);
  });

  app.post("/api/budget-categories", async (req, res) => {
    const parsed = insertBudgetCategorySchema.safeParse(req.body);
    if (!parsed.success) return res.status(400).json({ error: parsed.error.message });
    const category = await storage.createBudgetCategory(parsed.data);
    res.status(201).json(category);
  });

  app.patch("/api/budget-categories/:id", async (req, res) => {
    const updated = await storage.updateBudgetCategory(req.params.id, req.body);
    if (!updated) return res.status(404).json({ error: "Category not found" });
    res.json(updated);
  });

  app.delete("/api/budget-categories/:id", async (req, res) => {
    const deleted = await storage.deleteBudgetCategory(req.params.id);
    if (!deleted) return res.status(404).json({ error: "Category not found" });
    res.json({ success: true });
  });

  // --- Debts ---
  app.get("/api/debts", async (_req, res) => {
    const debts = await storage.getDebts();
    res.json(debts);
  });

  app.post("/api/debts", async (req, res) => {
    const parsed = insertDebtSchema.safeParse(req.body);
    if (!parsed.success) return res.status(400).json({ error: parsed.error.message });
    const debt = await storage.createDebt(parsed.data);
    res.status(201).json(debt);
  });

  app.patch("/api/debts/:id", async (req, res) => {
    const updated = await storage.updateDebt(req.params.id, req.body);
    if (!updated) return res.status(404).json({ error: "Debt not found" });
    res.json(updated);
  });

  app.delete("/api/debts/:id", async (req, res) => {
    const deleted = await storage.deleteDebt(req.params.id);
    if (!deleted) return res.status(404).json({ error: "Debt not found" });
    res.json({ success: true });
  });

  // --- Goals ---
  app.get("/api/goals", async (_req, res) => {
    const goals = await storage.getGoals();
    res.json(goals);
  });

  app.post("/api/goals", async (req, res) => {
    const parsed = insertGoalSchema.safeParse(req.body);
    if (!parsed.success) return res.status(400).json({ error: parsed.error.message });
    const goal = await storage.createGoal(parsed.data);
    res.status(201).json(goal);
  });

  app.patch("/api/goals/:id", async (req, res) => {
    const updated = await storage.updateGoal(req.params.id, req.body);
    if (!updated) return res.status(404).json({ error: "Goal not found" });
    res.json(updated);
  });

  app.delete("/api/goals/:id", async (req, res) => {
    const deleted = await storage.deleteGoal(req.params.id);
    if (!deleted) return res.status(404).json({ error: "Goal not found" });
    res.json({ success: true });
  });

  // --- Dashboard Summary ---
  app.get("/api/dashboard", async (_req, res) => {
    const [accounts, transactions, debts, goals, categories] = await Promise.all([
      storage.getAccounts(),
      storage.getTransactions(),
      storage.getDebts(),
      storage.getGoals(),
      storage.getBudgetCategories(),
    ]);

    const totalBalance = accounts.reduce((sum, a) => sum + a.balance, 0);
    const totalDebt = debts.reduce((sum, d) => sum + d.remainingAmount, 0);
    const totalEmi = debts.reduce((sum, d) => sum + d.emiAmount, 0);
    const totalGoalTarget = goals.reduce((sum, g) => sum + g.targetAmount, 0);
    const totalGoalSaved = goals.reduce((sum, g) => sum + g.currentAmount, 0);

    // Current month transactions
    const now = new Date();
    const currentMonth = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`;
    const monthTxns = transactions.filter(t => t.date.startsWith(currentMonth));
    const monthIncome = monthTxns.filter(t => t.type === "income").reduce((s, t) => s + t.amount, 0);
    const monthExpense = monthTxns.filter(t => t.type === "expense").reduce((s, t) => s + t.amount, 0);

    // Spending by category for current month
    const expenseCategories: Record<string, number> = {};
    monthTxns.filter(t => t.type === "expense").forEach(t => {
      expenseCategories[t.category] = (expenseCategories[t.category] || 0) + t.amount;
    });

    // Monthly trend (last 6 months)
    const monthlyTrend: Array<{ month: string; income: number; expense: number }> = [];
    for (let i = 5; i >= 0; i--) {
      const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
      const monthKey = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
      const monthNames = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
      const label = `${monthNames[d.getMonth()]} ${d.getFullYear().toString().slice(-2)}`;
      const mTxns = transactions.filter(t => t.date.startsWith(monthKey));
      monthlyTrend.push({
        month: label,
        income: mTxns.filter(t => t.type === "income").reduce((s, t) => s + t.amount, 0),
        expense: mTxns.filter(t => t.type === "expense").reduce((s, t) => s + t.amount, 0),
      });
    }

    res.json({
      totalBalance,
      totalDebt,
      totalEmi,
      totalGoalTarget,
      totalGoalSaved,
      monthIncome,
      monthExpense,
      netWorth: totalBalance - totalDebt,
      expenseCategories,
      monthlyTrend,
      recentTransactions: transactions.slice(0, 10),
    });
  });

  return httpServer;
}
