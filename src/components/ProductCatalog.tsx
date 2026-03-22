import React, { useState, useEffect } from "react";
import { getInventoryItems, InventoryItem } from "../services/inventoryService";
import { getAccounts, Account } from "../services/accountingService";
import { getProductsForPos, addPosProduct, updatePosProduct, deletePosProduct, PosProduct } from "../services/posService";
import { Plus, Edit2, Trash2, Save, X, Package, BarChart3, Receipt } from "lucide-react";

export const ProductCatalog: React.FC = () => {
  const [products, setProducts] = useState<PosProduct[]>([]);
  const [inventoryItems, setInventoryItems] = useState<InventoryItem[]>([]);
  const [accounts, setAccounts] = useState<Account[]>([]);
  const [isEditing, setIsEditing] = useState(false);
  const [editingProduct, setEditingProduct] = useState<Partial<PosProduct> | null>(null);

  useEffect(() => {
    fetchData();
  }, []);

  const fetchData = async () => {
    try {
      setProducts(await getProductsForPos());
      setInventoryItems(await getInventoryItems());
      setAccounts(await getAccounts());
    } catch (err) {
      console.error(err);
    }
  };

  const handleSave = async () => {
    if (!editingProduct?.name || !editingProduct?.price || !editingProduct?.inventory_item_id || !editingProduct?.revenue_account_id) {
      alert("Please fill in all required fields (Name, Price, Inventory Link, Revenue Account)");
      return;
    }

    try {
      if (editingProduct.pos_menu_id) {
        await updatePosProduct(editingProduct.pos_menu_id, editingProduct);
      } else {
        await addPosProduct(editingProduct);
      }
      setIsEditing(false);
      setEditingProduct(null);
      fetchData();
    } catch (err) {
      console.error(err);
      alert("Failed to save product");
    }
  };

  const handleDelete = async (id: number) => {
    if (confirm("Are you sure you want to deactivate this product?")) {
      try {
        await deletePosProduct(id);
        fetchData();
      } catch (err) {
        console.error(err);
      }
    }
  };

  const startEdit = (product: PosProduct | null) => {
    setEditingProduct(product ? { ...product } : { 
      category: 'Food', 
      tax_inclusive: false, 
      VAT_percent: 15,
      revenue_account_id: accounts.find(a => a.code === '4002')?.id, // Default F&B Revenue
      stock_account_id: accounts.find(a => a.code === '1200')?.id // Default Inventory
    });
    setIsEditing(true);
  };

  return (
    <div className="p-8 max-w-7xl mx-auto">
      <header className="flex justify-between items-center mb-8">
        <div>
          <h1 className="text-3xl font-black text-slate-800 uppercase tracking-tight">Product Catalog</h1>
          <p className="text-slate-500 font-medium">Manage POS products and their accounting mappings</p>
        </div>
        <button 
          onClick={() => startEdit(null)}
          className="flex items-center gap-2 bg-green-600 text-white px-6 py-3 rounded-2xl font-black uppercase tracking-widest text-xs hover:bg-slate-900 transition-all shadow-lg shadow-green-200"
        >
          <Plus size={18} /> New Product
        </button>
      </header>

      <div className="bg-white rounded-3xl shadow-xl border border-slate-100 overflow-hidden">
        <table className="w-full text-left border-collapse">
          <thead>
            <tr className="bg-slate-50 border-b border-slate-100">
              <th className="px-6 py-4 text-[10px] font-black uppercase tracking-widest text-slate-400">Product Name</th>
              <th className="px-6 py-4 text-[10px] font-black uppercase tracking-widest text-slate-400">Category</th>
              <th className="px-6 py-4 text-[10px] font-black uppercase tracking-widest text-slate-400">Price (ETB)</th>
              <th className="px-6 py-4 text-[10px] font-black uppercase tracking-widest text-slate-400">Tax Settings</th>
              <th className="px-6 py-4 text-[10px] font-black uppercase tracking-widest text-slate-400 text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-50">
            {products.map(product => (
              <tr key={product.pos_menu_id} className="hover:bg-slate-50/50 transition-colors group">
                <td className="px-6 py-4">
                  <div className="font-bold text-slate-700">{product.name}</div>
                  <div className="text-[10px] text-slate-400 uppercase font-bold tracking-tighter italic">Stock Link: {inventoryItems.find(i => i.id === product.inventory_item_id)?.item_name}</div>
                </td>
                <td className="px-6 py-4">
                  <span className={`px-3 py-1 rounded-full text-[10px] font-black uppercase tracking-widest ${product.category === 'Food' ? 'bg-orange-100 text-orange-600' : 'bg-blue-100 text-blue-600'}`}>
                    {product.category}
                  </span>
                </td>
                <td className="px-6 py-4 font-black text-slate-800">{product.price.toLocaleString()}</td>
                <td className="px-6 py-4">
                  <div className="text-xs font-bold text-slate-600">{product.VAT_percent}% VAT</div>
                  <div className="text-[10px] text-slate-400 uppercase font-medium">{product.tax_inclusive ? '(Tax Inclusive)' : '(Tax Net)'}</div>
                </td>
                <td className="px-6 py-4 text-right space-x-2">
                  <button onClick={() => startEdit(product)} className="p-2 text-slate-400 hover:text-blue-600 hover:bg-white rounded-lg transition-all shadow-sm"><Edit2 size={16} /></button>
                  <button onClick={() => handleDelete(product.pos_menu_id)} className="p-2 text-slate-400 hover:text-red-600 hover:bg-white rounded-lg transition-all shadow-sm"><Trash2 size={16} /></button>
                </td>
              </tr>
            ))}
            {products.length === 0 && (
              <tr>
                <td colSpan={5} className="px-6 py-12 text-center text-slate-400 italic">No products found in the catalog.</td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      {isEditing && (
        <div className="fixed inset-0 bg-slate-900/40 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-white w-full max-w-2xl rounded-[2.5rem] shadow-2xl flex flex-col overflow-hidden animate-in zoom-in-95 duration-200">
            <header className="p-8 border-b bg-slate-50 flex justify-between items-center">
              <div>
                <h2 className="text-2xl font-black text-slate-800 uppercase tracking-tight">{editingProduct?.pos_menu_id ? 'Edit Product' : 'New POS Product'}</h2>
                <p className="text-slate-500 font-medium">Configure basic info, inventory link and accounting</p>
              </div>
              <button onClick={() => { setIsEditing(false); setEditingProduct(null); }} className="p-2 rounded-full hover:bg-slate-200 transition-colors"><X size={24} /></button>
            </header>

            <div className="p-8 overflow-y-auto max-h-[70vh] space-y-6">
              <div className="grid grid-cols-2 gap-6">
                <div className="space-y-2">
                  <label className="text-[10px] font-black uppercase text-slate-400 tracking-widest pl-1">Product Name</label>
                  <input 
                    className="w-full px-5 py-4 bg-slate-50 border-2 border-transparent rounded-2xl focus:bg-white focus:border-green-500 outline-none transition-all font-bold text-slate-700 shadow-inner"
                    value={editingProduct?.name || ''} 
                    onChange={e => setEditingProduct({ ...editingProduct, name: e.target.value })} 
                    placeholder="e.g. Habesha Beer"
                  />
                </div>
                <div className="space-y-2">
                  <label className="text-[10px] font-black uppercase text-slate-400 tracking-widest pl-1">Base Price (ETB)</label>
                  <input 
                    type="number"
                    className="w-full px-5 py-4 bg-slate-50 border-2 border-transparent rounded-2xl focus:bg-white focus:border-green-500 outline-none transition-all font-bold text-slate-700 shadow-inner"
                    value={editingProduct?.price || ''} 
                    onChange={e => setEditingProduct({ ...editingProduct, price: parseFloat(e.target.value) })} 
                    placeholder="0.00"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-6">
                <div className="space-y-2">
                  <label className="text-[10px] font-black uppercase text-slate-400 tracking-widest pl-1">Category</label>
                  <select 
                    className="w-full px-5 py-4 bg-slate-50 border-2 border-transparent rounded-2xl focus:bg-white focus:border-green-500 outline-none transition-all font-bold text-slate-700 shadow-inner"
                    value={editingProduct?.category}
                    onChange={e => setEditingProduct({ ...editingProduct, category: e.target.value as any })}
                  >
                    <option value="Food">Food</option>
                    <option value="Beverage">Beverage</option>
                  </select>
                </div>
                <div className="space-y-2">
                  <label className="text-[10px] font-black uppercase text-slate-400 tracking-widest pl-1">Linked Inventory Item</label>
                  <select 
                    className="w-full px-5 py-4 bg-slate-50 border-2 border-transparent rounded-2xl focus:bg-white focus:border-green-500 outline-none transition-all font-bold text-slate-700 shadow-inner"
                    value={editingProduct?.inventory_item_id || ''}
                    onChange={e => setEditingProduct({ ...editingProduct, inventory_item_id: parseInt(e.target.value) })}
                  >
                    <option value="">Select Item...</option>
                    {inventoryItems.map(item => <option key={item.id} value={item.id}>{item.item_name} ({item.category})</option>)}
                  </select>
                </div>
              </div>

              <div className="bg-slate-50 p-6 rounded-[2rem] border border-slate-100 space-y-4">
                <h3 className="text-[11px] font-black uppercase tracking-[0.2em] text-slate-400 flex items-center gap-2 mb-2">
                  <Receipt size={14} /> Tax & Accounting
                </h3>
                <div className="grid grid-cols-2 gap-6">
                  <div className="space-y-2">
                    <label className="text-[10px] font-black uppercase text-slate-400 tracking-widest pl-1">Revenue Account (Credit)</label>
                    <select 
                      className="w-full px-4 py-3 bg-white border-2 border-slate-200 rounded-xl focus:border-green-500 outline-none transition-all font-bold text-slate-700 text-sm"
                      value={editingProduct?.revenue_account_id || ''}
                      onChange={e => setEditingProduct({ ...editingProduct, revenue_account_id: parseInt(e.target.value) })}
                    >
                      <option value="">Select Account...</option>
                      {accounts.filter(a => a.type === 'INCOME').map(a => <option key={a.id} value={a.id}>{a.code} - {a.name}</option>)}
                    </select>
                  </div>
                  <div className="space-y-2">
                    <label className="text-[10px] font-black uppercase text-slate-400 tracking-widest pl-1">VAT Percentage (%)</label>
                    <input 
                      type="number"
                      className="w-full px-4 py-3 bg-white border-2 border-slate-200 rounded-xl focus:border-green-500 outline-none transition-all font-bold text-slate-700 text-sm"
                      value={editingProduct?.VAT_percent} 
                      onChange={e => setEditingProduct({ ...editingProduct, VAT_percent: parseFloat(e.target.value) })} 
                    />
                  </div>
                </div>
                <div className="flex items-center gap-3 p-2 bg-white rounded-xl">
                    <input 
                      type="checkbox" 
                      id="tax_inclusive"
                      className="w-5 h-5 accent-green-600"
                      checked={editingProduct?.tax_inclusive}
                      onChange={e => setEditingProduct({ ...editingProduct, tax_inclusive: e.target.checked })}
                    />
                    <label htmlFor="tax_inclusive" className="text-xs font-black uppercase text-slate-600 cursor-pointer">Price is Tax-Inclusive</label>
                </div>
              </div>
            </div>

            <footer className="p-8 border-t bg-slate-50 flex justify-end gap-4">
              <button 
                onClick={() => { setIsEditing(false); setEditingProduct(null); }}
                className="px-8 py-3 rounded-2xl font-black uppercase tracking-widest text-[10px] text-slate-500 hover:bg-slate-200 transition-all"
              >
                Cancel
              </button>
              <button 
                onClick={handleSave}
                className="flex items-center gap-2 bg-slate-900 text-white px-10 py-4 rounded-2xl font-black uppercase tracking-widest text-xs hover:bg-green-600 transition-all shadow-xl shadow-slate-200"
              >
                <Save size={18} /> Save Product
              </button>
            </footer>
          </div>
        </div>
      )}
    </div>
  );
};
