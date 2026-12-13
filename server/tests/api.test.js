import test from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';
import { connectDatabase, disconnectDatabase } from '../src/config/db.js';
import { createMongoStore, createLocalStore } from '../src/store/index.js';
import { seedDatabase } from '../src/seed.js';
import { createApp } from '../src/app.js';

let server;
let baseUrl;

test.before(async () => {
  const conn = await connectDatabase();
  const store = conn.mode === 'mongo' ? createMongoStore() : createLocalStore(':memory:');
  await seedDatabase(store);
  const app = createApp(store, null);
  server = http.createServer(app);
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  const addr = server.address();
  baseUrl = `http://127.0.0.1:${addr.port}`;
});

test.after(async () => {
  if (server) {
    await new Promise((resolve) => server.close(resolve));
  }
  await disconnectDatabase();
});

async function api(path, options = {}) {
  const res = await fetch(`${baseUrl}${path}`, {
    headers: { 'Content-Type': 'application/json', ...(options.headers || {}) },
    ...options,
  });
  const data = await res.json();
  return { status: res.status, data };
}

test('seeds 5 dining tables with exact chair capacities', async () => {
  const { status, data } = await api('/api/tables?date=2026-12-20&timeSlot=7:30%20PM');
  assert.equal(status, 200);
  assert.equal(data.tables.length, 5);
  const capacities = data.tables.map((t) => [t.tableNumber, t.capacity, t.chairs.length]);
  assert.deepEqual(capacities, [
    ['01', 2, 2],
    ['02', 4, 4],
    ['03', 6, 6],
    ['04', 4, 4],
    ['05', 2, 2],
  ]);
});

test('menu contains all 7 required categories and supports admin CRUD', async () => {
  const { status, data } = await api('/api/menu');
  assert.equal(status, 200);
  const expectedCats = ['Starters', 'Main Course', 'Biriyani', 'Pizza', 'Burgers', 'Desserts', 'Drinks'];
  assert.deepEqual(data.categories, expectedCats);
  for (const cat of expectedCats) {
    assert.ok(data.items.some((i) => i.category === cat), `Missing category ${cat}`);
  }

  // Create
  const created = await api('/api/menu', {
    method: 'POST',
    body: JSON.stringify({
      name: 'Test Saffron Tart',
      category: 'Desserts',
      description: 'Delicate pastry',
      price: 19,
    }),
  });
  assert.equal(created.status, 201);
  const id = created.data._id;

  // Update
  const updated = await api(`/api/menu/${id}`, {
    method: 'PUT',
    body: JSON.stringify({ price: 21 }),
  });
  assert.equal(updated.status, 200);
  assert.equal(updated.data.price, 21);

  // Delete
  const deleted = await api(`/api/menu/${id}`, { method: 'DELETE' });
  assert.equal(deleted.status, 200);
  assert.equal(deleted.data.deleted, true);
});

test('prevents double booking for the same chair and time slot, and frees seat on cancellation', async () => {
  const bookingPayload = {
    customerName: 'Aria Sterling',
    mobileNumber: '+1 555-0123',
    date: '2026-12-25',
    timeSlot: '7:30 PM',
    guests: 2,
    tableNumber: '02',
    selectedChairs: ['T02-C1', 'T02-C2'],
  };

  // First booking succeeds
  const first = await api('/api/reservations', {
    method: 'POST',
    body: JSON.stringify(bookingPayload),
  });
  assert.equal(first.status, 201);
  assert.ok(first.data.reservation.bookingId.startsWith('AUR-'));

  // Overlapping booking for T02-C2 on same date/timeSlot must fail with 409 Conflict
  const conflict = await api('/api/reservations', {
    method: 'POST',
    body: JSON.stringify({
      ...bookingPayload,
      customerName: 'Marcus Reed',
      guests: 1,
      selectedChairs: ['T02-C2'],
    }),
  });
  assert.equal(conflict.status, 409);
  assert.deepEqual(conflict.data.conflictingChairs, ['T02-C2']);

  // Booking same chair on a DIFFERENT time slot succeeds
  const diffSlot = await api('/api/reservations', {
    method: 'POST',
    body: JSON.stringify({
      ...bookingPayload,
      customerName: 'Marcus Reed',
      timeSlot: '9:00 PM',
      guests: 1,
      selectedChairs: ['T02-C2'],
    }),
  });
  assert.equal(diffSlot.status, 201);

  // Cancelling first booking frees T02-C1 & T02-C2 for 7:30 PM
  const cancelRes = await api(`/api/reservations/${first.data.reservation._id}/status`, {
    method: 'PATCH',
    body: JSON.stringify({ status: 'Cancelled' }),
  });
  assert.equal(cancelRes.status, 200);

  const rebook = await api('/api/reservations', {
    method: 'POST',
    body: JSON.stringify({
      ...bookingPayload,
      customerName: 'Nadia Chen',
      guests: 1,
      selectedChairs: ['T02-C2'],
    }),
  });
  assert.equal(rebook.status, 201);
});

test('prevents concurrent race-condition double bookings on the exact same chair', async () => {
  const makeReq = (name) =>
    api('/api/reservations', {
      method: 'POST',
      body: JSON.stringify({
        customerName: name,
        mobileNumber: '+1 555-8888',
        date: '2026-12-28',
        timeSlot: '6:00 PM',
        guests: 1,
        tableNumber: '01',
        selectedChairs: ['T01-C1'],
      }),
    });

  const [r1, r2] = await Promise.all([makeReq('Guest A'), makeReq('Guest B')]);
  const statuses = [r1.status, r2.status].sort();
  assert.deepEqual(statuses, [201, 409]);
});
