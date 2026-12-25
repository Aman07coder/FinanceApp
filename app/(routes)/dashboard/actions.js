'use server';

import { auth, currentUser } from '@clerk/nextjs/server';
import { and, desc, eq, getTableColumns, inArray, sql } from 'drizzle-orm';
import moment from 'moment';
import { getDb, ensureDatabaseSchema } from '@/utils/dbConfig';
import { Budgets, Expenses } from '@/utils/schema';

// Preserve existing email-based budget ownership, but derive the verified
// identity on the server; never accept a user identifier from the browser.
async function owner() {
    const { userId } = await auth();
    if (!userId) throw new Error('Sign in required.');
    const user = await currentUser();
    const email = user?.emailAddresses.find(
        (address) => address.id === user.primaryEmailAddressId
    );
    if (user?.id !== userId || email?.verification?.status !== 'verified') {
        throw new Error('A verified primary email is required.');
    }
    await ensureDatabaseSchema();
    return email.emailAddress;
}

function id(value) {
    const parsed = Number(value);
    if (!Number.isInteger(parsed) || parsed <= 0 || parsed > 2147483647) {
        throw new Error('Invalid ID.');
    }
    return parsed;
}

function name(value) {
    if (typeof value !== 'string' || !value.trim() || value.trim().length > 255) {
        throw new Error('Invalid name.');
    }
    return value.trim();
}

function amount(value) {
    const parsed = String(value).trim();
    if (!/^\d+(\.\d{1,2})?$/.test(parsed) || parsed.length > 20 ||
        !Number.isFinite(Number(parsed)) || Number(parsed) <= 0) {
        throw new Error('Enter a positive amount with up to two decimal places.');
    }
    return parsed;
}

function icon(value) {
    if (typeof value !== 'string' || value.length > 255) {
        throw new Error('Invalid icon.');
    }
    return value;
}

function budgetQuery(db, filter) {
    return db.select({
        ...getTableColumns(Budgets),
        totalSpend: sql`coalesce(sum(${Expenses.amount}), 0)`.mapWith(Number),
        totalItem: sql`count(${Expenses.id})`.mapWith(Number),
    }).from(Budgets)
        .leftJoin(Expenses, eq(Budgets.id, Expenses.budgetId))
        .where(filter)
        .groupBy(Budgets.id)
        .orderBy(desc(Budgets.id));
}

function ownedBudgetIds(db, email) {
    return db.select({ id: Budgets.id }).from(Budgets)
        .where(eq(Budgets.createdBy, email));
}

export async function listBudgets() {
    const email = await owner();
    return budgetQuery(getDb(), eq(Budgets.createdBy, email));
}

export async function listExpenses() {
    const email = await owner();
    return getDb().select({
        id: Expenses.id,
        name: Expenses.name,
        amount: Expenses.amount,
        createdAt: Expenses.createdAt,
    }).from(Expenses)
        .innerJoin(Budgets, eq(Expenses.budgetId, Budgets.id))
        .where(eq(Budgets.createdBy, email))
        .orderBy(desc(Expenses.id));
}

export async function getBudgetDetails(budgetId) {
    const email = await owner();
    const db = getDb();
    const budget = id(budgetId);
    const filter = and(eq(Budgets.id, budget), eq(Budgets.createdBy, email));
    const [info] = await budgetQuery(db, filter);
    if (!info) return null;

    const expenses = await db.select(getTableColumns(Expenses)).from(Expenses)
        .innerJoin(Budgets, eq(Expenses.budgetId, Budgets.id))
        .where(filter)
        .orderBy(desc(Expenses.id));
    return { budget: info, expenses };
}

export async function createBudget(values) {
    const email = await owner();
    const [result] = await getDb().insert(Budgets).values({
        name: name(values.name),
        amount: amount(values.amount),
        icon: icon(values.icon),
        createdBy: email,
    }).returning({ id: Budgets.id });
    return result;
}

export async function updateBudget(budgetId, values) {
    const email = await owner();
    const [result] = await getDb().update(Budgets).set({
        name: name(values.name),
        amount: amount(values.amount),
        icon: icon(values.icon),
    }).where(and(eq(Budgets.id, id(budgetId)), eq(Budgets.createdBy, email)))
        .returning({ id: Budgets.id });
    return result ?? null;
}

export async function createExpense(budgetId, values) {
    const email = await owner();
    const db = getDb();
    const budget = id(budgetId);
    const [owned] = await db.select({ id: Budgets.id }).from(Budgets)
        .where(and(eq(Budgets.id, budget), eq(Budgets.createdBy, email)));
    if (!owned) return null;
    const [result] = await db.insert(Expenses).values({
        name: name(values.name),
        amount: amount(values.amount),
        budgetId: budget,
        createdAt: moment().format('DD/MM/YYYY'),
    }).returning({ id: Expenses.id });
    return result;
}

export async function removeExpense(expenseId) {
    const email = await owner();
    const db = getDb();
    const [result] = await db.delete(Expenses).where(and(
        eq(Expenses.id, id(expenseId)),
        inArray(Expenses.budgetId, ownedBudgetIds(db, email)),
    )).returning({ id: Expenses.id });
    return result ?? null;
}

export async function removeBudget(budgetId) {
    const email = await owner();
    const db = getDb();
    const budget = id(budgetId);
    // Neon HTTP batch executes these statements in a single transaction.
    const [, deleted] = await db.batch([
        db.delete(Expenses).where(and(
            eq(Expenses.budgetId, budget),
            inArray(Expenses.budgetId, ownedBudgetIds(db, email)),
        )),
        db.delete(Budgets).where(and(
            eq(Budgets.id, budget),
            eq(Budgets.createdBy, email),
        )).returning({ id: Budgets.id }),
    ]);
    return deleted[0] ?? null;
}
