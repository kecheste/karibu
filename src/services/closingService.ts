import { getDb } from "../lib/db";

export interface DailyClosing {
  id: number;
  date: string;
  opening_balance: number;
  total_sales: number;
  expected_cash: number;
  actual_cash: number;
  difference: number;
  status: string;
}

export const getDailyStatus = async (date: string): Promise<DailyClosing | null> => {
  const db = await getDb();
  const res = await db.select<DailyClosing[]>("SELECT * FROM daily_closings WHERE date = ?", [date]);
  return res.length > 0 ? res[0] : null;
};

export const getExpectedCashForToday = async (date: string): Promise<{total_sales: number, expected_cash: number}> => {
  const db = await getDb();
  // We sum Cash sales for the day. (Payment method = 'Cash')
  const res = await db.select<{total: number}[]>(
    "SELECT SUM(total_amount) as total FROM sales WHERE payment_method = 'Cash' AND DATE(created_at) = ?",
    [date]
  );
  
  const total_sales = res[0]?.total || 0;
  // Compute opening balance from yesterday's actual cash (if any)
  const yestRes = await db.select<{actual_cash: number}[]>(
    "SELECT actual_cash FROM daily_closings WHERE date < ? ORDER BY date DESC LIMIT 1",
    [date]
  );
  
  const opening_balance = yestRes[0]?.actual_cash || 0;
  const expected_cash = opening_balance + total_sales;
  
  return { total_sales, expected_cash };
};

export const submitDailyClosing = async (date: string, actualCash: number): Promise<void> => {
  const db = await getDb();
  
  // Verify it isn't already closed
  const existing = await getDailyStatus(date);
  if (existing && existing.status === 'CLOSED') {
    throw new Error("Day is already closed!");
  }

  const { total_sales, expected_cash } = await getExpectedCashForToday(date);
  const difference = actualCash - expected_cash;
  
  // Yesterdays actual cash is today's opening balance
  const yestRes = await db.select<{actual_cash: number}[]>(
    "SELECT actual_cash FROM daily_closings WHERE date < ? ORDER BY date DESC LIMIT 1",
    [date]
  );
  const opening_balance = yestRes[0]?.actual_cash || 0;

  if (existing) {
    // Update
    await db.execute(
      "UPDATE daily_closings SET actual_cash = ?, difference = ?, status = 'CLOSED', expected_cash = ?, total_sales = ?, opening_balance = ? WHERE date = ?",
      [actualCash, difference, expected_cash, total_sales, opening_balance, date]
    );
  } else {
    // Insert
    await db.execute(
      "INSERT INTO daily_closings (date, opening_balance, total_sales, expected_cash, actual_cash, difference, status) VALUES (?, ?, ?, ?, ?, ?, 'CLOSED')",
      [date, opening_balance, total_sales, expected_cash, actualCash, difference]
    );
  }
};
