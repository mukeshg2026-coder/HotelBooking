import { Table } from './models/Table.js';
import { MenuItem } from './models/MenuItem.js';
import { Reservation } from './models/Reservation.js';
import { SeatLock } from './models/SeatLock.js';
import { Order } from './models/Order.js';
import { RestaurantSettings } from './models/RestaurantSettings.js';

export const INITIAL_TABLES = [
  {
    tableNumber: '01',
    name: 'Table 01',
    capacity: 2,
    shape: 'round',
    zone: 'Window Alcove',
    position: { x: -5.2, y: 0, z: -1.8 },
    rotationY: 0,
    isActive: true,
    chairs: [
      { chairId: 'T01-C1', label: 'Chair 1', localPosition: { x: -0.95, y: 0, z: 0 }, rotationY: Math.PI / 2, isActive: true },
      { chairId: 'T01-C2', label: 'Chair 2', localPosition: { x: 0.95, y: 0, z: 0 }, rotationY: -Math.PI / 2, isActive: true },
    ],
  },
  {
    tableNumber: '02',
    name: 'Table 02',
    capacity: 4,
    shape: 'square',
    zone: 'West Salon',
    position: { x: -3.2, y: 0, z: 2.3 },
    rotationY: 0,
    isActive: true,
    chairs: [
      { chairId: 'T02-C1', label: 'Chair 1', localPosition: { x: 0, y: 0, z: -1.05 }, rotationY: 0, isActive: true },
      { chairId: 'T02-C2', label: 'Chair 2', localPosition: { x: 1.05, y: 0, z: 0 }, rotationY: -Math.PI / 2, isActive: true },
      { chairId: 'T02-C3', label: 'Chair 3', localPosition: { x: 0, y: 0, z: 1.05 }, rotationY: Math.PI, isActive: true },
      { chairId: 'T02-C4', label: 'Chair 4', localPosition: { x: -1.05, y: 0, z: 0 }, rotationY: Math.PI / 2, isActive: true },
    ],
  },
  {
    tableNumber: '03',
    name: 'Table 03',
    capacity: 6,
    shape: 'banquet',
    zone: 'Grand Center',
    position: { x: 1.3, y: 0, z: 0.1 },
    rotationY: 0,
    isActive: true,
    chairs: [
      { chairId: 'T03-C1', label: 'Chair 1', localPosition: { x: -0.75, y: 0, z: -1.08 }, rotationY: 0, isActive: true },
      { chairId: 'T03-C2', label: 'Chair 2', localPosition: { x: 0.75, y: 0, z: -1.08 }, rotationY: 0, isActive: true },
      { chairId: 'T03-C3', label: 'Chair 3', localPosition: { x: 1.65, y: 0, z: 0 }, rotationY: -Math.PI / 2, isActive: true },
      { chairId: 'T03-C4', label: 'Chair 4', localPosition: { x: 0.75, y: 0, z: 1.08 }, rotationY: Math.PI, isActive: true },
      { chairId: 'T03-C5', label: 'Chair 5', localPosition: { x: -0.75, y: 0, z: 1.08 }, rotationY: Math.PI, isActive: true },
      { chairId: 'T03-C6', label: 'Chair 6', localPosition: { x: -1.65, y: 0, z: 0 }, rotationY: Math.PI / 2, isActive: true },
    ],
  },
  {
    tableNumber: '04',
    name: 'Table 04',
    capacity: 4,
    shape: 'square',
    zone: 'East Salon',
    position: { x: 5.2, y: 0, z: 2.3 },
    rotationY: 0,
    isActive: true,
    chairs: [
      { chairId: 'T04-C1', label: 'Chair 1', localPosition: { x: 0, y: 0, z: -1.05 }, rotationY: 0, isActive: true },
      { chairId: 'T04-C2', label: 'Chair 2', localPosition: { x: 1.05, y: 0, z: 0 }, rotationY: -Math.PI / 2, isActive: true },
      { chairId: 'T04-C3', label: 'Chair 3', localPosition: { x: 0, y: 0, z: 1.05 }, rotationY: Math.PI, isActive: true },
      { chairId: 'T04-C4', label: 'Chair 4', localPosition: { x: -1.05, y: 0, z: 0 }, rotationY: Math.PI / 2, isActive: true },
    ],
  },
  {
    tableNumber: '05',
    name: 'Table 05',
    capacity: 2,
    shape: 'round',
    zone: "Chef's Alcove",
    position: { x: 5.4, y: 0, z: -2.4 },
    rotationY: 0,
    isActive: true,
    chairs: [
      { chairId: 'T05-C1', label: 'Chair 1', localPosition: { x: -0.95, y: 0, z: 0 }, rotationY: Math.PI / 2, isActive: true },
      { chairId: 'T05-C2', label: 'Chair 2', localPosition: { x: 0.95, y: 0, z: 0 }, rotationY: -Math.PI / 2, isActive: true },
    ],
  },
];

export const INITIAL_MENU_ITEMS = [
  // Starters
  {
    name: 'Truffle Burrata & Fig Bruschetta',
    category: 'Starters',
    description: 'Creamy artisanal Pugliese burrata over charred sourdough with roasted black figs, aged balsamic glaze, and shaved black truffle.',
    price: 16,
    image: 'https://images.unsplash.com/photo-1572695157366-5e585ab2b69f?auto=format&fit=crop&w=800&q=80',
    dietary: 'Vegetarian',
    prepTime: '12 min',
  },
  {
    name: 'Seared Scallops in Saffron Velouté',
    category: 'Starters',
    description: 'Pan-seared Atlantic sea scallops served on golden saffron beurre blanc with crispy prosciutto shards and micro herbs.',
    price: 22,
    image: 'https://images.unsplash.com/photo-1534422298391-e4f8c172dddb?auto=format&fit=crop&w=800&q=80',
    dietary: 'Chef Special',
    prepTime: '14 min',
  },
  {
    name: 'Crispy Lotus Stem & Chili Honey',
    category: 'Starters',
    description: 'Delicate flash-fried lotus root tossed in smoked Sichuan chili glaze, toasted sesame seeds, and scallions.',
    price: 14,
    image: 'https://images.unsplash.com/photo-1541014741259-de529411b96a?auto=format&fit=crop&w=800&q=80',
    dietary: 'Vegan',
    prepTime: '10 min',
  },

  // Main Course
  {
    name: 'Herb-Crusted Wagyu Ribeye',
    category: 'Main Course',
    description: '300g dry-aged Wagyu ribeye finished with rosemary bone-marrow butter, pomme purée, and roasted baby carrots.',
    price: 54,
    image: 'https://images.unsplash.com/photo-1544025162-d76694265947?auto=format&fit=crop&w=800&q=80',
    dietary: 'Signature',
    prepTime: '24 min',
  },
  {
    name: 'Pan-Roasted Chilean Sea Bass',
    category: 'Main Course',
    description: 'Butter-basted sea bass fillet with charred asparagus, wild mushroom risotto, and champagne citrus reduction.',
    price: 42,
    image: 'https://images.unsplash.com/photo-1519708227418-c8fd9a32b7a2?auto=format&fit=crop&w=800&q=80',
    dietary: 'Chef Special',
    prepTime: '20 min',
  },
  {
    name: 'Wild Truffle Porcini Risotto',
    category: 'Main Course',
    description: 'Slow-simmered Carnaroli rice folded with forest porcini, 24-month Parmigiano-Reggiano, and cold-pressed truffle oil.',
    price: 31,
    image: 'https://images.unsplash.com/photo-1476124369491-e7addf5db371?auto=format&fit=crop&w=800&q=80',
    dietary: 'Vegetarian',
    prepTime: '22 min',
  },

  // Biriyani
  {
    name: 'Royal Hyderabadi Lamb Dum Biriyani',
    category: 'Biriyani',
    description: 'Slow-cooked tender lamb shanks layered with saffron-infused aged basmati rice, caramelized shallots, mint, and burhani raita.',
    price: 29,
    image: 'https://images.unsplash.com/photo-1563379091339-03b21ab4a4f8?auto=format&fit=crop&w=800&q=80',
    dietary: 'Signature',
    prepTime: '25 min',
  },
  {
    name: 'Awadhi Chicken Zafrani Biriyani',
    category: 'Biriyani',
    description: 'Fragrant long-grain basmati steamed under pastry crust with cardamom-spiced chicken, rosewater, and toasted cashews.',
    price: 25,
    image: 'https://images.unsplash.com/photo-1589302168068-964664d93dc0?auto=format&fit=crop&w=800&q=80',
    dietary: 'Spicy',
    prepTime: '22 min',
  },
  {
    name: 'Subz Jackfruit & Saffron Biriyani',
    category: 'Biriyani',
    description: 'Heirloom baby jackfruit, smoked paneer, and roasted root vegetables layered in aromatic dum-cooked saffron rice.',
    price: 22,
    image: 'https://images.unsplash.com/photo-1633945274405-b6c8069047b0?auto=format&fit=crop&w=800&q=80',
    dietary: 'Vegetarian',
    prepTime: '20 min',
  },

  // Pizza
  {
    name: 'Wood-Fired Burrata & Prosciutto Pizza',
    category: 'Pizza',
    description: '48-hour fermented Neapolitan dough topped with San Marzano tomatoes, Parma prosciutto, fresh burrata, and wild arugula.',
    price: 24,
    image: 'https://images.unsplash.com/photo-1574071318508-1cdbab80d002?auto=format&fit=crop&w=800&q=80',
    dietary: 'Signature',
    prepTime: '15 min',
  },
  {
    name: 'Black Truffle & Smoked Mushroom Pizza',
    category: 'Pizza',
    description: 'Bianca base with fior di latte mozzarella, roasted cremini and oyster mushrooms, thyme, and black truffle crema.',
    price: 23,
    image: 'https://images.unsplash.com/photo-1513104890138-7c749659a591?auto=format&fit=crop&w=800&q=80',
    dietary: 'Vegetarian',
    prepTime: '15 min',
  },
  {
    name: 'Diavola Charred Pepperoni Pizza',
    category: 'Pizza',
    description: 'Crisp artisan pepperoni cups, Calabrian chili honey, buffalo mozzarella, and charred basil leaves.',
    price: 22,
    image: 'https://images.unsplash.com/photo-1628840042765-356cda07504e?auto=format&fit=crop&w=800&q=80',
    dietary: 'Spicy',
    prepTime: '14 min',
  },

  // Burgers
  {
    name: 'Aurelia Dry-Aged Wagyu Burger',
    category: 'Burgers',
    description: 'Double smashed Wagyu patty, aged cave-ripened Gruyère, caramelized onion marmalade, and black garlic aioli on brioche.',
    price: 26,
    image: 'https://images.unsplash.com/photo-1568901346375-23c9450c58cd?auto=format&fit=crop&w=800&q=80',
    dietary: 'Signature',
    prepTime: '16 min',
  },
  {
    name: 'Crispy Truffle Chicken Brioche Burger',
    category: 'Burgers',
    description: 'Buttermilk-brined free-range chicken breast, pickled fennel slaw, smoked gouda, and hot truffle honey.',
    price: 21,
    image: 'https://images.unsplash.com/photo-1606755962773-d324e0a13086?auto=format&fit=crop&w=800&q=80',
    dietary: 'Classic',
    prepTime: '15 min',
  },
  {
    name: 'Portobello & Halloumi Ember Burger',
    category: 'Burgers',
    description: 'Char-grilled portobello cap with seared Cypriot halloumi, harissa aioli, avocado mousse, and toasted sesame brioche.',
    price: 19,
    image: 'https://images.unsplash.com/photo-1550547660-d9450f859349?auto=format&fit=crop&w=800&q=80',
    dietary: 'Vegetarian',
    prepTime: '14 min',
  },

  // Desserts
  {
    name: '24K Gold Valrhona Lava Soufflé',
    category: 'Desserts',
    description: 'Warm 70% dark Valrhona chocolate fondant crowned with edible gold leaf, Madagascar vanilla bean gelato, and hazelnut praline.',
    price: 17,
    image: 'https://images.unsplash.com/photo-1624353365286-3f8d62daad51?auto=format&fit=crop&w=800&q=80',
    dietary: 'Signature',
    prepTime: '15 min',
  },
  {
    name: 'Saffron Pistachio Tiramisu',
    category: 'Desserts',
    description: 'Espresso-soaked savoiardi layered with whipped mascarpone, Iranian saffron crema, and roasted Bronte pistachios.',
    price: 15,
    image: 'https://images.unsplash.com/photo-1571877227200-a0d98ea607e9?auto=format&fit=crop&w=800&q=80',
    dietary: 'Vegetarian',
    prepTime: '10 min',
  },
  {
    name: 'Vanilla Bean Crème Brûlée',
    category: 'Desserts',
    description: 'Silky custard infused with Tahitian vanilla pods beneath a caramelized torched sugar crust and fresh berries.',
    price: 14,
    image: 'https://images.unsplash.com/photo-1470124182917-cc6e71b22ecc?auto=format&fit=crop&w=800&q=80',
    dietary: 'Classic',
    prepTime: '10 min',
  },

  // Drinks
  {
    name: 'Smoked Rosemary Old Fashioned',
    category: 'Drinks',
    description: 'Small-batch bourbon infused with charred rosemary smoke, demerara syrup, and aromatic blood orange bitters (zero-proof option available).',
    price: 18,
    image: 'https://images.unsplash.com/photo-1514362545857-3bc16c4c7d1b?auto=format&fit=crop&w=800&q=80',
    dietary: 'Signature',
    prepTime: '6 min',
  },
  {
    name: 'Yuzu Elderflower Sparkling Elixir',
    category: 'Drinks',
    description: 'Botanical non-alcoholic spritz blending Japanese yuzu juice, elderflower cordial, crushed mint, and sparkling mineral water.',
    price: 13,
    image: 'https://images.unsplash.com/photo-1513558161293-cdaf765ed2fd?auto=format&fit=crop&w=800&q=80',
    dietary: 'Vegan',
    prepTime: '5 min',
  },
  {
    name: 'Saffron Rose Velvet Espresso',
    category: 'Drinks',
    description: 'Double ristretto shaken with chilled oat cream, Kashmiri saffron infusion, and crushed pistachio rim.',
    price: 11,
    image: 'https://images.unsplash.com/photo-1461023058943-07fcbe16d735?auto=format&fit=crop&w=800&q=80',
    dietary: 'Vegetarian',
    prepTime: '5 min',
  },
];

export function getTodayISO() {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export async function seedDatabase(store = null) {
  if (store && store.mode === 'local') {
    const state = store._state;
    if (state.tables.length === 0) {
      state.tables = INITIAL_TABLES.map((t) => ({ ...t }));
    }
    if (state.menuItems.length === 0) {
      for (const item of INITIAL_MENU_ITEMS) {
        await store.createMenuItem({ ...item, isAvailable: true });
      }
    }
    if (state.reservations.length === 0) {
      const today = getTodayISO();
      const sampleBookingId = 'AUR-2026-1042';
      const menuResult = await store.getMenu();
      const menuItems = menuResult.items.slice(0, 2);
      await store.createReservationAtomic(
        {
          bookingId: sampleBookingId,
          customerName: 'Elena Vance',
          mobileNumber: '+1 555-0194',
          date: today,
          timeSlot: '7:30 PM',
          guests: 2,
          tableNumber: '03',
          selectedChairs: ['T03-C5', 'T03-C6'],
          status: 'Confirmed',
          specialRequests: 'Anniversary candle setup requested',
        },
        async () => {
          if (menuItems.length < 2) return null;
          const subtotal = menuItems[0].price + menuItems[1].price * 2;
          const tax = Number((subtotal * 0.08).toFixed(2));
          return store.createOrder({
            orderId: 'ORD-2026-3081',
            bookingId: sampleBookingId,
            tableNumber: '03',
            customerName: 'Elena Vance',
            mobileNumber: '+1 555-0194',
            items: [
              {
                menuItemId: menuItems[0]._id,
                name: menuItems[0].name,
                price: menuItems[0].price,
                quantity: 1,
                image: menuItems[0].image,
              },
              {
                menuItemId: menuItems[1]._id,
                name: menuItems[1].name,
                price: menuItems[1].price,
                quantity: 2,
                image: menuItems[1].image,
              },
            ],
            subtotal,
            tax,
            total: Number((subtotal + tax).toFixed(2)),
            status: 'Preparing',
          });
        }
      );
    }
    store._persist();
    console.log('[Seed] Local store initialized with 5 tables & menu');
    return;
  }

  await RestaurantSettings.findOneAndUpdate(
    { key: 'default' },
    { $setOnInsert: { key: 'default' } },
    { upsert: true, new: true }
  );

  const tableCount = await Table.countDocuments();
  if (tableCount === 0) {
    await Table.insertMany(INITIAL_TABLES);
    console.log('[Seed] Created 5 luxury dining tables');
  }

  const menuCount = await MenuItem.countDocuments();
  if (menuCount === 0) {
    await MenuItem.insertMany(INITIAL_MENU_ITEMS);
    console.log(`[Seed] Created ${INITIAL_MENU_ITEMS.length} menu items across 7 categories`);
  }

  const reservationCount = await Reservation.countDocuments();
  if (reservationCount === 0) {
    const today = getTodayISO();
    const sampleBookingId = 'AUR-2026-1042';
    await Reservation.create({
      bookingId: sampleBookingId,
      customerName: 'Elena Vance',
      mobileNumber: '+1 555-0194',
      date: today,
      timeSlot: '7:30 PM',
      guests: 2,
      tableNumber: '03',
      selectedChairs: ['T03-C5', 'T03-C6'],
      status: 'Confirmed',
      specialRequests: 'Anniversary candle setup requested',
    });

    await SeatLock.insertMany([
      {
        date: today,
        timeSlot: '7:30 PM',
        tableNumber: '03',
        chairId: 'T03-C5',
        bookingId: sampleBookingId,
      },
      {
        date: today,
        timeSlot: '7:30 PM',
        tableNumber: '03',
        chairId: 'T03-C6',
        bookingId: sampleBookingId,
      },
    ]);

    const menuItems = await MenuItem.find().limit(2);
    if (menuItems.length >= 2) {
      const subtotal = menuItems[0].price + menuItems[1].price * 2;
      const tax = Number((subtotal * 0.08).toFixed(2));
      await Order.create({
        orderId: 'ORD-2026-3081',
        bookingId: sampleBookingId,
        tableNumber: '03',
        customerName: 'Elena Vance',
        mobileNumber: '+1 555-0194',
        items: [
          {
            menuItemId: menuItems[0]._id.toString(),
            name: menuItems[0].name,
            price: menuItems[0].price,
            quantity: 1,
            image: menuItems[0].image,
          },
          {
            menuItemId: menuItems[1]._id.toString(),
            name: menuItems[1].name,
            price: menuItems[1].price,
            quantity: 2,
            image: menuItems[1].image,
          },
        ],
        subtotal,
        tax,
        total: Number((subtotal + tax).toFixed(2)),
        status: 'Preparing',
      });
    }
    console.log('[Seed] Created sample reservation & order for today 7:30 PM');
  }
}
