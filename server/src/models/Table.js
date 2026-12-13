import mongoose from 'mongoose';

const chairSchema = new mongoose.Schema(
  {
    chairId: { type: String, required: true },
    label: { type: String, required: true },
    localPosition: {
      x: { type: Number, required: true },
      y: { type: Number, default: 0 },
      z: { type: Number, required: true },
    },
    rotationY: { type: Number, default: 0 },
    isActive: { type: Boolean, default: true },
  },
  { _id: false }
);

const tableSchema = new mongoose.Schema(
  {
    tableNumber: { type: String, required: true, unique: true },
    name: { type: String, required: true },
    capacity: { type: Number, required: true },
    shape: { type: String, enum: ['round', 'square', 'banquet'], default: 'square' },
    zone: { type: String, default: 'Main Dining' },
    position: {
      x: { type: Number, required: true },
      y: { type: Number, default: 0 },
      z: { type: Number, required: true },
    },
    rotationY: { type: Number, default: 0 },
    isActive: { type: Boolean, default: true },
    chairs: [chairSchema],
  },
  { timestamps: true }
);

export const Table = mongoose.model('Table', tableSchema);
