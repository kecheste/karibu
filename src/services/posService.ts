import { getDb } from "../lib/db";
import { createJournalEntry, getAccounts, getJournals } from "./accountingService";

export interface PosProduct {
  pos_menu_id: number;
  inventory_item_id: number;
  name: string;
  price: number;
  quantity_on_hand: number;
  category: string;
  tax_inclusive: boolean;
  stock_account_id: number;
  revenue_account_id: number;
  VAT_percent: number;
}

export interface CartItem extends PosProduct {
  quantity: number;
}

export interface Sale {
  id: number;
  invoice_number: string;
  total_amount: number;
  tax_amount: number;
  discount_amount: number;
  payment_method: string;
  status: string;
  created_at: string;
  items?: any[];
}

export const getProductsForPos = async (): Promise<PosProduct[]> => {
  const db = await getDb();
  const query = `
    SELECT 
      p.id AS pos_menu_id, 
      p.inventory_item_id, 
      p.name, 
      p.price, 
      p.category,
      p.tax_inclusive,
      p.stock_account_id,
      p.revenue_account_id,
      p.VAT_percent,
      i.quantity_on_hand 
    FROM pos_menu p
    JOIN inventory i ON p.inventory_item_id = i.id
    WHERE p.active = 1
  `;
  return await db.select<PosProduct[]>(query);
};

export const createSale = async (cartItems: CartItem[], paymentMethod: string): Promise<string> => {
  const db = await getDb();

  // Calculate totals per item
  let totalSaleAmount = 0;
  let totalSaleTax = 0;
  
  const processedItems = cartItems.map(item => {
    const subtotal = item.price * item.quantity;
    let lineTax = 0;
    let lineNet = 0;

    if (item.tax_inclusive) {
      // price includes tax: Net = Total / (1 + Rate)
      lineTax = subtotal - (subtotal / (1 + (item.VAT_percent / 100)));
      lineNet = subtotal - lineTax;
    } else {
      // price is net: Tax = Net * Rate
      lineNet = subtotal;
      lineTax = subtotal * (item.VAT_percent / 100);
    }

    return {
      ...item,
      lineNet,
      lineTax,
      lineTotal: lineNet + lineTax
    };
  });

  totalSaleAmount = processedItems.reduce((sum, item) => sum + item.lineTotal, 0);
  totalSaleTax = processedItems.reduce((sum, item) => sum + item.lineTax, 0);

  // Create an explicit sequential invoice number
  const maxSaleRes = await db.select<{id: number}[]>("SELECT MAX(id) as id FROM sales");
  const nextId = (maxSaleRes[0]?.id || 0) + 1;
  const invoiceNumber = `INV-${String(nextId).padStart(6, '0')}`;

  const storeRes = await db.select<{id: number}[]>("SELECT id FROM stores WHERE type = 'Bar' LIMIT 1");
  let storeId = storeRes[0]?.id;
  if (!storeId) {
    const backupRes = await db.select<{id: number}[]>("SELECT id FROM stores LIMIT 1");
    storeId = backupRes[0]?.id;
    if (!storeId) throw new Error("No physical Store found! Create a Store in Inventory first.");
  }

  // Stock check
  const physicalItems = await getProductsForPos();
  for (const requested of cartItems) {
    const physical = physicalItems.find(p => p.pos_menu_id === requested.pos_menu_id);
    if (!physical || physical.quantity_on_hand < requested.quantity) {
      throw new Error(`Insufficient stock for ${requested.name}. Available: ${physical?.quantity_on_hand || 0}`);
    }
  }

  // Accounting Setup
  const accounts = await getAccounts();
  const journals = await getJournals();
  const cashAcc = accounts.find(a => a.code === '1001')?.id;
  const bankAcc = accounts.find(a => a.code === '1002')?.id;
  const vatAcc = accounts.find(a => a.code === '2100')?.id;
  const salesJournal = journals.find(j => j.type === 'Sales')?.id;

  const debitAcc = paymentMethod === 'Cash' ? cashAcc : bankAcc;

  if (!debitAcc || !vatAcc || !salesJournal) {
    throw new Error("Critical Accounting Setup Missing (Cash/Bank/VAT/Sales Journal)!");
  }

  await db.execute("BEGIN TRANSACTION");
  try {
    // 1. Create Sale
    await db.execute(
      `INSERT INTO sales (invoice_number, total_amount, tax_amount, discount_amount, payment_method, status) 
       VALUES (?, ?, ?, 0, ?, 'COMPLETED')`,
      [invoiceNumber, totalSaleAmount, totalSaleTax, paymentMethod]
    );
    
    const saleIdRes = await db.select<{id: number}[]>("SELECT last_insert_rowid() AS id");
    const saleId = saleIdRes[0].id;

    // 2. Process Items
    const journalLines: { account_id: number; debit: number; credit: number }[] = [
      { account_id: debitAcc, debit: totalSaleAmount, credit: 0 }
    ];

    // VAT Line (consolidated for performance, or can be per item if multiple VAT accounts)
    journalLines.push({ account_id: vatAcc, debit: 0, credit: totalSaleTax });

    for (const item of processedItems) {
      // Record SaleItem
      await db.execute(
        `INSERT INTO sale_items (sale_id, pos_menu_id, inventory_item_id, quantity, unit_price, total_price, tax_amount) 
         VALUES (?, ?, ?, ?, ?, ?, ?)`,
        [saleId, item.pos_menu_id, item.inventory_item_id, item.quantity, item.price, item.lineTotal, item.lineTax]
      );

      // Stock OUT
      await db.execute(
        `INSERT INTO stock_transactions (item_id, store_id, type, quantity, reference, remarks) 
         VALUES (?, ?, 'OUT', ?, ?, ?)`,
        [item.inventory_item_id, storeId, -item.quantity, invoiceNumber, `POS Sale - ${item.name}`]
      );

      // Revenue Line for this item
      journalLines.push({ account_id: item.revenue_account_id, debit: 0, credit: item.lineNet });
    }

    // 3. Automated Journal Entry
    await createJournalEntry(
      salesJournal,
      invoiceNumber,
      `POS Sale ${invoiceNumber}`,
      journalLines
    );

    await db.execute("COMMIT");
    return invoiceNumber;
  } catch (err) {
    await db.execute("ROLLBACK");
    throw err;
  }
};

export const getSaleByInvoice = async (invoiceNumber: string): Promise<Sale | null> => {
    const db = await getDb();
    const sales = await db.select<Sale[]>("SELECT * FROM sales WHERE invoice_number = ?", [invoiceNumber]);
    if (sales.length === 0) return null;
    const sale = sales[0];
    sale.items = await db.select<any[]>(
        `SELECT si.*, p.name 
         FROM sale_items si 
         JOIN pos_menu p ON si.pos_menu_id = p.id 
         WHERE si.sale_id = ?`, 
        [sale.id]
    );
    return sale;
};

export const addPosProduct = async (product: Partial<PosProduct>): Promise<void> => {
  const db = await getDb();
  await db.execute(
    `INSERT INTO pos_menu (name, price, inventory_item_id, category, tax_inclusive, stock_account_id, revenue_account_id, VAT_percent) 
     VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
    [
      product.name, 
      product.price, 
      product.inventory_item_id, 
      product.category, 
      product.tax_inclusive ? 1 : 0, 
      product.stock_account_id, 
      product.revenue_account_id, 
      product.VAT_percent || 15
    ]
  );
};

export const updatePosProduct = async (id: number, product: Partial<PosProduct>): Promise<void> => {
  const db = await getDb();
  await db.execute(
    `UPDATE pos_menu SET 
      name = ?, 
      price = ?, 
      inventory_item_id = ?, 
      category = ?, 
      tax_inclusive = ?, 
      stock_account_id = ?, 
      revenue_account_id = ?, 
      VAT_percent = ?,
      active = ?
     WHERE id = ?`,
    [
      product.name, 
      product.price, 
      product.inventory_item_id, 
      product.category, 
      product.tax_inclusive ? 1 : 0, 
      product.stock_account_id, 
      product.revenue_account_id, 
      product.VAT_percent,
      1, // active
      id
    ]
  );
};

export const deletePosProduct = async (id: number): Promise<void> => {
  const db = await getDb();
  await db.execute("UPDATE pos_menu SET active = 0 WHERE id = ?", [id]);
};


