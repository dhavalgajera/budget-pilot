import {
  type Account, type InsertAccount,
  type Transaction, type InsertTransaction,
  type BudgetCategory, type InsertBudgetCategory,
  type Debt, type InsertDebt,
  type Goal, type InsertGoal,
} from "@shared/schema";
import { randomUUID } from "crypto";

export interface IStorage {
  // Accounts
  getAccounts(): Promise<Account[]>;
  getAccount(id: string): Promise<Account | undefined>;
  createAccount(account: InsertAccount): Promise<Account>;
  updateAccount(id: string, account: Partial<InsertAccount>): Promise<Account | undefined>;
  deleteAccount(id: string): Promise<boolean>;

  // Transactions
  getTransactions(): Promise<Transaction[]>;
  getTransactionsByAccount(accountId: string): Promise<Transaction[]>;
  createTransaction(transaction: InsertTransaction): Promise<Transaction>;
  updateTransaction(id: string, transaction: Partial<InsertTransaction>): Promise<Transaction | undefined>;
  deleteTransaction(id: string): Promise<boolean>;

  // Budget Categories
  getBudgetCategories(): Promise<BudgetCategory[]>;
  createBudgetCategory(category: InsertBudgetCategory): Promise<BudgetCategory>;
  updateBudgetCategory(id: string, category: Partial<InsertBudgetCategory>): Promise<BudgetCategory | undefined>;
  deleteBudgetCategory(id: string): Promise<boolean>;

  // Debts
  getDebts(): Promise<Debt[]>;
  createDebt(debt: InsertDebt): Promise<Debt>;
  updateDebt(id: string, debt: Partial<InsertDebt>): Promise<Debt | undefined>;
  deleteDebt(id: string): Promise<boolean>;

  // Goals
  getGoals(): Promise<Goal[]>;
  createGoal(goal: InsertGoal): Promise<Goal>;
  updateGoal(id: string, goal: Partial<InsertGoal>): Promise<Goal | undefined>;
  deleteGoal(id: string): Promise<boolean>;
}

export class MemStorage implements IStorage {
  private accounts: Map<string, Account> = new Map();
  private transactions: Map<string, Transaction> = new Map();
  private budgetCategories: Map<string, BudgetCategory> = new Map();
  private debts: Map<string, Debt> = new Map();
  private goals: Map<string, Goal> = new Map();

  constructor() {
    this.seedData();
  }

  private seedData() {
    // Seed accounts
    const accounts: InsertAccount[] = [
      { name: "ICICI Savings", type: "bank", balance: 185000, currency: "INR", color: "#F97316", icon: "landmark" },
      { name: "HDFC Salary", type: "bank", balance: 92000, currency: "INR", color: "#3B82F6", icon: "landmark" },
      { name: "ICICI Credit Card", type: "credit_card", balance: -34500, currency: "INR", color: "#EF4444", icon: "credit-card" },
      { name: "Cash Wallet", type: "cash", balance: 5200, currency: "INR", color: "#10B981", icon: "banknote" },
    ];
    accounts.forEach(a => {
      const id = randomUUID();
      this.accounts.set(id, { ...a, id });
    });

    // Seed budget categories
    const categories: InsertBudgetCategory[] = [
      { name: "Housing", icon: "home", color: "#6366F1", budgetLimit: 25000, type: "expense" },
      { name: "Groceries", icon: "shopping-cart", color: "#10B981", budgetLimit: 12000, type: "expense" },
      { name: "Transport", icon: "car", color: "#F59E0B", budgetLimit: 8000, type: "expense" },
      { name: "Utilities", icon: "zap", color: "#8B5CF6", budgetLimit: 5000, type: "expense" },
      { name: "Entertainment", icon: "tv", color: "#EC4899", budgetLimit: 5000, type: "expense" },
      { name: "Dining Out", icon: "utensils", color: "#F97316", budgetLimit: 6000, type: "expense" },
      { name: "Shopping", icon: "shopping-bag", color: "#14B8A6", budgetLimit: 8000, type: "expense" },
      { name: "Health", icon: "heart-pulse", color: "#EF4444", budgetLimit: 4000, type: "expense" },
      { name: "Education", icon: "book-open", color: "#3B82F6", budgetLimit: 5000, type: "expense" },
      { name: "Salary", icon: "briefcase", color: "#22C55E", budgetLimit: 0, type: "income" },
      { name: "Business", icon: "building-2", color: "#0EA5E9", budgetLimit: 0, type: "income" },
    ];
    categories.forEach(c => {
      const id = randomUUID();
      this.budgetCategories.set(id, { ...c, id });
    });

    // Seed debts
    const debts: InsertDebt[] = [
      {
        name: "Home Loan",
        type: "home_loan",
        totalAmount: 4200000,
        remainingAmount: 3850000,
        interestRate: 8.5,
        emiAmount: 38500,
        dueDate: 5,
        startDate: "2023-06-01",
        endDate: "2043-06-01",
        lender: "SBI",
      },
      {
        name: "Vehicle Loan",
        type: "vehicle_loan",
        totalAmount: 450000,
        remainingAmount: 320000,
        interestRate: 9.2,
        emiAmount: 11200,
        dueDate: 10,
        startDate: "2024-01-15",
        endDate: "2028-01-15",
        lender: "HDFC",
      },
      {
        name: "Personal Loan",
        type: "personal_loan",
        totalAmount: 420000,
        remainingAmount: 280000,
        interestRate: 12.5,
        emiAmount: 14800,
        dueDate: 15,
        startDate: "2024-06-01",
        endDate: "2027-06-01",
        lender: "ICICI",
      },
    ];
    debts.forEach(d => {
      const id = randomUUID();
      this.debts.set(id, { ...d, id });
    });

    // Seed goals
    const goalsList: InsertGoal[] = [
      { name: "Emergency Fund", targetAmount: 500000, currentAmount: 185000, deadline: "2026-12-31", icon: "shield", color: "#EF4444", priority: "high" },
      { name: "New Laptop", targetAmount: 150000, currentAmount: 62000, deadline: "2026-06-30", icon: "laptop", color: "#3B82F6", priority: "medium" },
      { name: "Vacation Fund", targetAmount: 200000, currentAmount: 45000, deadline: "2026-10-15", icon: "plane", color: "#F59E0B", priority: "low" },
      { name: "Investment Portfolio", targetAmount: 1000000, currentAmount: 320000, deadline: "2027-12-31", icon: "trending-up", color: "#10B981", priority: "high" },
    ];
    goalsList.forEach(g => {
      const id = randomUUID();
      this.goals.set(id, { ...g, id });
    });

    // Seed transactions
    const accountIds = Array.from(this.accounts.keys());
    const catNames = categories.map(c => c.name);
    
    const txns: InsertTransaction[] = [
      { accountId: accountIds[1], type: "income", amount: 200000, category: "Salary", description: "March salary", date: "2026-03-01", isRecurring: true },
      { accountId: accountIds[0], type: "income", amount: 500000, category: "Business", description: "Business income", date: "2026-03-05", isRecurring: false },
      { accountId: accountIds[0], type: "expense", amount: 38500, category: "Housing", description: "Home Loan EMI", date: "2026-03-05", isRecurring: true },
      { accountId: accountIds[1], type: "expense", amount: 11200, category: "Transport", description: "Vehicle Loan EMI", date: "2026-03-10", isRecurring: true },
      { accountId: accountIds[1], type: "expense", amount: 14800, category: "Housing", description: "Personal Loan EMI", date: "2026-03-15", isRecurring: true },
      { accountId: accountIds[2], type: "expense", amount: 8500, category: "Groceries", description: "BigBasket + local market", date: "2026-03-08", isRecurring: false },
      { accountId: accountIds[2], type: "expense", amount: 3200, category: "Dining Out", description: "Restaurants & Zomato", date: "2026-03-07", isRecurring: false },
      { accountId: accountIds[2], type: "expense", amount: 2100, category: "Entertainment", description: "Netflix + Prime", date: "2026-03-01", isRecurring: true },
      { accountId: accountIds[0], type: "expense", amount: 4500, category: "Utilities", description: "Electricity + Gas + Internet", date: "2026-03-10", isRecurring: true },
      { accountId: accountIds[2], type: "expense", amount: 6800, category: "Shopping", description: "Amazon orders", date: "2026-03-12", isRecurring: false },
      { accountId: accountIds[3], type: "expense", amount: 1500, category: "Transport", description: "Auto + fuel", date: "2026-03-09", isRecurring: false },
      { accountId: accountIds[0], type: "expense", amount: 2500, category: "Health", description: "Gym membership", date: "2026-03-01", isRecurring: true },
      // February transactions
      { accountId: accountIds[1], type: "income", amount: 200000, category: "Salary", description: "February salary", date: "2026-02-01", isRecurring: true },
      { accountId: accountIds[0], type: "expense", amount: 38500, category: "Housing", description: "Home Loan EMI", date: "2026-02-05", isRecurring: true },
      { accountId: accountIds[2], type: "expense", amount: 7200, category: "Groceries", description: "Monthly groceries", date: "2026-02-10", isRecurring: false },
      { accountId: accountIds[2], type: "expense", amount: 4100, category: "Dining Out", description: "Eating out", date: "2026-02-14", isRecurring: false },
      { accountId: accountIds[0], type: "expense", amount: 15000, category: "Education", description: "Online courses", date: "2026-02-20", isRecurring: false },
      { accountId: accountIds[2], type: "expense", amount: 3500, category: "Entertainment", description: "Movies + subscriptions", date: "2026-02-15", isRecurring: false },
      // January transactions
      { accountId: accountIds[1], type: "income", amount: 200000, category: "Salary", description: "January salary", date: "2026-01-01", isRecurring: true },
      { accountId: accountIds[0], type: "income", amount: 450000, category: "Business", description: "Business income", date: "2026-01-10", isRecurring: false },
      { accountId: accountIds[0], type: "expense", amount: 38500, category: "Housing", description: "Home Loan EMI", date: "2026-01-05", isRecurring: true },
      { accountId: accountIds[2], type: "expense", amount: 9200, category: "Groceries", description: "Monthly groceries", date: "2026-01-08", isRecurring: false },
      { accountId: accountIds[2], type: "expense", amount: 12000, category: "Shopping", description: "New year shopping", date: "2026-01-03", isRecurring: false },
    ];
    txns.forEach(t => {
      const id = randomUUID();
      this.transactions.set(id, { ...t, id });
    });
  }

  // --- Accounts ---
  async getAccounts(): Promise<Account[]> {
    return Array.from(this.accounts.values());
  }
  async getAccount(id: string): Promise<Account | undefined> {
    return this.accounts.get(id);
  }
  async createAccount(account: InsertAccount): Promise<Account> {
    const id = randomUUID();
    const newAccount: Account = { ...account, id };
    this.accounts.set(id, newAccount);
    return newAccount;
  }
  async updateAccount(id: string, account: Partial<InsertAccount>): Promise<Account | undefined> {
    const existing = this.accounts.get(id);
    if (!existing) return undefined;
    const updated = { ...existing, ...account };
    this.accounts.set(id, updated);
    return updated;
  }
  async deleteAccount(id: string): Promise<boolean> {
    return this.accounts.delete(id);
  }

  // --- Transactions ---
  async getTransactions(): Promise<Transaction[]> {
    return Array.from(this.transactions.values()).sort((a, b) => b.date.localeCompare(a.date));
  }
  async getTransactionsByAccount(accountId: string): Promise<Transaction[]> {
    return Array.from(this.transactions.values())
      .filter(t => t.accountId === accountId)
      .sort((a, b) => b.date.localeCompare(a.date));
  }
  async createTransaction(transaction: InsertTransaction): Promise<Transaction> {
    const id = randomUUID();
    const newTxn: Transaction = { ...transaction, id };
    this.transactions.set(id, newTxn);
    // Update account balance
    const account = this.accounts.get(transaction.accountId);
    if (account) {
      if (transaction.type === "income") {
        account.balance += transaction.amount;
      } else {
        account.balance -= transaction.amount;
      }
      this.accounts.set(account.id, account);
    }
    return newTxn;
  }
  async updateTransaction(id: string, transaction: Partial<InsertTransaction>): Promise<Transaction | undefined> {
    const existing = this.transactions.get(id);
    if (!existing) return undefined;
    const updated = { ...existing, ...transaction };
    this.transactions.set(id, updated);
    return updated;
  }
  async deleteTransaction(id: string): Promise<boolean> {
    const txn = this.transactions.get(id);
    if (txn) {
      const account = this.accounts.get(txn.accountId);
      if (account) {
        if (txn.type === "income") {
          account.balance -= txn.amount;
        } else {
          account.balance += txn.amount;
        }
        this.accounts.set(account.id, account);
      }
    }
    return this.transactions.delete(id);
  }

  // --- Budget Categories ---
  async getBudgetCategories(): Promise<BudgetCategory[]> {
    return Array.from(this.budgetCategories.values());
  }
  async createBudgetCategory(category: InsertBudgetCategory): Promise<BudgetCategory> {
    const id = randomUUID();
    const newCat: BudgetCategory = { ...category, id };
    this.budgetCategories.set(id, newCat);
    return newCat;
  }
  async updateBudgetCategory(id: string, category: Partial<InsertBudgetCategory>): Promise<BudgetCategory | undefined> {
    const existing = this.budgetCategories.get(id);
    if (!existing) return undefined;
    const updated = { ...existing, ...category };
    this.budgetCategories.set(id, updated);
    return updated;
  }
  async deleteBudgetCategory(id: string): Promise<boolean> {
    return this.budgetCategories.delete(id);
  }

  // --- Debts ---
  async getDebts(): Promise<Debt[]> {
    return Array.from(this.debts.values());
  }
  async createDebt(debt: InsertDebt): Promise<Debt> {
    const id = randomUUID();
    const newDebt: Debt = { ...debt, id };
    this.debts.set(id, newDebt);
    return newDebt;
  }
  async updateDebt(id: string, debt: Partial<InsertDebt>): Promise<Debt | undefined> {
    const existing = this.debts.get(id);
    if (!existing) return undefined;
    const updated = { ...existing, ...debt };
    this.debts.set(id, updated);
    return updated;
  }
  async deleteDebt(id: string): Promise<boolean> {
    return this.debts.delete(id);
  }

  // --- Goals ---
  async getGoals(): Promise<Goal[]> {
    return Array.from(this.goals.values());
  }
  async createGoal(goal: InsertGoal): Promise<Goal> {
    const id = randomUUID();
    const newGoal: Goal = { ...goal, id };
    this.goals.set(id, newGoal);
    return newGoal;
  }
  async updateGoal(id: string, goal: Partial<InsertGoal>): Promise<Goal | undefined> {
    const existing = this.goals.get(id);
    if (!existing) return undefined;
    const updated = { ...existing, ...goal };
    this.goals.set(id, updated);
    return updated;
  }
  async deleteGoal(id: string): Promise<boolean> {
    return this.goals.delete(id);
  }
}

export const storage = new MemStorage();
