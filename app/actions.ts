"use server";

import { revalidatePath } from "next/cache";
import { db } from "@/lib/db";
import { getActiveUserId, setActiveUserId } from "@/lib/session";

// Server Action to switch active user role
export async function switchUserAction(userId: string) {
  if (!userId) return { success: false, error: "User ID is required" };
  await setActiveUserId(userId);
  revalidatePath("/");
  return { success: true };
}

// Server Action to add a daily expense
export async function addExpenseAction(formData: {
  amount: number;
  category: string;
  description: string;
}) {
  const userId = await getActiveUserId();
  if (!userId) return { success: false, error: "No active user session" };

  const user = await db.user.findUnique({ where: { id: userId } });
  if (!user || user.role !== "STUDENT") {
    return { success: false, error: "Only students can log expenses" };
  }

  if (formData.amount <= 0) {
    return { success: false, error: "Amount must be greater than 0" };
  }

  if (!formData.category.trim()) {
    return { success: false, error: "Category is required" };
  }

  try {
    await db.expense.create({
      data: {
        amount: formData.amount,
        category: formData.category,
        description: formData.description.trim() || `Spent on ${formData.category}`,
        userId: userId,
      },
    });

    revalidatePath("/");
    return { success: true };
  } catch (error) {
    console.error("Failed to add expense:", error);
    return { success: false, error: "Database transaction failed" };
  }
}

// Server Action to update or insert a monthly category budget
export async function updateBudgetLimitAction(category: string, limitAmount: number) {
  const userId = await getActiveUserId();
  if (!userId) return { success: false, error: "No active user session" };

  const user = await db.user.findUnique({ where: { id: userId } });
  if (!user || user.role !== "STUDENT") {
    return { success: false, error: "Only students can configure budgets" };
  }

  if (limitAmount < 0) {
    return { success: false, error: "Limit cannot be negative" };
  }

  try {
    await db.budget.upsert({
      where: {
        userId_category: {
          userId,
          category,
        },
      },
      update: {
        limitAmount,
      },
      create: {
        userId,
        category,
        limitAmount,
      },
    });

    revalidatePath("/");
    return { success: true };
  } catch (error) {
    console.error("Failed to update budget limit:", error);
    return { success: false, error: "Database transaction failed" };
  }
}

// Server Action to re-seed the database dynamically
export async function seedDatabaseAction() {
  try {
    // We can run the main seed logic here
    await db.expense.deleteMany();
    await db.budget.deleteMany();
    await db.user.deleteMany();
    await db.family.deleteMany();

    const family = await db.family.create({
      data: { name: "Perera Family" },
    });

    const student = await db.user.create({
      data: {
        name: "Rashmi Perera",
        email: "rashmi@example.com",
        role: "STUDENT",
        dailyLimit: 500.0,
        familyId: family.id,
      },
    });

    const parent = await db.user.create({
      data: {
        name: "Mr. Perera",
        email: "perera@example.com",
        role: "PARENT",
        familyId: family.id,
      },
    });

    const defaultBudgets = [
      { category: "Food", limitAmount: 8000.0 },
      { category: "Transport", limitAmount: 2000.0 },
      { category: "Entertainment", limitAmount: 3000.0 },
      { category: "Books", limitAmount: 2000.0 },
    ];

    for (const b of defaultBudgets) {
      await db.budget.create({
        data: {
          category: b.category,
          limitAmount: b.limitAmount,
          userId: student.id,
        },
      });
    }

    const now = new Date();
    const yesterday = new Date();
    yesterday.setDate(now.getDate() - 1);

    const defaultExpenses = [
      { amount: 250.0, category: "Food", description: "Lunch at university canteen", date: now, userId: student.id },
      { amount: 60.0, category: "Transport", description: "Bus fare to campus", date: now, userId: student.id },
      { amount: 150.0, category: "Entertainment", description: "Evening coffee", date: now, userId: student.id },
      { amount: 1200.0, category: "Books", description: "Calculus Textbook", date: yesterday, userId: student.id },
      { amount: 400.0, category: "Food", description: "Dinner with roommates", date: yesterday, userId: student.id },
    ];

    for (const exp of defaultExpenses) {
      await db.expense.create({ data: exp });
    }

    revalidatePath("/");
    return { success: true };
  } catch (error) {
    console.error("Failed to seed database:", error);
    return { success: false, error: "Seeding transaction failed" };
  }
}
