import React, { useState, useEffect } from "react";
import { getDb } from "../lib/db";
import { Sparkles, Trash, Hammer, CheckCircle } from "lucide-react";

export const HousekeepingDashboard: React.FC = () => {
  const [rooms, setRooms] = useState<any[]>([]);

  useEffect(() => {
    fetchData();
  }, []);

  const fetchData = async () => {
    const db = await getDb();
    setRooms(await db.select("SELECT * FROM rooms ORDER BY number"));
  };

  const setStatus = async (id: number, status: string) => {
    const db = await getDb();
    await db.execute("UPDATE rooms SET status = ? WHERE id = ?", [status, id]);
    fetchData();
  };

  return (
    <div className="p-8 bg-slate-50 min-h-screen">
      <header className="mb-8">
        <h1 className="text-3xl font-bold text-slate-900 flex items-center gap-3"><Sparkles className="text-amber-400" /> Housekeeping</h1>
        <p className="text-slate-500">Maintain room hygiene and maintenance standards</p>
      </header>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        {rooms.map(room => (
          <div key={room.id} className={`p-6 rounded-3xl border-2 transition-all shadow-sm ${room.status === 'Clean' ? 'bg-white border-green-50' : 'bg-white border-slate-100'}`}>
            <div className="text-2xl font-black text-slate-900 mb-1">{room.number}</div>
            <div className={`text-[10px] uppercase font-black tracking-widest mb-4 ${room.status === 'Clean' ? 'text-green-500' : 'text-amber-500'}`}>{room.status}</div>
            
            <div className="grid grid-cols-3 gap-2">
              <button 
                onClick={() => setStatus(room.id, 'Clean')}
                title="Mark Clean"
                className={`p-2 rounded-xl flex items-center justify-center transition-all ${room.status === 'Clean' ? 'bg-green-500 text-white shadow-lg shadow-green-100' : 'bg-slate-100 text-slate-400 hover:bg-green-50 hover:text-green-500'}`}
              >
                <CheckCircle size={20} />
              </button>
              <button 
                onClick={() => setStatus(room.id, 'Dirty')}
                title="Mark Dirty"
                className={`p-2 rounded-xl flex items-center justify-center transition-all ${room.status === 'Dirty' ? 'bg-orange-500 text-white shadow-lg shadow-orange-100' : 'bg-slate-100 text-slate-400 hover:bg-orange-50 hover:text-orange-500'}`}
              >
                <Trash size={20} />
              </button>
              <button 
                onClick={() => setStatus(room.id, 'Under Maintenance')}
                title="Mark Maintenance"
                className={`p-2 rounded-xl flex items-center justify-center transition-all ${room.status === 'Under Maintenance' ? 'bg-red-500 text-white shadow-lg shadow-red-100' : 'bg-slate-100 text-slate-400 hover:bg-red-50 hover:text-red-500'}`}
              >
                <Hammer size={20} />
              </button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};
