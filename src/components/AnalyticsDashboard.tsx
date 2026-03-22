import React from "react";
import { DollarSign, Home, TrendingUp, Users } from "lucide-react";

export const AnalyticsDashboard: React.FC = () => {
  // Mock data for analytics
  const metrics = [
    { label: "Today's Revenue", value: "12,450 ETB", trend: "+14%", icon: DollarSign, color: "text-green-600", bg: "bg-green-100" },
    { label: "Occupied Rooms", value: "24 / 50", trend: "48%", icon: Home, color: "text-blue-600", bg: "bg-blue-100" },
    { label: "New Check-ins", value: "12", trend: "Today", icon: Users, color: "text-purple-600", bg: "bg-purple-100" },
    { label: "RevPAR", value: "850 ETB", trend: "+5%", icon: TrendingUp, color: "text-orange-600", bg: "bg-orange-100" },
  ];

  return (
    <div className="p-8 bg-slate-50 min-h-screen">
      <header className="mb-10">
        <h1 className="text-3xl font-bold text-slate-900 tracking-tight">Analytics Overview</h1>
        <p className="text-slate-500 font-medium">Hotel performance and financial metrics</p>
      </header>

      {/* KPI Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-10">
        {metrics.map((m, i) => (
          <div key={i} className="bg-white p-6 shadow-sm border border-slate-200 hover:border-green-300 transition-colors">
            <div className="flex justify-between items-start mb-4">
              <div className={`p-3 \${m.bg} \${m.color} rounded-none`}>
                <m.icon size={24} />
              </div>
              <span className="text-xs font-black px-2 py-1 bg-slate-100 text-slate-500 rounded-none uppercase tracking-widest">{m.trend}</span>
            </div>
            <h3 className="text-slate-400 text-sm font-bold uppercase tracking-wider mb-1">{m.label}</h3>
            <p className="text-3xl font-black text-slate-900">{m.value}</p>
          </div>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
        {/* Weekly Revenue Chart (Custom UI) */}
        <div className="bg-white p-8 shadow-sm border border-slate-200">
          <h3 className="text-lg font-bold text-slate-800 mb-6">Weekly Revenue (ETB)</h3>
          <div className="space-y-4">
            {[
              { day: 'Mon', val: 12000, pct: '60%' },
              { day: 'Tue', val: 15400, pct: '75%' },
              { day: 'Wed', val: 10000, pct: '50%' },
              { day: 'Thu', val: 18500, pct: '90%' },
              { day: 'Fri', val: 24000, pct: '100%' },
              { day: 'Sat', val: 22000, pct: '95%' },
              { day: 'Sun', val: 19000, pct: '85%' },
            ].map(d => (
              <div key={d.day} className="flex items-center gap-4">
                <span className="w-10 text-sm font-bold text-slate-500">{d.day}</span>
                <div className="flex-1 bg-slate-100 h-6 relative">
                  <div 
                    className="absolute top-0 left-0 h-full bg-green-500 transition-all duration-1000" 
                    style={{ width: d.pct }}
                  />
                </div>
                <span className="w-20 text-right text-sm font-mono font-bold text-slate-700">{d.val.toLocaleString()}</span>
              </div>
            ))}
          </div>
        </div>

        {/* Room Occupancy Breakdown */}
        <div className="bg-white p-8 shadow-sm border border-slate-200">
          <h3 className="text-lg font-bold text-slate-800 mb-6">Occupancy by Room Type</h3>
          <div className="flex h-48 items-end gap-6 justify-center mt-8">
            {/* Bar 1 */}
            <div className="flex flex-col items-center gap-3 w-20">
              <span className="text-sm font-bold text-slate-600">80%</span>
              <div className="w-full bg-green-200 relative h-32 flex items-end">
                <div className="w-full bg-green-600" style={{ height: '80%' }}></div>
              </div>
              <span className="text-xs font-bold text-slate-400 uppercase">Standard</span>
            </div>
            {/* Bar 2 */}
            <div className="flex flex-col items-center gap-3 w-20">
              <span className="text-sm font-bold text-slate-600">45%</span>
              <div className="w-full bg-blue-200 relative h-32 flex items-end">
                <div className="w-full bg-blue-600" style={{ height: '45%' }}></div>
              </div>
              <span className="text-xs font-bold text-slate-400 uppercase">Deluxe</span>
            </div>
            {/* Bar 3 */}
            <div className="flex flex-col items-center gap-3 w-20">
              <span className="text-sm font-bold text-slate-600">90%</span>
              <div className="w-full bg-purple-200 relative h-32 flex items-end">
                <div className="w-full bg-purple-600" style={{ height: '90%' }}></div>
              </div>
              <span className="text-xs font-bold text-slate-400 uppercase">Suite</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
