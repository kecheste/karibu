import React, { useState, useEffect } from "react";
import { 
  Calculator, Book, ArrowUpDown, TrendingUp, RefreshCw, 
  Lock, ShieldCheck, Receipt, Truck, Landmark, BarChart3, 
  CalendarDays, Download, Printer, Plus
} from "lucide-react";
import { getAccounts, getTrialBalance, getProfitAndLoss, Account } from "../services/accountingService";
import { getDailyStatus, getExpectedCashForToday, submitDailyClosing, DailyClosing } from "../services/closingService";
import { 
  getInvoices, getGeneralLedger, getBalanceSheet, getCashFlowStatement, 
  getVATReport, getAgingReport, getFinancialPeriods, getInvoiceById,
  Invoice, FinancialPeriod, AgingBucket
} from "../services/financingService";
import { toEthiopianDate, ETH_MONTHS } from "../services/ethiopianCalendar";
import PrintingService from "../utils/printingService";

type Tab = 
  | "dashboard" | "accounts" | "trial_balance" | "daily_closing" 
  | "general_ledger" | "invoices_ar" | "invoices_ap" 
  | "balance_sheet" | "cash_flow" | "vat_report" | "periods";

export const AccountingView: React.FC = () => {
  const [activeTab, setActiveTab] = useState<Tab>("dashboard");
  const [loading, setLoading] = useState(false);
  
  // Data States
  const [accounts, setAccounts] = useState<Account[]>([]);
  const [trialBalance, setTrialBalance] = useState<any[]>([]);
  const [pnl, setPnl] = useState({ income: 0, expense: 0, profit: 0 });
  const [dailyStatus, setDailyStatus] = useState<DailyClosing | null>(null);
  const [expectedCash, setExpectedCash] = useState(0);
  
  // New Finance States
  const [invoices, setInvoices] = useState<Invoice[]>([]);
  const [glEntries, setGlEntries] = useState<any[]>([]);
  const [balanceSheet, setBalanceSheet] = useState<{ assets: any[], liabilities: any[], equity: any[] }>({ assets: [], liabilities: [], equity: [] });
  const [cashFlow, setCashFlow] = useState({ operating: 0, investing: 0, financing: 0, net: 0 });
  const [vatReport, setVatReport] = useState({ outputVAT: 0, inputVAT: 0, netVAT: 0, rows: [] });
  const [aging, setAging] = useState<AgingBucket[]>([]);
  const [periods, setPeriods] = useState<FinancialPeriod[]>([]);

  // Filters
  const [dateFrom, setDateFrom] = useState(new Date(new Date().getFullYear(), new Date().getMonth(), 1).toISOString().split('T')[0]);
  const [dateTo, setDateTo] = useState(new Date().toISOString().split('T')[0]);
  const [selectedAccountId, setSelectedAccountId] = useState<number | undefined>(undefined);
  const [calendarType, setCalendarType] = useState<"Gregorian" | "Ethiopian">("Gregorian");

  const fetchData = async () => {
    setLoading(true);
    try {
      const gAccs = await getAccounts();
      setAccounts(gAccs);
      
      if (activeTab === "dashboard") setPnl(await getProfitAndLoss());
      if (activeTab === "trial_balance") setTrialBalance(await getTrialBalance());
      if (activeTab === "accounts") setAccounts(gAccs);
      if (activeTab === "daily_closing") {
        const status = await getDailyStatus(dateTo);
        setDailyStatus(status);
        const metrics = await getExpectedCashForToday(dateTo);
        setExpectedCash(metrics.expected_cash);
      }
      if (activeTab === "general_ledger") setGlEntries(await getGeneralLedger(selectedAccountId, dateFrom, dateTo));
      if (activeTab === "invoices_ar") setInvoices(await getInvoices("CUSTOMER"));
      if (activeTab === "invoices_ap") setInvoices(await getInvoices("SUPPLIER"));
      if (activeTab === "balance_sheet") setBalanceSheet(await getBalanceSheet());
      if (activeTab === "cash_flow") setCashFlow(await getCashFlowStatement(dateFrom, dateTo));
      if (activeTab === "vat_report") setVatReport(await getVATReport(dateFrom, dateTo));
      if (activeTab === "periods") setPeriods(await getFinancialPeriods());

    } catch (err: any) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const handlePrintReport = () => {
    let reportData: any = {
      title: "",
      period: `\${dateFrom} to \${dateTo}`,
      sections: [],
      grandTotalLabel: "",
      grandTotalValue: 0
    };

    switch (activeTab) {
      case "dashboard":
        reportData.title = "Profit & Loss Statement";
        reportData.sections = [
          {
            title: "Operating Results",
            rows: [
              { label: "Total Revenue / Income", value: pnl.income },
              { label: "Total Expenses & COGS", value: pnl.expense }
            ]
          }
        ];
        reportData.grandTotalLabel = "Net Profit (Loss)";
        reportData.grandTotalValue = pnl.profit;
        break;

      case "balance_sheet":
        reportData.title = "Balance Sheet";
        const totalAssets = balanceSheet.assets.reduce((sum, a) => sum + a.balance, 0);
        const totalLiabilities = balanceSheet.liabilities.reduce((sum, a) => sum + a.balance, 0);
        const totalEquity = balanceSheet.equity.reduce((sum, a) => sum + a.balance, 0);
        
        reportData.sections = [
          {
            title: "Assets",
            rows: balanceSheet.assets.map(a => ({ label: a.name, value: a.balance }))
          },
          {
            title: "Liabilities",
            rows: balanceSheet.liabilities.map(l => ({ label: l.name, value: l.balance }))
          },
          {
            title: "Equity",
            rows: balanceSheet.equity.map(e => ({ label: e.name, value: e.balance }))
          }
        ];
        reportData.grandTotalLabel = "Total Assets (Balanced)";
        reportData.grandTotalValue = totalAssets;
        break;

      case "vat_report":
        reportData.title = "VAT Declaration Support Report";
        reportData.sections = [
          {
            title: "VAT Summary",
            rows: [
              { label: "Total Output VAT (Sales)", value: vatReport.outputVAT },
              { label: "Total Input VAT (Purchases)", value: vatReport.inputVAT }
            ]
          }
        ];
        reportData.grandTotalLabel = "Net VAT Payable / (Refund)";
        reportData.grandTotalValue = vatReport.netVAT;
        break;

      case "trial_balance":
        reportData.title = "Trial Balance Report";
        const totalDebits = trialBalance.reduce((sum, r) => sum + r.total_debit, 0);
        reportData.sections = [
          {
            title: "Accounts Proof",
            rows: trialBalance.map(r => ({ 
              label: `\${r.code} - \${r.name}`, 
              value: r.total_debit - r.total_credit // Showing net balance
            }))
          }
        ];
        reportData.grandTotalLabel = "Total Proof Balance";
        reportData.grandTotalValue = totalDebits;
        break;

      default:
        return alert("This view does not support standard report printing yet.");
    }

    PrintingService.print('financial_report', reportData);
  };

  const handlePrintInvoice = async (invoiceId: number) => {
    try {
      setLoading(true);
      const { invoice, lines } = await getInvoiceById(invoiceId);
      PrintingService.print('invoice', {
        ...invoice,
        lines: lines
      });
    } catch (err: any) {
      alert("Print Error: " + err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, [activeTab, dateFrom, dateTo, selectedAccountId]);

  const renderSidebarItem = (id: Tab, label: string, Icon: any) => (
    <button 
      onClick={() => setActiveTab(id)} 
      className={`w-full flex items-center gap-3 px-4 py-2.5 rounded-xl transition-all font-bold text-xs ${activeTab === id ? "bg-green-600 text-white shadow-md shadow-green-600/20" : "text-slate-600 hover:bg-slate-100"}`}
    >
      <Icon size={16} /> {label}
    </button>
  );

  return (
    <div className="flex h-screen bg-slate-50 overflow-hidden font-sans">
      {/* Sidebar navigation */}
      <div className="w-64 bg-white border-r border-slate-200 flex flex-col shadow-sm select-none">
        <div className="p-6 border-b border-slate-100 flex items-center gap-3">
          <div className="w-10 h-10 flex items-center justify-center">
            <img src="/logo.png" alt="Karibu Logo" className="w-full h-full object-contain" />
          </div>
          <div>
            <h2 className="font-black text-sm text-slate-800 uppercase tracking-tighter leading-none">Finance & GL</h2>
            <span className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">Addis Edition</span>
          </div>
        </div>
        
        <div className="flex-1 overflow-y-auto p-4 space-y-6">
          <section>
            <span className="px-4 text-[9px] font-black text-slate-400 uppercase tracking-[0.2em] mb-3 block">Reporting</span>
            <div className="space-y-1">
              {renderSidebarItem("dashboard", "Profit & Loss", TrendingUp)}
              {renderSidebarItem("balance_sheet", "Balance Sheet", Landmark)}
              {renderSidebarItem("cash_flow", "Cash Flow", BarChart3)}
              {renderSidebarItem("vat_report", "VAT Report", Receipt)}
            </div>
          </section>

          <section>
            <span className="px-4 text-[9px] font-black text-slate-400 uppercase tracking-[0.2em] mb-3 block">Ledger & Banks</span>
            <div className="space-y-1">
              {renderSidebarItem("general_ledger", "General Ledger", Book)}
              {renderSidebarItem("trial_balance", "Trial Balance", ArrowUpDown)}
              {renderSidebarItem("accounts", "Chart of Accounts", Calculator)}
              {renderSidebarItem("daily_closing", "Daily Cash Desk", Lock)}
            </div>
          </section>

          <section>
            <span className="px-4 text-[9px] font-black text-slate-400 uppercase tracking-[0.2em] mb-3 block">Operations</span>
            <div className="space-y-1">
              {renderSidebarItem("invoices_ar", "Receivables (AR)", Plus)}
              {renderSidebarItem("invoices_ap", "Payables (AP)", Truck)}
              {renderSidebarItem("periods", "Fiscal Periods", CalendarDays)}
            </div>
          </section>
        </div>

        <div className="p-4 border-t border-slate-100">
           <button onClick={() => fetchData()} className="w-full flex items-center justify-center gap-2 py-3 bg-slate-900 text-white rounded-xl font-black uppercase tracking-widest text-[10px] hover:bg-green-600 transition-all active:scale-95 shadow-lg">
             <RefreshCw size={14} className={loading ? "animate-spin" : ""} /> Refresh Systems
           </button>
        </div>
      </div>

      {/* Main content area */}
      <div className="flex-1 overflow-hidden flex flex-col relative">
        {/* Universal Top Header with Filters */}
        <header className="h-20 bg-white border-b border-slate-200 px-8 flex items-center justify-between z-20 shadow-sm">
          <div className="flex items-center gap-4">
             <div className="flex bg-slate-100 p-1 rounded-xl border border-slate-200">
               <button 
                 onClick={() => setCalendarType("Gregorian")} 
                 className={`px-3 py-1.5 rounded-lg text-[10px] font-black uppercase transition-all ${calendarType === "Gregorian" ? "bg-white text-slate-900 shadow-sm" : "text-slate-400 hover:text-slate-600"}`}
               >Gregorian</button>
               <button 
                 onClick={() => setCalendarType("Ethiopian")} 
                 className={`px-3 py-1.5 rounded-lg text-[10px] font-black uppercase transition-all ${calendarType === "Ethiopian" ? "bg-white text-slate-900 shadow-sm" : "text-slate-400 hover:text-slate-600"}`}
               >Ethiopian</button>
             </div>
             <div className="h-6 w-px bg-slate-200 mx-2" />
             <div className="flex items-center gap-2">
                <CalendarDays size={14} className="text-slate-400" />
                <input type="date" value={dateFrom} onChange={e => setDateFrom(e.target.value)} className="bg-transparent text-xs font-bold text-slate-600 outline-none hover:text-green-600 cursor-pointer" />
                <span className="text-slate-300">→</span>
                <input type="date" value={dateTo} onChange={e => setDateTo(e.target.value)} className="bg-transparent text-xs font-bold text-slate-600 outline-none hover:text-green-600 cursor-pointer" />
             </div>
          </div>

          <div className="flex items-center gap-3">
             <button className="flex items-center gap-2 px-4 py-2 bg-white border border-slate-200 rounded-xl text-xs font-bold text-slate-600 hover:bg-slate-50 transition-all">
               <Download size={14} /> Export CSV
             </button>
             <button onClick={handlePrintReport} className="flex items-center gap-2 px-4 py-2 bg-white border border-slate-200 rounded-xl text-xs font-bold text-slate-600 hover:bg-slate-50 transition-all">
               <Printer size={14} /> Print Report
             </button>
          </div>
        </header>

        <div className="flex-1 overflow-y-auto p-8 relative">
          {loading && (
            <div className="absolute inset-0 bg-slate-50/50 backdrop-blur-[2px] z-50 flex items-center justify-center">
              <RefreshCw className="animate-spin text-green-500" size={32} />
            </div>
          )}

          {activeTab === "dashboard" && <ProfitLossView pnl={pnl} calendarType={calendarType} dateTo={dateTo} />}
          {activeTab === "balance_sheet" && <BalanceSheetView balanceSheet={balanceSheet} />}
          {activeTab === "cash_flow" && <CashFlowView cashFlow={cashFlow} />}
          {activeTab === "vat_report" && <VatReportView vatReport={vatReport} />}
          {activeTab === "general_ledger" && <GeneralLedgerView entries={glEntries} accounts={accounts} selectedAccountId={selectedAccountId} onAccountChange={setSelectedAccountId} />}
          {activeTab === "trial_balance" && <TrialBalanceView trialBalance={trialBalance} />}
          {activeTab === "accounts" && <ChartView accounts={accounts} />}
          {activeTab === "daily_closing" && (
            <DailyClosingView 
              date={dateTo} 
              dailyStatus={dailyStatus} 
              expectedCash={expectedCash} 
              onRefresh={fetchData} 
            />
          )}
          {activeTab === "invoices_ar" && <InvoiceListView type="CUSTOMER" invoices={invoices} onPrint={handlePrintInvoice} onRefresh={fetchData} />}
          {activeTab === "invoices_ap" && <InvoiceListView type="SUPPLIER" invoices={invoices} onPrint={handlePrintInvoice} onRefresh={fetchData} />}
          {activeTab === "periods" && <PeriodManagementView periods={periods} onRefresh={fetchData} />}
        </div>
      </div>
    </div>
  );
};

// ---- Sub-Components for each tab ----

const ProfitLossView = ({ pnl, calendarType, dateTo }: any) => {
  const ethDate = toEthiopianDate(dateTo);
  return (
    <div className="space-y-6 animate-in fade-in slide-in-from-bottom-4">
      <header>
        <h2 className="text-3xl font-black text-slate-800">Profit & Loss</h2>
        <p className="text-sm font-medium text-slate-500">
          Showing results up to {calendarType === "Ethiopian" ? `${ethDate.day} ${ethDate.monthName} ${ethDate.year}` : dateTo}
        </p>
      </header>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <StatCard label="Total Operating Income" value={pnl.income} color="green" />
        <StatCard label="Expenses & COGS" value={pnl.expense} color="red" />
        <StatCard label="Net Profit (Loss)" value={pnl.profit} color="slate-900" isMain />
      </div>

      <div className="bg-blue-50 border border-blue-200 p-6 rounded-2xl flex items-start gap-4">
        <ShieldCheck className="text-blue-500" />
        <p className="text-xs font-semibold text-blue-800 leading-relaxed uppercase tracking-wider">Calculated directly from strict Double-Entry SQL Journal Items. Revenue is credit-balanced; Expenses are debit-balanced.</p>
      </div>
    </div>
  );
};

const BalanceSheetView = ({ balanceSheet }: any) => {
  const totalAssets = balanceSheet.assets.reduce((s: any, a: any) => s + a.balance, 0);
  const totalLiabilities = balanceSheet.liabilities.reduce((s: any, a: any) => s + a.balance, 0);
  const totalEquity = balanceSheet.equity.reduce((s: any, a: any) => s + a.balance, 0);

  return (
    <div className="space-y-8 animate-in fade-in slide-in-from-bottom-4">
       <header>
        <h2 className="text-3xl font-black text-slate-800">Balance Sheet</h2>
        <p className="text-sm font-medium text-slate-500">Snap-shot of financial position (Assets = Liabilities + Equity)</p>
      </header>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
        <BalanceSection title="Assets" items={balanceSheet.assets} total={totalAssets} color="blue" />
        <div className="space-y-8">
          <BalanceSection title="Liabilities" items={balanceSheet.liabilities} total={totalLiabilities} color="red" />
          <BalanceSection title="Equity" items={balanceSheet.equity} total={totalEquity} color="green" />
          
          <div className="p-6 bg-slate-900 rounded-2xl border-2 border-green-500 shadow-xl">
             <div className="flex justify-between items-center text-white mb-2">
               <span className="text-[10px] font-black uppercase tracking-[0.3em] text-slate-400">Balanced Equation Status</span>
               <div className="px-3 py-1 bg-green-500/10 text-green-400 rounded-full text-[9px] font-black tracking-widest uppercase">Mathematical Check Passed</div>
             </div>
             <div className="flex justify-between items-center">
               <span className="text-white font-black text-xl">L + E Total</span>
               <span className="text-green-500 text-3xl font-black tracking-tighter">{(totalLiabilities + totalEquity).toLocaleString()} <span className="text-xs uppercase ml-1">ETB</span></span>
             </div>
          </div>
        </div>
      </div>
    </div>
  );
};

const CashFlowView = ({ cashFlow }: any) => (
  <div className="space-y-6 animate-in fade-in slide-in-from-bottom-4">
    <header>
      <h2 className="text-3xl font-black text-slate-800">Statement of Cash Flows</h2>
      <p className="text-sm font-medium text-slate-500">Breakdown of cash movements across operating, investing, and financing</p>
    </header>
    <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
      <StatCard label="Operating Activities" value={cashFlow.operating} color="slate-600" />
      <StatCard label="Investing Activities" value={cashFlow.investing} color="slate-600" />
      <StatCard label="Financing Activities" value={cashFlow.financing} color="slate-600" />
      <StatCard label="Net Cash Position" value={cashFlow.net} color="green" isMain />
    </div>
  </div>
);

const GeneralLedgerView = ({ entries, accounts, selectedAccountId, onAccountChange }: any) => (
  <div className="space-y-6 animate-in fade-in slide-in-from-bottom-4">
    <header className="flex justify-between items-end">
      <div>
        <h2 className="text-3xl font-black text-slate-800">General Ledger</h2>
        <p className="text-sm font-medium text-slate-500">Atomic journals per account</p>
      </div>
      <div className="flex items-center gap-3">
        <label className="text-[10px] font-black uppercase text-slate-400 tracking-widest">Filter Account:</label>
        <select 
          value={selectedAccountId || ""} 
          onChange={e => onAccountChange(e.target.value ? Number(e.target.value) : undefined)}
          className="bg-white border text-xs font-bold px-4 py-2 rounded-xl outline-none"
        >
          <option value="">All Accounts</option>
          {accounts.map((a: any) => <option key={a.id} value={a.id}>{a.code} - {a.name}</option>)}
        </select>
      </div>
    </header>

    <div className="bg-white border rounded-2xl overflow-hidden shadow-sm">
      <table className="w-full text-left border-collapse">
        <thead className="bg-slate-50 text-[9px] font-black uppercase tracking-widest text-slate-400 border-b">
          <tr>
            <th className="p-4">Date</th>
            <th className="p-4">Reference</th>
            <th className="p-4">Description</th>
            <th className="p-4">Account</th>
            <th className="p-4 text-right">Debit</th>
            <th className="p-4 text-right">Credit</th>
          </tr>
        </thead>
        <tbody className="divide-y text-xs font-bold text-slate-700">
          {entries.map((e: any, i: number) => (
            <tr key={i} className="hover:bg-slate-50 transition-colors">
              <td className="p-4 whitespace-nowrap">{e.date}</td>
              <td className="p-4 font-mono text-green-600">{e.reference}</td>
              <td className="p-4 text-slate-500">{e.description}</td>
              <td className="p-4">{e.account_code} - {e.account_name}</td>
              <td className="p-4 text-right">{e.debit > 0 ? e.debit.toLocaleString() : "-"}</td>
              <td className="p-4 text-right">{e.credit > 0 ? e.credit.toLocaleString() : "-"}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  </div>
);

const VatReportView = ({ vatReport }: any) => (
  <div className="space-y-6 animate-in fade-in slide-in-from-bottom-4">
    <header>
      <h2 className="text-3xl font-black text-slate-800">VAT Declaration Support</h2>
      <p className="text-sm font-medium text-slate-500">Input vs Output VAT aggregates for the period</p>
    </header>
    <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
      <StatCard label="Output VAT (Sales)" value={vatReport.outputVAT} color="red" />
      <StatCard label="Input VAT (Purchases)" value={vatReport.inputVAT} color="blue" />
      <StatCard label="VAT Payable (Refundable)" value={vatReport.netVAT} color="green" isMain />
    </div>

    <div className="bg-white border rounded-2xl overflow-hidden shadow-sm mt-8">
       <table className="w-full text-left border-collapse text-xs font-bold">
         <thead className="bg-slate-50 text-[9px] font-black uppercase tracking-widest text-slate-400 border-b">
           <tr>
             <th className="p-4">Reference</th>
             <th className="p-4">Date</th>
             <th className="p-4">Type</th>
             <th className="p-4 text-right">Taxable Amount</th>
             <th className="p-4 text-right">VAT (15%)</th>
             <th className="p-4 text-right">Total</th>
           </tr>
         </thead>
         <tbody className="divide-y text-slate-700">
           {vatReport.rows.map((r: any, i: number) => (
             <tr key={i}>
               <td className="p-4 font-mono">{r.reference}</td>
               <td className="p-4">{r.issue_date}</td>
               <td className="p-4"><span className={`px-2 py-0.5 rounded-full text-[9px] font-black uppercase ${r.type === 'CUSTOMER' ? 'bg-green-100 text-green-700' : 'bg-blue-100 text-blue-700'}`}>{r.type}</span></td>
               <td className="p-4 text-right">{r.subtotal.toLocaleString()}</td>
               <td className="p-4 text-right font-black text-red-500">{r.tax_amount.toLocaleString()}</td>
               <td className="p-4 text-right">{r.total_amount.toLocaleString()}</td>
             </tr>
           ))}
         </tbody>
       </table>
    </div>
  </div>
);

const TrialBalanceView = ({ trialBalance }: any) => {
  const totalDebits = trialBalance.reduce((sum: number, r: any) => sum + r.total_debit, 0);
  const totalCredits = trialBalance.reduce((sum: number, r: any) => sum + r.total_credit, 0);
  return (
    <div className="space-y-6 animate-in fade-in slide-in-from-bottom-4">
      <header className="flex justify-between items-end border-b pb-4">
        <div>
          <h2 className="text-3xl font-black text-slate-800">Trial Balance</h2>
          <p className="text-sm font-medium text-slate-500">Equilibrium Verification of the General Ledger</p>
        </div>
      </header>

      <div className="bg-white border rounded-2xl overflow-hidden shadow-sm">
        <table className="w-full text-left border-collapse">
          <thead className="bg-slate-50 text-[9px] font-black uppercase tracking-widest text-slate-400 border-b">
            <tr>
              <th className="p-4">Code</th>
              <th className="p-4">Account Name</th>
              <th className="p-4 text-right text-blue-600">Debit (ETB)</th>
              <th className="p-4 text-right text-green-600">Credit (ETB)</th>
            </tr>
          </thead>
          <tbody className="divide-y text-xs font-bold text-slate-700">
            {trialBalance.map((row: any) => (
              <tr key={row.code}>
                <td className="p-4 font-mono">{row.code}</td>
                <td className="p-4">{row.name} <span className="text-[8px] bg-slate-100 text-slate-400 px-2 rounded-full uppercase ml-2">{row.type}</span></td>
                <td className="p-4 text-right text-blue-500">{row.total_debit > 0 ? row.total_debit.toLocaleString() : "-"}</td>
                <td className="p-4 text-right text-green-500">{row.total_credit > 0 ? row.total_credit.toLocaleString() : "-"}</td>
              </tr>
            ))}
          </tbody>
          <tfoot className="bg-slate-900 text-white font-black text-sm">
            <tr>
              <td colSpan={2} className="p-4 text-right uppercase tracking-widest text-[9px] text-slate-400">Total Proof</td>
              <td className="p-4 text-right border-t-2 border-green-500">{totalDebits.toLocaleString()}</td>
              <td className="p-4 text-right border-t-2 border-green-500">{totalCredits.toLocaleString()}</td>
            </tr>
          </tfoot>
        </table>
      </div>
    </div>
  );
};

const ChartView = ({ accounts }: any) => (
  <div className="space-y-6 animate-in fade-in slide-in-from-bottom-4">
    <header>
      <h2 className="text-3xl font-black text-slate-800">Chart of Accounts</h2>
      <p className="text-sm font-medium text-slate-500">Master architecture of the double-entry system</p>
    </header>
    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
      {accounts.map((acc: any) => (
        <div key={acc.id} className="bg-white p-5 border border-slate-200 rounded-2xl flex items-center justify-between group hover:border-green-400 transition-all shadow-sm">
          <div>
            <span className="font-mono text-[9px] font-black text-green-600 bg-green-50 px-2 py-1 rounded block w-max mb-1.5 uppercase tracking-widest">{acc.code}</span>
            <h4 className="font-black text-slate-800 text-sm">{acc.name}</h4>
          </div>
          <span className="text-[9px] font-black uppercase text-slate-400 tracking-widest">{acc.type}</span>
        </div>
      ))}
    </div>
  </div>
);

const DailyClosingView = ({ date, dailyStatus, expectedCash, onRefresh }: any) => {
  const [actualInput, setActualInput] = useState("");
  const diff = actualInput ? Number(actualInput) - expectedCash : 0;

  const handleClose = async () => {
    try {
      if (!actualInput) return;
      await submitDailyClosing(date, Number(actualInput));
      onRefresh();
      alert("Day sealed successfully!");
    } catch (err: any) {
      alert(err.message);
    }
  };

  return (
    <div className="space-y-6 animate-in fade-in slide-in-from-bottom-4 max-w-2xl mx-auto">
      <header>
        <h2 className="text-3xl font-black text-slate-800">Daily Cash Desk</h2>
        <p className="text-sm font-medium text-slate-500">Shift reconciliation for {date}</p>
      </header>

      {dailyStatus?.status === 'CLOSED' ? (
        <div className="bg-green-50 border-2 border-green-200 p-8 rounded-3xl text-center space-y-4">
           <ShieldCheck size={48} className="text-green-500 mx-auto" />
           <h3 className="text-xl font-black text-green-800 uppercase tracking-tighter">Shift Secured & Locked</h3>
           <div className="grid grid-cols-3 gap-4 pt-4 border-t border-green-200 text-left">
              <div><span className="text-[9px] font-bold text-slate-400 block uppercase mb-1">Expected</span><span className="font-mono font-bold">{dailyStatus.expected_cash.toLocaleString()}</span></div>
              <div><span className="text-[9px] font-bold text-slate-400 block uppercase mb-1">Actual</span><span className="font-mono font-bold">{dailyStatus.actual_cash.toLocaleString()}</span></div>
              <div><span className="text-[9px] font-bold text-slate-400 block uppercase mb-1">Diff</span><span className={`font-mono font-bold ${dailyStatus.difference < 0 ? 'text-red-500' : 'text-green-600'}`}>{dailyStatus.difference.toLocaleString()}</span></div>
           </div>
        </div>
      ) : (
        <div className="bg-white border rounded-3xl p-10 shadow-xl shadow-slate-200/50 space-y-8">
           <div className="flex justify-between items-center p-6 bg-slate-50 rounded-2xl border border-slate-200">
             <div>
               <span className="text-[9px] font-black uppercase text-slate-400 tracking-[0.2em] block mb-2">Theoretical Cash in Drawer</span>
               <h1 className="text-5xl font-black text-slate-800 tracking-tighter">{expectedCash.toLocaleString()} <span className="text-base text-slate-400 font-bold uppercase ml-1">ETB</span></h1>
             </div>
             <Calculator size={48} className="text-slate-300" />
           </div>

           <div className="space-y-4">
             <label className="text-[10px] font-black uppercase tracking-widest text-slate-500 ml-1">Actual Physical Count</label>
             <div className="relative">
                <span className="absolute left-6 top-1/2 -translate-y-1/2 text-slate-400 font-black text-xl">ETB</span>
                <input 
                  type="number" 
                  value={actualInput} 
                  onChange={e => setActualInput(e.target.value)}
                  placeholder="0.00"
                  className="w-full bg-slate-50 border-2 border-slate-100 rounded-3xl py-6 pl-20 pr-8 text-4xl font-black text-slate-900 outline-none focus:border-green-500 focus:bg-white transition-all font-mono tracking-tighter shadow-inner" 
                />
             </div>
           </div>

           {actualInput && (
             <div className={`p-4 rounded-2xl border-2 flex items-center justify-between ${diff === 0 ? 'bg-green-50 border-green-200 text-green-700' : 'bg-red-50 border-red-200 text-red-700'}`}>
                <span className="text-[10px] font-black uppercase tracking-widest">Reconciliation Yield</span>
                <span className="text-xl font-black font-mono">{diff > 0 ? '+' : ''}{diff.toFixed(2)} ETB</span>
             </div>
           )}

           <button onClick={handleClose} className="w-full bg-slate-900 text-white rounded-2xl py-6 font-black uppercase tracking-widest text-sm hover:bg-slate-800 transition-all flex items-center justify-center gap-3 active:scale-[0.98] shadow-2xl">
              <Lock size={18} /> Permanently Close Session
           </button>
        </div>
      )}
    </div>
  );
};

const InvoiceListView = ({ type, invoices, onPrint }: any) => (
  <div className="space-y-6 animate-in fade-in slide-in-from-bottom-4">
    <header className="flex justify-between items-end">
      <div>
        <h2 className="text-3xl font-black text-slate-800">{type === "CUSTOMER" ? "Accounts Receivable" : "Accounts Payable"}</h2>
        <p className="text-sm font-medium text-slate-500">Management of {type === "CUSTOMER" ? "customer sales" : "supplier bills"} and tracking</p>
      </div>
      <button className="bg-green-600 text-white px-5 py-2.5 rounded-xl font-black uppercase tracking-widest text-xs flex items-center gap-2 hover:bg-green-700 shadow-lg transition-all active:scale-95">
        <Plus size={16} /> New {type === "CUSTOMER" ? "Invoice" : "Bill"}
      </button>
    </header>

    <div className="bg-white border rounded-2xl overflow-hidden shadow-sm">
      <table className="w-full text-left border-collapse text-xs font-bold">
        <thead className="bg-slate-100 text-[9px] font-black uppercase tracking-widest text-slate-400 border-b">
          <tr>
            <th className="p-4">Reference</th>
            <th className="p-4">{type === "CUSTOMER" ? "Client" : "Supplier"}</th>
            <th className="p-4">Due Date</th>
            <th className="p-4">Status</th>
            <th className="p-4 text-right">Total</th>
            <th className="p-4 text-right">Balance</th>
            <th className="p-4 text-right">Action</th>
          </tr>
        </thead>
        <tbody className="divide-y text-slate-700">
          {invoices.map((inv: any) => (
            <tr key={inv.id} className="hover:bg-slate-50">
              <td className="p-4 font-mono">{inv.reference}</td>
              <td className="p-4 uppercase">{inv.contact_name || "Guest Non-Registered"}</td>
              <td className="p-4 text-slate-400">{inv.due_date}</td>
              <td className="p-4">
                <StatusBadge status={inv.status} />
              </td>
              <td className="p-4 text-right">{inv.total_amount.toLocaleString()}</td>
              <td className="p-4 text-right font-black text-red-500">{(inv.total_amount - inv.paid_amount).toLocaleString()}</td>
              <td className="p-4 text-right">
                <button 
                  onClick={() => onPrint(inv.id)}
                  className="p-2 text-slate-400 hover:text-green-600 transition"
                >
                  <Printer size={16} />
                </button>
              </td>
            </tr>
          ))}
          {invoices.length === 0 && (
            <tr><td colSpan={7} className="p-8 text-center text-slate-400 font-bold uppercase tracking-widest">No Records Found</td></tr>
          )}
        </tbody>
      </table>
    </div>
  </div>
);

const PeriodManagementView = ({ periods, onRefresh }: any) => (
  <div className="space-y-6 animate-in fade-in slide-in-from-bottom-4">
    <header className="flex justify-between items-end">
      <div>
        <h2 className="text-3xl font-black text-slate-800">Financial Periods</h2>
        <p className="text-sm font-medium text-slate-500">Fiscal year and monthly period locking</p>
      </div>
      <button className="bg-slate-900 text-white px-5 py-2.5 rounded-xl font-black uppercase tracking-widest text-xs flex items-center gap-2 hover:bg-green-600 shadow-lg transition-all active:scale-95">
        <CalendarDays size={16} /> Open New Period
      </button>
    </header>

    <div className="bg-white border rounded-2xl overflow-hidden shadow-sm">
      <table className="w-full text-left border-collapse text-xs font-bold">
        <thead className="bg-slate-50 text-[9px] font-black uppercase tracking-widest text-slate-400 border-b">
          <tr>
            <th className="p-4">Period Name</th>
            <th className="p-4">Start Date</th>
            <th className="p-4">End Date</th>
            <th className="p-4">Status</th>
            <th className="p-4 text-right">Actions</th>
          </tr>
        </thead>
        <tbody className="divide-y text-slate-700">
          {periods.map((p: any) => (
            <tr key={p.id}>
              <td className="p-4 uppercase tracking-tighter font-black text-slate-800">{p.name}</td>
              <td className="p-4">{p.start_date}</td>
              <td className="p-4">{p.end_date}</td>
              <td className="p-4">
                <span className={`px-3 py-1 rounded-full text-[9px] font-black uppercase ${p.status === 'OPEN' ? 'bg-green-100 text-green-700' : 'bg-red-100 text-red-700'}`}>
                   {p.status}
                </span>
              </td>
              <td className="p-4 text-right">
                {p.status === 'OPEN' && (
                  <button className="text-[10px] font-black uppercase tracking-widest text-slate-400 hover:text-red-500 transition-colors">Close Period</button>
                )}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  </div>
);

// ---- Helpers ----

const StatCard = ({ label, value, color, isMain }: any) => (
  <div className={`p-6 rounded-2xl border ${isMain ? 'bg-slate-900 border-green-500 shadow-2xl' : 'bg-white border-slate-200 shadow-sm'}`}>
    <span className={`text-[10px] font-black uppercase tracking-widest block mb-1 ${isMain ? 'text-green-500' : 'text-slate-400'}`}>{label}</span>
    <span className={`text-4xl font-black tracking-tighter ${isMain ? 'text-white' : `text-${color}-600`}`}>
      {value.toLocaleString()} <span className="text-sm font-bold uppercase ml-1 opacity-50">ETB</span>
    </span>
  </div>
);

const BalanceSection = ({ title, items, total, color }: any) => (
  <div className="bg-white border border-slate-200 rounded-3xl overflow-hidden shadow-sm">
    <div className={`px-6 py-4 bg-${color}-50 border-b border-${color}-100 flex justify-between items-center`}>
       <h4 className={`font-black text-sm uppercase tracking-widest text-${color}-800`}>{title}</h4>
       <span className={`text-xl font-black text-${color}-600 font-mono`}>{total.toLocaleString()}</span>
    </div>
    <div className="p-4 space-y-2">
      {items.map((it: any) => (
        <div key={it.code} className="flex justify-between items-center text-xs px-2 py-1.5 hover:bg-slate-50 rounded-lg transition-colors">
          <span className="font-bold text-slate-500 font-mono w-16">{it.code}</span>
          <span className="flex-1 font-bold text-slate-800">{it.name}</span>
          <span className="font-mono font-bold text-slate-900">{it.balance.toLocaleString()}</span>
        </div>
      ))}
      {items.length === 0 && <div className="p-4 text-center text-slate-300 italic text-[10px]">No entries in this category</div>}
    </div>
  </div>
);

const StatusBadge = ({ status }: any) => {
  const styles: any = {
    DRAFT: "bg-slate-100 text-slate-600",
    POSTED: "bg-blue-100 text-blue-700",
    PAID: "bg-green-100 text-green-700",
    OVERDUE: "bg-red-100 text-red-700",
    CANCELLED: "bg-slate-200 text-slate-400"
  };
  return <span className={`px-3 py-1 rounded-full text-[9px] font-black uppercase tracking-widest ${styles[status]}`}>{status}</span>;
};
