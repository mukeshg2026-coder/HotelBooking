import mongoose from 'mongoose';

export const MENU_CATEGORIES = [
  'Starters',
  'Main Course',
  'Biriyani',
  'Pizza',
  'Burgers',
  'Desserts',
  'Drinks',
];

const menuItemSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true },
    category: {
      type: String,
      required: true,
      enum: MENU_CATEGORIES,
    },
    description: { type: String, required: true, trim: true },
    price: { type: Number, required: true, min: 0 },
    image: { type: String, required: true },
    dietary: {
      type: String,
      enum: ['Chef Special', 'Vegetarian', 'Vegan', 'Signature', 'Spicy', 'Classic'],
      default: 'Classic',
    },
    prepTime: { type: String, default: '15-20 min' },
    isAvailable: { type: Boolean, default: true },
  },
  { timestamps: true }
);

export const MenuItem = mongoose.model('MenuItem', menuItemSchema);
