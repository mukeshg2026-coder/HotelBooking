import mongoose from 'mongoose';

/**
 * Atomic seat-level lock guaranteeing zero double-booking for the same
 * (date, timeSlot, tableNumber, chairId) tuple at the database level.
 */
const seatLockSchema = new mongoose.Schema(
  {
    date: { type: String, required: true },
    timeSlot: { type: String, required: true },
    tableNumber: { type: String, required: true },
    chairId: { type: String, required: true },
    bookingId: { type: String, required: true, index: true },
  },
  { timestamps: true }
);

seatLockSchema.index(
  { date: 1, timeSlot: 1, tableNumber: 1, chairId: 1 },
  { unique: true, name: 'unique_seat_slot_lock' }
);

export const SeatLock = mongoose.model('SeatLock', seatLockSchema);
