import { db } from "@/lib/db";
import { getActiveUser } from "@/lib/session";
import StudentDashboard from "@/components/student-dashboard";
import ParentDashboard from "@/components/parent-dashboard";
import ProfileSwitcher from "@/components/profile-switcher";

export const dynamic = "force-dynamic";

export default async function Home() {
  let activeUser = await getActiveUser();

  // If no users exist in the SQLite database, auto-seed with default profiles
  const userCount = await db.user.count().catch(() => 0);
  
  if (userCount === 0) {
    try {
      // Create a family container
      const family = await db.family.create({
        data: { name: "Perera Family" },
      });

      // Create student user (Rashmi)
      const student = await db.user.create({
        data: {
          name: "Rashmi Perera",
          email: "rashmi@example.com",
          role: "STUDENT",
          dailyLimit: 500.0,
          familyId: family.id,
        },
      });

      // Create parent user (Mr. Perera)
      await db.user.create({
        data: {
          name: "Mr. Perera",
          email: "perera@example.com",
          role: "PARENT",
          familyId: family.id,
        },
      });

      // Create default budgets for student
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

      // Create default expense records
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

      // Re-fetch active user (student is fallback default active)
      activeUser = await db.user.findUnique({
        where: { id: student.id },
        include: {
          family: {
            include: {
              users: true,
            },
          },
        },
      });
    } catch (e) {
      console.error("Auto-seeding database failed:", e);
    }
  }

  // Fallback: If we still don't have an active user but the database is seeded, fetch the student user
  if (!activeUser && userCount > 0) {
    try {
      activeUser = await db.user.findFirst({
        where: { role: "STUDENT" },
        include: {
          family: {
            include: {
              users: true,
            },
          },
        },
      });
    } catch (e) {
      console.error("Failed to query fallback active user:", e);
    }
  }

  if (!activeUser) {
    return (
      <div className="flex h-screen items-center justify-center bg-zinc-50 font-sans text-zinc-600">
        <div className="text-center p-6 bg-white border border-zinc-200 shadow-xl rounded-2xl">
          <h2 className="text-xl font-bold text-zinc-950">Database Connection Pending</h2>
          <p className="text-sm mt-1">Please ensure you run database migrations first.</p>
        </div>
      </div>
    );
  }

  const familyUsers = activeUser.family?.users || [];
  
  // Find linked student and fetch their data
  let studentUser = null;
  let expenses: any[] = [];
  let budgets: any[] = [];

  if (activeUser.role === "STUDENT") {
    studentUser = activeUser;
    expenses = await db.expense.findMany({
      where: { userId: activeUser.id },
      orderBy: { date: "desc" },
    });
    budgets = await db.budget.findMany({
      where: { userId: activeUser.id },
    });
  } else {
    // Current is PARENT. Find their child student user
    studentUser = familyUsers.find((u) => u.role === "STUDENT") || null;
    if (studentUser) {
      expenses = await db.expense.findMany({
        where: { userId: studentUser.id },
        orderBy: { date: "desc" },
      });
      budgets = await db.budget.findMany({
        where: { userId: studentUser.id },
      });
    }
  }

  return (
    <div className="min-h-screen bg-zinc-50 font-sans text-zinc-700 antialiased selection:bg-indigo-500 selection:text-white">
      {/* Premium Top Navigation header */}
      <header className="sticky top-0 z-40 bg-white/80 backdrop-blur-md border-b border-zinc-200/80 shadow-sm">
        <div className="max-w-6xl mx-auto px-4 h-16 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-2xl bg-indigo-600 flex items-center justify-center text-white font-extrabold text-lg shadow-md shadow-indigo-600/20">
              🪙
            </div>
            <div>
              <h1 className="font-extrabold text-sm text-zinc-900 tracking-tight leading-none">FinTrack</h1>
              <span className="text-[10px] text-zinc-400 font-bold uppercase tracking-wider">Family Finance Platform</span>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <span className="text-xs text-zinc-500 font-medium">Family:</span>
            <span className="text-xs font-bold text-zinc-800 bg-zinc-100 px-2.5 py-1 rounded-full">
              {activeUser.family?.name || "Shared"}
            </span>
          </div>
        </div>
      </header>

      {/* Main Container */}
      <main className="max-w-6xl mx-auto px-4 py-8 pb-32">
        {activeUser.role === "STUDENT" ? (
          <StudentDashboard user={activeUser} expenses={expenses} budgets={budgets} />
        ) : (
          <ParentDashboard 
            parentUser={activeUser} 
            childUser={studentUser} 
            childExpenses={expenses} 
            childBudgets={budgets} 
          />
        )}
      </main>

      {/* Developer floating switcher console */}
      <ProfileSwitcher users={familyUsers} activeUserId={activeUser.id} />
    </div>
  );
}
