import React, { useState, useEffect } from "react";
import { searchContacts, getGuestHistory, Contact, GuestStay } from "../services/contactService";
import { Users, Search, Printer, History, Calendar, Box, X } from "lucide-react";
import PrintingService from "../utils/printingService";

export const ContactsView: React.FC = () => {
  const [contacts, setContacts] = useState<Contact[]>([]);
  const [query, setQuery] = useState("");
  const [selectedContact, setSelectedContact] = useState<Contact | null>(null);
  const [history, setHistory] = useState<GuestStay[]>([]);

  useEffect(() => {
    // Load top contacts by default
    searchContacts(query).then(setContacts);
  }, [query]);

  const loadProfile = async (contact: Contact) => {
    setSelectedContact(contact);
    const stays = await getGuestHistory(contact.id);
    setHistory(stays);
  };

  const closeProfile = () => {
    setSelectedContact(null);
    setHistory([]);
  };

  const handlePrint = () => {
    if (!selectedContact) return;
    
    const printData = {
      name: `${selectedContact.first_name || selectedContact.name} ${selectedContact.last_name || ''}`,
      phone: selectedContact.phone || 'N/A',
      nationality: selectedContact.nationality || 'N/A',
      history: history.map(h => ({
        room_number: h.room_number,
        check_in_date: h.check_in_date,
        check_out_date: h.check_out_date,
        status: h.status
      }))
    };
    
    PrintingService.print('guest_profile', printData);
  };

  return (
    <div className="flex-1 flex flex-col h-full bg-slate-50 relative">
      <div className="p-8 flex-1 flex flex-col h-full">
        <h1 className="text-3xl font-black text-slate-800 flex items-center gap-3 mb-6">
          <img src="/logo.png" alt="Logo" className="w-8 h-8 object-contain" />
          Contact Directory
        </h1>

        <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-sm flex gap-3 items-center mb-6">
          <Search className="text-slate-400" />
          <input
            className="flex-1 outline-none font-medium"
            placeholder="Search by name, phone, email, or ID number..."
            value={query}
            onChange={(e) => setQuery(e.target.value)}
          />
        </div>

        <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden shadow-sm flex-1 overflow-y-auto">
          <table className="w-full text-left text-sm">
            <thead className="bg-slate-50 border-b border-slate-200 text-slate-500 uppercase font-black text-[11px] tracking-wider sticky top-0">
              <tr>
                <th className="p-4">Type</th>
                <th className="p-4">Name</th>
                <th className="p-4">Phone</th>
                <th className="p-4">ID</th>
                <th className="p-4">Registered</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {contacts.map(c => (
                <tr key={c.id} onClick={() => loadProfile(c)} className="hover:bg-slate-50 cursor-pointer">
                  <td className="p-4">
                    <span className="px-2 py-1 bg-slate-100 text-slate-700 font-bold text-[10px] rounded-md tracking-widest">{c.type}</span>
                  </td>
                  <td className="p-4 font-bold text-slate-800">{c.first_name || c.name} {c.last_name}</td>
                  <td className="p-4 font-mono text-slate-600">{c.phone || '--'}</td>
                  <td className="p-4 font-mono text-slate-600">{c.id_type} {c.id_number}</td>
                  <td className="p-4 text-slate-400">{c.created_at?.split(' ')[0]}</td>
                </tr>
              ))}
            </tbody>
          </table>
          {contacts.length === 0 && (
            <div className="p-12 text-center text-slate-400 font-bold flex flex-col items-center">
              <Box size={48} className="mb-4 opacity-50" />
              No contacts found matching your query.
            </div>
          )}
        </div>
      </div>

      {/* Profile Modal - also acts as the Printable View */}
      {selectedContact && (
        <div className="fixed inset-0 bg-slate-900/40 backdrop-blur-sm flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-3xl shadow-2xl w-full max-w-3xl overflow-hidden flex flex-col max-h-[90vh]">
            
            {/* Modal Header */}
            <div className="p-6 border-b border-slate-200 flex justify-between items-center bg-slate-50">
              <h3 className="font-black text-xl text-slate-800">Guest Profile</h3>
              <div className="flex gap-2">
                <button onClick={handlePrint} className="px-4 py-2 bg-slate-900 text-white rounded-xl font-bold flex items-center gap-2 hover:bg-slate-800 shadow-sm">
                  <Printer size={16} /> Print
                </button>
                <button onClick={closeProfile} className="p-2 hover:bg-slate-200 rounded-xl transition-colors">
                  <X size={20} className="text-slate-500" />
                </button>
              </div>
            </div>

            {/* Content Body */}
            <div className="p-10 overflow-auto flex-1">
              
              <div className="flex items-start justify-between border-b border-slate-200 pb-8 mb-8">
                <div>
                  <h1 className="text-4xl font-black text-slate-800 tracking-tight">{selectedContact.first_name || selectedContact.name} {selectedContact.last_name}</h1>
                  <span className="inline-block mt-3 px-3 py-1 bg-slate-100 text-slate-600 font-black text-sm tracking-widest rounded-lg">
                    {selectedContact.type}
                  </span>
                </div>
                <div className="text-right space-y-1">
                  <p className="text-slate-500 font-bold uppercase text-xs tracking-widest">Contact Info</p>
                  <p className="font-mono font-bold text-slate-800">{selectedContact.phone || 'N/A'}</p>
                  <p className="text-slate-600">{selectedContact.email || 'N/A'}</p>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-8 mb-10">
                <div className="bg-slate-50 p-6 rounded-2xl border border-slate-100">
                  <h4 className="text-xs font-black text-slate-400 uppercase tracking-widest mb-4">Identification</h4>
                  <div className="space-y-3">
                    <p className="flex justify-between border-b border-slate-100 pb-1">
                      <span className="text-slate-500">Document Type</span> <span className="font-bold">{selectedContact.id_type || '--'}</span>
                    </p>
                    <p className="flex justify-between border-b border-slate-100 pb-1">
                      <span className="text-slate-500">Document No.</span> <span className="font-mono font-bold">{selectedContact.id_number || '--'}</span>
                    </p>
                    <p className="flex justify-between border-b border-slate-100 pb-1">
                      <span className="text-slate-500">Nationality</span> <span className="font-bold">{selectedContact.nationality || '--'}</span>
                    </p>
                  </div>
                </div>
                <div className="bg-slate-50 p-6 rounded-2xl border border-slate-100">
                  <h4 className="text-xs font-black text-slate-400 uppercase tracking-widest mb-4">Account</h4>
                  <div className="space-y-3">
                    <p className="flex justify-between border-b border-slate-100 pb-1">
                      <span className="text-slate-500">Profile ID</span> <span className="font-mono font-bold text-blue-600">USR-{selectedContact.id}</span>
                    </p>
                    <p className="flex justify-between border-b border-slate-100 pb-1">
                      <span className="text-slate-500">Created On</span> <span className="font-mono font-bold">{selectedContact.created_at?.split(' ')[0]}</span>
                    </p>
                    <p className="flex justify-between border-b border-slate-100 pb-1">
                      <span className="text-slate-500">Address</span> <span className="font-bold text-right truncate max-w-[150px]">{selectedContact.address || '--'}</span>
                    </p>
                  </div>
                </div>
              </div>

              <div className="mt-8">
                <h4 className="flex items-center gap-2 text-xl font-black text-slate-800 mb-6">
                  <History className="text-slate-400" /> Lifetime Stay History
                </h4>
                
                {history.length > 0 ? (
                  <div className="border border-slate-200 rounded-2xl overflow-hidden">
                    <table className="w-full text-left">
                      <thead className="bg-slate-100 text-slate-600 font-bold uppercase text-[10px] tracking-widest">
                        <tr>
                          <th className="p-4">Room</th>
                          <th className="p-4">Check-In</th>
                          <th className="p-4">Check-Out</th>
                          <th className="p-4">Status</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100">
                        {history.map(h => (
                          <tr key={h.id}>
                            <td className="p-4 font-black">Room {h.room_number}</td>
                            <td className="p-4 font-mono flex items-center gap-2"><Calendar size={14} className="text-slate-400"/> {h.check_in_date}</td>
                            <td className="p-4 font-mono">{h.check_out_date}</td>
                            <td className="p-4">
                              <span className="font-bold text-[10px] px-2 py-1 rounded-md tracking-widest bg-slate-100 text-slate-600 uppercase">
                                {h.status}
                              </span>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                ) : (
                  <div className="p-8 text-center bg-slate-50 rounded-2xl border border-slate-100 border-dashed text-slate-500 font-bold">
                    This profile has no historical stays on record.
                  </div>
                )}
              </div>

            </div>
          </div>
        </div>
      )}
    </div>
  );
};
