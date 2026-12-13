import fs from 'fs';
import path from 'path';
import crypto from 'crypto';
import { fileURLToPath } from 'url';
import { Table } from '../models/Table.js';
import { MenuItem, MENU_CATEGORIES } from '../models/MenuItem.js';
import { Reservation } from '../models/Reservation.js';
import { SeatLock } from '../models/SeatLock.js';
import { Order } from '../models/Order.js';
import { RestaurantSettings } from '../models/RestaurantSettings.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const DEFAULT_DB_FILE = path.resolve(__dirname, '../../data/db.json');

function clone(obj) {
  return JSON.parse(JSON.stringify(obj));
}

function makeObjectId() {
  return crypto.randomBytes(12).toString('hex');
}

export function createMongoStore() {
  return {
    mode: 'mongo',

    async getSettings() {
      return RestaurantSettings.findOne({ key: 'default' }).lean();
    },

    async updateSettings(updates) {
      return RestaurantSettings.findOneAndUpdate(
        { key: 'default' },
        { $set: updates },
        { new: true, upsert: true }
      ).lean();
    },

    async getTablesWithAvailability(date, timeSlot) {
      const [tables, locks] = await Promise.all([
        Table.find().sort({ tableNumber: 1 }).lean(),
        SeatLock.find({ date, timeSlot }).lean(),
      ]);
      const lockedSet = new Set(locks.map((l) => `${l.tableNumber}::${l.chairId}`));
      return tables.map((table) => {
        const chairs = table.chairs.map((chair) => ({
          ...chair,
          isBooked: lockedSet.has(`${table.tableNumber}::${chair.chairId}`),
        }));
        const availableCount = table.isActive
          ? chairs.filter((c) => c.isActive && !c.isBooked).length
          : 0;
        const bookedCount = chairs.filter((c) => c.isBooked).length;
        return { ...table, chairs, availableCount, bookedCount };
      });
    },

    async getTable(tableNumber) {
      return Table.findOne({ tableNumber: String(tableNumber) }).lean();
    },

    async updateTable(tableNumber, { isActive, chairId, chairActive }) {
      const table = await Table.findOne({ tableNumber: String(tableNumber) });
      if (!table) return null;
      if (typeof isActive === 'boolean') table.isActive = isActive;
      if (chairId && typeof chairActive === 'boolean') {
        const chair = table.chairs.find((c) => c.chairId === chairId);
        if (!chair) throw new Error('Chair not found');
        chair.isActive = chairActive;
      }
      await table.save();
      return table.toObject();
    },

    async getMenu({ category, availableOnly } = {}) {
      const filter = {};
      if (category && category !== 'All') filter.category = category;
      if (availableOnly) filter.isAvailable = true;
      const items = await MenuItem.find(filter).sort({ category: 1, name: 1 }).lean();
      return { categories: MENU_CATEGORIES, items };
    },

    async createMenuItem(data) {
      const item = await MenuItem.create(data);
      return item.toObject();
    },

    async updateMenuItem(id, updates) {
      return MenuItem.findByIdAndUpdate(
        id,
        { $set: updates },
        { new: true, runValidators: true }
      ).lean();
    },

    async deleteMenuItem(id) {
      return MenuItem.findByIdAndDelete(id).lean();
    },

    async getMenuItemsByIds(ids) {
      return MenuItem.find({ _id: { $in: ids } }).lean();
    },

    async getReservations(filter = {}) {
      const q = {};
      if (filter.date) q.date = filter.date;
      if (filter.timeSlot) q.timeSlot = filter.timeSlot;
      if (filter.status && filter.status !== 'All') q.status = filter.status;
      return Reservation.find(q).sort({ createdAt: -1 }).lean();
    },

    async createReservationAtomic(payload, orderBuilder) {
      const { bookingId, date, timeSlot, tableNumber, selectedChairs } = payload;
      const lockDocs = selectedChairs.map((chairId) => ({
        date,
        timeSlot,
        tableNumber,
        chairId,
        bookingId,
      }));

      try {
        await SeatLock.insertMany(lockDocs, { ordered: true });
      } catch (err) {
        await SeatLock.deleteMany({ bookingId });
        if (err.code === 11000) {
          const existing = await SeatLock.find({
            date,
            timeSlot,
            tableNumber,
            chairId: { $in: selectedChairs },
          }).lean();
          const conflictErr = new Error('Seat conflict');
          conflictErr.code = 'SEAT_CONFLICT';
          conflictErr.conflictingChairs = existing.map((e) => e.chairId);
          throw conflictErr;
        }
        throw err;
      }

      try {
        const createdOrder = orderBuilder ? await orderBuilder() : null;
        const reservation = await Reservation.create({
          ...payload,
          orderId: createdOrder ? createdOrder.orderId : null,
        });
        return { reservation: reservation.toObject(), order: createdOrder };
      } catch (err) {
        await SeatLock.deleteMany({ bookingId }).catch(() => {});
        throw err;
      }
    },

    async updateReservationStatus(id, status) {
      const reservation = await Reservation.findById(id);
      if (!reservation) return null;
      const prevStatus = reservation.status;

      if (status === 'Cancelled' && prevStatus !== 'Cancelled') {
        await SeatLock.deleteMany({ bookingId: reservation.bookingId });
      } else if (prevStatus === 'Cancelled' && status !== 'Cancelled') {
        const lockDocs = reservation.selectedChairs.map((chairId) => ({
          date: reservation.date,
          timeSlot: reservation.timeSlot,
          tableNumber: reservation.tableNumber,
          chairId,
          bookingId: reservation.bookingId,
        }));
        try {
          await SeatLock.insertMany(lockDocs, { ordered: true });
        } catch (err) {
          await SeatLock.deleteMany({ bookingId: reservation.bookingId });
          if (err.code === 11000) {
            const conflictErr = new Error(
              'Cannot restore reservation: one or more chairs have since been booked.'
            );
            conflictErr.code = 'SEAT_CONFLICT';
            throw conflictErr;
          }
          throw err;
        }
      }

      reservation.status = status;
      await reservation.save();
      return reservation.toObject();
    },

    async getOrders() {
      return Order.find().sort({ createdAt: -1 }).lean();
    },

    async createOrder(data) {
      const order = await Order.create(data);
      return order.toObject();
    },

    async updateOrderStatus(id, status) {
      return Order.findByIdAndUpdate(id, { $set: { status } }, { new: true }).lean();
    },
  };
}

export function createLocalStore(filePath = DEFAULT_DB_FILE) {
  const dir = path.dirname(filePath);
  fs.mkdirSync(dir, { recursive: true });

  const state = {
    settings: {
      key: 'default',
      restaurantName: 'AURELIA',
      isOpen: true,
      announcement: 'Welcome to Aurelia Fine Dining — Reserve your exact table & seats in 3D.',
      timeSlots: ['12:00 PM', '1:30 PM', '6:00 PM', '7:30 PM', '9:00 PM', '10:30 PM'],
      taxRate: 0.08,
    },
    tables: [],
    menuItems: [],
    reservations: [],
    seatLocks: [],
    orders: [],
  };

  if (filePath !== ':memory:' && fs.existsSync(filePath)) {
    try {
      const loaded = JSON.parse(fs.readFileSync(filePath, 'utf8'));
      Object.assign(state, loaded);
    } catch {
      // start fresh if corrupted
    }
  }

  function persist() {
    if (filePath === ':memory:') return;
    fs.writeFileSync(filePath, JSON.stringify(state, null, 2), 'utf8');
  }

  const lockKey = (l) => `${l.date}::${l.timeSlot}::${l.tableNumber}::${l.chairId}`;

  return {
    mode: 'local',
    _state: state,
    _persist: persist,

    async getSettings() {
      return clone(state.settings);
    },

    async updateSettings(updates) {
      Object.assign(state.settings, updates);
      persist();
      return clone(state.settings);
    },

    async getTablesWithAvailability(date, timeSlot) {
      const lockedSet = new Set(
        state.seatLocks
          .filter((l) => l.date === date && l.timeSlot === timeSlot)
          .map((l) => `${l.tableNumber}::${l.chairId}`)
      );
      return [...state.tables]
        .sort((a, b) => a.tableNumber.localeCompare(b.tableNumber))
        .map((table) => {
          const chairs = table.chairs.map((chair) => ({
            ...clone(chair),
            isBooked: lockedSet.has(`${table.tableNumber}::${chair.chairId}`),
          }));
          const availableCount = table.isActive
            ? chairs.filter((c) => c.isActive && !c.isBooked).length
            : 0;
          const bookedCount = chairs.filter((c) => c.isBooked).length;
          return { ...clone(table), chairs, availableCount, bookedCount };
        });
    },

    async getTable(tableNumber) {
      const t = state.tables.find((x) => x.tableNumber === String(tableNumber));
      return t ? clone(t) : null;
    },

    async updateTable(tableNumber, { isActive, chairId, chairActive }) {
      const table = state.tables.find((x) => x.tableNumber === String(tableNumber));
      if (!table) return null;
      if (typeof isActive === 'boolean') table.isActive = isActive;
      if (chairId && typeof chairActive === 'boolean') {
        const chair = table.chairs.find((c) => c.chairId === chairId);
        if (!chair) throw new Error('Chair not found');
        chair.isActive = chairActive;
      }
      persist();
      return clone(table);
    },

    async getMenu({ category, availableOnly } = {}) {
      let items = state.menuItems;
      if (category && category !== 'All') items = items.filter((i) => i.category === category);
      if (availableOnly) items = items.filter((i) => i.isAvailable);
      items = [...items].sort((a, b) =>
        a.category === b.category ? a.name.localeCompare(b.name) : a.category.localeCompare(b.category)
      );
      return { categories: MENU_CATEGORIES, items: clone(items) };
    },

    async createMenuItem(data) {
      if (!MENU_CATEGORIES.includes(data.category)) {
        throw new Error(`Invalid category: ${data.category}`);
      }
      const item = {
        _id: makeObjectId(),
        ...data,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      };
      state.menuItems.push(item);
      persist();
      return clone(item);
    },

    async updateMenuItem(id, updates) {
      const idx = state.menuItems.findIndex((i) => i._id === id);
      if (idx === -1) return null;
      if (updates.category && !MENU_CATEGORIES.includes(updates.category)) {
        throw new Error(`Invalid category: ${updates.category}`);
      }
      state.menuItems[idx] = {
        ...state.menuItems[idx],
        ...updates,
        updatedAt: new Date().toISOString(),
      };
      persist();
      return clone(state.menuItems[idx]);
    },

    async deleteMenuItem(id) {
      const idx = state.menuItems.findIndex((i) => i._id === id);
      if (idx === -1) return null;
      const [removed] = state.menuItems.splice(idx, 1);
      persist();
      return clone(removed);
    },

    async getMenuItemsByIds(ids) {
      const idSet = new Set(ids.map(String));
      return clone(state.menuItems.filter((i) => idSet.has(i._id)));
    },

    async getReservations(filter = {}) {
      let res = state.reservations;
      if (filter.date) res = res.filter((r) => r.date === filter.date);
      if (filter.timeSlot) res = res.filter((r) => r.timeSlot === filter.timeSlot);
      if (filter.status && filter.status !== 'All') res = res.filter((r) => r.status === filter.status);
      return clone([...res].sort((a, b) => (b.createdAt || '').localeCompare(a.createdAt || '')));
    },

    async createReservationAtomic(payload, orderBuilder) {
      const { bookingId, date, timeSlot, tableNumber, selectedChairs } = payload;
      const existingSet = new Set(state.seatLocks.map(lockKey));
      const conflicts = selectedChairs.filter((chairId) =>
        existingSet.has(lockKey({ date, timeSlot, tableNumber, chairId }))
      );

      if (conflicts.length > 0) {
        const conflictErr = new Error('Seat conflict');
        conflictErr.code = 'SEAT_CONFLICT';
        conflictErr.conflictingChairs = conflicts;
        throw conflictErr;
      }

      const newLocks = selectedChairs.map((chairId) => ({
        date,
        timeSlot,
        tableNumber,
        chairId,
        bookingId,
      }));
      state.seatLocks.push(...newLocks);

      try {
        const createdOrder = orderBuilder ? await orderBuilder() : null;
        const reservation = {
          _id: makeObjectId(),
          ...payload,
          orderId: createdOrder ? createdOrder.orderId : null,
          createdAt: new Date().toISOString(),
          updatedAt: new Date().toISOString(),
        };
        state.reservations.push(reservation);
        persist();
        return { reservation: clone(reservation), order: createdOrder };
      } catch (err) {
        state.seatLocks = state.seatLocks.filter((l) => l.bookingId !== bookingId);
        throw err;
      }
    },

    async updateReservationStatus(id, status) {
      const idx = state.reservations.findIndex((r) => r._id === id);
      if (idx === -1) return null;
      const reservation = state.reservations[idx];
      const prevStatus = reservation.status;

      if (status === 'Cancelled' && prevStatus !== 'Cancelled') {
        state.seatLocks = state.seatLocks.filter((l) => l.bookingId !== reservation.bookingId);
      } else if (prevStatus === 'Cancelled' && status !== 'Cancelled') {
        const existingSet = new Set(state.seatLocks.map(lockKey));
        const conflicts = reservation.selectedChairs.filter((chairId) =>
          existingSet.has(
            lockKey({
              date: reservation.date,
              timeSlot: reservation.timeSlot,
              tableNumber: reservation.tableNumber,
              chairId,
            })
          )
        );
        if (conflicts.length > 0) {
          const conflictErr = new Error(
            'Cannot restore reservation: one or more chairs have since been booked.'
          );
          conflictErr.code = 'SEAT_CONFLICT';
          throw conflictErr;
        }
        for (const chairId of reservation.selectedChairs) {
          state.seatLocks.push({
            date: reservation.date,
            timeSlot: reservation.timeSlot,
            tableNumber: reservation.tableNumber,
            chairId,
            bookingId: reservation.bookingId,
          });
        }
      }

      reservation.status = status;
      reservation.updatedAt = new Date().toISOString();
      persist();
      return clone(reservation);
    },

    async getOrders() {
      return clone(
        [...state.orders].sort((a, b) => (b.createdAt || '').localeCompare(a.createdAt || ''))
      );
    },

    async createOrder(data) {
      const order = {
        _id: makeObjectId(),
        ...data,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      };
      state.orders.push(order);
      persist();
      return clone(order);
    },

    async updateOrderStatus(id, status) {
      const idx = state.orders.findIndex((o) => o._id === id);
      if (idx === -1) return null;
      state.orders[idx].status = status;
      state.orders[idx].updatedAt = new Date().toISOString();
      persist();
      return clone(state.orders[idx]);
    },
  };
}
