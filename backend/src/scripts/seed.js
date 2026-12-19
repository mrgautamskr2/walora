/**
 * Seeds a demo account with ~3 months of realistic expenses so the dashboard,
 * charts and reports have something to show right away.
 *
 * Usage: npm run seed   (from the backend folder)
 * Login: demo@walora.app / Demo@1234
 */
const path = require('path');
require('dotenv').config({ path: path.join(__dirname, '../../.env') });

const bcrypt = require('bcryptjs');
const { initDatabase, closeDatabase, run } = require('../config/database');
const User = require('../models/User');
const Category = require('../models/Category');
const Expense = require('../models/Expense');
const { DEFAULT_CATEGORIES } = require('../utils/defaultCategories');
const { toISODate, addDays, getMonthBounds, shiftMonth, getMonthValue } = require('../utils/dateHelpers');

const DEMO = { name: 'Demo User', email: 'demo@walora.app', password: 'Demo@1234', monthlyBudget: 25000 };

/** Deterministic PRNG so repeated seeds produce the same dataset. */
function mulberry32(seed) {
  let a = seed;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const TEMPLATES = {
  'Food & Dining': [
    ['Breakfast at canteen', 60, 130],
    ['Lunch with colleagues', 180, 380],
    ['Dinner with friends', 450, 900],
    ['Evening snacks', 40, 90],
    ['Tea and coffee', 30, 80],
    ['Swiggy order', 220, 420],
  ],
  Groceries: [
    ['Weekly vegetables', 180, 340],
    ['Milk, eggs & bread', 120, 220],
    ['Supermarket run', 450, 950],
    ['Fresh fruits', 140, 280],
  ],
  Travel: [
    ['Metro card recharge', 100, 250],
    ['Auto to station', 60, 110],
    ['Cab ride', 180, 360],
    ['Petrol top-up', 400, 700],
    ['Bus ticket', 40, 90],
  ],
  Education: [
    ['Online course fee', 150, 900],
    ['Notebooks & stationery', 120, 320],
    ['Exam form fee', 400, 800],
    ['Kindle book', 180, 450],
  ],
  Shopping: [
    ['T-shirt', 450, 900],
    ['Shoes', 1100, 2200],
    ['Phone accessories', 250, 700],
    ['Gift for a friend', 300, 700],
  ],
  'Bills & Utilities': [
    ['Mobile recharge', 199, 399],
    ['Electricity bill', 700, 1100],
    ['Broadband bill', 699, 699],
    ['Water bill', 150, 250],
    ['DTH recharge', 299, 399],
  ],
  Health: [
    ['Pharmacy', 150, 450],
    ['Doctor consultation', 400, 700],
    ['Gym membership', 800, 800],
    ['Vitamins & supplements', 250, 500],
  ],
  Entertainment: [
    ['Movie ticket', 180, 380],
    ['Spotify subscription', 119, 119],
    ['Weekend outing', 500, 900],
    ['Arcade games', 200, 400],
  ],
};

const RANDOM_CATEGORY_WEIGHTS = [
  ['Food & Dining', 26],
  ['Groceries', 16],
  ['Travel', 15],
  ['Education', 6],
  ['Shopping', 8],
  ['Bills & Utilities', 8],
  ['Health', 5],
  ['Entertainment', 8],
];

const PAYMENT_WEIGHTS = [
  ['UPI', 42],
  ['Cash', 20],
  ['Credit Card', 16],
  ['Debit Card', 10],
  ['Wallet', 7],
  ['Net Banking', 5],
];

async function seed() {
  await initDatabase();

  const existing = await User.findByEmail(DEMO.email);
  if (existing) {
    await run('DELETE FROM users WHERE id = ?', [existing.id]);
  }

  const passwordHash = await bcrypt.hash(DEMO.password, 10);
  const user = await User.create({ name: DEMO.name, email: DEMO.email, passwordHash });
  await run('UPDATE users SET monthly_budget = ?, currency = ? WHERE id = ?', [DEMO.monthlyBudget, 'INR', user.id]);
  await Category.insertDefaults(user.id, DEFAULT_CATEGORIES);

  const categories = await Category.listForUser(user.id);
  const categoryIdByName = new Map(categories.map((category) => [category.name, category.id]));

  const rand = mulberry32(20261219);
  const pickTemplate = (categoryName) => {
    const list = TEMPLATES[categoryName];
    return list[Math.floor(rand() * list.length)];
  };
  const pickWeighted = (pairs) => {
    const total = pairs.reduce((acc, [, weight]) => acc + weight, 0);
    let roll = rand() * total;
    for (const [value, weight] of pairs) {
      roll -= weight;
      if (roll <= 0) return value;
    }
    return pairs[pairs.length - 1][0];
  };
  const randomAmount = (min, max) => Math.round(min + rand() * (max - min));

  const entries = [];
  const pushExpense = (categoryName, description, amount, date, paymentMethod) => {
    const categoryId = categoryIdByName.get(categoryName);
    if (!categoryId) return;
    entries.push({ categoryId, description, amount, date, paymentMethod });
  };

  const now = new Date();
  const today = toISODate(now);
  const currentMonth = getMonthValue(today);

  // Today's expenses (same examples as in the project brief: 100 + 120 + 150)
  pushExpense('Groceries', 'Groceries', 100, today, 'UPI');
  pushExpense('Travel', 'Metro recharge', 120, today, 'UPI');
  pushExpense('Education', 'Course notes', 150, today, 'Cash');

  // Rent on the 3rd of each of the last 4 months (when that date has passed)
  for (let offset = 0; offset < 4; offset += 1) {
    const monthKey = shiftMonth(currentMonth, -offset);
    const rentDate = `${monthKey}-03`;
    if (rentDate <= today) pushExpense('Rent & Housing', 'Monthly rent', 6500, rentDate, 'Net Banking');
  }

  // Day-to-day expenses across the previous 84 days
  for (let dayOffset = 1; dayOffset <= 84; dayOffset += 1) {
    const date = addDays(today, -dayOffset);
    const count = pickWeighted([
      [0, 16],
      [1, 52],
      [2, 32],
    ]);

    for (let i = 0; i < count; i += 1) {
      const categoryName = pickWeighted(RANDOM_CATEGORY_WEIGHTS);
      const [description, min, max] = pickTemplate(categoryName);
      const amount = randomAmount(min, max);
      const paymentMethod =
        categoryName === 'Bills & Utilities' || categoryName === 'Health'
          ? pickWeighted([
              ['UPI', 45],
              ['Debit Card', 25],
              ['Credit Card', 20],
              ['Net Banking', 10],
            ])
          : pickWeighted(PAYMENT_WEIGHTS);
      pushExpense(categoryName, description, amount, date, paymentMethod);
    }
  }

  // Insert oldest first
  entries.sort((a, b) => (a.date < b.date ? -1 : a.date > b.date ? 1 : 0));
  for (const entry of entries) {
    await Expense.create(user.id, entry);
  }

  const months = new Set(entries.map((entry) => entry.date.slice(0, 7)));
  console.log(`Seeded demo account: ${DEMO.email} / ${DEMO.password}`);
  console.log(`  Expenses: ${entries.length} across ${months.size} months (${[...months].sort().join(', ')})`);
  if (entries.length) {
    const bounds = getMonthBounds(currentMonth);
    console.log(`  Current month window: ${bounds.start} to ${bounds.end}`);
  }
}

seed()
  .catch((err) => {
    console.error('Seeding failed:', err);
    process.exitCode = 1;
  })
  .finally(async () => {
    await closeDatabase();
  });
