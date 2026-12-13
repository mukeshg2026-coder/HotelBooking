import React, { useState } from 'react';
import { Calendar, Clock, Search, Ticket, X } from 'lucide-react';
import { api } from '../../services/api';

export function BookingLookupModal({ isOpen, onClose }) {
  const [query, setQuery] = useState('');
  const [results, setResults] = useState([]);
  const [searched, setSearched] = useState(false);
  const [loading, setLoading] = useState(false);

  if (!isOpen) return null;

  const handleSearch = async (e) => {
    e.preventDefault();
    const q = query.trim().toLowerCase();
    if (!q) return;
    setLoading(true);
    try {
      const all = await api.getReservations();
      const matched = all.filter(
        (r) =>
          r.bookingId.toLowerCase().includes(q) ||
          r.mobileNumber.toLowerCase().includes(q) ||
          r.customerName.toLowerCase().includes(q)
      );
      setResults(matched);
      setSearched(true);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="My Bookings"
      className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-5 bg-[#14213D]/55 backdrop-blur-sm"
    >
      <div className="bg-[#FAF6F0] border border-[#14213D]/15 w-full max-w-md rounded-2xl overflow-hidden shadow-2xl">
        <div className="px-5 py-4 border-b border-[#E5D9CA] flex items-center justify-between bg-[#F2EAE0]">
          <div className="flex items-center gap-2.5">
            <Ticket className="w-5 h-5 text-[#E06D53]" />
            <div>
              <h2 className="font-display text-[24px] font-semibold text-[#14213D] leading-tight">
                Find Your Reservation
              </h2>
              <p className="text-[12px] text-[#525E75]">
                Search by Booking ID, Name, or Mobile Number
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg hover:bg-[#E5D9CA] text-[#525E75] hover:text-[#14213D] cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-5 space-y-4">
          <form onSubmit={handleSearch} className="flex gap-2">
            <div className="relative flex-1">
              <Search className="w-4 h-4 text-[#525E75] absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                placeholder="e.g. AUR-2026-1042 or Elena"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                className="w-full pl-9 pr-3 py-2 rounded-lg bg-[#F2EAE0] border border-[#14213D]/15 text-[14px] text-[#14213D] focus:outline-none focus:border-[#E06D53]"
              />
            </div>
            <button
              type="submit"
              disabled={loading}
              className="px-4 py-2 rounded-lg bg-[#14213D] hover:bg-[#1F3258] text-[#FAF6F0] text-[14px] font-medium cursor-pointer"
            >
              {loading ? '...' : 'Find'}
            </button>
          </form>

          <div className="max-h-64 overflow-y-auto custom-scroll space-y-2.5">
            {searched && results.length === 0 && (
              <p className="text-center text-[13px] text-[#525E75] py-6">
                No reservations matched &ldquo;{query}&rdquo;.
              </p>
            )}

            {results.map((r) => (
              <div
                key={r._id}
                className="p-3.5 rounded-xl bg-[#F2EAE0] border border-[#E5D9CA] space-y-1.5 text-[13px]"
              >
                <div className="flex items-center justify-between">
                  <span className="font-mono font-semibold text-[#FAF6F0] bg-[#14213D] px-2 py-0.5 rounded">
                    {r.bookingId}
                  </span>
                  <span
                    className={`px-2 py-0.5 rounded text-[12px] font-medium ${
                      r.status === 'Cancelled'
                        ? 'bg-[#C8524B]/15 text-[#9C3B35]'
                        : 'bg-[#3F8260]/15 text-[#2E6B4D]'
                    }`}
                  >
                    {r.status}
                  </span>
                </div>
                <p className="font-medium text-[#14213D] text-[14px]">
                  {r.customerName} · {r.guests} Guest(s)
                </p>
                <div className="flex flex-wrap items-center gap-3 text-[12px] text-[#525E75]">
                  <span className="flex items-center gap-1">
                    <Calendar className="w-3.5 h-3.5 text-[#E06D53]" />
                    {r.date}
                  </span>
                  <span className="flex items-center gap-1">
                    <Clock className="w-3.5 h-3.5 text-[#E06D53]" />
                    {r.timeSlot}
                  </span>
                </div>
                <p className="text-[12px] text-[#14213D]">
                  Table <strong>{r.tableNumber}</strong> · Seats: {r.selectedChairs.join(', ')}
                </p>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
