import React, { useState, useEffect } from "react";
import { UserCog, Shield, Settings as SettingsIcon, History, Database, Plus, Save, Trash2, Key, Globe, Layout, ShieldCheck, FileText, Download, Upload } from "lucide-react";
import { getSettings, updateSetting, getUsers, createUser, getRoles, getAuditLogs, SystemSetting, User, Role, AuditLog } from "../services/settingsService";

export const SettingsView: React.FC = () => {
  const [activeTab, setActiveTab] = useState<"users" | "config" | "ops" | "audit" | "maintenance">("users");
  const [settings, setSettings] = useState<SystemSetting[]>([]);
  const [users, setUsers] = useState<User[]>([]);
  const [roles, setRoles] = useState<Role[]>([]);
  const [auditLogs, setAuditLogs] = useState<AuditLog[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchData();
  }, [activeTab]);

  const fetchData = async () => {
    try {
      setLoading(true);
      if (activeTab === "config") setSettings(await getSettings());
      if (activeTab === "users") {
        const [u, r] = await Promise.all([getUsers(), getRoles()]);
        setUsers(u);
        setRoles(r);
      }
      if (activeTab === "audit") setAuditLogs(await getAuditLogs());
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="p-8 bg-slate-50 min-h-screen animate-in fade-in duration-500">
      <header className="mb-10">
        <h1 className="text-4xl font-black text-slate-900 tracking-tighter flex items-center gap-4 uppercase italic">
          <SettingsIcon className="text-blue-600" size={36} />
          Administration & Settings
        </h1>
        <p className="text-slate-500 font-medium">Control system access, global configurations, and review system audit trails</p>
      </header>

      <div className="flex gap-2 mb-10 overflow-x-auto pb-4 no-scrollbar">
        {[
          { id: "users", label: "Users & Access", icon: UserCog },
          { id: "config", label: "System Config", icon: Globe },
          { id: "ops", label: "Operations", icon: Layout },
          { id: "audit", label: "Audit Logs", icon: History },
          { id: "maintenance", label: "Maintenance", icon: Database },
        ].map(tab => (
          <button 
            key={tab.id}
            onClick={() => setActiveTab(tab.id as any)}
            className={`px-8 py-3.5 rounded-2xl text-[10px] font-black uppercase tracking-[0.2em] transition-all flex items-center gap-2 whitespace-nowrap shadow-sm border ${
              activeTab === tab.id 
                ? 'bg-slate-900 text-white border-slate-900 shadow-xl' 
                : 'bg-white text-slate-400 border-slate-200 hover:text-slate-600 hover:border-slate-300'
            }`}
          >
            <tab.icon size={16} />
            {tab.label}
          </button>
        ))}
      </div>

      {loading && activeTab !== "maintenance" && activeTab !== "ops" ? (
        <div className="flex items-center justify-center h-64">
           <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div>
        </div>
      ) : (
        <div className="animate-in slide-in-from-bottom-4 duration-500">
          {activeTab === "users" && <UserManager users={users} roles={roles} onUpdate={fetchData} />}
          {activeTab === "config" && <ConfigManager settings={settings} onUpdate={fetchData} />}
          {activeTab === "ops" && <OperationalSettings />}
          {activeTab === "audit" && <AuditLogs logs={auditLogs} />}
          {activeTab === "maintenance" && <MaintenanceTools />}
        </div>
      )}
    </div>
  );
};

// --- UserManager ---
const UserManager: React.FC<{ users: User[], roles: Role[], onUpdate: () => void }> = ({ users, roles, onUpdate }) => {
  const [showAdd, setShowAdd] = useState(false);
  const [form, setForm] = useState({ username: "", fullName: "", roleId: "1" });

  const handleAdd = async () => {
    await createUser({
      username: form.username,
      full_name: form.fullName,
      role_id: parseInt(form.roleId)
    });
    setForm({ username: "", fullName: "", roleId: "1" });
    setShowAdd(false);
    onUpdate();
  };

  return (
    <div className="space-y-8">
      <div className="flex justify-between items-center">
        <h2 className="text-xl font-black text-slate-800 tracking-tight flex items-center gap-3 uppercase">
          <ShieldCheck className="text-blue-600" /> User Management
        </h2>
        <button onClick={() => setShowAdd(!showAdd)} className="bg-blue-600 text-white px-6 py-2.5 rounded-xl text-[10px] font-black uppercase tracking-widest flex items-center gap-2 hover:bg-blue-700 transition-all shadow-lg active:scale-95">
          <Plus size={16} /> Add System User
        </button>
      </div>

      {showAdd && (
        <div className="bg-white p-8 rounded-[32px] border-4 border-blue-50 shadow-2xl animate-in zoom-in-95 duration-300">
           <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              <div className="space-y-2">
                <label className="text-[10px] font-black uppercase tracking-widest text-slate-400">Username</label>
                <input className="w-full p-4 bg-slate-50 border-2 border-slate-100 rounded-2xl font-bold" value={form.username} onChange={e => setForm({...form, username: e.target.value})} />
              </div>
              <div className="space-y-2">
                <label className="text-[10px] font-black uppercase tracking-widest text-slate-400">Full Name</label>
                <input className="w-full p-4 bg-slate-50 border-2 border-slate-100 rounded-2xl font-bold" value={form.fullName} onChange={e => setForm({...form, fullName: e.target.value})} />
              </div>
              <div className="space-y-2">
                <label className="text-[10px] font-black uppercase tracking-widest text-slate-400">Assign Role</label>
                <select className="w-full p-4 bg-slate-50 border-2 border-slate-100 rounded-2xl font-bold" value={form.roleId} onChange={e => setForm({...form, roleId: e.target.value})}>
                  {roles.map(r => <option key={r.id} value={r.id}>{r.name}</option>)}
                </select>
              </div>
           </div>
           <div className="mt-8 flex gap-3">
              <button onClick={handleAdd} className="bg-slate-900 text-white px-8 py-3 rounded-xl font-black uppercase text-[10px] tracking-widest">Create User Account</button>
              <button onClick={() => setShowAdd(false)} className="text-slate-400 px-8 py-3 font-black uppercase text-[10px] tracking-widest hover:text-red-500">Cancel</button>
           </div>
        </div>
      )}

      <div className="bg-white rounded-[32px] overflow-hidden border border-slate-200 shadow-sm">
        <table className="w-full text-left">
          <thead className="bg-slate-100 text-[10px] font-black uppercase tracking-widest text-slate-400 border-b">
            <tr>
              <th className="p-6">User</th>
              <th className="p-6">Role</th>
              <th className="p-6">Status</th>
              <th className="p-6">Created At</th>
              <th className="p-6 text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y text-sm font-bold text-slate-600">
            {users.map(u => (
              <tr key={u.id} className="hover:bg-slate-50 transition-colors">
                <td className="p-6">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 bg-blue-100 rounded-full flex items-center justify-center text-blue-600 font-black">{u.username[0].toUpperCase()}</div>
                    <div>
                      <div className="text-slate-900">{u.full_name}</div>
                      <div className="text-[10px] font-medium text-slate-400">@{u.username}</div>
                    </div>
                  </div>
                </td>
                <td className="p-6">
                  <span className="bg-slate-100 px-3 py-1 rounded-full text-[9px] uppercase tracking-widest">{u.role_name}</span>
                </td>
                <td className="p-6">
                  <span className={`flex items-center gap-1.5 ${u.active ? 'text-green-600' : 'text-slate-300'}`}>
                    <div className={`w-2 h-2 rounded-full ${u.active ? 'bg-green-600' : 'bg-slate-300'}`}></div>
                    {u.active ? 'Active' : 'Deactivated'}
                  </span>
                </td>
                <td className="p-6 text-slate-400 font-mono text-xs">{new Date(u.created_at).toLocaleDateString()}</td>
                <td className="p-6 text-right space-x-2">
                  <button className="p-2 hover:text-blue-600"><Key size={18} /></button>
                  <button className="p-2 hover:text-slate-900"><Save size={18} /></button>
                  <button className="p-2 hover:text-red-600"><Trash2 size={18} /></button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
};

// --- ConfigManager ---
const ConfigManager: React.FC<{ settings: SystemSetting[], onUpdate: () => void }> = ({ settings, onUpdate }) => {
  const [editedSettings, setEditedSettings] = useState<Record<string, string>>({});

  useEffect(() => {
    const initial: any = {};
    settings.forEach(s => initial[s.key] = s.value);
    setEditedSettings(initial);
  }, [settings]);

  const handleSave = async (key: string) => {
    await updateSetting(key, editedSettings[key]);
    onUpdate();
  };

  return (
    <div className="max-w-4xl space-y-8">
       <h2 className="text-xl font-black text-slate-800 tracking-tight flex items-center gap-3 uppercase">
          <Globe className="text-blue-600" /> System Configuration
       </h2>

       <div className="grid grid-cols-1 gap-6">
          {settings.map(s => (
            <div key={s.key} className="bg-white p-8 rounded-[32px] border border-slate-200 shadow-sm flex flex-col md:flex-row md:items-center justify-between gap-6 group hover:border-blue-400 transition-all">
               <div className="flex-1">
                  <h4 className="text-[10px] font-black uppercase tracking-widest text-slate-400 mb-2">{s.description}</h4>
                  <div className="flex items-center gap-3">
                     <span className="font-mono text-xs font-black text-blue-600 uppercase bg-blue-50 px-2 py-0.5 rounded italic opacity-50">{s.key}</span>
                     <input 
                        className="flex-1 bg-transparent text-xl font-black text-slate-800 outline-none p-1 border-b-2 border-transparent focus:border-blue-600 transition-all" 
                        value={editedSettings[s.key] || ""} 
                        onChange={e => setEditedSettings({...editedSettings, [s.key]: e.target.value})} 
                      />
                  </div>
               </div>
               <button 
                  onClick={() => handleSave(s.key)}
                  className="bg-slate-900 text-white px-8 py-3 rounded-2xl text-[10px] font-black uppercase tracking-widest hover:bg-blue-600 transition-all disabled:opacity-30 flex items-center gap-2"
                  disabled={editedSettings[s.key] === s.value}
                >
                  <Save size={16} /> Update
                </button>
            </div>
          ))}
       </div>
    </div>
  );
};

const OperationalSettings: React.FC = () => (
   <div className="max-w-4xl space-y-8">
      <h2 className="text-xl font-black text-slate-800 tracking-tight flex items-center gap-3 uppercase">
         <Layout className="text-blue-600" /> Operational Rules
      </h2>
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
         <div className="bg-white p-8 rounded-[32px] border border-slate-200 space-y-6">
            <h4 className="font-black text-sm uppercase tracking-tighter">Shift Definitions</h4>
            <div className="space-y-4">
                <div className="p-4 bg-slate-50 rounded-2xl flex justify-between items-center decoration-slate-400">
                    <div>
                        <div className="text-xs font-black uppercase">Morning</div>
                        <div className="text-[10px] text-slate-400 font-bold">06:00 - 14:00</div>
                    </div>
                    <button className="text-blue-600 font-black text-[10px] uppercase">Edit</button>
                </div>
                <div className="p-4 bg-slate-50 rounded-2xl flex justify-between items-center decoration-slate-400">
                    <div>
                        <div className="text-xs font-black uppercase">Evening</div>
                        <div className="text-[10px] text-slate-400 font-bold">14:00 - 22:00</div>
                    </div>
                    <button className="text-blue-600 font-black text-[10px] uppercase">Edit</button>
                </div>
            </div>
         </div>
         <div className="bg-blue-600 p-8 rounded-[32px] text-white space-y-6 shadow-xl shadow-blue-600/20">
            <h4 className="font-black text-sm uppercase tracking-tighter opacity-80">Pricing Rules</h4>
            <p className="text-xs font-bold leading-relaxed opacity-90">Base pricing is automatically calculated during booking based on RoomType definition. Surcharges for seasonal variations are coming soon.</p>
            <button className="w-full bg-white/20 hover:bg-white/30 py-3 rounded-xl font-black uppercase text-[10px] tracking-widest transition-all">Configure Rules</button>
         </div>
      </div>
   </div>
);

const AuditLogs: React.FC<{ logs: AuditLog[] }> = ({ logs }) => (
   <div className="space-y-8">
      <h2 className="text-xl font-black text-slate-800 tracking-tight flex items-center gap-3 uppercase">
         <History className="text-blue-600" /> System Audit Trail
      </h2>
      <div className="bg-white rounded-[32px] border border-slate-200 overflow-hidden shadow-sm">
         <div className="divide-y relative">
            {logs.map(log => (
               <div key={log.id} className="p-6 hover:bg-slate-50 transition-all flex items-start gap-5">
                  <div className={`mt-1 w-10 h-10 rounded-2xl flex items-center justify-center text-white font-black shrink-0 ${
                    log.action.includes('USER') ? 'bg-orange-500' : 
                    log.action.includes('SETTING') ? 'bg-blue-500' : 'bg-slate-700'
                  }`}>
                    {log.action.includes('USER') ? <UserCog size={20} /> : <FileText size={20} />}
                  </div>
                  <div className="flex-1">
                     <div className="flex justify-between items-start">
                        <div className="font-black text-slate-900 uppercase tracking-tight text-xs">{log.action.replace('_', ' ')}</div>
                        <div className="text-[10px] font-mono font-bold text-slate-400 uppercase">{new Date(log.timestamp).toLocaleString()}</div>
                     </div>
                     <p className="text-sm font-bold text-slate-500 mt-1">{log.details}</p>
                     <div className="flex items-center gap-2 mt-3 text-[10px] font-black uppercase tracking-widest text-blue-600">
                        <span className="opacity-40 text-slate-900">Performed by:</span>
                        <span className="bg-blue-50 px-2 py-0.5 rounded">@{log.username || 'System'}</span>
                     </div>
                  </div>
               </div>
            ))}
            {logs.length === 0 && <div className="p-20 text-center text-slate-300 font-black uppercase tracking-[0.3em] text-xs">No audit logs found</div>}
         </div>
      </div>
   </div>
);

const MaintenanceTools: React.FC = () => (
   <div className="max-w-4xl grid grid-cols-1 md:grid-cols-2 gap-8">
      <div className="bg-white p-10 rounded-[40px] border border-slate-200 shadow-xl space-y-8 relative overflow-hidden group">
         <div className="absolute top-0 right-0 p-10 opacity-5 -mr-5 -mt-5 transition-transform group-hover:scale-110">
            <Download size={120} />
         </div>
         <h3 className="text-2xl font-black text-slate-800 tracking-tighter uppercase italic">Data Backup</h3>
         <p className="text-sm font-medium text-slate-500 leading-relaxed">Export the entire database state including settings, transactions, and guest records. Recommended before major system updates.</p>
         <div className="space-y-3 pt-4">
            <button className="w-full flex items-center justify-center gap-3 bg-slate-900 text-white py-5 rounded-2xl font-black uppercase tracking-widest text-[10px] hover:bg-slate-800 transition-all">
               <Download size={18} /> Download SQL Backup
            </button>
            <button className="w-full flex items-center justify-center gap-3 border-2 border-slate-100 text-slate-400 py-5 rounded-2xl font-black uppercase tracking-widest text-[10px] hover:bg-blue-50 hover:text-blue-600 hover:border-blue-100 transition-all">
               <ShieldCheck size={18} /> Verify Database Integrity
            </button>
         </div>
      </div>

      <div className="bg-orange-600 p-10 rounded-[40px] text-white shadow-2xl shadow-orange-600/30 space-y-8 relative overflow-hidden group">
         <div className="absolute top-0 right-0 p-10 opacity-10 -mr-5 -mt-5 transition-transform group-hover:scale-110">
            <Upload size={120} />
         </div>
         <h3 className="text-2xl font-black tracking-tighter uppercase italic">System Recovery</h3>
         <p className="text-sm font-medium leading-relaxed opacity-90">Restore data from a previously generated backup. <span className="font-black text-white underline">Warning: This will overwrite CURRENT application data.</span></p>
         <div className="space-y-1 pt-4">
            <button className="w-full flex items-center justify-center gap-3 bg-white text-orange-600 py-5 rounded-2xl font-black uppercase tracking-widest text-[10px] hover:bg-orange-50 transition-all shadow-xl">
               <Upload size={18} /> Restore from Archive
            </button>
         </div>
      </div>
   </div>
);
