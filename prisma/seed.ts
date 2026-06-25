import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();

async function main() {
  // Clean database
  await prisma.expense.deleteMany();
  await prisma.budget.deleteMany();
  await prisma.user.deleteMany();
  await prisma.family.deleteMany();

  console.log("Seeding database...");

  // 1. Create a family
  const family = await prisma.family.create({
    data: {
      name: "Perera Family",
    },
  });

  // 2. Create Student (Rashmi)
  const student = await prisma.user.create({
    data: {
      name: "Rashmi Perera",
      email: "rashmi@example.com",
      role: "STUDENT",
      dailyLimit: 500.0,
      familyId: family.id,
    },
  });

  // 3. Create Parent (Mr. Perera)
  const parent = await prisma.user.create({
    data: {
      name: "Mr. Perera",
      email: "perera@example.com",
      role: "PARENT",
      familyId: family.id,
    },
  });

  // 4. Create default budgets for Rashmi
  const budgets = [
    { category: "Food", limitAmount: 8000.0 },
    { category: "Transport", limitAmount: 2000.0 },
    { category: "Entertainment", limitAmount: 3000.0 },
    { category: "Books", limitAmount: 2000.0 },
  ];

  for (const b of budgets) {
    await prisma.budget.create({
      data: {
        category: b.category,
        limitAmount: b.limitAmount,
        userId: student.id,
      },
    });
  }

  // 5. Create some initial expenses for Rashmi (simulating past couple days)
  const now = new Date();
  const yesterday = new Date(now);
  yesterday.setDate(now.getDate() - 1);

  const initialExpenses = [
    {
      amount: 250.0,
      category: "Food",
      description: "Lunch at university canteen",
      date: now,
      userId: student.id,
    },
    {
      amount: 60.0,
      category: "Transport",
      description: "Bus fare to campus",
      date: now,
      userId: student.id,
    },
    {
      amount: 150.0,
      category: "Entertainment",
      description: "Evening coffee",
      date: now,
      userId: student.id,
    },
    {
      amount: 1200.0,
      category: "Books",
      description: "Calculus Textbook",
      date: yesterday,
      userId: student.id,
    },
    {
      amount: 400.0,
      category: "Food",
      description: "Dinner with roommates",
      date: yesterday,
      userId: student.id,
    },
  ];

  for (const exp of initialExpenses) {
    await prisma.expense.create({
      data: exp,
    });
  }

  console.log("Database seeded successfully!");
  console.log(`Student ID (Rashmi): ${student.id}`);
  console.log(`Parent ID (Mr. Perera): ${parent.id}`);
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
