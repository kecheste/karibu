import React, { useState, useEffect } from "react";
import { getDb } from "../lib/db";
import { calculateFiscalData, InvoiceItem, sendToMoR } from "../lib/fiscal";
import { Printer, CreditCard, CheckCircle2, Loader2 } from "lucide-react";
import { createInvoice, postInvoice } from "../services/financingService";

interface BillingProps {
  bookingId: number;
  onClose: () => void;
  onComplete: () => void;
}

export const BillingView: React.FC<BillingProps> = ({ bookingId, onClose, onComplete }) => {
  const [items, setItems] = useState<InvoiceItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [isProcessing, setIsProcessing] = useState(false);
  const [qrCode, setQrCode] = useState<string | null>(null);

  useEffect(() => {
    const fetchBillingData = async () => {
      const db = await getDb();
      // In a real app, join with transactions. For now, we'll mock or fetch basic room info.
      const booking = await db.select<any[]>(
        "SELECT b.*, r.number, r.price, (c.first_name || ' ' || c.last_name) as name FROM bookings b JOIN rooms r ON b.room_id = r.id JOIN contacts c ON b.guest_id = c.id WHERE b.id = ?",
        [bookingId]
      );
      
      if (booking.length > 0) {
        const b = booking[0];
        setItems([
          { description: `Room ${b.number} Stay`, amount: b.price, category: "Room" },
          // Add dummy transactions for demo
          { description: "Dinner Service", amount: 450, category: "Restaurant" },
        ]);
      }
      setLoading(false);
    };

    fetchBillingData();
  }, [bookingId]);

  const fiscal = calculateFiscalData(items);

  const handleCheckout = async () => {
    setIsProcessing(true);
    try {
      const db = await getDb();
      const bookingRes = await db.select<any[]>("SELECT guest_id FROM bookings WHERE id = ?", [bookingId]);
      const guestId = bookingRes[0]?.guest_id;

      // 1. Send to Ministry of Revenue (Mock)
      const morQr = await sendToMoR({
        bookingId,
        total: fiscal.total,
        vat: fiscal.vat,
      });
      setQrCode(morQr);
      
      // 2. Create Finance Invoice (Accounts Receivable)
      const invoiceId = await createInvoice(
        "CUSTOMER",
        guestId,
        items.map(it => ({
          description: it.description,
          quantity: 1,
          unit_price: it.amount,
          tax_rate: 0.15,
          line_total: it.amount * 1.15
        })),
        new Date().toISOString().split('T')[0], // Due today for checkout
        `Checkout for Booking #${bookingId}`
      );

      // 3. Post to General Ledger
      await postInvoice(invoiceId);

      // 4. Update booking and room status
      await db.execute("UPDATE bookings SET status = 'Checked-Out' WHERE id = ?", [bookingId]);
      const booking = await db.select<any[]>("SELECT room_id FROM bookings WHERE id = ?", [bookingId]);
      if (booking.length > 0) {
        await db.execute("UPDATE rooms SET status = 'Dirty' WHERE id = ?", [booking[0].room_id]);
      }
      
      onComplete();
    } catch (err) {
      console.error(err);
      alert("Checkout failed: " + (err as Error).message);
    } finally {
      setIsProcessing(false);
    }
  };

  if (loading) return <div className="p-8 text-center"><Loader2 className="animate-spin mx-auto" /></div>;

  return (
    <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-md flex items-center justify-center p-4 z-50">
      <div className="bg-white rounded-3xl shadow-2xl w-full max-w-2xl overflow-hidden flex flex-col md:flex-row">
        {/* Left: Invoice Details */}
        <div className="flex-1 p-8 border-r bg-slate-50/50">
          <div className="flex items-center gap-3 mb-6">
            <img src="/logo.png" alt="Logo" className="w-8 h-8 object-contain" />
            <h3 className="font-bold text-xl uppercase tracking-tight text-slate-800">Checkout Summary</h3>
          </div>

          <div className="space-y-3 mb-8">
            {items.map((item, i) => (
              <div key={i} className="flex justify-between items-center py-2 border-b border-slate-100">
                <span className="text-slate-600">{item.description}</span>
                <span className="font-mono font-medium text-slate-900">{item.amount.toLocaleString()} ETB</span>
              </div>
            ))}
          </div>

          <div className="space-y-2 pt-4">
            <div className="flex justify-between text-sm text-slate-500">
              <span>Subtotal</span>
              <span>{fiscal.subtotal.toLocaleString()} ETB</span>
            </div>
            <div className="flex justify-between text-sm text-slate-500">
              <span>VAT (15%)</span>
              <span>{fiscal.vat.toLocaleString()} ETB</span>
            </div>
            <div className="flex justify-between text-xl font-bold text-slate-900 pt-4 border-t border-slate-200">
              <span>Total Amount</span>
              <span className="text-green-600">{fiscal.total.toLocaleString()} ETB</span>
            </div>
          </div>
        </div>

        {/* Right: Actions & QR */}
        <div className="w-full md:w-72 p-8 flex flex-col justify-between bg-white">
          <div>
            <h4 className="font-bold text-slate-800 mb-4">Payment Method</h4>
            <div className="space-y-3">
              <button className="w-full p-3 border-2 border-green-600 rounded-xl flex items-center gap-3 bg-green-50 text-green-700 font-semibold">
                <CreditCard size={20} />
                Card/Digital
              </button>
              <button className="w-full p-3 border-2 border-slate-100 rounded-xl flex items-center gap-3 hover:bg-slate-50 text-slate-600 font-medium">
                Cash
              </button>
            </div>
          </div>

          <div className="mt-8 space-y-4">
            {qrCode ? (
              <div className="text-center p-4 bg-green-50 rounded-2xl border-2 border-green-200 border-dashed">
                <div className="w-32 h-32 bg-slate-200 mx-auto rounded-lg mb-2 flex items-center justify-center text-[10px] text-slate-400">
                  [ QR CODE PLACEHOLDER ]
                </div>
                <div className="text-[10px] font-mono text-green-700 break-all leading-tight">{qrCode}</div>
                <button 
                  onClick={onClose}
                  className="mt-4 w-full py-2 bg-green-600 text-white rounded-lg font-bold flex items-center justify-center gap-2"
                >
                  <Printer size={16} /> Print & Close
                </button>
              </div>
            ) : (
              <>
                <button
                  disabled={isProcessing}
                  onClick={handleCheckout}
                  className="w-full py-4 bg-slate-950 text-white rounded-2xl font-bold flex items-center justify-center gap-2 hover:bg-green-600 transition-all disabled:opacity-50 shadow-lg shadow-green-100"
                >
                  {isProcessing ? <Loader2 className="animate-spin" size={20} /> : <CheckCircle2 size={20} />}
                  Complete Checkout
                </button>
                <button 
                  onClick={onClose}
                  className="w-full text-slate-400 text-sm font-medium hover:text-slate-600"
                >
                  Go Back
                </button>
              </>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
