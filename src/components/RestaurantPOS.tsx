import React, { useState, useEffect } from "react";
import { getDb } from "../lib/db";
import { Search, ShoppingCart, CreditCard, Banknote, Coffee, Zap, Plus, Minus, User, Filter, CheckCircle2, X } from "lucide-react";
import { getProductsForPos, createSale, getSaleByInvoice, PosProduct, CartItem, Sale } from "../services/posService";
import PrintingService from "../utils/printingService";

export const RestaurantPOS: React.FC = () => {
  const [menu, setMenu] = useState<PosProduct[]>([]);
  const [search, setSearch] = useState("");
  const [categoryFilter, setCategoryFilter] = useState<string>("All");
  const [cart, setCart] = useState<CartItem[]>([]);
  const [activeRooms, setActiveRooms] = useState<any[]>([]);
  const [paymentMethod, setPaymentMethod] = useState("Cash");
  const [selectedRoomId, setSelectedRoomId] = useState("");
  const [isProcessing, setIsProcessing] = useState(false);
  const [showConfirmModal, setShowConfirmModal] = useState(false);

  useEffect(() => {
    fetchData();
  }, []);

  const fetchData = async () => {
    try {
      const db = await getDb();
      setMenu(await getProductsForPos());
      setActiveRooms(await db.select("SELECT b.id as booking_id, r.number, (c.first_name || ' ' || c.last_name) as name FROM bookings b JOIN rooms r ON b.room_id = r.id JOIN contacts c ON b.guest_id = c.id WHERE b.status = 'Checked-In'"));
    } catch (err) {
      console.error(err);
    }
  };

  const filteredMenu = menu.filter(m => {
    const matchesSearch = m.name.toLowerCase().includes(search.toLowerCase());
    const matchesCategory = categoryFilter === "All" || m.category === categoryFilter;
    return matchesSearch && matchesCategory;
  });
  
  // Dynamic Calculation
  const calculateCartTotals = () => {
    let total = 0;
    let totalTax = 0;
    
    cart.forEach(item => {
      const itemSubtotal = item.price * item.quantity;
      if (item.tax_inclusive) {
        const lineTax = itemSubtotal - (itemSubtotal / (1 + (item.VAT_percent / 100)));
        totalTax += lineTax;
        total += itemSubtotal;
      } else {
        const lineTax = itemSubtotal * (item.VAT_percent / 100);
        totalTax += lineTax;
        total += (itemSubtotal + lineTax);
      }
    });
    
    return { total, vat: totalTax, subtotal: total - totalTax };
  };

  const { total, vat, subtotal } = calculateCartTotals();

  const addToCart = (product: PosProduct) => {
    const existing = cart.find(c => c.pos_menu_id === product.pos_menu_id);
    if (existing) {
      if (existing.quantity >= product.quantity_on_hand) {
        alert("Cannot add more. Insufficient stock physically available!");
        return;
      }
      setCart(cart.map(c => c.pos_menu_id === product.pos_menu_id ? { ...c, quantity: c.quantity + 1 } : c));
    } else {
      if (product.quantity_on_hand <= 0) {
        alert("Item is out of stock!");
        return;
      }
      setCart([...cart, { ...product, quantity: 1 }]);
    }
  };

  const updateCartQty = (id: number, delta: number) => {
    const item = cart.find(c => c.pos_menu_id === id);
    if (!item) return;
    
    const newQty = item.quantity + delta;
    if (newQty <= 0) {
      setCart(cart.filter(c => c.pos_menu_id !== id));
      return;
    }
    if (newQty > item.quantity_on_hand) {
      alert("Cannot exceed physical stock limits!");
      return;
    }
    
    setCart(cart.map(c => c.pos_menu_id === id ? { ...c, quantity: newQty } : c));
  };

  const processOrder = async () => {
    if (cart.length === 0) return;
    if (paymentMethod === "Charge to Room" && !selectedRoomId) return alert("Select a room first");

    setIsProcessing(true);
    setShowConfirmModal(false);
    try {
      if (paymentMethod === "Charge to Room") {
        const db = await getDb();
        const folios = await db.select<any[]>("SELECT id FROM folios WHERE booking_id = ?", [parseInt(selectedRoomId)]);
        const folioId = folios[0]?.id;
        
        if (!folioId) throw new Error("Could not find matching Folio for this Room");

        for (const item of cart) {
          const itemTotal = item.tax_inclusive ? (item.price * item.quantity) : (item.price * item.quantity * (1 + item.VAT_percent/100));
          await db.execute(
            "INSERT INTO transactions (folio_id, description, amount, category) VALUES (?, ?, ?, 'Restaurant')",
            [folioId, `${item.quantity}x ${item.name}`, itemTotal]
          );
        }
      }

      const invoiceNumber = await createSale(cart, paymentMethod);
      const saleDoc = await getSaleByInvoice(invoiceNumber);
      if (saleDoc) PrintingService.print('pos_receipt', saleDoc);

      setCart([]);
      setSelectedRoomId("");
      await fetchData();
      alert(`Order ${invoiceNumber} processed successfully!`);
    } catch (err: any) {
      console.error(err);
      alert(`Order failed. ${err.message}`);
    } finally {
      setIsProcessing(false);
    }
  };

  return (
    <div className="flex h-screen bg-slate-100 overflow-hidden">
      {/* Menu Area */}
      <div className="flex-1 p-8 overflow-y-auto w-full">
        <header className="mb-6 flex justify-between items-center bg-white p-4 rounded-3xl shadow-sm border border-slate-100">
          <div className="flex items-center gap-6">
            <h2 className="text-2xl font-black text-slate-800 flex items-center gap-3">
              <img src="/logo.png" alt="Logo" className="w-8 h-8 object-contain" />
              Restaurant POS
            </h2>
            <div className="flex items-center gap-2 bg-slate-100 p-1 rounded-2xl">
              {['All', 'Food', 'Beverage'].map(cat => (
                <button 
                  key={cat}
                  onClick={() => setCategoryFilter(cat)}
                  className={`px-6 py-2 rounded-xl text-xs font-black uppercase tracking-widest transition-all
                    ${categoryFilter === cat ? 'bg-white text-green-600 shadow-sm' : 'text-slate-400 hover:text-slate-600'}`}
                >
                  {cat}
                </button>
              ))}
            </div>
          </div>
          <div className="relative w-64">
            <Search className="absolute left-4 top-3 text-slate-400" size={18} />
            <input className="w-full pl-12 pr-4 py-3 bg-slate-50 border-2 border-transparent rounded-2xl outline-none focus:bg-white focus:border-green-500 transition-all font-medium text-sm" placeholder="Search menu items..." value={search} onChange={e => setSearch(e.target.value)} />
          </div>
        </header>

        <div className="grid grid-cols-2 lg:grid-cols-4 xl:grid-cols-5 gap-6">
          {filteredMenu.map(item => {
            const outOfStock = item.quantity_on_hand <= 0;
            return (
              <button 
                key={item.pos_menu_id} 
                onClick={() => addToCart(item)} 
                disabled={outOfStock}
                className={`bg-white p-6 rounded-[2rem] border-2 transition-all text-left flex flex-col justify-between shadow-sm h-44 relative overflow-hidden group 
                  ${outOfStock ? 'border-slate-100 opacity-50 cursor-not-allowed' : 'border-transparent hover:border-green-600 hover:shadow-xl hover:shadow-green-100'}`}
              >
                <div>
                  <div className="flex justify-between items-start mb-3">
                    <div className={`w-10 h-10 rounded-2xl flex items-center justify-center transition-all group-hover:scale-110 
                      ${item.category === 'Food' ? 'bg-orange-50 text-orange-500' : 'bg-blue-50 text-blue-500'}`}>
                      {item.category === 'Food' ? <Zap size={20} /> : <Coffee size={20} />}
                    </div>
                    <span className={`text-[10px] font-black uppercase px-3 py-1 rounded-full ${outOfStock ? 'bg-red-50 text-red-500' : 'bg-slate-50 text-slate-400'}`}>
                      {item.quantity_on_hand}
                    </span>
                  </div>
                  <div className="font-bold text-slate-800 leading-tight group-hover:text-green-700 transition-colors">{item.name}</div>
                  <div className="text-[10px] font-black uppercase text-slate-300 mt-1">{item.category}</div>
                </div>
                <div className="text-xl font-black text-green-600">{item.price.toLocaleString()} <span className="text-xs">ETB</span></div>
              </button>
            )
          })}
          {menu.length === 0 && <div className="col-span-full py-20 text-center bg-white rounded-[3rem] border-2 border-dashed border-slate-200"><Coffee size={48} className="mx-auto text-slate-200 mb-4" /><div className="text-slate-400 italic font-bold">Catalog is empty. Add products in the Product Catalog module.</div></div>}
        </div>
      </div>

      {/* Cart Area */}
      <div className="w-[450px] bg-white border-l shadow-2xl flex flex-col shrink-0">
        <div className="p-8 border-b flex items-center gap-3 bg-slate-50/50">
          <div className="w-12 h-12 bg-green-600 rounded-2xl flex items-center justify-center text-white shadow-lg shadow-green-200">
            <ShoppingCart size={24} />
          </div>
          <div>
            <h3 className="font-black text-xl uppercase tracking-tighter text-slate-800">Review Order</h3>
            <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest">{cart.reduce((s,i) => s+i.quantity,0)} Items Selected</p>
          </div>
        </div>

        <div className="flex-1 overflow-y-auto p-6 space-y-4">
          {cart.map((item) => (
            <div key={item.pos_menu_id} className="bg-slate-50/50 p-4 rounded-3xl border border-slate-100 flex flex-col gap-3 group animate-in slide-in-from-right-4 duration-300">
              <div className="flex justify-between items-start">
                <div>
                  <span className="font-bold text-slate-700 block">{item.name}</span>
                  <span className="text-[10px] font-black text-slate-400 uppercase tracking-widest">{item.price} x {item.quantity}</span>
                </div>
                <span className="font-black text-slate-800">{(item.price * item.quantity).toLocaleString()} <span className="text-[10px]">ETB</span></span>
              </div>
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-1">
                  <span className="px-2 py-0.5 bg-white border border-slate-100 rounded-md text-[9px] font-black text-slate-400 uppercase">{item.VAT_percent}% VAT</span>
                </div>
                <div className="flex items-center gap-4 bg-white rounded-xl p-1 shadow-sm border border-slate-100">
                  <button onClick={() => updateCartQty(item.pos_menu_id, -1)} className="w-8 h-8 flex items-center justify-center hover:bg-red-50 hover:text-red-600 rounded-lg transition-all"><Minus size={14} /></button>
                  <span className="text-sm font-black text-slate-700 w-4 text-center">{item.quantity}</span>
                  <button onClick={() => updateCartQty(item.pos_menu_id, 1)} className="w-8 h-8 flex items-center justify-center hover:bg-green-50 hover:text-green-600 rounded-lg transition-all"><Plus size={14} /></button>
                </div>
              </div>
            </div>
          ))}
          {cart.length === 0 && <div className="h-full flex flex-col items-center justify-center text-slate-200 italic gap-4 py-20"><ShoppingCart size={64} opacity={0.2} /><p className="font-black uppercase tracking-widest text-slate-300">Cart is Empty</p></div>}
        </div>

        <div className="p-8 bg-white border-t border-slate-100 shadow-[0_-10px_40px_-15px_rgba(0,0,0,0.05)]">
          <div className="space-y-2 mb-6">
            <div className="flex justify-between text-slate-400 font-bold text-xs uppercase tracking-widest"><span>Subtotal (Net)</span><span>{subtotal.toLocaleString(undefined, {minimumFractionDigits: 2})}</span></div>
            <div className="flex justify-between text-slate-400 font-bold text-xs uppercase tracking-widest"><span>Tax (Consolidated)</span><span>{vat.toLocaleString(undefined, {minimumFractionDigits: 2})}</span></div>
            <div className="flex justify-between mt-4 border-t border-slate-100 pt-4">
              <span className="text-slate-800 font-black text-sm uppercase tracking-tighter">Total Payable</span>
              <span className="text-3xl font-black text-green-600 leading-none">{total.toLocaleString(undefined, {minimumFractionDigits: 2})} <span className="text-sm">ETB</span></span>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3 mb-6">
            {['Cash', 'Telebirr', 'Card', 'Charge to Room'].map(m => (
              <button 
                key={m} 
                onClick={() => setPaymentMethod(m)} 
                className={`py-4 rounded-2xl border-2 transition-all flex flex-col items-center gap-1
                  ${paymentMethod === m ? 'bg-slate-900 border-slate-900 text-white shadow-xl' : 'bg-white text-slate-400 border-slate-100 hover:border-slate-300'}`}
              >
                {m === 'Cash' && <Banknote size={16}/>}
                {m === 'Card' && <CreditCard size={16}/>}
                {m === 'Charge to Room' && <User size={16}/>}
                {m === 'Telebirr' && <Zap size={16}/>}
                <span className="text-[9px] font-black uppercase tracking-widest">{m}</span>
              </button>
            ))}
          </div>

          {paymentMethod === "Charge to Room" && (
            <div className="mb-6 animate-in slide-in-from-bottom-4">
              <label className="text-[10px] font-black uppercase text-slate-400 tracking-widest block mb-2 px-1">Guest / Room Assignment</label>
              <select className="w-full p-4 bg-slate-50 border-2 border-transparent rounded-2xl font-bold text-slate-700 outline-none focus:bg-white focus:border-green-500 transition-all text-sm" value={selectedRoomId} onChange={e => setSelectedRoomId(e.target.value)}>
                <option value="">Select Resident Room...</option>
                {activeRooms.map(r => <option key={r.booking_id} value={r.booking_id}>Room {r.number} - {r.name}</option>)}
              </select>
            </div>
          )}

          <button 
            disabled={cart.length === 0 || isProcessing}
            onClick={() => setShowConfirmModal(true)} 
            className="w-full py-5 bg-green-600 active:scale-95 disabled:bg-slate-200 disabled:scale-100 text-white rounded-[2rem] font-black flex items-center justify-center gap-3 transition-all shadow-2xl shadow-green-200 uppercase tracking-[0.2em] text-sm"
          >
             Secure Checkout <Zap size={18} fill="currentColor" />
          </button>
        </div>
      </div>

      {/* Confirm Modal */}
      {showConfirmModal && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-md z-[100] flex items-center justify-center p-4">
          <div className="bg-white w-full max-w-md rounded-[3rem] shadow-2xl overflow-hidden animate-in zoom-in-95 duration-200">
            <div className="p-10 text-center">
              <div className="w-20 h-20 bg-green-100 text-green-600 rounded-3xl flex items-center justify-center mx-auto mb-6 shadow-lg shadow-green-50">
                <CheckCircle2 size={40} />
              </div>
              <h2 className="text-2xl font-black text-slate-800 uppercase tracking-tighter mb-2">Confirm Payment</h2>
              <p className="text-slate-500 font-medium mb-8">You are about to process a <span className="text-slate-800 font-bold">{paymentMethod}</span> payment for <span className="text-green-600 font-black">{total.toLocaleString()} ETB</span></p>
              
              <div className="bg-slate-50 p-6 rounded-[2rem] mb-8 space-y-3">
                <div className="flex justify-between text-xs font-bold text-slate-400 uppercase tracking-widest"><span>Invoice Number</span><span className="text-slate-800 italic">AUTO-GENERATE</span></div>
                <div className="flex justify-between text-xs font-bold text-slate-400 uppercase tracking-widest"><span>Date</span><span className="text-slate-800">{new Date().toLocaleDateString()}</span></div>
                <div className="flex justify-between text-xs font-bold text-slate-400 uppercase tracking-widest"><span>Accounting Journal</span><span className="text-slate-800">SALES (POS)</span></div>
              </div>

              <div className="flex flex-col gap-3">
                <button 
                  onClick={processOrder}
                  disabled={isProcessing}
                  className="w-full py-5 bg-slate-900 text-white rounded-2xl font-black uppercase tracking-widest text-xs hover:bg-green-600 transition-all shadow-xl"
                >
                  {isProcessing ? 'POSTING TO LEDGER...' : 'CONFIRM & PRINT RECEIPT'}
                </button>
                <button 
                  onClick={() => setShowConfirmModal(false)}
                  className="w-full py-4 text-slate-400 font-black uppercase tracking-widest text-[10px] hover:text-red-500 transition-colors"
                >
                  Go Back
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

