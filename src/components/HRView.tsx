import React, { useState, useEffect } from "react";
import { 
  Users, Clock, CalendarDays, DollarSign, CheckCircle2, XCircle, 
  UserPlus, Play, PieChart, RefreshCw, Filter, Printer, Download, Plus, ShieldCheck
} from "lucide-react";
import { 
  getEmployees, getDepartments, createEmployee,
  getAttendanceReport, getTimeOffRequests, approveTimeOff, 
  processPayroll, getPayrollHistory,
  Employee, Department, Attendance, TimeOffRequest
} from "../services/hrService";
import PrintingService from "../utils/printingService";

type Tab = "dashboard" | "employees" | "attendance" | "timeoff" | "payroll";

export const HRView: React.FC = () => {
  const [activeTab, setActiveTab] = useState<Tab>("dashboard");
  const [loading, setLoading] = useState(false);
  
  // Data States
  const [employees, setEmployees] = useState<Employee[]>([]);
  const [departments, setDepartments] = useState<Department[]>([]);
  const [attendance, setAttendance] = useState<(Attendance & {first_name: string, last_name: string})[]>([]);
  const [timeOff, setTimeOff] = useState<(TimeOffRequest & {first_name: string, last_name: string})[]>([]);
  const [payrollHistory, setPayrollHistory] = useState<any[]>([]);

  // Filter States
  const [selectedDeptId, setSelectedDeptId] = useState<number | null>(null);
  const [dateFrom, setDateFrom] = useState(new Date(new Date().getFullYear(), new Date().getMonth(), 1).toISOString().split('T')[0]);
  const [dateTo, setDateTo] = useState(new Date().toISOString().split('T')[0]);

  const fetchData = async () => {
    setLoading(true);
    try {
      const [emp, dept, att, to, pay] = await Promise.all([
        getEmployees(),
        getDepartments(),
        getAttendanceReport(),
        getTimeOffRequests(),
        getPayrollHistory()
      ]);
      setEmployees(emp);
      setDepartments(dept);
      setAttendance(att);
      setTimeOff(to);
      setPayrollHistory(pay);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, [selectedDeptId, dateFrom, dateTo]);

  const handleRunPayroll = async () => {
    if (!confirm("Run payroll for current cycle? This will post Journal Entries to Accounting.")) return;
    try {
      setLoading(true);
      await processPayroll(dateFrom, dateTo);
      alert("Payroll processed and entries posted.");
      await fetchData();
    } catch (err: any) {
      alert("Payroll Error: " + err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="flex h-screen bg-slate-50 overflow-hidden font-sans">
      {/* Refined Sidebar */}
      <aside className="w-64 bg-white border-r border-slate-200 flex flex-col shadow-sm select-none z-10">
        <div className="p-6 border-b border-slate-100 flex items-center gap-3">
          <div className="w-10 h-10 flex items-center justify-center">
            <img src="/logo.png" alt="Logo" className="w-full h-full object-contain" />
          </div>
          <div>
            <h2 className="font-black text-sm text-slate-800 uppercase tracking-tighter leading-none italic">HR Center</h2>
            <span className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">Addis Edition</span>
          </div>
        </div>

        <nav className="flex-1 overflow-y-auto p-4 space-y-6">
           <section>
              <span className="px-4 text-[9px] font-black text-slate-400 uppercase tracking-[0.2em] mb-3 block">Main Operations</span>
              <div className="space-y-1">
                 {[
                    { id: "dashboard", label: "Overview", icon: PieChart },
                    { id: "employees", label: "Staff Directory", icon: Users },
                    { id: "attendance", label: "Attendance Log", icon: Clock },
                 ].map(item => (
                    <button 
                      key={item.id}
                      onClick={() => setActiveTab(item.id as Tab)}
                      className={`w-full flex items-center gap-3 px-4 py-2.5 rounded-xl transition-all font-bold text-xs ${activeTab === item.id ? "bg-blue-600 text-white shadow-md shadow-blue-600/20" : "text-slate-600 hover:bg-slate-100"}`}
                    >
                      <item.icon size={16} /> {item.label}
                    </button>
                 ))}
              </div>
           </section>

           <section>
              <span className="px-4 text-[9px] font-black text-slate-400 uppercase tracking-[0.2em] mb-3 block">Finance & Leave</span>
              <div className="space-y-1">
                 {[
                    { id: "payroll", label: "Payroll Control", icon: DollarSign },
                    { id: "timeoff", label: "Time Off Requests", icon: CalendarDays },
                 ].map(item => (
                    <button 
                      key={item.id}
                      onClick={() => setActiveTab(item.id as Tab)}
                      className={`w-full flex items-center gap-3 px-4 py-2.5 rounded-xl transition-all font-bold text-xs ${activeTab === item.id ? "bg-blue-600 text-white shadow-md shadow-blue-600/20" : "text-slate-600 hover:bg-slate-100"}`}
                    >
                      <item.icon size={16} /> {item.label}
                    </button>
                 ))}
              </div>
           </section>
        </nav>

        <div className="p-4 border-t border-slate-100">
           <button onClick={fetchData} className="w-full flex items-center justify-center gap-2 py-3 bg-slate-900 text-white rounded-xl font-black uppercase tracking-widest text-[10px] hover:bg-blue-600 transition-all">
             <RefreshCw size={14} className={loading ? "animate-spin" : ""} /> Sync Data
           </button>
        </div>
      </aside>

      {/* Main Content Area */}
      <div className="flex-1 overflow-hidden flex flex-col relative">
        {/* Modern Top Header with Filters */}
        <header className="h-20 bg-white border-b border-slate-200 px-8 flex items-center justify-between z-20 shadow-sm">
           <div className="flex items-center gap-6">
              <div className="flex items-center gap-3 bg-slate-50 border border-slate-200 px-4 py-2 rounded-xl">
                 <Filter size={14} className="text-slate-400" />
                 <select 
                    value={selectedDeptId || ""} 
                    onChange={e => setSelectedDeptId(e.target.value ? Number(e.target.value) : null)}
                    className="bg-transparent text-xs font-black uppercase tracking-tight text-slate-600 outline-none cursor-pointer"
                 >
                    <option value="">All Departments</option>
                    {departments.map(d => <option key={d.id} value={d.id}>{d.name}</option>)}
                 </select>
              </div>

              <div className="h-6 w-px bg-slate-200" />

              <div className="flex items-center gap-2">
                 <CalendarDays size={14} className="text-slate-400" />
                 <input type="date" value={dateFrom} onChange={e => setDateFrom(e.target.value)} className="bg-transparent text-xs font-bold text-slate-600 outline-none" />
                 <span className="text-slate-300">→</span>
                 <input type="date" value={dateTo} onChange={e => setDateTo(e.target.value)} className="bg-transparent text-xs font-bold text-slate-600 outline-none" />
              </div>
           </div>

           <div className="flex items-center gap-3">
              <button className="flex items-center gap-2 px-4 py-2 bg-white border border-slate-200 rounded-xl text-xs font-bold text-slate-600 hover:bg-slate-50 transition-all">
                <Download size={14} /> Export
              </button>
              <button className="flex items-center gap-2 px-4 py-2 bg-white border border-slate-200 rounded-xl text-xs font-bold text-slate-600 hover:bg-slate-50 transition-all">
                <Printer size={14} /> Print
              </button>
           </div>
        </header>

        {/* Viewport content */}
        <div className="flex-1 overflow-y-auto p-8 relative scroll-smooth">
           {loading && (
             <div className="absolute inset-x-0 top-0 h-1 bg-blue-600 animate-pulse z-30" />
           )}

           <div className="max-w-7xl mx-auto space-y-8">
              {activeTab === "dashboard" && <HRDashboard employees={employees} timeOff={timeOff} />}
              {activeTab === "employees" && (
                <EmployeeManager 
                  employees={employees} 
                  departments={departments} 
                  deptFilter={selectedDeptId}
                  onRefresh={fetchData} 
                />
              )}
              {activeTab === "attendance" && (
                <AttendanceLog 
                    attendance={attendance} 
                    deptFilter={selectedDeptId} 
                    dateFrom={dateFrom}
                    dateTo={dateTo}
                />
              )}
              {activeTab === "payroll" && (
                <PayrollCenter 
                  history={payrollHistory} 
                  onRun={handleRunPayroll} 
                  loading={loading}
                />
              )}
              {activeTab === "timeoff" && (
                <TimeOffManager 
                  requests={timeOff} 
                  onRefresh={fetchData} 
                />
              )}
           </div>
        </div>
      </div>
    </div>
  );
};

// --- Modern Sub-Components ---

const HRDashboard = ({ employees, timeOff }: any) => {
  const activeStaff = employees.filter((e: any) => e.status === 'ACTIVE').length;
  const pendingLeave = timeOff.filter((t: any) => t.status === 'PENDING').length;

  return (
    <div className="space-y-8 animate-in fade-in slide-in-from-bottom-4 duration-500">
      <header>
        <h1 className="text-4xl font-black text-slate-900 tracking-tighter uppercase italic leading-none">Human Resources</h1>
        <p className="text-slate-500 font-medium mt-2">Operational staff overview and critical pending actions.</p>
      </header>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
         <StatCard label="Total Active Assets" value={activeStaff} color="blue" description="Full-time staff registered" />
         <StatCard label="Pending Action Leave" value={pendingLeave} color="orange" description="Requires immediate approval" />
         <div className="bg-slate-900 p-8 rounded-[32px] border border-blue-500 shadow-2xl flex flex-col justify-between">
            <span className="text-[10px] font-black text-blue-400 uppercase tracking-widest">System Status</span>
            <div className="flex items-center gap-4 text-white">
               <ShieldCheck size={32} className="text-green-500" />
               <h3 className="text-xl font-black italic uppercase tracking-tighter">Personnel Secure</h3>
            </div>
         </div>
      </div>
    </div>
  );
};

const EmployeeManager = ({ employees, departments, deptFilter, onRefresh }: any) => {
  const [showAdd, setShowAdd] = useState(false);
  const [newEmp, setNewEmp] = useState({
    employee_code: "", first_name: "", last_name: "", position: "", 
    department_id: "" as unknown as number, hire_date: new Date().toISOString().split('T')[0], salary_base: 0
  });

  const handleAddEmployee = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await createEmployee(newEmp);
      setShowAdd(false);
      onRefresh();
    } catch (err: any) {
      alert(err?.message || "Error adding employee");
    }
  };

  const filtered = deptFilter 
    ? employees.filter((e: any) => e.department_id === deptFilter) 
    : employees;

  return (
    <div className="space-y-6 animate-in fade-in slide-in-from-bottom-4 duration-500">
      <div className="flex justify-between items-end">
         <h2 className="text-2xl font-black text-slate-800 tracking-tighter uppercase italic">Staff Directory</h2>
         <button 
           onClick={() => setShowAdd(!showAdd)}
           className="bg-blue-600 text-white px-6 py-3 rounded-xl text-[10px] font-black uppercase tracking-widest shadow-lg shadow-blue-600/20 hover:scale-105 active:scale-95 transition-all flex items-center gap-2"
         >
           <UserPlus size={16} /> {showAdd ? "Cancel Registration" : "Register New Talent"}
         </button>
      </div>

      {showAdd && (
        <form onSubmit={handleAddEmployee} className="bg-white p-8 rounded-[32px] border-2 border-blue-100 shadow-xl grid grid-cols-1 md:grid-cols-2 gap-6 animate-in zoom-in-95 duration-300">
          <div className="space-y-2">
            <label className="text-[10px] font-black uppercase tracking-widest text-slate-400 ml-1">Employee Code</label>
            <input required placeholder="EMP001" className="w-full p-4 bg-slate-50 border border-slate-200 rounded-2xl font-bold" value={newEmp.employee_code} onChange={e => setNewEmp({...newEmp, employee_code: e.target.value})} />
          </div>
          <div className="space-y-2">
            <label className="text-[10px] font-black uppercase tracking-widest text-slate-400 ml-1">First Name</label>
            <input required placeholder="John" className="w-full p-4 bg-slate-50 border border-slate-200 rounded-2xl font-bold" value={newEmp.first_name} onChange={e => setNewEmp({...newEmp, first_name: e.target.value})} />
          </div>
          <div className="space-y-2">
            <label className="text-[10px] font-black uppercase tracking-widest text-slate-400 ml-1">Last Name</label>
            <input required placeholder="Doe" className="w-full p-4 bg-slate-50 border border-slate-200 rounded-2xl font-bold" value={newEmp.last_name} onChange={e => setNewEmp({...newEmp, last_name: e.target.value})} />
          </div>
          <div className="space-y-2">
            <label className="text-[10px] font-black uppercase tracking-widest text-slate-400 ml-1">Position</label>
            <input required placeholder="Front Desk" className="w-full p-4 bg-slate-50 border border-slate-200 rounded-2xl font-bold" value={newEmp.position} onChange={e => setNewEmp({...newEmp, position: e.target.value})} />
          </div>
          <div className="space-y-2">
            <label className="text-[10px] font-black uppercase tracking-widest text-slate-400 ml-1">Department</label>
            <select required className="w-full p-4 bg-slate-50 border border-slate-200 rounded-2xl font-bold" value={newEmp.department_id} onChange={e => setNewEmp({...newEmp, department_id: Number(e.target.value)})}>
              <option value="" disabled>Select Department</option>
              {departments.map((d: any) => <option key={d.id} value={d.id}>{d.name}</option>)}
            </select>
          </div>
          <div className="space-y-2">
            <label className="text-[10px] font-black uppercase tracking-widest text-slate-400 ml-1">Base Salary (ETB)</label>
            <input required type="number" placeholder="5000" className="w-full p-4 bg-slate-50 border border-slate-200 rounded-2xl font-bold" value={newEmp.salary_base || ""} onChange={e => setNewEmp({...newEmp, salary_base: Number(e.target.value)})} />
          </div>
          <button type="submit" className="md:col-span-2 py-5 bg-slate-900 text-white font-black uppercase tracking-[0.2em] text-xs rounded-2xl hover:bg-blue-600 transition-all shadow-lg active:scale-95">Complete Registration</button>
        </form>
      )}

      <div className="bg-white rounded-[32px] border border-slate-200 overflow-hidden shadow-sm">
         <table className="w-full text-left">
            <thead className="bg-slate-50 text-[10px] font-black uppercase tracking-widest text-slate-400 border-b">
               <tr>
                  <th className="p-6">Code</th>
                  <th className="p-6">Full Name</th>
                  <th className="p-6">Position / Dept</th>
                  <th className="p-6">Core Salary</th>
                  <th className="p-6">Status</th>
                  <th className="p-6 text-right">Action</th>
               </tr>
            </thead>
            <tbody className="divide-y text-sm font-bold text-slate-600">
               {filtered.map((emp: any) => (
                  <tr key={emp.id} className="hover:bg-slate-50 transition-all">
                     <td className="p-6 font-mono text-xs text-blue-600">{emp.employee_code}</td>
                     <td className="p-6">
                        <div className="flex items-center gap-3">
                           <div className="w-8 h-8 rounded-full bg-slate-100 flex items-center justify-center text-[10px] font-black text-slate-400">
                              {emp.first_name[0]}{emp.last_name[0]}
                           </div>
                           <span className="text-slate-900 font-black italic uppercase tracking-tighter">{emp.first_name} {emp.last_name}</span>
                        </div>
                     </td>
                     <td className="p-6">
                        <div className="text-slate-800">{emp.position}</div>
                        <div className="text-[10px] font-black uppercase text-slate-400 tracking-widest">{emp.department_name}</div>
                     </td>
                     <td className="p-6 font-mono">{emp.salary_base.toLocaleString()} <span className="opacity-40">ETB</span></td>
                     <td className="p-6">
                        <span className={`px-3 py-1 rounded-full text-[9px] font-black uppercase tracking-widest ${emp.status === 'ACTIVE' ? 'bg-green-100 text-green-700' : 'bg-red-100 text-red-700'}`}>
                           {emp.status}
                        </span>
                     </td>
                     <td className="p-6 text-right">
                        <button className="p-2 text-slate-300 hover:text-blue-600 transition-colors"><Plus size={18} /></button>
                     </td>
                  </tr>
               ))}
            </tbody>
         </table>
      </div>
    </div>
  );
};

const AttendanceLog = ({ attendance, deptFilter }: any) => {
   const filtered = deptFilter 
    ? attendance.filter((a: any) => a.department_id === deptFilter) 
    : attendance;

   return (
      <div className="space-y-6 animate-in fade-in slide-in-from-bottom-4 duration-500">
         <h2 className="text-2xl font-black text-slate-800 tracking-tighter uppercase italic">Time Tracking Records</h2>
         <div className="bg-white rounded-[32px] border border-slate-200 overflow-hidden shadow-sm">
            <table className="w-full text-left">
               <thead className="bg-slate-50 text-[10px] font-black uppercase tracking-widest text-slate-400 border-b">
                  <tr>
                     <th className="p-6">Timestamp / Date</th>
                     <th className="p-6">Talent Name</th>
                     <th className="p-6">Duty Hours (In/Out)</th>
                     <th className="p-6">Status</th>
                  </tr>
               </thead>
               <tbody className="divide-y text-xs font-bold text-slate-700">
                  {filtered.map((a: any) => (
                     <tr key={a.id} className="hover:bg-slate-50">
                        <td className="p-6 font-mono font-black text-slate-400">{a.date}</td>
                        <td className="p-6 font-black uppercase italic tracking-tighter text-slate-900">{a.first_name} {a.last_name}</td>
                        <td className="p-6">
                           <div className="flex items-center gap-2">
                              <span className="bg-blue-50 px-2 py-1 rounded border border-blue-100 text-blue-600 font-mono tracking-tighter">{a.check_in_time || '--:--'}</span>
                              <span className="text-slate-300">→</span>
                              <span className="bg-slate-50 px-2 py-1 rounded border border-slate-100 text-slate-400 font-mono tracking-tighter">{a.check_out_time || '--:--'}</span>
                           </div>
                        </td>
                        <td className="p-6">
                           <span className={`px-3 py-1 rounded-full text-[9px] font-black uppercase tracking-widest ${a.status === 'PRESENT' ? 'bg-green-100 text-green-700' : 'bg-red-100 text-red-700'}`}>
                              {a.status}
                           </span>
                        </td>
                     </tr>
                  ))}
               </tbody>
            </table>
         </div>
      </div>
   );
};

const PayrollCenter = ({ history, onRun, loading }: any) => (
   <div className="space-y-10 animate-in fade-in slide-in-from-bottom-4 duration-500">
      <div className="bg-slate-900 p-12 rounded-[48px] text-white shadow-2xl relative overflow-hidden group">
         <div className="absolute top-0 right-0 p-12 opacity-5 scale-150 transition-transform group-hover:rotate-12">
            <DollarSign size={200} />
         </div>
         <div className="relative z-10 flex flex-col lg:flex-row lg:items-center justify-between gap-10">
            <div className="max-w-xl">
               <h2 className="text-5xl font-black tracking-tighter uppercase italic mb-6">Financial Payroll <br/> Execution</h2>
               <p className="text-white/60 font-medium leading-relaxed">Systematic calculation of net pay, deductions, and statutory levies. Atomic accounting entries are posted directly to the general ledger upon success.</p>
            </div>
            <button 
               onClick={onRun}
               disabled={loading}
               className="bg-blue-600 text-white px-10 py-6 rounded-3xl font-black uppercase tracking-[0.2em] text-[11px] hover:bg-blue-500 hover:-translate-y-2 transition-all active:scale-95 shadow-2xl shadow-blue-600/30 disabled:opacity-50 flex items-center gap-4"
            >
               {loading ? <RefreshCw className="animate-spin" /> : <Play size={20} />} Run Compensation Engine
            </button>
         </div>
      </div>

      <div className="space-y-6">
         <h3 className="text-xl font-black text-slate-800 uppercase italic tracking-tighter">Compensation Audit History</h3>
         <div className="bg-white rounded-[32px] border border-slate-200 overflow-hidden shadow-sm">
            <table className="w-full text-left">
               <thead className="bg-slate-50 text-[10px] font-black uppercase tracking-widest text-slate-400 border-b">
                  <tr>
                     <th className="p-6">Personnel</th>
                     <th className="p-6">Fiscal Period</th>
                     <th className="p-6">Computed Net</th>
                     <th className="p-6">Status</th>
                     <th className="p-6 text-right">Audit</th>
                  </tr>
               </thead>
               <tbody className="divide-y text-xs font-bold text-slate-700">
                  {history.map((p: any) => (
                     <tr key={p.id}>
                        <td className="p-6">
                           <div className="font-black uppercase tracking-tighter italic text-slate-900">{p.first_name} {p.last_name}</div>
                           <div className="text-[10px] font-black text-slate-400 uppercase tracking-widest">{p.position}</div>
                        </td>
                        <td className="p-6 font-mono text-xs">{p.period_start} to {p.period_end}</td>
                        <td className="p-6">
                           <span className="text-lg font-black text-blue-600">{p.net_salary.toLocaleString()}</span>
                           <span className="text-[9px] font-black text-slate-400 uppercase ml-1">ETB</span>
                        </td>
                        <td className="p-6">
                           <span className="bg-green-100 text-green-700 px-3 py-1 rounded-full text-[9px] font-black uppercase">Post / Paid</span>
                        </td>
                        <td className="p-6 text-right">
                           <button onClick={() => PrintingService.print('payroll_slip', p)} className="p-2 hover:text-blue-600 transition-colors"><Printer size={18} /></button>
                        </td>
                     </tr>
                  ))}
               </tbody>
            </table>
         </div>
      </div>
   </div>
);

const TimeOffManager = ({ requests, onRefresh }: any) => (
   <div className="space-y-6 animate-in fade-in slide-in-from-bottom-4 duration-500">
      <h2 className="text-2xl font-black text-slate-800 tracking-tighter uppercase italic">Time-Off Requests</h2>
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
         {requests.map((t: any) => (
            <div key={t.id} className="bg-white p-8 rounded-[32px] border border-slate-200 shadow-sm flex flex-col justify-between group hover:border-blue-400 transition-all">
               <div>
                  <div className="flex justify-between items-start mb-4">
                     <div>
                        <h4 className="text-lg font-black text-slate-900 italic uppercase tracking-tighter">{t.first_name} {t.last_name}</h4>
                        <span className="text-[10px] font-black text-blue-500 bg-blue-50 px-3 py-1 rounded-full uppercase tracking-widest">{t.type}</span>
                     </div>
                     <span className={`text-[9px] font-black px-3 py-1 rounded-full uppercase tracking-widest ${
                        t.status === 'PENDING' ? 'bg-orange-100 text-orange-600' :
                        t.status === 'APPROVED' ? 'bg-green-100 text-green-700' : 'bg-red-100 text-red-700'
                     }`}>
                        {t.status}
                     </span>
                  </div>
                  <p className="text-sm font-medium text-slate-500 flex items-center gap-2">
                     <CalendarDays size={14} /> {t.start_date} → {t.end_date}
                  </p>
               </div>
               
               {t.status === 'PENDING' && (
                  <div className="flex gap-3 mt-8 pt-6 border-t border-slate-100">
                     <button 
                        onClick={async () => { await approveTimeOff(t.id, 'APPROVED'); onRefresh(); }}
                        className="flex-1 bg-green-600 text-white py-3 rounded-2xl font-black uppercase text-[10px] tracking-widest hover:bg-green-700 shadow-lg shadow-green-600/10 transition-all active:scale-95 flex items-center justify-center gap-2"
                     >
                        <CheckCircle2 size={16} /> Approve
                     </button>
                     <button 
                         onClick={async () => { await approveTimeOff(t.id, 'REJECTED'); onRefresh(); }}
                        className="flex-1 border-2 border-slate-100 text-slate-400 py-3 rounded-2xl font-black uppercase text-[10px] tracking-widest hover:bg-red-50 hover:text-red-600 hover:border-red-100 transition-all active:scale-95 flex items-center justify-center gap-2"
                     >
                        <XCircle size={16} /> Decline
                     </button>
                  </div>
               )}
            </div>
         ))}
      </div>
   </div>
);

// --- Helpers ---

const StatCard = ({ label, value, color, description }: any) => (
  <div className="bg-white p-8 rounded-[32px] border border-slate-200 shadow-sm relative overflow-hidden group">
    <div className={`absolute top-0 right-0 p-6 opacity-5 transition-transform group-hover:scale-110`}>
       {label.includes('Leave') ? <CalendarDays size={48} /> : <Users size={48} />}
    </div>
    <span className="text-[10px] font-black text-slate-400 uppercase tracking-widest block mb-2">{label}</span>
    <div className="flex items-end gap-2 mb-4">
       <span className={`text-5xl font-black tracking-tighter text-slate-900`}>{value}</span>
       <span className="text-xs font-bold text-slate-400 uppercase pb-1.5">Personnel</span>
    </div>
    <p className="text-[10px] font-black text-slate-300 uppercase tracking-widest leading-none">{description}</p>
  </div>
);

const ShieldCheckIcon = ({ className, size }: any) => <ShieldCheck className={className} size={size} />;
