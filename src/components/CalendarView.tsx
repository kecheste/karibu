import React, { useState, useEffect } from "react";
import { getDb } from "../lib/db";
import { Calendar as CalendarIcon, ChevronLeft, ChevronRight } from "lucide-react";

export const CalendarView: React.FC<{ onDateClick: (date: string) => void }> = ({ onDateClick }) => {
  const [currentDate, setCurrentDate] = useState(new Date());
  const [bookings, setBookings] = useState<any[]>([]);

  useEffect(() => {
    fetchBookings();
  }, [currentDate]);

  const fetchBookings = async () => {
    try {
      const db = await getDb();
      // Fetch bookings for the current month
      const startOfMonth = new Date(currentDate.getFullYear(), currentDate.getMonth(), 1).toISOString().split('T')[0];
      const endOfMonth = new Date(currentDate.getFullYear(), currentDate.getMonth() + 1, 0).toISOString().split('T')[0];
      
      const result = await db.select<any[]>(
        "SELECT b.*, r.number, (c.first_name || ' ' || c.last_name) as guest_name FROM bookings b JOIN rooms r ON b.room_id = r.id JOIN contacts c ON b.guest_id = c.id WHERE check_in_date <= ? AND check_out_date >= ?",
        [endOfMonth, startOfMonth]
      );
      setBookings(result);
    } catch (err) {
      console.error(err);
    }
  };

  const daysInMonth = new Date(currentDate.getFullYear(), currentDate.getMonth() + 1, 0).getDate();
  const firstDayOfMonth = new Date(currentDate.getFullYear(), currentDate.getMonth(), 1).getDay();

  const prevMonth = () => setCurrentDate(new Date(currentDate.getFullYear(), currentDate.getMonth() - 1, 1));
  const nextMonth = () => setCurrentDate(new Date(currentDate.getFullYear(), currentDate.getMonth() + 1, 1));

  const days = Array.from({ length: daysInMonth }, (_, i) => i + 1);
  const blanks = Array.from({ length: firstDayOfMonth }, (_, i) => i);

  return (
    <div className="p-8 bg-slate-50 min-h-screen">
      <header className="mb-8 flex justify-between items-center">
        <div>
          <h1 className="text-3xl font-bold text-slate-900 flex items-center gap-3">
            <img src="/logo.png" alt="Logo" className="w-8 h-8 object-contain" />
            Calendar
          </h1>
          <p className="text-slate-500">View and create check-ins by date</p>
        </div>
        <div className="flex gap-4 items-center">
          <button onClick={prevMonth} className="p-2 border rounded-none hover:bg-slate-100"><ChevronLeft size={20} /></button>
          <span className="font-bold text-lg">{currentDate.toLocaleString('default', { month: 'long', year: 'numeric' })}</span>
          <button onClick={nextMonth} className="p-2 border rounded-none hover:bg-slate-100"><ChevronRight size={20} /></button>
        </div>
      </header>

      <div className="bg-white border text-sm">
        <div className="grid grid-cols-7 border-b bg-slate-100 font-bold text-center">
          {['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map(d => <div key={d} className="py-2 border-r border-slate-200 last:border-0">{d}</div>)}
        </div>
        <div className="grid grid-cols-7 auto-rows-[120px]">
          {blanks.map(b => <div key={`blank-${b}`} className="border-r border-b border-slate-200 bg-slate-50" />)}
          {days.map(day => {
            const dateStr = `${currentDate.getFullYear()}-${String(currentDate.getMonth() + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
            const dayBookings = bookings.filter(b => b.check_in_date <= dateStr && b.check_out_date >= dateStr);
            
            return (
              <div 
                key={day} 
                className="border-r border-b border-slate-200 p-2 hover:bg-slate-50 cursor-pointer transition-colors relative"
                onClick={() => onDateClick(dateStr)}
              >
                <div className="font-bold text-slate-400 mb-1">{day}</div>
                <div className="space-y-1 overflow-y-auto max-h-[80px]">
                  {dayBookings.map(b => (
                    <div key={b.id} title={`${b.guest_name} (Room ${b.number})`} className="text-[10px] bg-green-100 text-green-800 px-1 py-0.5 whitespace-nowrap overflow-hidden text-ellipsis border border-green-200">
                      {b.number} - {b.guest_name}
                    </div>
                  ))}
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};
