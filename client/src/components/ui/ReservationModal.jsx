import React, { useEffect, useState } from 'react';
import {
  Armchair,
  Calendar,
  CheckCircle2,
  Clock,
  Phone,
  User,
  Users,
  X,
} from 'lucide-react';
import { api } from '../../services/api';

export function ReservationModal({
  isOpen,
  onClose,
  table,
  selectedChairIds,
  onToggleChair,
  date,
  onDateChange,
  timeSlot,
  onTimeSlotChange,
  timeSlots,
  cart,
  onClearCart,
  onBookingSuccess,
}) {
  const [customerName, setCustomerName] = useState('');
  const [mobileNumber, setMobileNumber] = useState('');
  const [guests, setGuests] = useState(Math.max(1, selectedChairIds.length));
  const [specialRequests, setSpecialRequests] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [confirmedData, setConfirmedData] = useState(null);

  useEffect(() => {
    if (isOpen) {
      setError('');
      setGuests((prev) => Math.max(1, Math.min(prev, selectedChairIds.length || 1)));
      if (selectedChairIds.length > 0) {
        setGuests(selectedChairIds.length);
      }
    } else {
      setConfirmedData(null);
    }
  }, [isOpen, selectedChairIds.length]);

  if (!isOpen || !table) return null;

  const cartSubtotal = cart.reduce((sum, item) => sum + item.price * item.quantity, 0);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    if (!customerName.trim()) return setError('Please enter your full name.');
    if (!mobileNumber.trim() || mobileNumber.trim().length < 7) {
      return setError('Please enter a valid mobile number.');
    }
    if (selectedChairIds.length === 0) {
      return setError('Please select at least one available chair.');
    }
    if (Number(guests) > selectedChairIds.length) {
      return setError(
        `Number of guests (${guests}) exceeds selected chairs (${selectedChairIds.length}).`
      );
    }

    setSubmitting(true);
    try {
      const result = await api.createReservation({
        customerName: customerName.trim(),
        mobileNumber: mobileNumber.trim(),
        date,
        timeSlot,
        guests: Number(guests),
        tableNumber: table.tableNumber,
        selectedChairs: selectedChairIds,
        specialRequests: specialRequests.trim(),
        cartItems: cart.map((c) => ({ menuItemId: c._id, quantity: c.quantity })),
      });

      setConfirmedData(result);
      if (cart.length > 0) onClearCart();
      onBookingSuccess?.(result);
    } catch (err) {
      setError(err.message || 'Unable to complete booking.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Table Reservation"
      className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-5 bg-[#14213D]/55 backdrop-blur-sm"
    >
      <div className="bg-[#FAF6F0] border border-[#14213D]/15 w-full max-w-lg rounded-2xl overflow-hidden shadow-2xl">
        <div className="px-5 py-4 border-b border-[#E5D9CA] flex items-center justify-between bg-[#F2EAE0]">
          <div>
            <span className="text-[12px] uppercase tracking-wider text-[#E06D53] font-semibold">
              Table {table.tableNumber} · {table.zone}
            </span>
            <h2 className="font-display text-[28px] font-semibold text-[#14213D] leading-tight">
              {confirmedData ? 'Reservation Confirmed' : 'Table Reservation'}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg hover:bg-[#E5D9CA] text-[#525E75] hover:text-[#14213D] transition cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {confirmedData ? (
          <div className="p-6 space-y-4 text-center">
            <div className="w-12 h-12 mx-auto rounded-full bg-[#3F8260]/15 text-[#3F8260] flex items-center justify-center">
              <CheckCircle2 className="w-7 h-7" />
            </div>

            <div>
              <p className="text-[12px] uppercase tracking-wider text-[#525E75] mb-1">
                Booking Reference
              </p>
              <div className="inline-block px-4 py-1.5 rounded-lg bg-[#14213D] font-mono text-[18px] font-semibold text-[#FAF6F0] border border-[#E06D53]/60">
                {confirmedData.reservation.bookingId}
              </div>
            </div>

            <div className="bg-[#F2EAE0] border border-[#E5D9CA] rounded-xl p-4 text-left text-[14px] space-y-2">
              <div className="flex justify-between">
                <span className="text-[#525E75]">Guest</span>
                <span className="font-medium text-[#14213D]">
                  {confirmedData.reservation.customerName} ({confirmedData.reservation.mobileNumber})
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-[#525E75]">Date &amp; Time</span>
                <span className="font-medium text-[#E06D53]">
                  {confirmedData.reservation.date} at {confirmedData.reservation.timeSlot}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-[#525E75]">Table &amp; Seats</span>
                <span className="font-medium text-[#14213D]">
                  Table {confirmedData.reservation.tableNumber} ·{' '}
                  {confirmedData.reservation.selectedChairs.join(', ')}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-[#525E75]">Party Size</span>
                <span className="font-medium text-[#14213D]">
                  {confirmedData.reservation.guests} Guest(s)
                </span>
              </div>
              {confirmedData.order && (
                <div className="pt-2 border-t border-[#E5D9CA] flex justify-between text-[#2E6B4D]">
                  <span>Pre-Ordered Menu ({confirmedData.order.orderId})</span>
                  <span className="font-semibold">${confirmedData.order.total.toFixed(2)}</span>
                </div>
              )}
            </div>

            <button
              type="button"
              onClick={onClose}
              className="w-full py-2.5 rounded-lg bg-[#14213D] hover:bg-[#1F3258] text-[#FAF6F0] font-medium text-[14px] transition cursor-pointer"
            >
              Return to Dining Room
            </button>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="p-5 space-y-3.5 max-h-[80vh] overflow-y-auto custom-scroll">
            {error && (
              <div className="p-3 rounded-lg bg-[#C8524B]/12 border border-[#C8524B]/35 text-[#9C3B35] text-[13px]">
                {error}
              </div>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-[12px] text-[#525E75] mb-1">Customer Name *</label>
                <div className="relative">
                  <User className="w-4 h-4 text-[#E06D53] absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    required
                    value={customerName}
                    onChange={(e) => setCustomerName(e.target.value)}
                    placeholder="e.g. Julian Mercer"
                    className="w-full pl-9 pr-3 py-2 rounded-lg bg-[#F2EAE0] border border-[#14213D]/15 text-[14px] text-[#14213D] focus:outline-none focus:border-[#E06D53]"
                  />
                </div>
              </div>

              <div>
                <label className="block text-[12px] text-[#525E75] mb-1">Mobile Number *</label>
                <div className="relative">
                  <Phone className="w-4 h-4 text-[#E06D53] absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type="tel"
                    required
                    value={mobileNumber}
                    onChange={(e) => setMobileNumber(e.target.value)}
                    placeholder="+1 555-0199"
                    className="w-full pl-9 pr-3 py-2 rounded-lg bg-[#F2EAE0] border border-[#14213D]/15 text-[14px] text-[#14213D] focus:outline-none focus:border-[#E06D53]"
                  />
                </div>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div>
                <label className="block text-[12px] text-[#525E75] mb-1">Booking Date *</label>
                <div className="relative">
                  <Calendar className="w-4 h-4 text-[#E06D53] absolute left-2.5 top-1/2 -translate-y-1/2" />
                  <input
                    type="date"
                    required
                    value={date}
                    onChange={(e) => onDateChange(e.target.value)}
                    className="w-full pl-8 pr-2 py-2 rounded-lg bg-[#F2EAE0] border border-[#14213D]/15 text-[13px] text-[#14213D] focus:outline-none focus:border-[#E06D53]"
                  />
                </div>
              </div>

              <div>
                <label className="block text-[12px] text-[#525E75] mb-1">Booking Time *</label>
                <div className="relative">
                  <Clock className="w-4 h-4 text-[#E06D53] absolute left-2.5 top-1/2 -translate-y-1/2" />
                  <select
                    value={timeSlot}
                    onChange={(e) => onTimeSlotChange(e.target.value)}
                    className="w-full pl-8 pr-2 py-2 rounded-lg bg-[#F2EAE0] border border-[#14213D]/15 text-[13px] text-[#14213D] focus:outline-none focus:border-[#E06D53]"
                  >
                    {timeSlots.map((slot) => (
                      <option key={slot} value={slot}>
                        {slot}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-[12px] text-[#525E75] mb-1">Guests *</label>
                <div className="relative">
                  <Users className="w-4 h-4 text-[#E06D53] absolute left-2.5 top-1/2 -translate-y-1/2" />
                  <input
                    type="number"
                    min={1}
                    max={table.capacity}
                    required
                    value={guests}
                    onChange={(e) => setGuests(Number(e.target.value))}
                    className="w-full pl-8 pr-2 py-2 rounded-lg bg-[#F2EAE0] border border-[#14213D]/15 text-[13px] text-[#14213D] focus:outline-none focus:border-[#E06D53]"
                  />
                </div>
              </div>
            </div>

            <div className="p-3 rounded-xl bg-[#F2EAE0] border border-[#E5D9CA]">
              <div className="flex items-center justify-between text-[13px] mb-2">
                <span className="text-[#14213D] font-medium">
                  Selected Seats at Table {table.tableNumber}
                </span>
                <span className="text-[#2B5B94] font-medium">
                  {selectedChairIds.length} Selected
                </span>
              </div>
              <div className="flex flex-wrap gap-1.5">
                {table.chairs.map((chair) => {
                  const isBooked = !table.isActive || !chair.isActive || chair.isBooked;
                  const isSelected = selectedChairIds.includes(chair.chairId);
                  return (
                    <button
                      key={chair.chairId}
                      type="button"
                      disabled={isBooked}
                      onClick={() => onToggleChair(table, chair)}
                      className={`px-2.5 py-1 rounded-lg text-[12px] font-medium border flex items-center gap-1 transition ${
                        isBooked
                          ? 'bg-[#C8524B]/12 border-[#C8524B]/30 text-[#9C3B35] cursor-not-allowed'
                          : isSelected
                            ? 'bg-[#2B5B94] border-[#2B5B94] text-[#FAF6F0] cursor-pointer'
                            : 'bg-[#3F8260]/12 border-[#3F8260]/35 text-[#2E6B4D] cursor-pointer'
                      }`}
                    >
                      <Armchair className="w-3.5 h-3.5" />
                      {chair.label}
                    </button>
                  );
                })}
              </div>
            </div>

            {cart.length > 0 && (
              <div className="p-2.5 rounded-lg bg-[#FCECE8] border border-[#E06D53]/30 flex items-center justify-between text-[13px]">
                <span className="text-[#14213D]">
                  Pre-ordered Dishes ({cart.reduce((s, c) => s + c.quantity, 0)} items)
                </span>
                <span className="font-semibold text-[#E06D53]">${cartSubtotal.toFixed(2)} + tax</span>
              </div>
            )}

            <div>
              <label className="block text-[12px] text-[#525E75] mb-1">
                Special Requests (Optional)
              </label>
              <input
                type="text"
                value={specialRequests}
                onChange={(e) => setSpecialRequests(e.target.value)}
                placeholder="Dietary notes, celebration preferences..."
                className="w-full px-3 py-2 rounded-lg bg-[#F2EAE0] border border-[#14213D]/15 text-[14px] text-[#14213D] focus:outline-none focus:border-[#E06D53]"
              />
            </div>

            <button
              type="submit"
              disabled={submitting || selectedChairIds.length === 0}
              className="w-full py-2.5 rounded-lg bg-[#14213D] hover:bg-[#1F3258] disabled:bg-[#E5D9CA] disabled:text-[#525E75] text-[#FAF6F0] font-medium text-[14px] transition cursor-pointer disabled:cursor-not-allowed"
            >
              {submitting ? 'Confirming Reservation...' : 'Confirm Reservation'}
            </button>
          </form>
        )}
      </div>
    </div>
  );
}
