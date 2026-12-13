import mongoose from 'mongoose';

const restaurantSettingsSchema = new mongoose.Schema(
  {
    key: { type: String, default: 'default', unique: true },
    restaurantName: { type: String, default: 'AURELIA' },
    isOpen: { type: Boolean, default: true },
    announcement: {
      type: String,
      default: 'Welcome to Aurelia Fine Dining — Reserve your exact table & seats in 3D.',
    },
    timeSlots: {
      type: [String],
      default: ['12:00 PM', '1:30 PM', '6:00 PM', '7:30 PM', '9:00 PM', '10:30 PM'],
    },
    taxRate: { type: Number, default: 0.08 },
  },
  { timestamps: true }
);

export const RestaurantSettings = mongoose.model('RestaurantSettings', restaurantSettingsSchema);
