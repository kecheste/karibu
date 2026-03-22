import { getDb } from "../lib/db";

export interface Account {
  id: number;
  code: string;
  name: string;
  type: string;
}

export interface Journal {
  id: number;
  name: string;
  type: string;
}

export interface JournalItemInput {
  account_id: number;
  debit: number;
  credit: number;
}

export const getAccounts = async (): Promise<Account[]> => {
  const db = await getDb();
  return await db.select<Account[]>("SELECT * FROM accounts ORDER BY code");
};

export const getJournals = async (): Promise<Journal[]> => {
  const db = await getDb();
  return await db.select<Journal[]>("SELECT * FROM journals ORDER BY name");
};

export const createJournalEntry = async (
  journal_id: number,
  reference: string,
  description: string,
  lines: JournalItemInput[]
): Promise<number> => {
  const db = await getDb();

  // Strict double-entry validation
  let totalDebit = 0;
  let totalCredit = 0;
  
  for (const line of lines) {
    totalDebit += line.debit;
    totalCredit += line.credit;
  }
  
  // Floating point tolerance check (e.g. 0.001)
  if (Math.abs(totalDebit - totalCredit) > 0.001) {
    throw new Error(`Unbalanced journal entry! Debits: ${totalDebit.toFixed(2)}, Credits: ${totalCredit.toFixed(2)}`);
  }

  // Create native JS ISO date string for Gregorian
  const dateStr = new Date().toISOString().split('T')[0];

  try {
    // 1. Insert Entry header
    await db.execute(
      `INSERT INTO journal_entries (journal_id, date, reference, description) VALUES (?, ?, ?, ?)`,
      [journal_id, dateStr, reference, description]
    );

    const idRes = await db.select<{id: number}[]>("SELECT last_insert_rowid() AS id");
    const entryId = idRes[0].id;

    // 2. Insert Lines
    for (const line of lines) {
      await db.execute(
        `INSERT INTO journal_items (journal_entry_id, account_id, debit, credit) VALUES (?, ?, ?, ?)`,
        [entryId, line.account_id, line.debit, line.credit]
      );
    }

    return entryId;
  } catch (err) {
    throw err;
  }
};

export const getTrialBalance = async (): Promise<any[]> => {
  const db = await getDb();
  // Aggregate sum of debits and credits per account
  const query = `
    SELECT 
      a.code, 
      a.name, 
      a.type,
      SUM(ji.debit) as total_debit, 
      SUM(ji.credit) as total_credit
    FROM accounts a
    LEFT JOIN journal_items ji ON a.id = ji.account_id
    GROUP BY a.id, a.code, a.name, a.type
    HAVING SUM(ji.debit) > 0 OR SUM(ji.credit) > 0
    ORDER BY a.code
  `;
  return await db.select<any[]>(query);
};

export const getProfitAndLoss = async (): Promise<{ income: number, expense: number, profit: number }> => {
  const db = await getDb();
  const query = `
    SELECT 
      a.type,
      SUM(ji.credit - ji.debit) as balance
    FROM accounts a
    JOIN journal_items ji ON a.id = ji.account_id
    WHERE a.type IN ('INCOME', 'EXPENSE')
    GROUP BY a.type
  `;
  const res = await db.select<any[]>(query);
  let income = 0;
  let expense = 0;
  
  res.forEach(row => {
    if (row.type === 'INCOME') income = row.balance;
    if (row.type === 'EXPENSE') expense = -row.balance; // Expenses are natural debits
  });
  
  return { income, expense, profit: income - expense };
};
