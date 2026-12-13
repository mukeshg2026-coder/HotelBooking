import React, { useMemo, useState } from 'react';
import {
  CheckCircle2,
  Clock,
  Minus,
  Plus,
  Search,
  ShoppingBag,
  Sparkles,
  Trash2,
  UtensilsCrossed,
  X,
} from 'lucide-react';
import { FoodImage } from './FoodImage';
import { api } from '../../services/api';

const CATEGORIES = [
  'All',
  'Starters',
  'Main Course',
  'Biriyani',
  'Pizza',
  'Burgers',
  'Desserts',
  'Drinks',
];

export function MenuPanel({
  isOpen,
  onClose,
  menuItems,
  cart,
  onAddToCart,
  onUpdateQty,
  onClearCart,
  tableContext,
  selectedTable,
  selectedChairIds,
  onProceedToReserve,
  taxRate = 0.08,
}) {
  const [activeCategory, setActiveCategory] = useState('All');
  const [search, setSearch] = useState('');
  const [orderGuestName, setOrderGuestName] = useState('');
  const [orderSubmitting, setOrderSubmitting] = useState(false);
  const [orderPlaced, setOrderPlaced] = useState(null);
  const [orderError, setOrderError] = useState('');

  const filteredItems = useMemo(() => {
    return menuItems.filter((item) => {
      if (!item.isAvailable) return false;
      const matchesCat = activeCategory === 'All' || item.category === activeCategory;
      const q = search.trim().toLowerCase();
      const matchesSearch =
        !q ||
        item.name.toLowerCase().includes(q) ||
        item.description.toLowerCase().includes(q) ||
        item.category.toLowerCase().includes(q);
      return matchesCat && matchesSearch;
    });
  }, [menuItems, activeCategory, search]);

  const cartMap = useMemo(() => {
    const m = new Map();
    cart.forEach((entry) => m.set(entry._id, entry.quantity));
    return m;
  }, [cart]);

  const subtotal = useMemo(
    () => cart.reduce((sum, item) => sum + item.price * item.quantity, 0),
    [cart]
  );
  const tax = Number((subtotal * taxRate).toFixed(2));
  const total = Number((subtotal + tax).toFixed(2));

  if (!isOpen) return null;

  const handlePlaceDirectOrder = async () => {
    if (cart.length === 0) return;
    setOrderSubmitting(true);
    setOrderError('');
    try {
      const order = await api.createOrder({
        tableNumber: tableContext || selectedTable?.tableNumber || 'Lounge / Direct',
        customerName: orderGuestName.trim() || 'Dining Guest',
        cartItems: cart.map((c) => ({ menuItemId: c._id, quantity: c.quantity })),
      });
      setOrderPlaced(order);
      onClearCart();
    } catch (err) {
      setOrderError(err.message);
    } finally {
      setOrderSubmitting(false);
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Aurelia Culinary Menu"
      className="fixed inset-0 z-50 flex items-center justify-center p-2 sm:p-5 bg-[#14213D]/55 backdrop-blur-sm"
    >
      <div className="bg-[#FAF6F0] border border-[#14213D]/15 w-full max-w-5xl h-[88vh] rounded-2xl overflow-hidden flex flex-col shadow-2xl">
        {/* Header */}
        <div className="px-5 py-4 border-b border-[#E5D9CA] flex flex-wrap items-center justify-between gap-3 bg-[#F2EAE0]">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-lg bg-[#14213D] flex items-center justify-center">
              <UtensilsCrossed className="w-4 h-4 text-[#E06D53]" />
            </div>
            <div>
              <h2 className="font-display text-[28px] font-semibold text-[#14213D] leading-tight">
                Aurelia Culinary Menu
              </h2>
              <p className="text-[13px] text-[#525E75]">
                {tableContext
                  ? `Curated for Table ${tableContext}`
                  : 'Seasonal hotel dining selections & craft beverages'}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2.5 flex-1 sm:flex-initial justify-end">
            <div className="relative flex-1 sm:w-56">
              <Search className="w-4 h-4 text-[#525E75] absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                placeholder="Search dishes..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="w-full pl-9 pr-3 py-1.5 rounded-lg bg-[#FAF6F0] border border-[#14213D]/15 text-[14px] text-[#14213D] placeholder:text-[#525E75]/70 focus:outline-none focus:border-[#E06D53]"
              />
            </div>

            <button
              type="button"
              onClick={onClose}
              className="p-2 rounded-lg hover:bg-[#E5D9CA] text-[#525E75] hover:text-[#14213D] transition cursor-pointer"
              aria-label="Close menu"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Category Tabs */}
        <div className="px-5 py-2.5 border-b border-[#E5D9CA] flex items-center gap-1.5 overflow-x-auto custom-scroll bg-[#FAF6F0]">
          {CATEGORIES.map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => setActiveCategory(cat)}
              className={`px-3 py-1.5 rounded-lg text-[13px] font-medium transition whitespace-nowrap cursor-pointer ${
                activeCategory === cat
                  ? 'bg-[#14213D] text-[#FAF6F0]'
                  : 'bg-[#F2EAE0] text-[#14213D] hover:bg-[#FCECE8] hover:text-[#C8563D]'
              }`}
            >
              {cat}
            </button>
          ))}
        </div>

        {/* Body */}
        <div className="flex-1 min-h-0 flex flex-col lg:flex-row">
          <div className="flex-1 overflow-y-auto custom-scroll p-5">
            {filteredItems.length === 0 ? (
              <div className="h-56 flex flex-col items-center justify-center text-[#525E75] text-[14px]">
                <Sparkles className="w-7 h-7 text-[#E06D53] mb-2" />
                No dishes match your filter.
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-4">
                {filteredItems.map((item) => {
                  const qty = cartMap.get(item._id) || 0;
                  return (
                    <div
                      key={item._id}
                      className="rounded-xl bg-[#FAF6F0] border border-[#E5D9CA] hover:border-[#E06D53]/60 overflow-hidden flex flex-col transition-colors"
                    >
                      <div className="relative h-36 overflow-hidden bg-[#F2EAE0]">
                        <FoodImage
                          src={item.image}
                          alt={item.name}
                          className="w-full h-full hover:scale-105 transition-transform duration-500"
                        />
                        <span className="absolute top-2.5 left-2.5 px-2 py-0.5 rounded-md text-[12px] font-medium bg-[#FAF6F0]/95 text-[#14213D]">
                          {item.dietary}
                        </span>
                      </div>

                      <div className="p-3.5 flex-1 flex flex-col">
                        <div className="flex items-center justify-between gap-2 text-[12px] text-[#E06D53] font-medium mb-1">
                          <span>{item.category}</span>
                          <span className="flex items-center gap-1 text-[#525E75] font-normal">
                            <Clock className="w-3 h-3" />
                            {item.prepTime}
                          </span>
                        </div>
                        <div className="flex items-start justify-between gap-2 mb-1">
                          <h3 className="font-display text-[20px] font-semibold text-[#14213D] leading-snug">
                            {item.name}
                          </h3>
                          <span className="text-[15px] font-semibold text-[#E06D53] shrink-0">
                            ${item.price.toFixed(2)}
                          </span>
                        </div>
                        <p className="text-[14px] text-[#525E75] leading-relaxed flex-1 mb-3">
                          {item.description}
                        </p>

                        {qty === 0 ? (
                          <button
                            type="button"
                            onClick={() => onAddToCart(item)}
                            className="w-full py-2 rounded-lg bg-[#F2EAE0] hover:bg-[#14213D] text-[#14213D] hover:text-[#FAF6F0] text-[14px] font-medium flex items-center justify-center gap-1.5 transition cursor-pointer"
                          >
                            <Plus className="w-3.5 h-3.5 text-[#E06D53]" />
                            Add to Order
                          </button>
                        ) : (
                          <div className="flex items-center justify-between bg-[#14213D] text-[#FAF6F0] rounded-lg px-2 py-1">
                            <button
                              type="button"
                              onClick={() => onUpdateQty(item._id, qty - 1)}
                              className="p-1 rounded hover:bg-white/10 cursor-pointer"
                            >
                              <Minus className="w-3.5 h-3.5" />
                            </button>
                            <span className="text-[13px] font-medium">{qty} in Cart</span>
                            <button
                              type="button"
                              onClick={() => onUpdateQty(item._id, qty + 1)}
                              className="p-1 rounded hover:bg-white/10 cursor-pointer"
                            >
                              <Plus className="w-3.5 h-3.5 text-[#E06D53]" />
                            </button>
                          </div>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          {/* Order Summary Sidebar */}
          <aside className="w-full lg:w-80 border-t lg:border-t-0 lg:border-l border-[#E5D9CA] bg-[#F2EAE0] p-4 flex flex-col max-h-[40vh] lg:max-h-none">
            <div className="flex items-center justify-between mb-3">
              <div className="flex items-center gap-2">
                <ShoppingBag className="w-4 h-4 text-[#E06D53]" />
                <h3 className="font-display text-[20px] font-semibold text-[#14213D]">
                  Order Summary
                </h3>
              </div>
              {cart.length > 0 && (
                <button
                  type="button"
                  onClick={onClearCart}
                  className="text-[12px] text-[#525E75] hover:text-[#C8524B] flex items-center gap-1 cursor-pointer"
                >
                  <Trash2 className="w-3 h-3" /> Clear
                </button>
              )}
            </div>

            {orderPlaced && (
              <div className="mb-3 p-3 rounded-lg bg-[#3F8260]/12 border border-[#3F8260]/30 text-[#2E6B4D] text-[13px]">
                <div className="flex items-center gap-1.5 font-semibold mb-0.5">
                  <CheckCircle2 className="w-4 h-4" />
                  Order Sent to Kitchen
                </div>
                <p>
                  Order <span className="font-mono font-medium">{orderPlaced.orderId}</span> ·{' '}
                  {orderPlaced.tableNumber} · ${orderPlaced.total.toFixed(2)}
                </p>
              </div>
            )}

            {orderError && (
              <div className="mb-3 p-2.5 rounded-lg bg-[#C8524B]/12 border border-[#C8524B]/30 text-[#9C3B35] text-[13px]">
                {orderError}
              </div>
            )}

            <div className="flex-1 overflow-y-auto custom-scroll space-y-2 pr-1">
              {cart.length === 0 ? (
                <div className="py-10 text-center text-[#525E75] text-[14px]">
                  Your selection is empty. Add dishes to calculate totals or pre-order with your
                  table reservation.
                </div>
              ) : (
                cart.map((entry) => (
                  <div
                    key={entry._id}
                    className="flex items-center justify-between gap-2 p-2 rounded-lg bg-[#FAF6F0] border border-[#E5D9CA]"
                  >
                    <FoodImage
                      src={entry.image}
                      alt={entry.name}
                      className="w-10 h-10 rounded-md shrink-0"
                    />
                    <div className="flex-1 min-w-0">
                      <p className="text-[13px] font-medium text-[#14213D] truncate">
                        {entry.name}
                      </p>
                      <p className="text-[12px] text-[#E06D53] font-medium">
                        ${(entry.price * entry.quantity).toFixed(2)}
                      </p>
                    </div>
                    <div className="flex items-center gap-1 bg-[#F2EAE0] rounded-md px-1.5 py-0.5">
                      <button
                        type="button"
                        onClick={() => onUpdateQty(entry._id, entry.quantity - 1)}
                        className="p-0.5 text-[#525E75] hover:text-[#14213D] cursor-pointer"
                      >
                        <Minus className="w-3 h-3" />
                      </button>
                      <span className="text-[12px] font-medium w-4 text-center text-[#14213D]">
                        {entry.quantity}
                      </span>
                      <button
                        type="button"
                        onClick={() => onUpdateQty(entry._id, entry.quantity + 1)}
                        className="p-0.5 text-[#525E75] hover:text-[#14213D] cursor-pointer"
                      >
                        <Plus className="w-3 h-3" />
                      </button>
                    </div>
                  </div>
                ))
              )}
            </div>

            {cart.length > 0 && (
              <div className="pt-3 mt-3 border-t border-[#E5D9CA] space-y-2.5">
                <div className="space-y-1 text-[13px]">
                  <div className="flex justify-between text-[#525E75]">
                    <span>Subtotal</span>
                    <span>${subtotal.toFixed(2)}</span>
                  </div>
                  <div className="flex justify-between text-[#525E75]">
                    <span>Service &amp; Tax ({Math.round(taxRate * 100)}%)</span>
                    <span>${tax.toFixed(2)}</span>
                  </div>
                  <div className="flex justify-between text-[15px] font-semibold text-[#14213D] pt-1 border-t border-[#E5D9CA]">
                    <span>Total</span>
                    <span className="text-[#E06D53]">${total.toFixed(2)}</span>
                  </div>
                </div>

                <input
                  type="text"
                  placeholder="Guest Name (optional)"
                  value={orderGuestName}
                  onChange={(e) => setOrderGuestName(e.target.value)}
                  className="w-full px-3 py-1.5 rounded-lg bg-[#FAF6F0] border border-[#14213D]/15 text-[13px] text-[#14213D] placeholder:text-[#525E75]/65 focus:outline-none focus:border-[#E06D53]"
                />

                <div className="flex flex-col gap-2">
                  <button
                    type="button"
                    disabled={orderSubmitting}
                    onClick={handlePlaceDirectOrder}
                    className="w-full py-2 rounded-lg bg-[#14213D] hover:bg-[#1F3258] text-[#FAF6F0] font-medium text-[14px] transition cursor-pointer"
                  >
                    {orderSubmitting
                      ? 'Sending to Kitchen...'
                      : `Place Order ($${total.toFixed(2)})`}
                  </button>

                  {selectedTable && selectedChairIds.length > 0 && (
                    <button
                      type="button"
                      onClick={() => {
                        onClose();
                        onProceedToReserve();
                      }}
                      className="w-full py-2 rounded-lg bg-[#E06D53] hover:bg-[#C8563D] text-[#FAF6F0] text-[14px] font-medium transition cursor-pointer"
                    >
                      Attach to Table {selectedTable.tableNumber} Booking
                    </button>
                  )}
                </div>
              </div>
            )}
          </aside>
        </div>
      </div>
    </div>
  );
}
