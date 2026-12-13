import { io } from 'socket.io-client';

const API_BASE = '/api';

async function request(path, options = {}) {
  const res = await fetch(`${API_BASE}${path}`, {
    headers: { 'Content-Type': 'application/json', ...(options.headers || {}) },
    ...options,
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    const err = new Error(data.error || `Request failed (${res.status})`);
    err.status = res.status;
    err.data = data;
    throw err;
  }
  return data;
}

export const api = {
  getSettings: () => request('/settings'),
  updateSettings: (payload) =>
    request('/settings', { method: 'PATCH', body: JSON.stringify(payload) }),

  getTables: (date, timeSlot) =>
    request(`/tables?date=${encodeURIComponent(date)}&timeSlot=${encodeURIComponent(timeSlot)}`),
  updateTable: (tableNumber, payload) =>
    request(`/tables/${encodeURIComponent(tableNumber)}`, {
      method: 'PATCH',
      body: JSON.stringify(payload),
    }),

  getMenu: (category = 'All') =>
    request(`/menu${category && category !== 'All' ? `?category=${encodeURIComponent(category)}` : ''}`),
  createMenuItem: (payload) =>
    request('/menu', { method: 'POST', body: JSON.stringify(payload) }),
  updateMenuItem: (id, payload) =>
    request(`/menu/${id}`, { method: 'PUT', body: JSON.stringify(payload) }),
  deleteMenuItem: (id) => request(`/menu/${id}`, { method: 'DELETE' }),

  getReservations: (params = {}) => {
    const qs = new URLSearchParams();
    if (params.date) qs.set('date', params.date);
    if (params.timeSlot) qs.set('timeSlot', params.timeSlot);
    if (params.status && params.status !== 'All') qs.set('status', params.status);
    const query = qs.toString();
    return request(`/reservations${query ? `?${query}` : ''}`);
  },
  createReservation: (payload) =>
    request('/reservations', { method: 'POST', body: JSON.stringify(payload) }),
  updateReservationStatus: (id, status) =>
    request(`/reservations/${id}/status`, {
      method: 'PATCH',
      body: JSON.stringify({ status }),
    }),

  getOrders: () => request('/orders'),
  createOrder: (payload) =>
    request('/orders', { method: 'POST', body: JSON.stringify(payload) }),
  updateOrderStatus: (id, status) =>
    request(`/orders/${id}/status`, {
      method: 'PATCH',
      body: JSON.stringify({ status }),
    }),
};

let socketInstance = null;
export function getSocket() {
  if (!socketInstance) {
    socketInstance = io('/', {
      transports: ['websocket', 'polling'],
      autoConnect: true,
    });
  }
  return socketInstance;
}

export function getTodayISO() {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}
