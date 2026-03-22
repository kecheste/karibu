import React, { useState, useEffect } from "react";
import { Layers, MapPin, Plus, Trash2, Calendar, CheckCircle, XCircle, Home, Search, Filter } from "lucide-react";
import { getRoomTypes, getRooms, createRoomType, createRoom, updateRoom, updateRoomType, RoomType, Room } from "../services/propertyService";

export const PropertyManagement: React.FC = () => {
  const [activeTab, setActiveTab] = useState<"types" | "rooms" | "availability">("types");
  const [roomTypes, setRoomTypes] = useState<RoomType[]>([]);
  const [rooms, setRooms] = useState<Room[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchData();
  }, []);

  const fetchData = async () => {
    try {
      setLoading(true);
      const [types, allRooms] = await Promise.all([getRoomTypes(), getRooms()]);
      setRoomTypes(types);
      setRooms(allRooms);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="p-8 bg-slate-50 min-h-screen animate-in fade-in duration-500">
      <header className="mb-8 flex justify-between items-end">
        <div>
          <h1 className="text-4xl font-black text-slate-900 tracking-tighter flex items-center gap-3">
            <Home className="text-green-600" size={36} />
            PROPERTY MANAGEMENT
          </h1>
          <p className="text-slate-500 font-medium">Manage hotel infrastructure, room categories, and real-time status</p>
        </div>
      </header>

      <div className="flex gap-2 mb-8 bg-white p-1.5 rounded-2xl shadow-sm border border-slate-200 w-fit">
        {[
          { id: "types", label: "Room Types", icon: Layers },
          { id: "rooms", label: "Individual Rooms", icon: MapPin },
          { id: "availability", label: "Availability Grid", icon: Calendar },
        ].map(tab => (
          <button 
            key={tab.id}
            onClick={() => setActiveTab(tab.id as any)}
            className={`px-6 py-2.5 rounded-xl text-xs font-black uppercase tracking-widest transition-all flex items-center gap-2 ${
              activeTab === tab.id 
                ? 'bg-slate-900 text-white shadow-lg' 
                : 'text-slate-400 hover:text-slate-600 hover:bg-slate-50'
            }`}
          >
            <tab.icon size={16} />
            {tab.label}
          </button>
        ))}
      </div>

      {loading ? (
        <div className="flex items-center justify-center h-64">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-green-600"></div>
        </div>
      ) : (
        <div className="space-y-6">
          {activeTab === "types" && <RoomTypeManager data={roomTypes} onUpdate={fetchData} />}
          {activeTab === "rooms" && <RoomManager data={rooms} types={roomTypes} onUpdate={fetchData} />}
          {activeTab === "availability" && <AvailabilityGrid rooms={rooms} types={roomTypes} />}
        </div>
      )}
    </div>
  );
};

// --- Sub-Components ---

const RoomTypeManager: React.FC<{ data: RoomType[], onUpdate: () => void }> = ({ data, onUpdate }) => {
  const [form, setForm] = useState({ name: "", price: "", occupancy: "2", description: "", amenities: "" });

  const handleSave = async () => {
    if (!form.name || !form.price) return alert("Missing required fields");
    await createRoomType({
      name: form.name,
      description: form.description,
      base_price: parseFloat(form.price),
      max_occupancy: parseInt(form.occupancy),
      amenities: form.amenities
    });
    setForm({ name: "", price: "", occupancy: "2", description: "", amenities: "" });
    onUpdate();
  };

  const toggleStatus = async (type: RoomType) => {
    await updateRoomType(type.id, { active: !type.active });
    onUpdate();
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
      <div className="lg:col-span-1 bg-white p-8 rounded-3xl shadow-xl border border-slate-100 space-y-6 h-fit sticky top-8">
        <h3 className="font-black text-xl flex items-center gap-3 text-slate-800 uppercase tracking-tighter">
          <Plus className="text-green-600" /> New Room Category
        </h3>
        <div className="space-y-4">
          <div>
            <label className="text-[10px] font-black uppercase tracking-widest text-slate-400 mb-1.5 block">Category Name</label>
            <input className="w-full p-4 bg-slate-50 border-2 border-slate-100 rounded-2xl outline-none focus:border-green-500 focus:bg-white transition-all font-bold" 
                   placeholder="e.g. Executive Suite" value={form.name} onChange={e => setForm({...form, name: e.target.value})} />
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="text-[10px] font-black uppercase tracking-widest text-slate-400 mb-1.5 block">Base Price (ETB)</label>
              <input className="w-full p-4 bg-slate-50 border-2 border-slate-100 rounded-2xl outline-none focus:border-green-500 focus:bg-white transition-all font-bold" 
                     type="number" value={form.price} onChange={e => setForm({...form, price: e.target.value})} />
            </div>
            <div>
              <label className="text-[10px] font-black uppercase tracking-widest text-slate-400 mb-1.5 block">Max Occupancy</label>
              <input className="w-full p-4 bg-slate-50 border-2 border-slate-100 rounded-2xl outline-none focus:border-green-500 focus:bg-white transition-all font-bold" 
                     type="number" value={form.occupancy} onChange={e => setForm({...form, occupancy: e.target.value})} />
            </div>
          </div>
          <div>
            <label className="text-[10px] font-black uppercase tracking-widest text-slate-400 mb-1.5 block">Description</label>
            <textarea className="w-full p-4 bg-slate-50 border-2 border-slate-100 rounded-2xl outline-none focus:border-green-500 focus:bg-white transition-all font-bold h-24" 
                      placeholder="Room description..." value={form.description} onChange={e => setForm({...form, description: e.target.value})} />
          </div>
          <div>
            <label className="text-[10px] font-black uppercase tracking-widest text-slate-400 mb-1.5 block">Amenities</label>
            <input className="w-full p-4 bg-slate-50 border-2 border-slate-100 rounded-2xl outline-none focus:border-green-500 focus:bg-white transition-all font-bold" 
                   placeholder="WiFi, TV, AC..." value={form.amenities} onChange={e => setForm({...form, amenities: e.target.value})} />
          </div>
          <button onClick={handleSave} className="w-full py-5 bg-green-600 text-white rounded-2xl font-black uppercase tracking-[0.2em] text-xs hover:bg-green-700 transition-all shadow-xl shadow-green-600/20 active:scale-95">
            Create Category
          </button>
        </div>
      </div>

      <div className="lg:col-span-2 space-y-4">
        {data.map(type => (
          <div key={type.id} className="bg-white p-6 rounded-3xl border-2 border-slate-100 flex justify-between items-center group hover:border-green-200 transition-all shadow-sm">
            <div className="flex gap-5 items-center">
              <div className="w-14 h-14 bg-slate-100 rounded-2xl flex items-center justify-center text-slate-400 group-hover:bg-green-50 group-hover:text-green-600 transition-colors">
                <Layers size={28} />
              </div>
              <div>
                <div className="font-black text-xl text-slate-800 tracking-tight">{type.name}</div>
                <div className="text-[10px] font-bold text-slate-400 uppercase tracking-widest flex items-center gap-3">
                  <span>{type.max_occupancy} GUESTS MAX</span>
                  <span className="w-1 h-1 bg-slate-300 rounded-full"></span>
                  <span className="text-green-600">{type.base_price.toLocaleString()} ETB / NIGHT</span>
                </div>
              </div>
            </div>
            <div className="flex items-center gap-3">
              <button 
                onClick={() => toggleStatus(type)}
                className={`p-2 px-4 rounded-xl text-[10px] font-black uppercase tracking-widest transition-all ${
                  type.active ? 'bg-green-50 text-green-600 border border-green-200' : 'bg-slate-100 text-slate-400 border border-slate-200'
                }`}
              >
                {type.active ? 'Active' : 'Inactive'}
              </button>
              <button className="p-3 text-slate-300 hover:text-red-500 transition-all bg-slate-50 rounded-xl"><Trash2 size={20} /></button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};

const RoomManager: React.FC<{ data: Room[], types: RoomType[], onUpdate: () => void }> = ({ data, types, onUpdate }) => {
  const [form, setForm] = useState({ number: "", typeId: "", floor: "1" });

  const handleAdd = async () => {
    if (!form.number || !form.typeId) return alert("Missing fields");
    const selectedType = types.find(t => t.id === parseInt(form.typeId));
    await createRoom({
      number: form.number,
      room_type_id: parseInt(form.typeId),
      floor: parseInt(form.floor),
      price: selectedType?.base_price || 0
    });
    setForm({ number: "", typeId: "", floor: "1" });
    onUpdate();
  };

  const toggleRoomStatus = async (room: Room) => {
    await updateRoom(room.id, { active: !room.active });
    onUpdate();
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
      <div className="lg:col-span-1 bg-white p-8 rounded-3xl shadow-xl border border-slate-100 space-y-6 h-fit sticky top-8">
        <h3 className="font-black text-xl flex items-center gap-3 text-slate-800 uppercase tracking-tighter">
          <Plus className="text-green-600" /> Register Room
        </h3>
        <div className="space-y-4">
          <div>
            <label className="text-[10px] font-black uppercase tracking-widest text-slate-400 mb-1.5 block">Room Number</label>
            <input className="w-full p-4 bg-slate-50 border-2 border-slate-100 rounded-2xl outline-none focus:border-green-500 focus:bg-white transition-all font-bold" 
                   placeholder="e.g. 101" value={form.number} onChange={e => setForm({...form, number: e.target.value})} />
          </div>
          <div>
            <label className="text-[10px] font-black uppercase tracking-widest text-slate-400 mb-1.5 block">Room Category</label>
            <select className="w-full p-4 bg-slate-50 border-2 border-slate-100 rounded-2xl outline-none focus:border-green-500 focus:bg-white transition-all font-bold" 
                    value={form.typeId} onChange={e => setForm({...form, typeId: e.target.value})}>
              <option value="">Select a type</option>
              {types.map(t => <option key={t.id} value={t.id}>{t.name}</option>)}
            </select>
          </div>
          <div>
            <label className="text-[10px] font-black uppercase tracking-widest text-slate-400 mb-1.5 block">Floor</label>
            <input className="w-full p-4 bg-slate-50 border-2 border-slate-100 rounded-2xl outline-none focus:border-green-500 focus:bg-white transition-all font-bold" 
                   type="number" value={form.floor} onChange={e => setForm({...form, floor: e.target.value})} />
          </div>
          <button onClick={handleAdd} className="w-full py-5 bg-green-600 text-white rounded-2xl font-black uppercase tracking-[0.2em] text-xs hover:bg-green-700 transition-all shadow-xl shadow-green-600/20 active:scale-95">
            Register Room
          </button>
        </div>
      </div>

      <div className="lg:col-span-2">
        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 xl:grid-cols-4 gap-4">
          {data.map(room => (
            <div key={room.id} className="bg-white p-5 rounded-3xl border-2 border-slate-100 hover:border-green-400 transition-all group shadow-sm relative overflow-hidden">
              <div className="flex justify-between items-start mb-3">
                <div className="text-3xl font-black text-slate-900 tracking-tighter">{room.number}</div>
                <button onClick={() => toggleRoomStatus(room)} className={`p-1 rounded-full ${room.active ? 'text-green-500' : 'text-slate-200'}`}>
                   {room.active ? <CheckCircle size={18} /> : <XCircle size={18} />}
                </button>
              </div>
              <div className="text-[9px] font-black uppercase tracking-[0.2em] text-slate-400">{room.type_name}</div>
              <div className="mt-4 flex justify-between items-center">
                <span className={`text-[8px] px-2 py-0.5 rounded-full font-black uppercase tracking-widest ${
                  room.status === 'Clean' ? 'bg-green-100 text-green-700' : 
                  room.status === 'Occupied' ? 'bg-blue-100 text-blue-700' : 
                  'bg-red-100 text-red-700'
                }`}>
                  {room.status}
                </span>
                <span className="text-[10px] font-bold text-slate-400">FLD {room.floor}</span>
              </div>
              <div className="absolute top-0 right-0 p-2 opacity-0 group-hover:opacity-100 transition-opacity">
                 <button className="text-slate-300 hover:text-red-500 transition-colors"><Trash2 size={14} /></button>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};

const AvailabilityGrid: React.FC<{ rooms: Room[], types: RoomType[] }> = ({ rooms, types }) => {
  return (
    <div className="bg-white rounded-[32px] p-10 shadow-2xl border border-slate-100 overflow-hidden relative">
      <div className="absolute top-0 right-0 w-64 h-64 bg-green-500/5 blur-[120px] rounded-full -mr-32 -mt-32"></div>
      
      <header className="mb-10 flex flex-col md:flex-row md:items-center justify-between gap-6 relative z-10">
        <div>
          <h2 className="text-2xl font-black text-slate-900 tracking-tighter uppercase italic">Availability Status</h2>
          <p className="text-sm font-medium text-slate-500 italic">Real-time status of all hotel rooms across floors</p>
        </div>
        <div className="flex gap-2">
           <div className="flex items-center gap-2 px-4 py-2 bg-slate-50 rounded-xl border border-slate-200 shadow-inner">
              <Search size={14} className="text-slate-400" />
              <input type="text" placeholder="Search rooms..." className="bg-transparent outline-none text-xs font-bold text-slate-600 w-32" />
           </div>
           <button className="p-2 border border-slate-200 rounded-xl hover:bg-slate-50 text-slate-400"><Filter size={18} /></button>
        </div>
      </header>

      <div className="space-y-12 relative z-10">
        {[1, 2, 3, 4, 5].map(floor => {
          const floorRooms = rooms.filter(r => r.floor === floor);
          if (floorRooms.length === 0) return null;
          return (
            <div key={floor} className="space-y-4">
              <div className="flex items-center gap-4">
                <h4 className="text-[10px] font-black uppercase tracking-[0.4em] text-slate-400 whitespace-nowrap">Floor {floor}</h4>
                <div className="h-0.5 bg-slate-100 w-full"></div>
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-4 md:grid-cols-6 lg:grid-cols-8 xl:grid-cols-10 gap-3">
                {floorRooms.map(room => (
                  <div key={room.id} className={`aspect-square rounded-2xl border-4 flex flex-col items-center justify-center transition-all cursor-pointer transform hover:scale-105 active:scale-100 ${
                    room.status === 'Clean' ? 'bg-green-50 border-green-200 text-green-700 shadow-lg shadow-green-100' : 
                    room.status === 'Occupied' ? 'bg-blue-50 border-blue-200 text-blue-700 shadow-lg shadow-blue-100' :
                    'bg-slate-50 border-slate-200 text-slate-400'
                  }`}>
                    <span className="text-xl font-black tracking-tighter">{room.number}</span>
                    <span className="text-[7px] font-black uppercase tracking-widest opacity-60">{room.status}</span>
                  </div>
                ))}
              </div>
            </div>
          );
        })}
      </div>

      <footer className="mt-12 pt-8 border-t border-slate-50 flex flex-wrap gap-8 font-black uppercase tracking-widest text-[9px] text-slate-400 relative z-10">
        <div className="flex items-center gap-2">
          <div className="w-3 h-3 bg-green-500 rounded shadow-sm shadow-green-300"></div>
          <span>Available / Clean</span>
        </div>
        <div className="flex items-center gap-2">
          <div className="w-3 h-3 bg-blue-500 rounded shadow-sm shadow-blue-300"></div>
          <span>Currently Occupied</span>
        </div>
        <div className="flex items-center gap-2">
          <div className="w-3 h-3 bg-amber-500 rounded shadow-sm shadow-amber-300"></div>
          <span>Needs Housekeeping</span>
        </div>
        <div className="flex items-center gap-2">
          <div className="w-3 h-3 bg-red-500 rounded shadow-sm shadow-red-300"></div>
          <span>Maintenance / Out of Order</span>
        </div>
      </footer>
    </div>
  );
};
