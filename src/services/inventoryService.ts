import { getDb } from "../lib/db";

export interface Supplier {
  id: number;
  name: string;
  contact?: string;
  tin?: string;
}

export interface Store {
  id: number;
  name: string;
  type: string;
}

export interface InventoryItem {
  id: number;
  item_name: string;
  category: string;
  quantity_on_hand: number;
  reorder_level: number;
}

export interface StockBalance {
  id: number;
  item_id: number;
  store_id: number;
  quantity: number;
  item_name?: string;
  store_name?: string;
}

export interface StockTransaction {
  id: number;
  item_id: number;
  store_id: number;
  type: "IN" | "OUT" | "TRANSFER" | "ADJUSTMENT";
  quantity: number;
  reference: string;
  date_time: string;
  remarks?: string;
  item_name?: string;
  store_name?: string;
}

export interface GoodsReceipt {
  id: number;
  grn_number: string;
  supplier_id: number;
  date_received: string;
  total_value: number;
  status: string;
}

// 1. Master Data Operations

export const getSuppliers = async (): Promise<Supplier[]> => {
  const db = await getDb();
  return await db.select<Supplier[]>("SELECT * FROM suppliers ORDER BY name");
};

export const addSupplier = async (name: string, contact: string, tin: string): Promise<void> => {
  const db = await getDb();
  await db.execute("INSERT INTO suppliers (name, contact, tin) VALUES (?, ?, ?)", [name, contact, tin]);
};

export const getStores = async (): Promise<Store[]> => {
  const db = await getDb();
  return await db.select<Store[]>("SELECT * FROM stores ORDER BY name");
};

export const addStore = async (name: string, type: string = "Main"): Promise<void> => {
  const db = await getDb();
  await db.execute("INSERT INTO stores (name, type) VALUES (?, ?)", [name, type]);
};

export const deleteStore = async (id: number): Promise<void> => {
  const db = await getDb();
  const balances = await db.select<any[]>("SELECT id FROM stock_balances WHERE store_id = ? AND quantity > 0", [id]);
  if (balances.length > 0) {
    throw new Error("Cannot delete store: It still contains stock balances > 0.");
  }
  await db.execute("DELETE FROM stores WHERE id = ?", [id]);
  await db.execute("DELETE FROM stock_balances WHERE store_id = ?", [id]);
};

export const getInventoryItems = async (): Promise<InventoryItem[]> => {
  const db = await getDb();
  return await db.select<InventoryItem[]>("SELECT * FROM inventory ORDER BY item_name");
};

export const addInventoryItem = async (itemName: string, category: string, reorderLevel: number): Promise<void> => {
  const db = await getDb();
  // Safe DB addition, balance remains 0 until GRN or IN transaction
  await db.execute(
    "INSERT INTO inventory (item_name, category, reorder_level, quantity_on_hand) VALUES (?, ?, ?, 0)",
    [itemName, category, reorderLevel]
  );
};

// 2. Ledger Transaction Helpers (Private)

const logTransaction = async (
  itemId: number,
  storeId: number,
  type: "IN" | "OUT" | "TRANSFER" | "ADJUSTMENT",
  quantity: number,
  reference: string,
  remarks: string = ""
) => {
  const db = await getDb();
  await db.execute(
    `INSERT INTO stock_transactions (item_id, store_id, type, quantity, reference, remarks) 
     VALUES (?, ?, ?, ?, ?, ?)`,
    [itemId, storeId, type, quantity, reference, remarks]
  );
};

// 3. Stock Operations (Ledger Mutators)

export const receiveStock = async (
  supplierId: number,
  grnNumber: string,
  totalValue: number,
  items: { itemId: number; storeId: number; quantity: number; price: number }[]
): Promise<void> => {
  const db = await getDb();
  // We can't do true SQL block transactions across multiple execute calls in tauri SQL plugin plugin easily
  // without raw SQL scripting, but we can execute them sequentially.
  
  // 1. Create GRN
  await db.execute(
    "INSERT INTO goods_receipts (grn_number, supplier_id, total_value) VALUES (?, ?, ?)",
    [grnNumber, supplierId, totalValue]
  );

  // 2. Add ledger entries for each item
  for (const item of items) {
    if (item.quantity <= 0) continue;
    await logTransaction(item.itemId, item.storeId, "IN", item.quantity, grnNumber, `Received via GRN @ \${item.price} ETB/unit`);
  }
};

export const issueStock = async (
  itemId: number,
  storeId: number,
  quantity: number,
  reference: string,
  remarks: string
): Promise<void> => {
  if (quantity <= 0) return;
  // Issuing is an OUT transaction, so quantity must be negative
  await logTransaction(itemId, storeId, "OUT", -quantity, reference, remarks);
};

export const transferStock = async (
  itemId: number,
  fromStoreId: number,
  toStoreId: number,
  quantity: number,
  reference: string,
  remarks: string
): Promise<void> => {
  if (quantity <= 0) return;
  // Transfer involves an OUT from source and IN to destination
  await logTransaction(itemId, fromStoreId, "TRANSFER", -quantity, reference, `Transfer OUT to Store #\${toStoreId} - \${remarks}`);
  await logTransaction(itemId, toStoreId, "TRANSFER", quantity, reference, `Transfer IN from Store #\${fromStoreId} - \${remarks}`);
};

export const adjustStock = async (
  itemId: number,
  storeId: number,
  difference: number, // + or - adjustment
  reference: string,
  remarks: string
): Promise<void> => {
  if (difference === 0) return;
  await logTransaction(itemId, storeId, "ADJUSTMENT", difference, reference, remarks);
};

// 4. Ledger and Balance Readers

export const getStockBalances = async (): Promise<StockBalance[]> => {
  const db = await getDb();
  return await db.select<StockBalance[]>(`
    SELECT sb.*, i.item_name, s.name as store_name 
    FROM stock_balances sb 
    JOIN inventory i ON sb.item_id = i.id 
    JOIN stores s ON sb.store_id = s.id 
    ORDER BY s.name, i.item_name
  `);
};

export const getStockLedger = async (itemId?: number, limit: number = 100): Promise<StockTransaction[]> => {
  const db = await getDb();
  let query = `
    SELECT st.*, i.item_name, s.name as store_name 
    FROM stock_transactions st 
    JOIN inventory i ON st.item_id = i.id 
    JOIN stores s ON st.store_id = s.id 
  `;
  const params: any[] = [];
  
  if (itemId) {
    query += ` WHERE st.item_id = ? `;
    params.push(itemId);
  }
  
  query += ` ORDER BY st.date_time DESC LIMIT ?`;
  params.push(limit);

  return await db.select<StockTransaction[]>(query, params);
};
