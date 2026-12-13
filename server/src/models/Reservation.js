import mongoose from 'mongoose';

const reservationSchema = new mongoose.Schema(
  {
    bookingId: { type: String, required: true, unique: true, index: true },
    customerName: { type: String, required: true, trim: true },
    mobileNumber: { type: String, required: true, trim: true },
    date: { type: String, required: true, index: true },
    timeSlot: { type: String, required: true, index: true },
    guests: { type: Number, required: true, min: 1 },
    tableNumber: { type: String, required: true, index: true },
    selectedChairs: {
      type: [String],
      required: true,
      validate: [(arr) => arr.length > 0, 'At least one chair must be selected'],
    },
    status: {
      type: String,
      enum: ['Confirmed', 'Seated', 'Completed', 'Cancelled'],
      default: 'Confirmed',
    },
    specialRequests: { type: String, default: '', trim: true },
    orderId: { type: String, default: null },
  },
  { timestamps: true }
);

export const Reservation = mongoose.model('Reservation', reservationSchema);
