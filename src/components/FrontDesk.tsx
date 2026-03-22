import React, { useEffect } from "react";
import { useHotelStore, Room } from "../store/useHotelStore";
import { getDb } from "../lib/db";
import { Bed, User, CheckCircle, AlertCircle, PlusCircle, LayoutGrid } from "lucide-react";

export const FrontDesk: React.FC<{ onCheckout: (bookingId: number) => void }> = ({ onCheckout }) => {
  const { rooms, setRooms } = useHotelStore();

  useEffect(() => {
    const fetchRooms = async () => {
      const db = await getDb();
      const result = await db.select<Room[]>("SELECT * FROM rooms");
      setRooms(result);
    };

    fetchRooms();
  }, [setRooms]);

  const handleRoomClick = async (room: Room) => {
    if (room.status === "Occupied") {
      const db = await getDb();
      const bookings = await db.select<any[]>("SELECT id FROM bookings WHERE room_id = ? AND status = 'Checked-In'", [room.id]);
      if (bookings.length > 0) {
        onCheckout(bookings[0].id);
      }
    }
  };

  return (
    <div className="p-6 bg-slate-50 min-h-screen">
      <header className="mb-8 flex justify-between items-center">
        <div>
          <h1 className="text-3xl font-bold text-slate-900 mb-1 tracking-tight">Karibu Hotel ERP</h1>
          <p className="text-slate-500 font-medium">Welcome back, Receptionist</p>
        </div>
        <button 
          className="flex items-center gap-2 px-6 py-3 bg-green-600 text-white rounded-2xl hover:bg-green-700 transition-all font-bold shadow-lg shadow-green-100 uppercase text-xs tracking-widest"
          onClick={() => (window as any).showCheckIn()}
        >
          <PlusCircle size={20} />
          Check-In Guest
        </button>
      </header>

      <section>
        <div className="flex items-center justify-between mb-6">
          <h2 className="text-xl font-black text-slate-800 uppercase tracking-tight">Room Status Grid</h2>
          <div className="flex gap-6 text-[10px] font-black uppercase tracking-widest text-slate-400">
            <span className="flex items-center gap-2">
              <span className="w-2 h-2 rounded-full bg-green-500" /> Clean
            </span>
            <span className="flex items-center gap-2">
              <span className="w-2 h-2 rounded-full bg-blue-500" /> Occupied
            </span>
            <span className="flex items-center gap-2">
              <span className="w-2 h-2 rounded-full bg-orange-500" /> Dirty
            </span>
            <span className="flex items-center gap-2">
              <span className="w-2 h-2 rounded-full bg-red-500" /> OOO
            </span>
          </div>
        </div>

        <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-6 xl:grid-cols-8 gap-4">
          {rooms.map((room) => (
            <RoomTile key={room.id} room={room} onClick={() => handleRoomClick(room)} />
          ))}
          {rooms.length === 0 && (
            <div className="col-span-full py-20 text-center text-slate-300 bg-white rounded-3xl border-4 border-dashed border-slate-100 flex flex-col items-center gap-4">
              <LayoutGrid size={48} opacity={0.3} />
              <span className="font-black uppercase tracking-[0.2em]">No Rooms Configured</span>
              <p className="text-xs font-medium max-w-xs">Use the Configuration module to add rooms or the Database icon to seed demo data.</p>
            </div>
          )}
        </div>
      </section>
    </div>
  );
};

const RoomTile: React.FC<{ room: Room, onClick: () => void }> = ({ room, onClick }) => {
  const statusColors = {
    Clean: "bg-green-50 border-green-200 text-green-700 hover:bg-green-100",
    Dirty: "bg-orange-50 border-orange-200 text-orange-700 hover:bg-orange-100",
    Occupied: "bg-blue-50 border-blue-200 text-blue-700 hover:bg-blue-100",
    "Out of Order": "bg-red-50 border-red-200 text-red-700 hover:bg-red-100",
  };

  const statusIcons = {
    Clean: <CheckCircle size={18} className="text-green-500" />,
    Dirty: <AlertCircle size={18} className="text-orange-500" />,
    Occupied: <User size={18} className="text-blue-500" />,
    "Out of Order": <AlertCircle size={18} className="text-red-500" />,
  };

  return (
    <div 
      onClick={onClick}
      className={`relative p-4 rounded-xl border-2 transition-all cursor-pointer shadow-sm group ${statusColors[room.status]}`}
    >
      <div className="flex justify-between items-start mb-2">
        <span className="text-xl font-bold">{room.number}</span>
        {statusIcons[room.status]}
      </div>
      <div className="text-xs font-semibold uppercase tracking-wider opacity-70 mb-1">{room.type}</div>
      <div className="text-[10px] opacity-60">Floor {room.floor}</div>
      
      <div className="mt-3 flex items-center justify-between text-xs font-bold pt-2 border-t border-black/5">
        <span>{room.price} ETB</span>
        <Bed size={14} />
      </div>

      <div className="absolute inset-0 bg-black/0 hover:bg-black/5 rounded-xl transition-colors" />
    </div>
  );
};
