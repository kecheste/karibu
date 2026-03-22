import React, { useState, useEffect } from "react";
import { 
  Box, AlertTriangle, RefreshCw, FileText, ArrowRightLeft, 
  History, Plus, Save, Trash2, Store as StoreIcon
} from "lucide-react";
import * as InvService from "../services/inventoryService";
import PrintingService from "../utils/printingService";

type Tab = "dashboard" | "grn" | "issue" | "ledger" | "stores";

interface TabBtnProps {
  active: boolean;
  onClick: () => void;
  icon: React.ElementType;
  label: string;
}

const TabButton: React.FC<TabBtnProps> = ({ active, onClick, icon: Icon, label }) => (
  <button 
    onClick={onClick}
    className={`flex items-center gap-2 px-6 py-3 font-bold text-sm transition-all border-b-2 rounded-none ${
      active ? "border-green-600 text-green-700 bg-white" : "border-transparent text-slate-500 hover:bg-slate-100 hover:text-slate-800"
    }`}
  >
    <Icon size={18} /> {label}
  </button>
);

export const InventoryModule: React.FC = () => {
  const [activeTab, setActiveTab] = useState<Tab>("dashboard");
  const [items, setItems] = useState<InvService.InventoryItem[]>([]);
  const [stores, setStores] = useState<InvService.Store[]>([]);
  const [suppliers, setSuppliers] = useState<InvService.Supplier[]>([]);
  const [ledger, setLedger] = useState<InvService.StockTransaction[]>([]);
  const [balances, setBalances] = useState<InvService.StockBalance[]>([]);

  useEffect(() => {
    fetchData();
  }, [activeTab]);

  const fetchData = async () => {
    try {
      if (activeTab === "dashboard") {
        setItems(await InvService.getInventoryItems());
        setBalances(await InvService.getStockBalances());
      } else if (activeTab === "grn") {
        setItems(await InvService.getInventoryItems());
        setStores(await InvService.getStores());
        setSuppliers(await InvService.getSuppliers());
      } else if (activeTab === "issue") {
        setItems(await InvService.getInventoryItems());
        setStores(await InvService.getStores());
      } else if (activeTab === "ledger") {
        setLedger(await InvService.getStockLedger());
      }
    } catch (e) {
      console.error(e);
    }
  };

  return (
    <div className="p-8 bg-slate-50 min-h-screen pb-20">
       <header className="mb-8 flex justify-between items-center">
         <div>
           <h1 className="text-3xl font-bold text-slate-900 flex items-center gap-3">
             <img src="/logo.png" alt="Logo" className="w-8 h-8 object-contain" />
             Stock Control
           </h1>
           <p className="text-slate-500">Advanced Inventory & Ledger Management</p>
         </div>
         <button onClick={fetchData} className="p-2 bg-white shadow-sm border border-slate-200 rounded-none hover:bg-slate-50 transition-all">
           <RefreshCw size={20} className="text-green-600" />
         </button>
       </header>

       <div className="flex gap-2 mb-8 border-b border-slate-200">
         <TabButton active={activeTab === "dashboard"} onClick={() => setActiveTab("dashboard")} icon={Box} label="Dashboard" />
         <TabButton active={activeTab === "stores"} onClick={() => setActiveTab("stores")} icon={StoreIcon} label="Stores & Items" />
         <TabButton active={activeTab === "grn"} onClick={() => setActiveTab("grn")} icon={FileText} label="Receive (GRN)" />
         <TabButton active={activeTab === "issue"} onClick={() => setActiveTab("issue")} icon={ArrowRightLeft} label="Issue/Transfer" />
         <TabButton active={activeTab === "ledger"} onClick={() => setActiveTab("ledger")} icon={History} label="Stock Ledger" />
       </div>

       <div className="bg-white shadow-sm border border-slate-200 p-6 rounded-none">
         {activeTab === "dashboard" && <DashboardTab items={items} balances={balances} />}
         {activeTab === "stores" && <StoresTab stores={stores} balances={balances} onComplete={() => {setActiveTab("stores"); fetchData();}} />}
         {activeTab === "grn" && <GRNTab items={items} stores={stores} suppliers={suppliers} onComplete={() => {setActiveTab("dashboard"); fetchData();}} />}
         {activeTab === "issue" && <IssueTab items={items} stores={stores} onComplete={() => {setActiveTab("dashboard"); fetchData();}} />}
         {activeTab === "ledger" && <LedgerTab ledger={ledger} />}
       </div>
    </div>
  );
};

// --- Sub Tabs ---

const DashboardTab: React.FC<{ items: InvService.InventoryItem[], balances: InvService.StockBalance[] }> = ({ items, balances }) => {
  const lowStockCount = items.filter(i => i.quantity_on_hand <= i.reorder_level).length;

  return (
    <div>
      <div className="grid grid-cols-1 md:grid-cols-4 gap-6 mb-8">
        <div className="bg-slate-50 p-6 shadow-none border border-red-200 rounded-none border-l-4 border-l-red-500">
          <div className="text-slate-500 text-[10px] font-black uppercase tracking-widest">Low Stock Items</div>
          <div className="text-3xl font-black text-red-600">{lowStockCount}</div>
        </div>
        <div className="bg-slate-50 p-6 shadow-none border border-slate-200 rounded-none">
          <div className="text-slate-500 text-[10px] font-black uppercase tracking-widest">Total Monitored Items</div>
          <div className="text-3xl font-black text-slate-800">{items.length}</div>
        </div>
      </div>

      <h3 className="text-lg font-bold text-slate-800 mb-4">Global Inventory Overview</h3>
      <div className="overflow-x-auto border border-slate-200 mb-8 rounded-none">
        <table className="w-full text-left">
          <thead className="bg-slate-100 border-b border-slate-200">
            <tr>
              <th className="px-4 py-3 text-[10px] font-black uppercase text-slate-500 tracking-widest">Item Name</th>
              <th className="px-4 py-3 text-[10px] font-black uppercase text-slate-500 tracking-widest">Category</th>
              <th className="px-4 py-3 text-[10px] font-black uppercase text-slate-500 tracking-widest text-right">Global Stock</th>
              <th className="px-4 py-3 text-[10px] font-black uppercase text-slate-500 tracking-widest text-center">Status</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {items.map(item => (
              <tr key={item.id} className="hover:bg-slate-50 transition-colors">
                <td className="px-4 py-3 font-bold text-slate-800">{item.item_name}</td>
                <td className="px-4 py-3 text-xs text-slate-500">{item.category}</td>
                <td className="px-4 py-3 text-right font-mono font-bold text-slate-700">{item.quantity_on_hand}</td>
                <td className="px-4 py-3 text-center">
                  {item.quantity_on_hand <= item.reorder_level ? 
                    <span className="px-2 py-1 bg-red-100 text-red-700 text-[10px] font-black uppercase tracking-wider rounded-none flex items-center justify-center gap-1 w-fit mx-auto"><AlertTriangle size={12}/> Reorder</span> :
                    <span className="px-2 py-1 bg-green-100 text-green-700 text-[10px] font-black uppercase tracking-wider rounded-none">Ok</span>
                  }
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <h3 className="text-lg font-bold text-slate-800 mb-4">Store-Specific Balances</h3>
      <div className="overflow-x-auto border border-slate-200 rounded-none">
        <table className="w-full text-left">
          <thead className="bg-slate-100 border-b border-slate-200">
            <tr>
              <th className="px-4 py-3 text-[10px] font-black uppercase text-slate-500 tracking-widest">Store</th>
              <th className="px-4 py-3 text-[10px] font-black uppercase text-slate-500 tracking-widest">Item</th>
              <th className="px-4 py-3 text-[10px] font-black uppercase text-slate-500 tracking-widest text-right">Qty</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {balances.map(b => (
              <tr key={b.id} className="hover:bg-slate-50 transition-colors">
                <td className="px-4 py-3 text-sm font-bold text-slate-700">{b.store_name}</td>
                <td className="px-4 py-3 text-sm text-slate-600">{b.item_name}</td>
                <td className="px-4 py-3 text-right font-mono font-bold">{b.quantity}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
};

const StoresTab: React.FC<{ stores: InvService.Store[], balances: InvService.StockBalance[], onComplete: () => void }> = ({ stores, balances, onComplete }) => {
  const [newStoreName, setNewStoreName] = useState("");
  const [selectedStoreId, setSelectedStoreId] = useState<number | null>(null);

  const handleAddStore = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newStoreName) return;
    try {
      await InvService.addStore(newStoreName);
      setNewStoreName("");
      onComplete();
    } catch (err: any) {
      alert("Error adding store: " + err.message);
    }
  };

  const handleDeleteStore = async (id: number) => {
    if (!confirm("Are you sure you want to delete this store?")) return;
    try {
      await InvService.deleteStore(id);
      setSelectedStoreId(null);
      onComplete();
    } catch (err: any) {
      alert(err.message);
    }
  };

  const selectedStore = stores.find(s => s.id === selectedStoreId);
  const storeBalances = balances.filter(b => b.store_id === selectedStoreId);

  return (
    <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
      {/* Store List */}
      <div className="border border-slate-200 rounded-none bg-slate-50 relative h-[600px] flex flex-col">
        <div className="p-4 border-b border-slate-200 bg-white">
          <h3 className="font-bold text-slate-800 flex items-center gap-2"><StoreIcon size={18} /> All Stores</h3>
        </div>
        <div className="flex-1 overflow-y-auto p-4 space-y-2">
          {stores.map(store => (
            <button 
              key={store.id} 
              onClick={() => setSelectedStoreId(store.id)}
              className={`w-full text-left p-4 border rounded-none transition-colors ${selectedStoreId === store.id ? 'bg-green-50 border-green-200 text-green-800' : 'bg-white border-slate-200 hover:border-slate-300 text-slate-700'}`}
            >
              <div className="font-bold">{store.name}</div>
              <div className="text-xs opacity-70 mt-1 uppercase tracking-widest">{store.type} Store</div>
            </button>
          ))}
        </div>
        <form onSubmit={handleAddStore} className="p-4 bg-white border-t border-slate-200 space-y-3">
          <h4 className="text-xs font-black uppercase text-slate-400 tracking-widest">Add New Store</h4>
          <input type="text" value={newStoreName} onChange={e => setNewStoreName(e.target.value)} placeholder="Store Name" className="w-full p-2 border border-slate-300 text-sm" required />
          <button type="submit" className="w-full py-2 bg-slate-800 hover:bg-slate-900 text-white font-bold text-xs uppercase tracking-widest transition-colors flex justify-center items-center gap-2">
            <Plus size={14}/> Create
          </button>
        </form>
      </div>

      {/* Store Details wrapper */}
      <div className="md:col-span-2 border border-slate-200 bg-white h-[600px] flex flex-col">
        {selectedStore ? (
          <>
            <div className="p-6 border-b border-slate-200 flex justify-between items-center bg-slate-50">
              <div>
                <h2 className="text-2xl font-black text-slate-800">{selectedStore.name}</h2>
                <p className="text-sm text-slate-500 font-bold uppercase tracking-widest mt-1">ID: {selectedStore.id}</p>
              </div>
              <button 
                onClick={() => handleDeleteStore(selectedStore.id)}
                className="p-2 text-red-500 hover:bg-red-50 border border-transparent hover:border-red-200 rounded transition"
                title="Delete Store"
              >
                <Trash2 size={18} />
              </button>
            </div>
            <div className="flex-1 overflow-y-auto p-0">
              <table className="w-full text-left">
                <thead className="bg-white border-b sticky top-0">
                  <tr>
                    <th className="px-6 py-4 text-[10px] font-black uppercase text-slate-400 tracking-widest">Item Name</th>
                    <th className="px-6 py-4 text-[10px] font-black uppercase text-slate-400 tracking-widest text-right">Current Stock</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {storeBalances.length > 0 ? storeBalances.map(b => (
                    <tr key={b.id} className="hover:bg-slate-50">
                      <td className="px-6 py-4 font-bold text-slate-700">{b.item_name}</td>
                      <td className={`px-6 py-4 text-right font-mono font-black text-lg ${b.quantity > 0 ? 'text-slate-800' : 'text-red-500'}`}>{b.quantity}</td>
                    </tr>
                  )) : (
                    <tr><td colSpan={2} className="px-6 py-12 text-center text-slate-400 font-bold uppercase tracking-widest text-sm">No items currently in this store.</td></tr>
                  )}
                </tbody>
              </table>
            </div>
          </>
        ) : (
          <div className="flex-1 flex flex-col items-center justify-center text-slate-400">
            <StoreIcon size={48} className="mb-4 opacity-20" />
            <p className="font-bold uppercase tracking-widest text-sm">Select a store to view items</p>
          </div>
        )}
      </div>
    </div>
  );
};

const GRNTab: React.FC<{ items: InvService.InventoryItem[], stores: InvService.Store[], suppliers: InvService.Supplier[], onComplete: () => void }> = ({ items, stores, suppliers, onComplete }) => {
  const [supplierId, setSupplierId] = useState("");
  const [grnNumber, setGrnNumber] = useState(`GRN-${Date.now().toString().slice(-6)}`);
  const [lines, setLines] = useState([{ itemId: "", storeId: "", quantity: 1, price: 0 }]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!supplierId || lines.some(l => !l.itemId || !l.storeId || l.quantity <= 0)) {
      alert("Please fill all required fields correctly.");
      return;
    }
    const totalValue = lines.reduce((acc, l) => acc + (l.quantity * l.price), 0);
    const formattedLines = lines.map(l => ({
      itemId: parseInt(l.itemId),
      storeId: parseInt(l.storeId),
      quantity: l.quantity,
      price: l.price
    }));

    try {
      await InvService.receiveStock(parseInt(supplierId), grnNumber, totalValue, formattedLines);
      
      if (confirm("GRN Saved! View / Print Receipt?")) {
        const grnData = {
          title: 'Goods Receipt Note (GRN)',
          reference: grnNumber,
          voucher_type: 'Inbound / Supplier Receipt',
          details: `Supplier: ${selectedSupplierName}`,
          items: lines.map(l => ({
            name: items.find(item => item.id === parseInt(l.itemId))?.item_name || '',
            quantity: l.quantity,
            price: l.price
          })),
          show_price: true,
          total_value: totalValue
        };
        PrintingService.print('inventory_voucher', grnData);
      }
      onComplete();
    } catch (err: any) {
      alert("Error saving GRN: " + err.message);
    }
  };

  const selectedSupplierName = suppliers.find(s => s.id === parseInt(supplierId))?.name || "";

  return (
    <div className="relative">
      <form onSubmit={handleSubmit} className="space-y-6">
      <div className="grid grid-cols-2 gap-6">
        <div>
          <label className="block text-xs font-bold text-slate-500 uppercase tracking-wider mb-2">Supplier</label>
          <select value={supplierId} onChange={e => setSupplierId(e.target.value)} className="w-full p-3 border border-slate-300 rounded-none bg-slate-50" required>
            <option value="">Select a supplier...</option>
            {suppliers.map(s => <option key={s.id} value={s.id}>{s.name}</option>)}
          </select>
        </div>
        <div>
          <label className="block text-xs font-bold text-slate-500 uppercase tracking-wider mb-2">GRN Number</label>
          <input type="text" value={grnNumber} onChange={e => setGrnNumber(e.target.value)} className="w-full p-3 border border-slate-300 rounded-none bg-slate-50" required />
        </div>
      </div>

      <div className="border border-slate-200">
        <div className="bg-slate-100 p-3 border-b flex justify-between items-center">
          <h3 className="font-bold text-sm uppercase tracking-widest text-slate-600">Receiving Items</h3>
          <button type="button" onClick={() => setLines([...lines, { itemId: "", storeId: "", quantity: 1, price: 0 }])} className="text-green-600 hover:text-green-800 flex items-center gap-1 text-sm font-bold"><Plus size={16}/> Add Line</button>
        </div>
        <div className="p-4 space-y-4">
          {lines.map((line, idx) => (
            <div key={idx} className="flex gap-4 items-end">
              <div className="flex-1">
                <label className="block text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-1">Item</label>
                <select value={line.itemId} onChange={e => {const n = [...lines]; n[idx].itemId = e.target.value; setLines(n);}} className="w-full p-2 border border-slate-300 rounded-none text-sm" required>
                  <option value="">Select...</option>
                  {items.map(i => <option key={i.id} value={i.id}>{i.item_name}</option>)}
                </select>
              </div>
              <div className="w-48">
                <label className="block text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-1">Receive to Store</label>
                <select value={line.storeId} onChange={e => {const n = [...lines]; n[idx].storeId = e.target.value; setLines(n);}} className="w-full p-2 border border-slate-300 rounded-none text-sm" required>
                  <option value="">Select...</option>
                  {stores.map(s => <option key={s.id} value={s.id}>{s.name}</option>)}
                </select>
              </div>
              <div className="w-24">
                <label className="block text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-1">Qty</label>
                <input type="number" min="1" value={line.quantity} onChange={e => {const n = [...lines]; n[idx].quantity = parseInt(e.target.value); setLines(n);}} className="w-full p-2 border border-slate-300 rounded-none text-sm" required />
              </div>
              <div className="w-32">
                <label className="block text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-1">Unit Price (ETB)</label>
                <input type="number" min="0" step="0.01" value={line.price} onChange={e => {const n = [...lines]; n[idx].price = parseFloat(e.target.value); setLines(n);}} className="w-full p-2 border border-slate-300 rounded-none text-sm" required />
              </div>
              <button type="button" onClick={() => setLines(lines.filter((_, i) => i !== idx))} className="p-2 text-red-400 hover:text-red-600 mb-1 border border-transparent hover:border-red-200 bg-slate-50"><Trash2 size={18}/></button>
            </div>
          ))}
        </div>
      </div>
      
      <div className="flex justify-end gap-4 mt-8">
        <button type="submit" className="flex items-center gap-2 bg-green-600 hover:bg-green-700 text-white px-6 py-3 font-bold rounded-none uppercase tracking-widest text-sm transition-colors">
          <Save size={18} /> Process GRN
        </button>
      </div>
    </form>
    </div>
  );
};

const IssueTab: React.FC<{ items: InvService.InventoryItem[], stores: InvService.Store[], onComplete: () => void }> = ({ items, stores, onComplete }) => {
  const [type, setType] = useState<"issue" | "transfer">("issue");
  const [itemId, setItemId] = useState("");
  const [fromStoreId, setFromStoreId] = useState("");
  const [toStoreId, setToStoreId] = useState("");
  const [quantity, setQuantity] = useState(1);
  const [remarks, setRemarks] = useState("");

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!itemId || !fromStoreId || quantity <= 0) return alert("Invalid entry.");
    try {
      if (type === "issue") {
        await InvService.issueStock(parseInt(itemId), parseInt(fromStoreId), quantity, `ISSUE-${Date.now()}`, remarks);
        if (confirm("Stock Issued! View / Print Voucher?")) {
           const issueData = {
             title: 'Stock Issue Voucher',
             reference: `ISSUE-${Date.now()}`,
             voucher_type: 'Internal Consumption / Issue',
             details: `From Store: ${sourceStoreName}\nRemarks: ${remarks}`,
             items: [{
               name: selectedItemName,
               quantity: quantity
             }],
             show_price: false
           };
           PrintingService.print('inventory_voucher', issueData);
        }
      } else {
        if (!toStoreId || fromStoreId === toStoreId) return alert("Invalid destination store.");
        await InvService.transferStock(parseInt(itemId), parseInt(fromStoreId), parseInt(toStoreId), quantity, `TRANS-${Date.now()}`, remarks);
        if (confirm("Stock Transferred Successfully. View / Print Voucher?")) {
          const transferData = {
            title: 'Stock Transfer Voucher',
            reference: `TRANS-${Date.now()}`,
            voucher_type: 'Internal Warehouse Transfer',
            details: `From: ${sourceStoreName} To: ${targetStoreName}\nRemarks: ${remarks}`,
            items: [{
              name: selectedItemName,
              quantity: quantity
            }],
            show_price: false
          };
          PrintingService.print('inventory_voucher', transferData);
        }
      }
      onComplete();
    } catch (err: any) {
      alert("Error processing movement: " + err.message);
    }
  };

  const selectedItemName = items.find(i => i.id === parseInt(itemId))?.item_name || "";
  const sourceStoreName = stores.find(s => s.id === parseInt(fromStoreId))?.name || "";
  const targetStoreName = stores.find(s => s.id === parseInt(toStoreId))?.name || "";

  return (
    <div className="relative">
      <form onSubmit={handleSubmit} className="max-w-2xl space-y-6">
      <div className="flex gap-4">
        <label className="flex items-center gap-2 font-bold text-sm cursor-pointer p-3 border hover:bg-slate-50 w-full rounded-none">
          <input type="radio" checked={type === "issue"} onChange={() => setType("issue")} className="accent-green-600" /> Standard Issue (Consume)
        </label>
        <label className="flex items-center gap-2 font-bold text-sm cursor-pointer p-3 border hover:bg-slate-50 w-full rounded-none">
          <input type="radio" checked={type === "transfer"} onChange={() => setType("transfer")} className="accent-blue-600" /> Internal Transfer
        </label>
      </div>

      <div className="grid grid-cols-2 gap-6">
        <div>
          <label className="block text-xs font-bold text-slate-500 uppercase tracking-wider mb-2">Item</label>
          <select value={itemId} onChange={e => setItemId(e.target.value)} className="w-full p-3 border border-slate-300 rounded-none bg-slate-50" required>
            <option value="">Select item...</option>
            {items.map(i => <option key={i.id} value={i.id}>{i.item_name} (Global Qty: {i.quantity_on_hand})</option>)}
          </select>
        </div>
        <div>
          <label className="block text-xs font-bold text-slate-500 uppercase tracking-wider mb-2">Quantity</label>
          <input type="number" min="1" value={quantity} onChange={e => setQuantity(parseInt(e.target.value))} className="w-full p-3 border border-slate-300 rounded-none bg-slate-50" required />
        </div>
        <div>
          <label className="block text-xs font-bold text-slate-500 uppercase tracking-wider mb-2">Source Store</label>
          <select value={fromStoreId} onChange={e => setFromStoreId(e.target.value)} className="w-full p-3 border border-slate-300 rounded-none bg-slate-50" required>
            <option value="">Select Source Store...</option>
            {stores.map(s => <option key={s.id} value={s.id}>{s.name}</option>)}
          </select>
        </div>
        {type === "transfer" && (
          <div>
            <label className="block text-xs font-bold text-slate-500 uppercase tracking-wider mb-2">Destination Store</label>
            <select value={toStoreId} onChange={e => setToStoreId(e.target.value)} className="w-full p-3 border border-slate-300 rounded-none bg-slate-50" required>
              <option value="">Select Destination Store...</option>
              {stores.map(s => <option key={s.id} value={s.id}>{s.name}</option>)}
            </select>
          </div>
        )}
      </div>
      <div>
        <label className="block text-xs font-bold text-slate-500 uppercase tracking-wider mb-2">Reason / Remarks</label>
        <input type="text" value={remarks} onChange={e => setRemarks(e.target.value)} className="w-full p-3 border border-slate-300 rounded-none bg-slate-50" required placeholder="e.g. Issued to housekeeping floor 3" />
      </div>

      <button type="submit" className="w-full flex items-center justify-center gap-2 bg-slate-900 hover:bg-black text-white px-6 py-4 font-bold rounded-none uppercase tracking-widest text-sm transition-colors">
        <ArrowRightLeft size={18} /> {type === "issue" ? "Process Issue" : "Process Transfer"}
      </button>
      </form>
    </div>
  );
};

const LedgerTab: React.FC<{ ledger: InvService.StockTransaction[] }> = ({ ledger }) => {
  return (
    <div className="overflow-x-auto border border-slate-200 rounded-none">
      <table className="w-full text-left">
        <thead className="bg-slate-100 border-b border-slate-200">
          <tr>
            <th className="px-4 py-3 text-[10px] font-black uppercase text-slate-500 tracking-widest">Date / Time</th>
            <th className="px-4 py-3 text-[10px] font-black uppercase text-slate-500 tracking-widest">Type</th>
            <th className="px-4 py-3 text-[10px] font-black uppercase text-slate-500 tracking-widest">Item</th>
            <th className="px-4 py-3 text-[10px] font-black uppercase text-slate-500 tracking-widest">Store</th>
            <th className="px-4 py-3 text-[10px] font-black uppercase text-slate-500 tracking-widest text-right">Qty Change</th>
            <th className="px-4 py-3 text-[10px] font-black uppercase text-slate-500 tracking-widest">Reference & Remarks</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-slate-100">
          {ledger.map(tx => (
            <tr key={tx.id} className="hover:bg-slate-50 transition-colors text-sm">
              <td className="px-4 py-3 text-slate-500 font-mono text-xs">{new Date(tx.date_time).toLocaleString()}</td>
              <td className="px-4 py-3">
                <span className={`px-2 py-1 text-[10px] font-black uppercase tracking-wider rounded-none ${
                  tx.type === 'IN' ? 'bg-green-100 text-green-700' :
                  tx.type === 'OUT' ? 'bg-red-100 text-red-700' :
                  'bg-blue-100 text-blue-700'
                }`}>
                  {tx.type}
                </span>
              </td>
              <td className="px-4 py-3 font-bold text-slate-700">{tx.item_name}</td>
              <td className="px-4 py-3 text-slate-600">{tx.store_name}</td>
              <td className={`px-4 py-3 text-right font-mono font-black ${tx.quantity > 0 ? 'text-green-600' : 'text-red-600'}`}>
                {tx.quantity > 0 ? '+' : ''}{tx.quantity}
              </td>
              <td className="px-4 py-3 text-xs text-slate-500">
                <strong>{tx.reference}</strong>
                {tx.remarks && <span className="block italic">{tx.remarks}</span>}
              </td>
            </tr>
          ))}
          {ledger.length === 0 && (
            <tr><td colSpan={6} className="p-8 text-center text-slate-400 font-bold uppercase tracking-widest text-xs">No records found.</td></tr>
          )}
        </tbody>
      </table>
    </div>
  );
};
