import React, { useState, useEffect } from "react";
import { LayoutGrid, Bed, Utensils, ClipboardList, Settings, Database, LogOut, Calendar as CalendarIcon, PieChart, Home, Loader2, Calculator, Users, UserCog } from "lucide-react";
import { initializeDb, getDb } from "./lib/db";
import { useHotelStore } from "./store/useHotelStore";
import { FrontDesk } from "./components/FrontDesk";
import { AnalyticsDashboard } from "./components/AnalyticsDashboard";
import { CheckInModal } from "./components/CheckInModal";
import { BillingView } from "./components/BillingView";
import { PropertyManagement } from "./components/PropertyManagement";
import { SettingsView } from "./components/SettingsView";
import { RestaurantPOS } from "./components/RestaurantPOS";
import { InventoryModule } from "./components/Inventory";
import { HousekeepingDashboard } from "./components/Housekeeping";
import { CalendarView } from "./components/CalendarView";
import { AccountingView } from "./components/AccountingView";
import { HRView } from "./components/HRView";
import { ContactsView } from "./components/ContactsView";
import { ProductCatalog } from "./components/ProductCatalog";
import { LoginView } from "./components/LoginView";
import { getPersistedSession, logout, AuthUser } from "./services/authService";

type View = "dashboard" | "frontdesk" | "pos" | "inventory" | "housekeeping" | "settings" | "calendar" | "accounting" | "hr" | "contacts" | "products" | "property";

function App() {
  const [view, setView] = useState<View>("dashboard");
  const [isGlobalLoading, setIsGlobalLoading] = useState(true);
  const [showCheckIn, setShowCheckIn] = useState(false);
  const [showCheckInDate, setShowCheckInDate] = useState<string | null>(null);
  const [selectedBookingId, setSelectedBookingId] = useState<number | null>(null);
  const [currentUser, setCurrentUser] = useState<AuthUser | null>(null);
  const { setRooms } = useHotelStore();

  useEffect(() => {
    const setup = async () => {
      try {
        await initializeDb();
        const sessionUser = await getPersistedSession();
        if (sessionUser) {
          setCurrentUser(sessionUser);
        }

        // Initial room fetch
        const db = await getDb();
        const rooms = await db.select<any[]>("SELECT * FROM rooms");
        setRooms(rooms);
      } catch (err) {
        console.error("Setup failed:", err);
      } finally {
        setIsGlobalLoading(false);
      }
    };
    setup();

    // Expose setShowCheckIn to window for global access (used in Dashboard & Calendar)
    (window as any).showCheckIn = (date?: string) => {
      setShowCheckInDate(date || null);
      setShowCheckIn(true);
    };
  }, [setRooms]);

  const seedAllData = async () => {
    try {
      setIsGlobalLoading(true);
      const db = await getDb();
      
      // Clear existing data (Order matters for foreign keys)
      await db.execute("DELETE FROM payments");
      await db.execute("DELETE FROM invoice_lines");
      await db.execute("DELETE FROM invoices");
      await db.execute("DELETE FROM daily_closings");
      await db.execute("DELETE FROM journal_items");
      await db.execute("DELETE FROM journal_entries");
      await db.execute("DELETE FROM journals");
      await db.execute("DELETE FROM accounts");
      await db.execute("DELETE FROM payroll");
      await db.execute("DELETE FROM time_off_requests");
      await db.execute("DELETE FROM attendance");
      await db.execute("DELETE FROM employee_shifts");
      await db.execute("DELETE FROM shifts");
      await db.execute("DELETE FROM employees");
      await db.execute("DELETE FROM departments");
      await db.execute("DELETE FROM stock_transactions");
      await db.execute("DELETE FROM stock_balances");
      await db.execute("DELETE FROM goods_receipts");
      await db.execute("DELETE FROM transactions");
      await db.execute("DELETE FROM sale_items");
      await db.execute("DELETE FROM sales");
      await db.execute("DELETE FROM pos_menu");
      await db.execute("DELETE FROM inventory");
      await db.execute("DELETE FROM stores");
      await db.execute("DELETE FROM suppliers");
      await db.execute("DELETE FROM folios");
      await db.execute("DELETE FROM bookings");
      await db.execute("DELETE FROM guest_stays");
      await db.execute("DELETE FROM contacts");
      await db.execute("DELETE FROM rooms");
      await db.execute("DELETE FROM room_types");
      await db.execute("DELETE FROM audit_logs");
      await db.execute("DELETE FROM system_settings");
      await db.execute("DELETE FROM permissions");
      await db.execute("DELETE FROM users");
      await db.execute("DELETE FROM roles");
      await db.execute("DELETE FROM financial_periods");

      // Seed Accounts (Ethiopian Chart of Accounts)
      await db.execute(`
        INSERT INTO accounts (id, code, name, type) VALUES 
        (1, '1001', 'Cash on Hand', 'ASSET'),
        (2, '1002', 'Bank Account', 'ASSET'),
        (3, '1100', 'Accounts Receivable', 'ASSET'),
        (4, '1200', 'Inventory', 'ASSET'),
        (5, '2001', 'Accounts Payable', 'LIABILITY'),
        (6, '2100', 'VAT Payable', 'LIABILITY'),
        (7, '3000', 'Owner Equity', 'EQUITY'),
        (8, '4001', 'Room Revenue', 'INCOME'),
        (9, '4002', 'Food & Beverage Revenue', 'INCOME'),
        (10, '5001', 'Cost of Goods Sold', 'EXPENSE'),
        (11, '5002', 'Operating Expenses', 'EXPENSE')
      `);

      // Seed Journals
      await db.execute(`
        INSERT INTO journals (id, name, type) VALUES 
        (1, 'Customer Invoices', 'Sales'),
        (2, 'Vendor Bills', 'Purchase'),
        (3, 'Cash/Bank Operations', 'Cash'),
        (4, 'Miscellaneous Operations', 'General')
      `);

      // Seed Room Types
      await db.execute(`
        INSERT INTO room_types (id, name, base_price, max_occupancy, amenities) VALUES 
        (1, 'Standard Room', 1200, 2, 'WiFi, TV, Hot Water'),
        (2, 'Deluxe Suite', 2500, 2, 'WiFi, Mini Bar, Balcony'),
        (3, 'Executive Suite', 4500, 4, 'WiFi, Jacuzzi, Office Space')
      `);

      // Seed Rooms
      await db.execute(`
        INSERT INTO rooms (number, type, room_type_id, floor, status, price) VALUES 
        ('101', 'Standard Room', 1, 1, 'Clean', 1200),
        ('102', 'Standard Room', 1, 1, 'Clean', 1200),
        ('201', 'Deluxe Suite', 2, 2, 'Clean', 2500),
        ('202', 'Deluxe Suite', 2, 2, 'Occupied', 2500),
        ('301', 'Executive Suite', 3, 3, 'Dirty', 4500)
      `);

      // Seed Stores
      await db.execute(`
        INSERT INTO stores (id, name, type) VALUES 
        (1, 'Main Store', 'Main'),
        (2, 'Restaurant Bar', 'Bar'),
        (3, 'Housekeeping Closet', 'Housekeeping')
      `);

      // Seed Suppliers
      await db.execute(`
        INSERT INTO suppliers (id, name, contact, tin) VALUES 
        (1, 'BGI Ethiopia', '0911000000', '0012345678'),
        (2, 'Tomoca Coffee', '0911223344', '0044556677'),
        (3, 'Global Hotel Supplies', '0911998877', '0098765432')
      `);

      // Seed Inventory Products (Registering items with 0 stock)
      await db.execute(`
        INSERT INTO inventory (id, item_name, category, quantity_on_hand, reorder_level) VALUES 
        (1, 'Pilsner Beer', 'F&B', 0, 24),
        (2, 'Bed Sheets (Single)', 'Housekeeping', 0, 10),
        (3, 'Soap Bars', 'Housekeeping', 0, 50),
        (4, 'Coffee Beans (Kg)', 'F&B', 0, 5)
      `);

      // Seed Initial Contacts
      await db.execute(`
        INSERT INTO contacts (id, type, name, first_name, last_name, id_number, nationality, phone) VALUES 
        (1, 'GUEST', 'Abebe Bikila', 'Abebe', 'Bikila', 'P12345678', 'Ethiopian', '0911223344'),
        (2, 'GUEST', 'Marcus Aurelius', 'Marcus', 'Aurelius', 'P87654321', 'Roman', '0922334455'),
        (3, 'COMPANY', 'Safaricom Ethiopia', 'Safaricom', 'Ethiopia', 'TIN99443322', '', '0999000000')
      `);

      // Initialize Ledger with Initial Stock (This will trigger the balances and stock summary updates)
      await db.execute(`
        INSERT INTO stock_transactions (item_id, store_id, type, quantity, reference, remarks) VALUES 
        (1, 2, 'IN', 120, 'Initial-Seed', 'Opening Balance'),
        (2, 3, 'IN', 45, 'Initial-Seed', 'Opening Balance'),
        (3, 3, 'IN', 200, 'Initial-Seed', 'Opening Balance'),
        (4, 2, 'IN', 15, 'Initial-Seed', 'Opening Balance')
      `);

      // Seed POS Menu with accounting linkages
      await db.execute(`
        INSERT INTO pos_menu (name, price, category, inventory_item_id, stock_account_id, revenue_account_id, VAT_percent, tax_inclusive) VALUES 
        ('Traditional Coffee', 45, 'Beverage', 4, 4, 9, 15.0, 0),
        ('Club Sandwich', 280, 'Food', NULL, NULL, 9, 15.0, 0),
        ('Habesha Beer', 75, 'Beverage', 1, 4, 9, 15.0, 0),
        ('Shiro Wot', 180, 'Food', NULL, NULL, 9, 15.0, 0)
      `);

      // Seed HR Data
      await db.execute(`
        INSERT INTO departments (id, name) VALUES 
        (1, 'Front Office'),
        (2, 'Housekeeping'),
        (3, 'Restaurant')
      `);

      await db.execute(`
        INSERT INTO employees (id, employee_code, first_name, last_name, position, department_id, hire_date, salary_base, payment_type, status) VALUES 
        (1, 'EMP001', 'Abebe', 'Bekele', 'Receptionist', 1, '2023-01-10', 8500, 'MONTHLY', 'ACTIVE'),
        (2, 'EMP002', 'Tirhas', 'Mekonnen', 'Housekeeper', 2, '2023-03-15', 5000, 'MONTHLY', 'ACTIVE'),
        (3, 'EMP003', 'Chala', 'Desta', 'Waiter', 3, '2023-06-01', 4500, 'MONTHLY', 'ACTIVE')
      `);

      await db.execute(`
        INSERT INTO shifts (id, name, start_time, end_time) VALUES 
        (1, 'Morning Shift', '06:00', '14:00'),
        (2, 'Afternoon Shift', '14:00', '22:00'),
        (3, 'Night Shift', '22:00', '06:00')
      `);

      // Seed Financial Periods (Ethiopian Months)
      await db.execute(`
        INSERT INTO financial_periods (name, start_date, end_date, status) VALUES 
        ('Tikimt 2016', '2023-10-11', '2023-11-09', 'CLOSED'),
        ('Hidar 2016', '2023-11-10', '2023-12-09', 'CLOSED'),
        ('Tahsas 2016', '2023-12-10', '2024-01-08', 'OPEN')
      `);

      // Seed Initial Invoices
      await db.execute(`
        INSERT INTO invoices (type, contact_id, reference, issue_date, due_date, subtotal, tax_amount, total_amount, paid_amount, status) VALUES 
        ('CUSTOMER', 2, 'INV-PRE-001', '2023-11-15', '2023-11-20', 1200, 180, 1380, 1380, 'PAID'),
        ('SUPPLIER', 3, 'BILL-PRE-002', '2023-12-01', '2023-12-15', 5000, 750, 5750, 0, 'POSTED')
      `);

      await db.execute(`
        INSERT INTO invoice_lines (invoice_id, description, quantity, unit_price, tax_rate, line_total) VALUES 
        (1, 'Room Service', 1, 1200, 0.15, 1380),
        (2, 'Beverage Supplies', 100, 50, 0.15, 5750)
      `);

      // Refresh rooms
      const rooms = await db.select<any[]>("SELECT * FROM rooms");
      setRooms(rooms);
      alert("Database seeded successfully!");
    } catch (err) {
      console.error(err);
      alert("Seeding failed: " + JSON.stringify(err));
    } finally {
      setIsGlobalLoading(false);
    }
  };

  const renderView = () => {
    switch (view) {
      case "dashboard":
        return <AnalyticsDashboard />;
      case "frontdesk":
        return <FrontDesk onCheckout={(id: number) => setSelectedBookingId(id)} />;
      case "pos":
        return <RestaurantPOS />;
      case "inventory":
        return <InventoryModule />;
      case "housekeeping":
        return <HousekeepingDashboard />;
      case "property":
        return <PropertyManagement />;
      case "settings":
        return <SettingsView />;
      case "accounting":
        return <AccountingView />;
      case "hr":
        return <HRView />;
      case "contacts":
        return <ContactsView />;
      case "calendar":
        return <CalendarView onDateClick={(date: string) => (window as any).showCheckIn(date)} />;
      case "products":
        return <ProductCatalog />;
      default:
        return <AnalyticsDashboard />;
    }
  };

  const menuItems = [
    { id: "dashboard", label: "Analytics", icon: PieChart },
    { id: "property", label: "Property Management", icon: Home },
    { id: "contacts", label: "Contacts & Guests", icon: Users },
    { id: "hr", label: "Human Resources", icon: UserCog },
    { id: "accounting", label: "Accounting", icon: Calculator },
    { id: "products", label: "Product Catalog", icon: ClipboardList },
    { id: "settings", label: "Settings", icon: Settings },
  ];

  return (
    <div className="flex h-screen bg-slate-100 overflow-hidden font-sans">
      {/* Sidebar */}
      <aside className="w-72 bg-slate-900 text-white flex flex-col shadow-2xl">
        <div className="p-8 border-b border-slate-800 flex flex-col gap-2">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 flex items-center justify-center">
              <img src="/logo.png" alt="Karibu Logo" className="w-full h-full object-contain" />
            </div>
            <h1 className="text-2xl font-black tracking-tighter uppercase italic">Karibu</h1>
          </div>
          <span className="text-[10px] font-bold text-slate-500 uppercase tracking-[0.3em] pl-1">Hotel Management v2</span>
        </div>

        <nav className="flex-1 space-y-2 overflow-y-auto">
          {menuItems.map((item) => (
            <button
              key={item.id}
              onClick={() => setView(item.id as View)}
              className={`w-full flex items-center gap-4 px-5 py-4 rounded-2xl transition-all font-bold text-sm tracking-tight ${
                view === item.id 
                  ? "bg-green-600 text-white shadow-xl shadow-green-600/30 ring-2 ring-green-400/20" 
                  : "text-slate-400 hover:text-white hover:bg-slate-800"
              }`}
            >
              <item.icon size={22} className={view === item.id ? "text-white" : "text-slate-500"} />
              {item.label}
            </button>
          ))}
        </nav>

        <div className="p-6 border-t border-slate-800 space-y-3">
          <button 
            onClick={seedAllData}
            className="w-full flex items-center gap-3 px-5 py-3 rounded-xl border-2 border-slate-800 text-slate-400 hover:text-green-400 hover:border-green-900/50 transition-all font-black text-[10px] uppercase tracking-widest"
          >
            <Database size={16} /> Seed All Data
          </button>
          <button 
            onClick={async () => {
              if (currentUser) {
                await logout(currentUser.id);
                setCurrentUser(null);
              }
            }}
            className="w-full flex items-center gap-3 px-5 py-3 rounded-xl text-red-400 hover:bg-red-500/10 transition-all font-black text-[10px] uppercase tracking-widest"
          >
            <LogOut size={16} /> Logout User
          </button>
        </div>
      </aside>

      {/* Main Content */}
      <main className="flex-1 overflow-y-auto relative scroll-smooth bg-gradient-to-br from-slate-50 to-slate-200">
        {!currentUser ? (
          <LoginView onLoginSuccess={(user) => setCurrentUser(user)} />
        ) : (
          <div className="p-0 animate-in fade-in duration-700">
            {renderView()}
          </div>
        )}

        {/* Modals */}
        {showCheckIn && (
          <CheckInModal 
            onClose={() => { setShowCheckIn(false); setShowCheckInDate(null); }} 
            initialCheckInDate={showCheckInDate || undefined} 
          />
        )}

        {selectedBookingId && (
          <BillingView 
            bookingId={selectedBookingId} 
            onClose={() => setSelectedBookingId(null)} 
            onComplete={() => {
              setSelectedBookingId(null);
              // Refresh rooms if needed
              const refresh = async () => {
                const db = await getDb();
                const rooms = await db.select<any[]>("SELECT * FROM rooms");
                setRooms(rooms);
              };
              refresh();
            }} 
          />
        )}

        {/* Global Loading Overlay */}
        {isGlobalLoading && (
          <div className="fixed inset-0 bg-slate-900/50 backdrop-blur-sm z-50 flex flex-col items-center justify-center">
            <Loader2 className="animate-spin text-green-500 mb-4" size={48} />
            <h2 className="text-white text-xl font-bold tracking-widest uppercase">Processing...</h2>
          </div>
        )}
      </main>
    </div>
  );
}

export default App;
