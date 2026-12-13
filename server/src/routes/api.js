import express from 'express';
import crypto from 'crypto';
import { MENU_CATEGORIES } from '../models/MenuItem.js';
import { getTodayISO } from '../seed.js';

function generateCode(prefix) {
  const year = new Date().getFullYear();
  const suffix = crypto.randomInt(1000, 9999);
  const randHex = crypto.randomBytes(1).toString('hex').toUpperCase();
  return `${prefix}-${year}-${suffix}${randHex}`;
}

export function createApiRouter(store, io = null) {
  const router = express.Router();

  const emitAvailability = (payload = {}) => {
    if (io) io.emit('availability:updated', payload);
  };

  const emitEvent = (event, payload = {}) => {
    if (io) io.emit(event, payload);
  };

  router.get('/health', async (_req, res) => {
    const settings = await store.getSettings();
    res.json({
      ok: true,
      mode: store.mode,
      restaurant: settings?.restaurantName || 'AURELIA',
      isOpen: settings?.isOpen ?? true,
    });
  });

  router.get('/settings', async (_req, res) => {
    const settings = await store.getSettings();
    res.json(settings);
  });

  router.patch('/settings', async (req, res) => {
    try {
      const updates = {};
      if (typeof req.body.isOpen === 'boolean') updates.isOpen = req.body.isOpen;
      if (typeof req.body.announcement === 'string') updates.announcement = req.body.announcement.trim();
      if (typeof req.body.restaurantName === 'string' && req.body.restaurantName.trim()) {
        updates.restaurantName = req.body.restaurantName.trim();
      }
      if (Array.isArray(req.body.timeSlots) && req.body.timeSlots.length > 0) {
        updates.timeSlots = req.body.timeSlots.map(String);
      }

      const settings = await store.updateSettings(updates);
      emitEvent('settings:updated', settings);
      res.json(settings);
    } catch (err) {
      res.status(400).json({ error: err.message });
    }
  });

  router.get('/tables', async (req, res) => {
    try {
      const date = (req.query.date || getTodayISO()).toString();
      const timeSlot = (req.query.timeSlot || '7:30 PM').toString();
      const tables = await store.getTablesWithAvailability(date, timeSlot);
      res.json({ date, timeSlot, tables });
    } catch (err) {
      res.status(500).json({ error: err.message });
    }
  });

  router.patch('/tables/:tableNumber', async (req, res) => {
    try {
      const table = await store.updateTable(req.params.tableNumber, {
        isActive: req.body.isActive,
        chairId: req.body.chairId,
        chairActive: req.body.chairActive,
      });
      if (!table) return res.status(404).json({ error: 'Table not found' });
      emitAvailability({ tableNumber: req.params.tableNumber });
      emitEvent('tables:updated', { tableNumber: req.params.tableNumber });
      res.json(table);
    } catch (err) {
      res.status(400).json({ error: err.message });
    }
  });

  router.get('/menu', async (req, res) => {
    try {
      const result = await store.getMenu({
        category: req.query.category,
        availableOnly: req.query.availableOnly === 'true',
      });
      res.json(result);
    } catch (err) {
      res.status(500).json({ error: err.message });
    }
  });

  router.post('/menu', async (req, res) => {
    try {
      const { name, category, description, price, image, dietary, prepTime, isAvailable } = req.body;
      if (!name || !category || !description || price === undefined) {
        return res.status(400).json({ error: 'Name, category, description, and price are required' });
      }
      if (!MENU_CATEGORIES.includes(category)) {
        return res.status(400).json({ error: `Category must be one of: ${MENU_CATEGORIES.join(', ')}` });
      }
      const item = await store.createMenuItem({
        name: name.trim(),
        category,
        description: description.trim(),
        price: Number(price),
        image:
          image?.trim() ||
          'https://images.unsplash.com/photo-1546069901-ba9599a7e63c?auto=format&fit=crop&w=800&q=80',
        dietary: dietary || 'Classic',
        prepTime: prepTime || '15 min',
        isAvailable: isAvailable !== undefined ? Boolean(isAvailable) : true,
      });
      emitEvent('menu:updated', { action: 'create', item });
      res.status(201).json(item);
    } catch (err) {
      res.status(400).json({ error: err.message });
    }
  });

  router.put('/menu/:id', async (req, res) => {
    try {
      const allowed = ['name', 'category', 'description', 'price', 'image', 'dietary', 'prepTime', 'isAvailable'];
      const updates = {};
      for (const key of allowed) {
        if (req.body[key] !== undefined) {
          updates[key] = key === 'price' ? Number(req.body[key]) : req.body[key];
        }
      }
      const item = await store.updateMenuItem(req.params.id, updates);
      if (!item) return res.status(404).json({ error: 'Menu item not found' });
      emitEvent('menu:updated', { action: 'update', item });
      res.json(item);
    } catch (err) {
      res.status(400).json({ error: err.message });
    }
  });

  router.delete('/menu/:id', async (req, res) => {
    try {
      const item = await store.deleteMenuItem(req.params.id);
      if (!item) return res.status(404).json({ error: 'Menu item not found' });
      emitEvent('menu:updated', { action: 'delete', id: req.params.id });
      res.json({ deleted: true, id: req.params.id });
    } catch (err) {
      res.status(400).json({ error: err.message });
    }
  });

  router.get('/reservations', async (req, res) => {
    try {
      const reservations = await store.getReservations({
        date: req.query.date,
        timeSlot: req.query.timeSlot,
        status: req.query.status,
      });
      res.json(reservations);
    } catch (err) {
      res.status(500).json({ error: err.message });
    }
  });

  router.post('/reservations', async (req, res) => {
    try {
      const {
        customerName,
        mobileNumber,
        date,
        timeSlot,
        guests,
        tableNumber,
        selectedChairs,
        specialRequests,
        cartItems,
      } = req.body;

      if (!customerName?.trim() || !mobileNumber?.trim() || !date || !timeSlot || !tableNumber) {
        return res.status(400).json({ error: 'All customer and booking details are required.' });
      }
      if (!Array.isArray(selectedChairs) || selectedChairs.length === 0) {
        return res.status(400).json({ error: 'Please select at least one chair.' });
      }

      const uniqueChairs = [...new Set(selectedChairs.map(String))];
      const guestCount = Number(guests);
      if (!Number.isInteger(guestCount) || guestCount < 1) {
        return res.status(400).json({ error: 'Number of guests must be at least 1.' });
      }

      const settings = await store.getSettings();
      if (settings && !settings.isOpen) {
        return res.status(403).json({ error: 'Restaurant reservations are currently paused by management.' });
      }

      const table = await store.getTable(tableNumber);
      if (!table) {
        return res.status(404).json({ error: `Table ${tableNumber} does not exist.` });
      }
      if (!table.isActive) {
        return res.status(400).json({ error: `Table ${tableNumber} is currently unavailable.` });
      }

      const chairMap = new Map(table.chairs.map((c) => [c.chairId, c]));
      for (const chairId of uniqueChairs) {
        const chair = chairMap.get(chairId);
        if (!chair) {
          return res.status(400).json({ error: `Invalid chair ${chairId} for Table ${tableNumber}.` });
        }
        if (!chair.isActive) {
          return res.status(400).json({ error: `Chair ${chair.label} is currently unavailable.` });
        }
      }

      if (guestCount > uniqueChairs.length) {
        return res.status(400).json({
          error: `You entered ${guestCount} guests but selected only ${uniqueChairs.length} chair(s). Please select enough chairs.`,
        });
      }

      const bookingId = generateCode('AUR');
      const payload = {
        bookingId,
        customerName: customerName.trim(),
        mobileNumber: mobileNumber.trim(),
        date: String(date),
        timeSlot: String(timeSlot),
        guests: guestCount,
        tableNumber: String(tableNumber),
        selectedChairs: uniqueChairs,
        status: 'Confirmed',
        specialRequests: specialRequests?.trim() || '',
      };

      const orderBuilder =
        Array.isArray(cartItems) && cartItems.length > 0
          ? () =>
              createAuthoritativeOrder(store, {
                bookingId,
                tableNumber: String(tableNumber),
                customerName: customerName.trim(),
                mobileNumber: mobileNumber.trim(),
                cartItems,
                taxRate: settings?.taxRate ?? 0.08,
              })
          : null;

      const { reservation, order } = await store.createReservationAtomic(payload, orderBuilder);

      emitAvailability({ date: payload.date, timeSlot: payload.timeSlot, tableNumber: payload.tableNumber });
      emitEvent('reservation:created', reservation);
      if (order) emitEvent('orders:updated', order);

      res.status(201).json({ reservation, order });
    } catch (err) {
      if (err.code === 'SEAT_CONFLICT') {
        return res.status(409).json({
          error: `Seat(s) ${(err.conflictingChairs || []).join(', ')} at Table ${req.body.tableNumber} are already booked for ${req.body.date} at ${req.body.timeSlot}.`,
          conflictingChairs: err.conflictingChairs || [],
        });
      }
      res.status(500).json({ error: err.message });
    }
  });

  router.patch('/reservations/:id/status', async (req, res) => {
    try {
      const { status } = req.body;
      const validStatuses = ['Confirmed', 'Seated', 'Completed', 'Cancelled'];
      if (!validStatuses.includes(status)) {
        return res.status(400).json({ error: 'Invalid status' });
      }
      const reservation = await store.updateReservationStatus(req.params.id, status);
      if (!reservation) return res.status(404).json({ error: 'Reservation not found' });

      emitAvailability({
        date: reservation.date,
        timeSlot: reservation.timeSlot,
        tableNumber: reservation.tableNumber,
      });
      emitEvent('reservation:updated', reservation);
      res.json(reservation);
    } catch (err) {
      if (err.code === 'SEAT_CONFLICT') {
        return res.status(409).json({ error: err.message });
      }
      res.status(400).json({ error: err.message });
    }
  });

  router.get('/orders', async (_req, res) => {
    try {
      const orders = await store.getOrders();
      res.json(orders);
    } catch (err) {
      res.status(500).json({ error: err.message });
    }
  });

  router.post('/orders', async (req, res) => {
    try {
      const { tableNumber, customerName, mobileNumber, cartItems, bookingId } = req.body;
      if (!Array.isArray(cartItems) || cartItems.length === 0) {
        return res.status(400).json({ error: 'Cart cannot be empty' });
      }
      const settings = await store.getSettings();
      const order = await createAuthoritativeOrder(store, {
        bookingId: bookingId || null,
        tableNumber: tableNumber || 'Lounge / Direct Order',
        customerName: customerName?.trim() || 'Guest',
        mobileNumber: mobileNumber?.trim() || '',
        cartItems,
        taxRate: settings?.taxRate ?? 0.08,
      });
      emitEvent('orders:updated', order);
      res.status(201).json(order);
    } catch (err) {
      res.status(400).json({ error: err.message });
    }
  });

  router.patch('/orders/:id/status', async (req, res) => {
    try {
      const { status } = req.body;
      const valid = ['Pending', 'Preparing', 'Served', 'Completed', 'Cancelled'];
      if (!valid.includes(status)) return res.status(400).json({ error: 'Invalid order status' });
      const order = await store.updateOrderStatus(req.params.id, status);
      if (!order) return res.status(404).json({ error: 'Order not found' });
      emitEvent('orders:updated', order);
      res.json(order);
    } catch (err) {
      res.status(400).json({ error: err.message });
    }
  });

  return router;
}

async function createAuthoritativeOrder(
  store,
  { bookingId, tableNumber, customerName, mobileNumber, cartItems, taxRate }
) {
  const ids = cartItems.map((i) => String(i.menuItemId || i._id));
  const dbItems = await store.getMenuItemsByIds(ids);
  const dbMap = new Map(dbItems.map((d) => [String(d._id), d]));

  const normalizedItems = [];
  let subtotal = 0;

  for (const entry of cartItems) {
    const id = String(entry.menuItemId || entry._id);
    const dbItem = dbMap.get(id);
    if (!dbItem) {
      throw new Error(`Menu item ${id} not found`);
    }
    const qty = Math.max(1, Number(entry.quantity) || 1);
    subtotal += dbItem.price * qty;
    normalizedItems.push({
      menuItemId: id,
      name: dbItem.name,
      price: dbItem.price,
      quantity: qty,
      image: dbItem.image,
    });
  }

  subtotal = Number(subtotal.toFixed(2));
  const tax = Number((subtotal * taxRate).toFixed(2));
  const total = Number((subtotal + tax).toFixed(2));

  return store.createOrder({
    orderId: generateCode('ORD'),
    bookingId,
    tableNumber,
    customerName,
    mobileNumber,
    items: normalizedItems,
    subtotal,
    tax,
    total,
    status: 'Pending',
  });
}
