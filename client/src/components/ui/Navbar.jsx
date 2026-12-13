import React from 'react';
import {
  Calendar,
  Clock,
  Compass,
  ShieldCheck,
  ShoppingBag,
  Ticket,
  UtensilsCrossed,
} from 'lucide-react';

export function Navbar({
  settings,
  date,
  onDateChange,
  timeSlot,
  onTimeSlotChange,
  tables,
  selectedTable,
  onFocusTable,
  onResetView,
  onOpenMenu,
  onOpenLookup,
  cartCount,
  onOpenAdmin,
}) {
  const timeSlots = settings?.timeSlots || [
    '12:00 PM',
    '1:30 PM',
    '6:00 PM',
    '7:30 PM',
    '9:00 PM',
    '10:30 PM',
  ];

  return (
    <header className="pointer-events-none fixed top-0 left-0 right-0 z-30 p-3 flex flex-col gap-2">
      <div className="flex flex-wrap items-center justify-between gap-2">
        {/* Navy & Cream Crest with Coral Accent */}
        <div className="pointer-events-auto hotel-panel rounded-xl px-3.5 py-2 flex items-center gap-2.5">
          <div className="w-1.5 h-8 rounded-full bg-[#E06D53]" />
          <div>
            <div className="flex items-center gap-2">
              <h1 className="font-display text-[22px] font-semibold tracking-[0.18em] text-[#14213D] leading-none">
                {settings?.restaurantName || 'AURELIA'}
              </h1>
              <span
                className={`text-[12px] font-medium px-2 py-0.5 rounded-md ${
                  settings?.isOpen !== false
                    ? 'bg-[#3F8260]/12 text-[#2E6B4D]'
                    : 'bg-[#E06D53]/15 text-[#B54732]'
                }`}
              >
                {settings?.isOpen !== false ? 'Open' : 'Paused'}
              </span>
            </div>
            <p className="text-[12px] text-[#525E75] hidden sm:block mt-0.5">
              Grand Hotel Dining Room
            </p>
          </div>
        </div>

        {/* Date & Time Slot Selector */}
        <div className="pointer-events-auto hotel-panel rounded-xl px-2.5 py-1.5 flex flex-wrap items-center gap-2">
          <label className="flex items-center gap-1.5 text-[12px] text-[#14213D] bg-[#F2EAE0] border border-[#14213D]/12 rounded-lg px-2.5 py-1">
            <Calendar className="w-3.5 h-3.5 text-[#E06D53]" />
            <input
              type="date"
              value={date}
              onChange={(e) => onDateChange(e.target.value)}
              className="bg-transparent text-[#14213D] text-[12px] focus:outline-none cursor-pointer"
            />
          </label>

          <label className="flex items-center gap-1.5 text-[12px] text-[#14213D] bg-[#F2EAE0] border border-[#14213D]/12 rounded-lg px-2.5 py-1">
            <Clock className="w-3.5 h-3.5 text-[#E06D53]" />
            <select
              value={timeSlot}
              onChange={(e) => onTimeSlotChange(e.target.value)}
              className="bg-transparent text-[#14213D] text-[12px] focus:outline-none cursor-pointer"
            >
              {timeSlots.map((slot) => (
                <option key={slot} value={slot} className="bg-[#FAF6F0] text-[#14213D]">
                  {slot}
                </option>
              ))}
            </select>
          </label>
        </div>

        {/* Action Buttons */}
        <div className="pointer-events-auto flex items-center gap-2">
          <button
            type="button"
            onClick={onResetView}
            title="Return to Entrance"
            className="hotel-pill hover:bg-[#14213D] text-[#14213D] hover:text-[#FAF6F0] rounded-lg px-3 py-1.5 text-[14px] font-medium flex items-center gap-1.5 transition cursor-pointer"
          >
            <Compass className="w-4 h-4 text-[#E06D53]" />
            <span className="hidden md:inline">Entrance</span>
          </button>

          <button
            type="button"
            onClick={() => onOpenMenu(selectedTable?.tableNumber || null)}
            className="hotel-pill hover:bg-[#14213D] text-[#14213D] hover:text-[#FAF6F0] rounded-lg px-3 py-1.5 text-[14px] font-medium flex items-center gap-1.5 transition cursor-pointer"
          >
            <UtensilsCrossed className="w-4 h-4 text-[#E06D53]" />
            <span>Menu</span>
            {cartCount > 0 && (
              <span className="ml-0.5 inline-flex items-center gap-1 px-1.5 py-0.5 rounded-md bg-[#E06D53] text-[#FAF6F0] text-[12px] font-medium">
                <ShoppingBag className="w-3 h-3" />
                {cartCount}
              </span>
            )}
          </button>

          <button
            type="button"
            onClick={onOpenLookup}
            className="hotel-pill hover:bg-[#14213D] text-[#14213D] hover:text-[#FAF6F0] rounded-lg px-3 py-1.5 text-[14px] font-medium flex items-center gap-1.5 transition cursor-pointer"
          >
            <Ticket className="w-4 h-4 text-[#E06D53]" />
            <span className="hidden sm:inline">My Booking</span>
          </button>

          <button
            type="button"
            onClick={onOpenAdmin}
            className="hotel-pill hover:bg-[#14213D] text-[#14213D] hover:text-[#FAF6F0] rounded-lg px-3 py-1.5 text-[14px] font-medium flex items-center gap-1.5 transition cursor-pointer"
          >
            <ShieldCheck className="w-4 h-4 text-[#E06D53]" />
            <span>Admin</span>
          </button>
        </div>
      </div>

      {/* Compact Table Navigation Strip */}
      <div className="pointer-events-auto self-start hotel-pill rounded-lg px-2 py-1 flex items-center gap-1 overflow-x-auto max-w-full">
        <span className="text-[12px] text-[#525E75] px-1.5 hidden sm:inline">Tables:</span>
        {tables.map((t) => {
          const active = selectedTable?.tableNumber === t.tableNumber;
          return (
            <button
              key={t.tableNumber}
              type="button"
              onClick={() => onFocusTable(t)}
              className={`px-2 py-0.5 rounded-md text-[12px] font-medium transition flex items-center gap-1.5 cursor-pointer whitespace-nowrap ${
                active
                  ? 'bg-[#14213D] text-[#FAF6F0]'
                  : 'text-[#14213D] hover:bg-[#F2EAE0]'
              }`}
            >
              <span>T{t.tableNumber}</span>
              <span
                className={`w-1.5 h-1.5 rounded-full ${
                  !t.isActive || t.availableCount === 0
                    ? 'bg-[#C8524B]'
                    : active
                      ? 'bg-[#E06D53]'
                      : 'bg-[#3F8260]'
                }`}
              />
            </button>
          );
        })}
      </div>
    </header>
  );
}
