import React from 'react';
import { Armchair, CalendarCheck2, UtensilsCrossed, X } from 'lucide-react';

export function TablePanel({
  table,
  selectedChairIds,
  onToggleChair,
  onSelectAllFree,
  onClearChairs,
  onClose,
  onOpenMenu,
  onStartBooking,
}) {
  if (!table) return null;

  const availableChairs = table.chairs.filter((c) => table.isActive && c.isActive && !c.isBooked);
  const bookedChairs = table.chairs.filter((c) => !table.isActive || !c.isActive || c.isBooked);

  return (
    <aside className="pointer-events-auto fixed bottom-4 right-4 left-4 sm:left-auto sm:w-[330px] z-30 hotel-panel rounded-xl p-4 text-[#14213D]">
      <div className="flex items-start justify-between gap-2 mb-3">
        <div>
          <div className="flex items-center gap-2">
            <span className="text-[12px] uppercase tracking-wider text-[#E06D53] font-semibold">
              {table.zone}
            </span>
            <span
              className={`text-[12px] px-2 py-0.5 rounded-md font-medium ${
                table.isActive
                  ? 'bg-[#3F8260]/15 text-[#2E6B4D]'
                  : 'bg-[#C8524B]/15 text-[#9C3B35]'
              }`}
            >
              {table.isActive ? `${availableChairs.length} Free` : 'Closed'}
            </span>
          </div>
          <h2 className="font-display text-[22px] font-semibold text-[#14213D] leading-tight mt-0.5">
            {table.name}{' '}
            <span className="text-[13px] font-sans font-normal text-[#525E75]">
              · {table.capacity} Chairs
            </span>
          </h2>
        </div>

        <button
          type="button"
          onClick={onClose}
          className="p-1 rounded-lg hover:bg-[#F2EAE0] text-[#525E75] hover:text-[#14213D] transition cursor-pointer"
          aria-label="Close table panel"
        >
          <X className="w-4 h-4" />
        </button>
      </div>

      {/* Chair Legend */}
      <div className="flex items-center justify-between text-[12px] text-[#525E75] bg-[#F2EAE0] rounded-lg px-2.5 py-1.5 mb-3">
        <span className="flex items-center gap-1.5">
          <span className="w-2 h-2 rounded-full bg-[#3F8260]" />
          Available ({availableChairs.length})
        </span>
        <span className="flex items-center gap-1.5">
          <span className="w-2 h-2 rounded-full bg-[#2B5B94]" />
          Selected ({selectedChairIds.length})
        </span>
        <span className="flex items-center gap-1.5">
          <span className="w-2 h-2 rounded-full bg-[#C8524B]" />
          Booked ({bookedChairs.length})
        </span>
      </div>

      {/* Compact Chair Selector Grid */}
      <div className="mb-3.5">
        <div className="flex items-center justify-between gap-2 mb-2">
          <p className="text-[12px] text-[#525E75]">Select seats in 3D or below:</p>
          {availableChairs.length > 0 && (
            <button
              type="button"
              onClick={() =>
                selectedChairIds.length === availableChairs.length
                  ? onClearChairs?.()
                  : onSelectAllFree?.(table)
              }
              className="text-[12px] font-medium text-[#E06D53] hover:text-[#14213D] underline underline-offset-2 cursor-pointer"
            >
              {selectedChairIds.length === availableChairs.length
                ? 'Clear seats'
                : 'Select all free'}
            </button>
          )}
        </div>
        <div className="grid grid-cols-2 sm:grid-cols-3 gap-1.5">
          {table.chairs.map((chair) => {
            const isBooked = !table.isActive || !chair.isActive || chair.isBooked;
            const isSelected = selectedChairIds.includes(chair.chairId);

            return (
              <button
                key={chair.chairId}
                type="button"
                disabled={isBooked}
                onClick={() => onToggleChair(table, chair)}
                className={`flex items-center justify-center gap-1 px-2 py-1.5 rounded-lg text-[12px] font-medium border transition ${
                  isBooked
                    ? 'bg-[#C8524B]/12 border-[#C8524B]/30 text-[#9C3B35] cursor-not-allowed opacity-80'
                    : isSelected
                      ? 'bg-[#2B5B94] border-[#2B5B94] text-[#FAF6F0] cursor-pointer'
                      : 'bg-[#3F8260]/12 border-[#3F8260]/35 text-[#2E6B4D] hover:bg-[#3F8260]/20 cursor-pointer'
                }`}
              >
                <Armchair className="w-3.5 h-3.5" />
                <span>{chair.label}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Actions */}
      <div className="flex items-center gap-2">
        <button
          type="button"
          onClick={() => onOpenMenu(table.tableNumber)}
          className="px-3 py-2 rounded-lg bg-[#F2EAE0] hover:bg-[#E8DFD1] text-[#14213D] text-[14px] font-medium flex items-center gap-1.5 transition cursor-pointer"
        >
          <UtensilsCrossed className="w-3.5 h-3.5 text-[#E06D53]" />
          <span>Menu</span>
        </button>

        <button
          type="button"
          disabled={!table.isActive || selectedChairIds.length === 0}
          onClick={onStartBooking}
          className="flex-1 px-3 py-2 rounded-lg bg-[#14213D] hover:bg-[#1F3258] disabled:bg-[#E8DFD1] disabled:text-[#525E75]/60 text-[#FAF6F0] font-medium text-[14px] flex items-center justify-center gap-1.5 transition cursor-pointer disabled:cursor-not-allowed"
        >
          <CalendarCheck2 className="w-3.5 h-3.5 text-[#E06D53]" />
          <span>
            {selectedChairIds.length > 0
              ? `Reserve (${selectedChairIds.length})`
              : 'Select Seats'}
          </span>
        </button>
      </div>
    </aside>
  );
}
