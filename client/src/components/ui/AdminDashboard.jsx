import React, { useEffect, useMemo, useState } from 'react';
import {
  Armchair,
  CalendarDays,
  Check,
  ChefHat,
  DollarSign,
  Edit3,
  LayoutDashboard,
  Plus,
  Power,
  RefreshCw,
  ShieldCheck,
  ShoppingBag,
  Trash2,
  UtensilsCrossed,
  X,
} from 'lucide-react';
import { api } from '../../services/api';
import { FoodImage } from './FoodImage';

const MENU_CATEGORIES = [
  'Starters',
  'Main Course',
  'Biriyani',
  'Pizza',
  'Burgers',
  'Desserts',
  'Drinks',
];

const DIETARY_OPTIONS = ['Classic', 'Chef Special', 'Signature', 'Vegetarian', 'Vegan', 'Spicy'];

const EMPTY_MENU_FORM = {
  name: '',
  category: 'Starters',
  description: '',
  price: '',
  image: '',
  dietary: 'Classic',
  prepTime: '15 min',
  isAvailable: true,
};

export function AdminDashboard({
  isOpen,
  onClose,
  tables,
  menuItems,
  settings,
  onRefreshAll,
}) {
  const [tab, setTab] = useState('overview');
  const [reservations, setReservations] = useState([]);
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(false);
  const [resFilter, setResFilter] = useState('All');
  const [menuForm, setMenuForm] = useState(EMPTY_MENU_FORM);
  const [editingId, setEditingId] = useState(null);
  const [feedback, setFeedback] = useState('');

  const loadAdminData = async () => {
    setLoading(true);
    try {
      const [resList, orderList] = await Promise.all([api.getReservations(), api.getOrders()]);
      setReservations(resList);
      setOrders(orderList);
    } catch (err) {
      setFeedback(err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (isOpen) loadAdminData();
  }, [isOpen]);

  const stats = useMemo(() => {
    const confirmed = reservations.filter((r) => r.status !== 'Cancelled').length;
    const totalSeats = tables.reduce((s, t) => s + t.capacity, 0);
    const freeSeats = tables.reduce((s, t) => s + t.availableCount, 0);
    const revenue = orders
      .filter((o) => o.status !== 'Cancelled')
      .reduce((s, o) => s + o.total, 0);
    return { confirmed, totalSeats, freeSeats, revenue, ordersCount: orders.length };
  }, [reservations, tables, orders]);

  if (!isOpen) return null;

  const notify = (msg) => {
    setFeedback(msg);
    setTimeout(() => setFeedback(''), 3200);
  };

  const handleToggleRestaurantOpen = async () => {
    try {
      await api.updateSettings({ isOpen: !(settings?.isOpen ?? true) });
      await onRefreshAll();
      notify('Restaurant booking availability updated.');
    } catch (err) {
      notify(err.message);
    }
  };

  const handleToggleTable = async (table) => {
    await api.updateTable(table.tableNumber, { isActive: !table.isActive });
    await onRefreshAll();
    notify(`Table ${table.tableNumber} ${!table.isActive ? 'enabled' : 'disabled'}.`);
  };

  const handleToggleChair = async (table, chair) => {
    await api.updateTable(table.tableNumber, {
      chairId: chair.chairId,
      chairActive: !chair.isActive,
    });
    await onRefreshAll();
    notify(`${chair.label} at Table ${table.tableNumber} updated.`);
  };

  const handleReservationStatus = async (id, status) => {
    try {
      await api.updateReservationStatus(id, status);
      await Promise.all([loadAdminData(), onRefreshAll()]);
      notify(`Reservation marked as ${status}.`);
    } catch (err) {
      notify(err.message);
    }
  };

  const handleOrderStatus = async (id, status) => {
    await api.updateOrderStatus(id, status);
    await loadAdminData();
    notify(`Order updated to ${status}.`);
  };

  const handleSaveMenu = async (e) => {
    e.preventDefault();
    try {
      const payload = { ...menuForm, price: Number(menuForm.price) };
      if (editingId) {
        await api.updateMenuItem(editingId, payload);
        notify('Menu item updated.');
      } else {
        await api.createMenuItem(payload);
        notify('New dish added to menu.');
      }
      setMenuForm(EMPTY_MENU_FORM);
      setEditingId(null);
      await onRefreshAll();
    } catch (err) {
      notify(err.message);
    }
  };

  const handleEditClick = (item) => {
    setEditingId(item._id);
    setMenuForm({
      name: item.name,
      category: item.category,
      description: item.description,
      price: String(item.price),
      image: item.image,
      dietary: item.dietary || 'Classic',
      prepTime: item.prepTime || '15 min',
      isAvailable: item.isAvailable,
    });
  };

  const handleDeleteMenu = async (id) => {
    await api.deleteMenuItem(id);
    await onRefreshAll();
    notify('Menu item removed.');
  };

  const filteredReservations =
    resFilter === 'All' ? reservations : reservations.filter((r) => r.status === resFilter);

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Hospitality Management"
      className="fixed inset-0 z-50 flex items-center justify-center p-2 sm:p-5 bg-[#14213D]/60 backdrop-blur-sm"
    >
      <div className="bg-[#FAF6F0] border border-[#14213D]/15 w-full max-w-5xl h-[88vh] rounded-2xl overflow-hidden flex flex-col shadow-2xl">
        {/* Header */}
        <div className="px-5 py-4 border-b border-[#E5D9CA] flex items-center justify-between bg-[#F2EAE0]">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-lg bg-[#14213D] flex items-center justify-center">
              <ShieldCheck className="w-4 h-4 text-[#E06D53]" />
            </div>
            <div>
              <h2 className="font-display text-[28px] font-semibold text-[#14213D] leading-tight">
                Hospitality Management
              </h2>
              <p className="text-[13px] text-[#525E75]">
                Dining floor control, reservations, menu &amp; kitchen orders
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            {feedback && (
              <span className="hidden sm:inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-[#3F8260]/15 text-[#2E6B4D] text-[12px]">
                <Check className="w-3.5 h-3.5" /> {feedback}
              </span>
            )}
            <button
              type="button"
              onClick={() => {
                loadAdminData();
                onRefreshAll();
              }}
              className="p-2 rounded-lg hover:bg-[#E5D9CA] text-[#525E75] cursor-pointer"
              title="Refresh Data"
            >
              <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
            </button>
            <button
              type="button"
              onClick={onClose}
              className="p-2 rounded-lg hover:bg-[#E5D9CA] text-[#525E75] hover:text-[#14213D] cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Navigation Tabs */}
        <div className="px-5 py-2.5 border-b border-[#E5D9CA] flex items-center gap-1.5 overflow-x-auto bg-[#FAF6F0]">
          {[
            { id: 'overview', label: 'Overview', icon: LayoutDashboard },
            { id: 'tables', label: 'Tables & Chairs', icon: Armchair },
            { id: 'reservations', label: `Reservations (${reservations.length})`, icon: CalendarDays },
            { id: 'menu', label: `Menu (${menuItems.length})`, icon: UtensilsCrossed },
            { id: 'orders', label: `Orders (${orders.length})`, icon: ShoppingBag },
          ].map(({ id, label, icon: Icon }) => (
            <button
              key={id}
              type="button"
              onClick={() => setTab(id)}
              className={`px-3 py-1.5 rounded-lg text-[13px] font-medium flex items-center gap-1.5 transition whitespace-nowrap cursor-pointer ${
                tab === id
                  ? 'bg-[#14213D] text-[#FAF6F0]'
                  : 'text-[#14213D] bg-[#F2EAE0] hover:bg-[#FCECE8] hover:text-[#C8563D]'
              }`}
            >
              <Icon className={`w-3.5 h-3.5 ${tab === id ? 'text-[#E06D53]' : ''}`} />
              {label}
            </button>
          ))}
        </div>

        {/* Content */}
        <div className="flex-1 overflow-y-auto custom-scroll p-5">
          {tab === 'overview' && (
            <div className="space-y-5">
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
                <div className="p-4 rounded-xl bg-[#F2EAE0] border border-[#E5D9CA]">
                  <p className="text-[12px] text-[#525E75] mb-1">Active Reservations</p>
                  <p className="font-display text-[28px] font-semibold text-[#14213D]">
                    {stats.confirmed}
                  </p>
                </div>
                <div className="p-4 rounded-xl bg-[#F2EAE0] border border-[#E5D9CA]">
                  <p className="text-[12px] text-[#525E75] mb-1">Seats Free (Selected Slot)</p>
                  <p className="font-display text-[28px] font-semibold text-[#3F8260]">
                    {stats.freeSeats} / {stats.totalSeats}
                  </p>
                </div>
                <div className="p-4 rounded-xl bg-[#F2EAE0] border border-[#E5D9CA]">
                  <p className="text-[12px] text-[#525E75] mb-1">Kitchen Orders</p>
                  <p className="font-display text-[28px] font-semibold text-[#14213D]">
                    {stats.ordersCount}
                  </p>
                </div>
                <div className="p-4 rounded-xl bg-[#F2EAE0] border border-[#E5D9CA]">
                  <p className="text-[12px] text-[#525E75] mb-1">Culinary Revenue</p>
                  <p className="font-display text-[28px] font-semibold text-[#E06D53]">
                    ${stats.revenue.toFixed(2)}
                  </p>
                </div>
              </div>

              <div className="p-4 rounded-xl bg-[#F2EAE0] border border-[#E5D9CA] flex flex-wrap items-center justify-between gap-4">
                <div>
                  <h3 className="font-display text-[20px] font-semibold text-[#14213D]">
                    Restaurant Booking Availability
                  </h3>
                  <p className="text-[14px] text-[#525E75] mt-0.5">
                    Open or pause guest reservations across the dining room.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={handleToggleRestaurantOpen}
                  className={`px-4 py-2 rounded-lg text-[14px] font-medium flex items-center gap-2 transition cursor-pointer ${
                    settings?.isOpen !== false
                      ? 'bg-[#3F8260]/15 text-[#2E6B4D] border border-[#3F8260]/35 hover:bg-[#3F8260]/25'
                      : 'bg-[#C8524B]/15 text-[#9C3B35] border border-[#C8524B]/35'
                  }`}
                >
                  <Power className="w-4 h-4" />
                  {settings?.isOpen !== false ? 'Accepting Reservations' : 'Bookings Paused'}
                </button>
              </div>
            </div>
          )}

          {tab === 'tables' && (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
              {tables.map((table) => (
                <div
                  key={table.tableNumber}
                  className="p-4 rounded-xl bg-[#F2EAE0] border border-[#E5D9CA] space-y-3"
                >
                  <div className="flex items-center justify-between">
                    <div>
                      <h4 className="font-display text-[20px] font-semibold text-[#14213D]">
                        {table.name}{' '}
                        <span className="text-[13px] font-sans font-normal text-[#525E75]">
                          · {table.zone} ({table.capacity} chairs)
                        </span>
                      </h4>
                      <p className="text-[12px] text-[#525E75]">
                        Available: {table.availableCount} · Booked: {table.bookedCount}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => handleToggleTable(table)}
                      className={`px-3 py-1 rounded-lg text-[13px] font-medium border cursor-pointer ${
                        table.isActive
                          ? 'bg-[#3F8260]/15 border-[#3F8260]/35 text-[#2E6B4D]'
                          : 'bg-[#C8524B]/15 border-[#C8524B]/35 text-[#9C3B35]'
                      }`}
                    >
                      {table.isActive ? 'Active' : 'Disabled'}
                    </button>
                  </div>

                  <div className="flex flex-wrap gap-1.5">
                    {table.chairs.map((chair) => (
                      <button
                        key={chair.chairId}
                        type="button"
                        onClick={() => handleToggleChair(table, chair)}
                        className={`px-2.5 py-1 rounded-lg text-[12px] font-medium border flex items-center gap-1 cursor-pointer ${
                          !chair.isActive
                            ? 'bg-[#E5D9CA] border-[#14213D]/20 text-[#525E75] line-through'
                            : chair.isBooked
                              ? 'bg-[#C8524B]/15 border-[#C8524B]/35 text-[#9C3B35]'
                              : 'bg-[#3F8260]/15 border-[#3F8260]/35 text-[#2E6B4D]'
                        }`}
                      >
                        <Armchair className="w-3 h-3" />
                        {chair.label} {chair.isBooked ? '(Booked)' : chair.isActive ? '(Free)' : '(Off)'}
                      </button>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          )}

          {tab === 'reservations' && (
            <div className="space-y-4">
              <div className="flex flex-wrap items-center gap-1.5">
                {['All', 'Confirmed', 'Seated', 'Completed', 'Cancelled'].map((s) => (
                  <button
                    key={s}
                    type="button"
                    onClick={() => setResFilter(s)}
                    className={`px-3 py-1 rounded-lg text-[13px] font-medium cursor-pointer ${
                      resFilter === s
                        ? 'bg-[#14213D] text-[#FAF6F0]'
                        : 'bg-[#F2EAE0] text-[#14213D] hover:bg-[#FCECE8]'
                    }`}
                  >
                    {s}
                  </button>
                ))}
              </div>

              <div className="space-y-2.5">
                {filteredReservations.map((res) => (
                  <div
                    key={res._id}
                    className="p-3.5 rounded-xl bg-[#F2EAE0] border border-[#E5D9CA] flex flex-wrap items-center justify-between gap-3"
                  >
                    <div className="space-y-0.5">
                      <div className="flex items-center gap-2">
                        <span className="font-mono text-[12px] font-semibold text-[#FAF6F0] bg-[#14213D] px-2 py-0.5 rounded">
                          {res.bookingId}
                        </span>
                        <span className="font-medium text-[15px] text-[#14213D]">
                          {res.customerName}
                        </span>
                        <span className="text-[13px] text-[#525E75]">{res.mobileNumber}</span>
                      </div>
                      <p className="text-[13px] text-[#525E75]">
                        {res.date} at <span className="text-[#14213D] font-medium">{res.timeSlot}</span> · Table{' '}
                        <span className="text-[#14213D] font-medium">{res.tableNumber}</span> · Seats:{' '}
                        <span className="text-[#2B5B94] font-medium">{res.selectedChairs.join(', ')}</span> ·{' '}
                        {res.guests} guest(s)
                      </p>
                    </div>

                    <select
                      value={res.status}
                      onChange={(e) => handleReservationStatus(res._id, e.target.value)}
                      className="px-3 py-1.5 rounded-lg bg-[#FAF6F0] border border-[#14213D]/20 text-[13px] text-[#14213D] cursor-pointer"
                    >
                      {['Confirmed', 'Seated', 'Completed', 'Cancelled'].map((st) => (
                        <option key={st} value={st}>
                          {st}
                        </option>
                      ))}
                    </select>
                  </div>
                ))}
                {filteredReservations.length === 0 && (
                  <p className="text-center text-[14px] text-[#525E75] py-8">No reservations found.</p>
                )}
              </div>
            </div>
          )}

          {tab === 'menu' && (
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
              <form
                onSubmit={handleSaveMenu}
                className="p-4 rounded-xl bg-[#F2EAE0] border border-[#E5D9CA] space-y-3 h-fit"
              >
                <div className="flex items-center justify-between">
                  <h3 className="font-display text-[20px] font-semibold text-[#14213D]">
                    {editingId ? 'Edit Dish' : 'Add New Dish'}
                  </h3>
                  {editingId && (
                    <button
                      type="button"
                      onClick={() => {
                        setEditingId(null);
                        setMenuForm(EMPTY_MENU_FORM);
                      }}
                      className="text-[12px] text-[#525E75] hover:text-[#14213D] cursor-pointer"
                    >
                      Cancel
                    </button>
                  )}
                </div>

                <input
                  type="text"
                  required
                  placeholder="Dish Name"
                  value={menuForm.name}
                  onChange={(e) => setMenuForm({ ...menuForm, name: e.target.value })}
                  className="w-full px-3 py-2 rounded-lg bg-[#FAF6F0] border border-[#14213D]/15 text-[14px] text-[#14213D]"
                />

                <div className="grid grid-cols-2 gap-2">
                  <select
                    value={menuForm.category}
                    onChange={(e) => setMenuForm({ ...menuForm, category: e.target.value })}
                    className="px-2.5 py-2 rounded-lg bg-[#FAF6F0] border border-[#14213D]/15 text-[13px] text-[#14213D]"
                  >
                    {MENU_CATEGORIES.map((c) => (
                      <option key={c} value={c}>
                        {c}
                      </option>
                    ))}
                  </select>

                  <div className="relative">
                    <DollarSign className="w-3.5 h-3.5 text-[#E06D53] absolute left-2.5 top-1/2 -translate-y-1/2" />
                    <input
                      type="number"
                      step="0.01"
                      min="0"
                      required
                      placeholder="Price"
                      value={menuForm.price}
                      onChange={(e) => setMenuForm({ ...menuForm, price: e.target.value })}
                      className="w-full pl-7 pr-2 py-2 rounded-lg bg-[#FAF6F0] border border-[#14213D]/15 text-[13px] text-[#14213D]"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-2">
                  <select
                    value={menuForm.dietary}
                    onChange={(e) => setMenuForm({ ...menuForm, dietary: e.target.value })}
                    className="px-2.5 py-2 rounded-lg bg-[#FAF6F0] border border-[#14213D]/15 text-[13px] text-[#14213D]"
                  >
                    {DIETARY_OPTIONS.map((d) => (
                      <option key={d} value={d}>
                        {d}
                      </option>
                    ))}
                  </select>
                  <input
                    type="text"
                    placeholder="Prep time"
                    value={menuForm.prepTime}
                    onChange={(e) => setMenuForm({ ...menuForm, prepTime: e.target.value })}
                    className="px-2.5 py-2 rounded-lg bg-[#FAF6F0] border border-[#14213D]/15 text-[13px] text-[#14213D]"
                  />
                </div>

                <textarea
                  rows={2}
                  required
                  placeholder="Culinary description..."
                  value={menuForm.description}
                  onChange={(e) => setMenuForm({ ...menuForm, description: e.target.value })}
                  className="w-full px-3 py-2 rounded-lg bg-[#FAF6F0] border border-[#14213D]/15 text-[13px] text-[#14213D]"
                />

                <input
                  type="url"
                  placeholder="Image URL (optional)"
                  value={menuForm.image}
                  onChange={(e) => setMenuForm({ ...menuForm, image: e.target.value })}
                  className="w-full px-3 py-2 rounded-lg bg-[#FAF6F0] border border-[#14213D]/15 text-[13px] text-[#14213D]"
                />

                <label className="flex items-center gap-2 text-[13px] text-[#14213D] cursor-pointer">
                  <input
                    type="checkbox"
                    checked={menuForm.isAvailable}
                    onChange={(e) => setMenuForm({ ...menuForm, isAvailable: e.target.checked })}
                  />
                  Available on Menu
                </label>

                <button
                  type="submit"
                  className="w-full py-2 rounded-lg bg-[#14213D] hover:bg-[#1F3258] text-[#FAF6F0] font-medium text-[14px] flex items-center justify-center gap-1.5 cursor-pointer"
                >
                  <Plus className="w-4 h-4 text-[#E06D53]" />
                  {editingId ? 'Save Changes' : 'Add Dish'}
                </button>
              </form>

              <div className="lg:col-span-2 space-y-2">
                {menuItems.map((item) => (
                  <div
                    key={item._id}
                    className="p-3 rounded-xl bg-[#F2EAE0] border border-[#E5D9CA] flex items-center justify-between gap-3"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <FoodImage
                        src={item.image}
                        alt={item.name}
                        className="w-11 h-11 rounded-lg shrink-0"
                      />
                      <div className="min-w-0">
                        <div className="flex items-center gap-2">
                          <h4 className="font-medium text-[15px] text-[#14213D] truncate">
                            {item.name}
                          </h4>
                          <span className="text-[12px] px-2 py-0.5 rounded bg-[#FCECE8] text-[#C8563D]">
                            {item.category}
                          </span>
                        </div>
                        <p className="text-[13px] text-[#525E75] truncate">{item.description}</p>
                      </div>
                    </div>

                    <div className="flex items-center gap-2 shrink-0">
                      <span className="font-semibold text-[14px] text-[#E06D53]">
                        ${item.price.toFixed(2)}
                      </span>
                      <button
                        type="button"
                        onClick={() => handleEditClick(item)}
                        className="p-1.5 rounded-lg bg-[#FAF6F0] hover:bg-[#14213D] text-[#14213D] hover:text-[#FAF6F0] cursor-pointer"
                        title="Edit Dish"
                      >
                        <Edit3 className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDeleteMenu(item._id)}
                        className="p-1.5 rounded-lg bg-[#C8524B]/12 hover:bg-[#C8524B]/25 text-[#9C3B35] cursor-pointer"
                        title="Delete Dish"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {tab === 'orders' && (
            <div className="space-y-2.5">
              {orders.map((ord) => (
                <div
                  key={ord._id}
                  className="p-3.5 rounded-xl bg-[#F2EAE0] border border-[#E5D9CA] flex flex-wrap items-center justify-between gap-4"
                >
                  <div className="space-y-0.5">
                    <div className="flex items-center gap-2">
                      <ChefHat className="w-4 h-4 text-[#E06D53]" />
                      <span className="font-mono text-[12px] font-semibold text-[#14213D]">
                        {ord.orderId}
                      </span>
                      <span className="text-[14px] font-medium text-[#14213D]">
                        {ord.customerName}
                      </span>
                      <span className="text-[13px] text-[#525E75]">· Table {ord.tableNumber}</span>
                    </div>
                    <p className="text-[13px] text-[#525E75]">
                      {ord.items.map((i) => `${i.quantity}x ${i.name}`).join(' • ')}
                    </p>
                  </div>

                  <div className="flex items-center gap-3">
                    <span className="text-[14px] font-semibold text-[#E06D53]">
                      ${ord.total.toFixed(2)}
                    </span>
                    <select
                      value={ord.status}
                      onChange={(e) => handleOrderStatus(ord._id, e.target.value)}
                      className="px-3 py-1.5 rounded-lg bg-[#FAF6F0] border border-[#14213D]/20 text-[13px] text-[#14213D] cursor-pointer"
                    >
                      {['Pending', 'Preparing', 'Served', 'Completed', 'Cancelled'].map((st) => (
                        <option key={st} value={st}>
                          {st}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>
              ))}
              {orders.length === 0 && (
                <p className="text-center text-[14px] text-[#525E75] py-8">No customer orders yet.</p>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
