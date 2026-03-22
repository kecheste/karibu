import React, { useState, useEffect } from "react";
import { getDb } from "../lib/db";
import { useHotelStore } from "../store/useHotelStore";
import { X, Save, User, Search, UserPlus, ArrowLeft } from "lucide-react";
import { searchContacts, createContact, createGuestStay, Contact } from "../services/contactService";

export const CheckInModal: React.FC<{ onClose: () => void, initialCheckInDate?: string }> = ({ onClose, initialCheckInDate }) => {
  const { rooms, updateRoomStatus } = useHotelStore();
  const availableRooms = rooms.filter(r => r.status === "Clean");

  // Step state
  const [step, setStep] = useState<"search" | "new" | "book">("search");
  const [loading, setLoading] = useState(false);

  // Search State
  const [query, setQuery] = useState("");
  const [searchResults, setSearchResults] = useState<Contact[]>([]);
  const [selectedContact, setSelectedContact] = useState<Contact | null>(null);

  // New Contact State
  const [newContact, setNewContact] = useState<Omit<Contact, "id" | "created_at" | "name">>({
    type: "GUEST", first_name: "", last_name: "", phone: "", email: "", 
    nationality: "Ethiopian", id_type: "National ID", id_number: "", address: ""
  });

  // Booking State
  const [booking, setBooking] = useState({
    roomId: "",
    checkInDate: initialCheckInDate || new Date().toISOString().split('T')[0],
    checkOutDate: "",
  });

  useEffect(() => {
    if (query.length >= 2) {
      searchContacts(query).then(setSearchResults);
    } else {
      setSearchResults([]);
    }
  }, [query]);

  const handleCreateContact = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      setLoading(true);
      const contactId = await createContact(newContact);
      setSelectedContact({ ...newContact, id: contactId, name: newContact.first_name + " " + newContact.last_name } as Contact);
      setStep("book");
    } catch (err: any) {
      alert(err?.message || "Failed to create contact");
    } finally {
      setLoading(false);
    }
  };

  const handleCheckIn = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!booking.roomId || !selectedContact) return alert("Please select a room and contact");

    try {
      setLoading(true);
      const db = await getDb();
      
      // 1. Create GuestStay (History tracker)
      await createGuestStay({
        contact_id: selectedContact.id,
        room_number: availableRooms.find(r => r.id === parseInt(booking.roomId))?.number || "",
        check_in_date: booking.checkInDate,
        check_out_date: booking.checkOutDate
      });

      // 2. Create Booking (Financial tracker)
      const bookingResult = await db.execute(
        "INSERT INTO bookings (guest_id, room_id, check_in_date, check_out_date, status) VALUES (?, ?, ?, ?, 'Checked-In')",
        [selectedContact.id, parseInt(booking.roomId), booking.checkInDate, booking.checkOutDate]
      );
      const bookingId = bookingResult.lastInsertId;

      // 3. Create Folio
      await db.execute("INSERT INTO folios (booking_id) VALUES (?)", [bookingId]);

      // 4. Update Room Status
      await db.execute("UPDATE rooms SET status = 'Occupied' WHERE id = ?", [parseInt(booking.roomId)]);
      updateRoomStatus(parseInt(booking.roomId), "Occupied");

      onClose();
    } catch (err: any) {
      console.error(err);
      alert("Check-in failed: " + (err?.message || err));
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 bg-slate-900/40 backdrop-blur-sm flex items-center justify-center p-4 z-50">
      <div className="bg-white rounded-2xl shadow-xl w-full max-w-lg overflow-hidden flex flex-col max-h-[90vh]">
        <div className="p-4 border-b flex justify-between items-center bg-slate-50 shrink-0">
          <h3 className="font-bold text-lg text-slate-800 flex items-center gap-2">
            {step === "search" && "Find or Create Guest"}
            {step === "new" && <><button onClick={() => setStep("search")}><ArrowLeft size={18}/></button> Create Guest</>}
            {step === "book" && <><button onClick={() => setStep("search")}><ArrowLeft size={18}/></button> Finalize Check-In</>}
          </h3>
          <button onClick={onClose} className="p-1 hover:bg-slate-200 rounded-full transition-colors">
            <X size={20} className="text-slate-500" />
          </button>
        </div>

        <div className="overflow-y-auto p-6">
          {/* STEP 1: Search Contact */}
          {step === "search" && (
            <div className="space-y-4">
              <div className="relative">
                <Search className="absolute left-3 top-3.5 text-slate-400" size={18} />
                <input
                  autoFocus
                  className="w-full pl-10 pr-4 py-3 border rounded-xl focus:ring-2 focus:ring-green-500 outline-none bg-slate-50"
                  placeholder="Search by name, phone, or ID..."
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                />
              </div>

              <div className="space-y-2 max-h-60 overflow-y-auto">
                {searchResults.map(c => (
                  <button 
                    key={c.id} 
                    onClick={() => { setSelectedContact(c); setStep("book"); }}
                    className="w-full text-left p-4 border rounded-xl hover:bg-green-50 hover:border-green-200 transition-all flex justify-between items-center"
                  >
                    <div>
                      <h4 className="font-bold text-slate-800">{c.first_name || c.name} {c.last_name}</h4>
                      <p className="text-sm font-mono text-slate-500">{c.phone} &bull; ID: {c.id_number}</p>
                    </div>
                  </button>
                ))}
                {query.length >= 2 && searchResults.length === 0 && (
                  <p className="text-center text-slate-400 py-4 font-bold">No contacts found.</p>
                )}
              </div>

              <div className="pt-4 border-t border-slate-100">
                <button 
                  onClick={() => setStep("new")}
                  className="w-full py-3 bg-slate-900 text-white rounded-xl font-bold flex justify-center items-center gap-2 hover:bg-slate-800"
                >
                  <UserPlus size={18} /> Create New Contact
                </button>
              </div>
            </div>
          )}

          {/* STEP 2: New Contact Form */}
          {step === "new" && (
            <form onSubmit={handleCreateContact} className="space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <input required placeholder="First Name" className="px-3 py-3 border rounded-xl focus:ring-2 focus:ring-green-500 w-full" value={newContact.first_name} onChange={e => setNewContact({...newContact, first_name: e.target.value})} />
                <input required placeholder="Last Name" className="px-3 py-3 border rounded-xl focus:ring-2 focus:ring-green-500 w-full" value={newContact.last_name} onChange={e => setNewContact({...newContact, last_name: e.target.value})} />
              </div>
              <div className="grid grid-cols-2 gap-4">
                <input required placeholder="Phone" className="px-3 py-3 border rounded-xl focus:ring-2 focus:ring-green-500 w-full" value={newContact.phone} onChange={e => setNewContact({...newContact, phone: e.target.value})} />
                <input placeholder="Email" type="email" className="px-3 py-3 border rounded-xl focus:ring-2 focus:ring-green-500 w-full" value={newContact.email} onChange={e => setNewContact({...newContact, email: e.target.value})} />
              </div>
              <div className="grid grid-cols-2 gap-4">
                <input required placeholder="ID Number" className="px-3 py-3 border rounded-xl focus:ring-2 focus:ring-green-500 w-full" value={newContact.id_number} onChange={e => setNewContact({...newContact, id_number: e.target.value})} />
                <select className="px-3 py-3 border rounded-xl focus:ring-2 focus:ring-green-500 bg-white w-full" value={newContact.id_type} onChange={e => setNewContact({...newContact, id_type: e.target.value})}>
                  <option>National ID</option>
                  <option>Passport</option>
                </select>
              </div>
              <button disabled={loading} className="w-full py-3 bg-green-600 text-white rounded-xl font-bold hover:bg-green-700">Save & Continue</button>
            </form>
          )}

          {/* STEP 3: Booking Form */}
          {step === "book" && selectedContact && (
            <form onSubmit={handleCheckIn} className="space-y-4">
              <div className="bg-slate-50 p-4 rounded-xl border border-slate-100 flex gap-4 items-center">
                <div className="w-12 h-12 bg-green-100 text-green-700 rounded-full flex items-center justify-center font-black">
                   <User />
                </div>
                <div>
                  <h4 className="font-bold text-slate-800">{selectedContact.first_name || selectedContact.name} {selectedContact.last_name}</h4>
                  <p className="text-sm font-mono text-slate-500">{selectedContact.phone} &bull; ID: {selectedContact.id_number}</p>
                </div>
              </div>

              <div className="space-y-1">
                <label className="text-sm font-medium text-slate-700">Select Room</label>
                <select
                  required
                  className="w-full px-3 py-3 border rounded-xl focus:ring-2 focus:ring-green-500 outline-none bg-white"
                  value={booking.roomId}
                  onChange={(e) => setBooking({ ...booking, roomId: e.target.value })}
                >
                  <option value="">Choose a room...</option>
                  {availableRooms.map(room => (
                    <option key={room.id} value={room.id}>
                      Room {room.number} ({room.type} - {room.price} ETB)
                    </option>
                  ))}
                </select>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-1">
                  <label className="text-sm font-medium text-slate-700">Check-In</label>
                  <input
                    type="date"
                    required
                    className="w-full px-3 py-3 border rounded-xl focus:ring-2 focus:ring-green-500 outline-none"
                    value={booking.checkInDate}
                    onChange={(e) => setBooking({ ...booking, checkInDate: e.target.value })}
                  />
                </div>
                <div className="space-y-1">
                  <label className="text-sm font-medium text-slate-700">Check-Out</label>
                  <input
                    type="date"
                    required
                    className="w-full px-3 py-3 border rounded-xl focus:ring-2 focus:ring-green-500 outline-none"
                    value={booking.checkOutDate}
                    onChange={(e) => setBooking({ ...booking, checkOutDate: e.target.value })}
                  />
                </div>
              </div>

              <button disabled={loading} className="w-full mt-4 py-3 bg-green-600 text-white rounded-xl font-bold flex items-center justify-center gap-2 hover:bg-green-700 shadow-sm">
                <Save size={18} /> Complete Check-In
              </button>
            </form>
          )}

        </div>
      </div>
    </div>
  );
};
