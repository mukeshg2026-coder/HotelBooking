import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { RestaurantScene } from './components/three/RestaurantScene';
import { Navbar } from './components/ui/Navbar';
import { TablePanel } from './components/ui/TablePanel';
import { MenuPanel } from './components/ui/MenuPanel';
import { ReservationModal } from './components/ui/ReservationModal';
import { MobileControls } from './components/ui/MobileControls';
import { AdminDashboard } from './components/ui/AdminDashboard';
import { BookingLookupModal } from './components/ui/BookingLookupModal';
import { api, getSocket, getTodayISO } from './services/api';
import { INITIAL_CAMERA_POSE, getTableVantagePose } from './data/restaurantLayout';

export default function App() {
  const [date, setDate] = useState(getTodayISO);
  const [timeSlot, setTimeSlot] = useState('7:30 PM');
  const [settings, setSettings] = useState(null);
  const [tables, setTables] = useState([]);
  const [menuItems, setMenuItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [toast, setToast] = useState('');

  // Selection & UI overlays
  const [selectedTableNumber, setSelectedTableNumber] = useState(null);
  const [selectedChairIds, setSelectedChairIds] = useState([]);
  const [menuOpen, setMenuOpen] = useState(false);
  const [menuTableContext, setMenuTableContext] = useState(null);
  const [reservationOpen, setReservationOpen] = useState(false);
  const [adminOpen, setAdminOpen] = useState(false);
  const [lookupOpen, setLookupOpen] = useState(false);

  // Cart state
  const [cart, setCart] = useState([]);

  // Camera navigation state
  const [moveTarget, setMoveTarget] = useState(null);
  const [cameraFocus, setCameraFocus] = useState(null);
  const joystickRef = useRef({ x: 0, y: 0 });

  const showToast = useCallback((msg) => {
    setToast(msg);
    setTimeout(() => setToast(''), 3500);
  }, []);

  const fetchTables = useCallback(async () => {
    const res = await api.getTables(date, timeSlot);
    setTables(res.tables);

    // Automatically prune selected chairs if they just became booked in real time
    if (selectedTableNumber) {
      const updatedTable = res.tables.find((t) => t.tableNumber === selectedTableNumber);
      if (updatedTable) {
        setSelectedChairIds((prev) =>
          prev.filter((id) => {
            const c = updatedTable.chairs.find((ch) => ch.chairId === id);
            return c && updatedTable.isActive && c.isActive && !c.isBooked;
          })
        );
      }
    }
  }, [date, timeSlot, selectedTableNumber]);

  const fetchMenu = useCallback(async () => {
    const res = await api.getMenu();
    setMenuItems(res.items);
  }, []);

  const fetchSettings = useCallback(async () => {
    const s = await api.getSettings();
    setSettings(s);
  }, []);

  const refreshAll = useCallback(async () => {
    await Promise.all([fetchSettings(), fetchTables(), fetchMenu()]);
  }, [fetchSettings, fetchTables, fetchMenu]);

  useEffect(() => {
    let active = true;
    (async () => {
      try {
        await Promise.all([fetchSettings(), fetchMenu()]);
      } finally {
        if (active) setLoading(false);
      }
    })();
    return () => {
      active = false;
    };
  }, [fetchSettings, fetchMenu]);

  useEffect(() => {
    fetchTables().catch((err) => showToast(err.message));
  }, [fetchTables, showToast]);

  // Real-time Socket.IO sync
  useEffect(() => {
    const socket = getSocket();

    const handleAvailability = () => {
      fetchTables().catch(() => {});
    };
    const handleMenu = () => {
      fetchMenu().catch(() => {});
    };
    const handleSettings = (newSettings) => {
      setSettings(newSettings);
    };

    socket.on('availability:updated', handleAvailability);
    socket.on('tables:updated', handleAvailability);
    socket.on('reservation:created', handleAvailability);
    socket.on('reservation:updated', handleAvailability);
    socket.on('menu:updated', handleMenu);
    socket.on('settings:updated', handleSettings);

    return () => {
      socket.off('availability:updated', handleAvailability);
      socket.off('tables:updated', handleAvailability);
      socket.off('reservation:created', handleAvailability);
      socket.off('reservation:updated', handleAvailability);
      socket.off('menu:updated', handleMenu);
      socket.off('settings:updated', handleSettings);
    };
  }, [fetchTables, fetchMenu]);

  const selectedTable = useMemo(
    () => tables.find((t) => t.tableNumber === selectedTableNumber) || null,
    [tables, selectedTableNumber]
  );

  // Interaction Handlers
  const handleSelectTable = useCallback(
    (table) => {
      if (selectedTableNumber !== table.tableNumber) {
        setSelectedChairIds([]);
      }
      setSelectedTableNumber(table.tableNumber);
      setMoveTarget(null);
      const pose = getTableVantagePose(table, tables);
      setCameraFocus({ ...pose, id: `table-${table.tableNumber}-${Date.now()}` });
    },
    [selectedTableNumber, tables]
  );

  const handleToggleChair = useCallback(
    (table, chair) => {
      if (!table.isActive || !chair.isActive || chair.isBooked) {
        showToast(`${chair.label} at ${table.name} is already booked or unavailable.`);
        return;
      }

      if (selectedTableNumber !== table.tableNumber) {
        setSelectedTableNumber(table.tableNumber);
        setSelectedChairIds([chair.chairId]);
        return;
      }

      setSelectedChairIds((prev) =>
        prev.includes(chair.chairId)
          ? prev.filter((id) => id !== chair.chairId)
          : [...prev, chair.chairId]
      );
    },
    [selectedTableNumber, showToast]
  );

  const handleOpenMenu = useCallback((tableNumber = null) => {
    setMenuTableContext(tableNumber);
    setMenuOpen(true);
  }, []);

  const handleFloorClick = useCallback((point) => {
    setCameraFocus(null);
    setMoveTarget({ x: point.x, z: point.z, id: Date.now() });
  }, []);

  const handleResetView = useCallback(() => {
    setMoveTarget(null);
    setCameraFocus({ ...INITIAL_CAMERA_POSE, id: `reset-${Date.now()}` });
  }, []);

  const handleSelectAllFree = useCallback((table) => {
    const freeIds = table.chairs
      .filter((c) => table.isActive && c.isActive && !c.isBooked)
      .map((c) => c.chairId);
    setSelectedChairIds(freeIds);
  }, []);

  const handleClearChairs = useCallback(() => {
    setSelectedChairIds([]);
  }, []);

  useEffect(() => {
    const onKey = (e) => {
      if (e.key !== 'Escape') return;
      if (lookupOpen) setLookupOpen(false);
      else if (reservationOpen) setReservationOpen(false);
      else if (menuOpen) setMenuOpen(false);
      else if (adminOpen) setAdminOpen(false);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [lookupOpen, reservationOpen, menuOpen, adminOpen]);

  // Cart Actions
  const handleAddToCart = useCallback((item) => {
    setCart((prev) => {
      const existing = prev.find((c) => c._id === item._id);
      if (existing) {
        return prev.map((c) => (c._id === item._id ? { ...c, quantity: c.quantity + 1 } : c));
      }
      return [...prev, { ...item, quantity: 1 }];
    });
  }, []);

  const handleUpdateQty = useCallback((itemId, nextQty) => {
    setCart((prev) => {
      if (nextQty <= 0) return prev.filter((c) => c._id !== itemId);
      return prev.map((c) => (c._id === itemId ? { ...c, quantity: nextQty } : c));
    });
  }, []);

  const handleClearCart = useCallback(() => setCart([]), []);

  const cartCount = useMemo(() => cart.reduce((sum, item) => sum + item.quantity, 0), [cart]);

  return (
    <main className="relative w-screen h-screen overflow-hidden bg-[#FAF6F0]">
      {/* 3D Interactive Restaurant Viewport */}
      <RestaurantScene
        tables={tables}
        selectedTable={selectedTable}
        selectedChairIds={selectedChairIds}
        onSelectTable={handleSelectTable}
        onToggleChair={handleToggleChair}
        onOpenMenu={handleOpenMenu}
        moveTarget={moveTarget}
        onFloorClick={handleFloorClick}
        onClearMoveTarget={() => setMoveTarget(null)}
        cameraFocus={cameraFocus}
        onClearCameraFocus={() => setCameraFocus(null)}
        joystickRef={joystickRef}
      />

      {/* Top Glassmorphic Navigation Bar */}
      <Navbar
        settings={settings}
        date={date}
        onDateChange={(d) => {
          setDate(d);
          setSelectedChairIds([]);
        }}
        timeSlot={timeSlot}
        onTimeSlotChange={(slot) => {
          setTimeSlot(slot);
          setSelectedChairIds([]);
        }}
        tables={tables}
        selectedTable={selectedTable}
        onFocusTable={handleSelectTable}
        onResetView={handleResetView}
        onOpenMenu={handleOpenMenu}
        onOpenLookup={() => setLookupOpen(true)}
        cartCount={cartCount}
        onOpenAdmin={() => setAdminOpen(true)}
      />

      {/* Toast Notification */}
      {toast && (
        <div className="pointer-events-none fixed top-24 left-1/2 -translate-x-1/2 z-40 hotel-panel px-4 py-1.5 rounded-lg text-[13px] font-medium text-[#14213D]">
          {toast}
        </div>
      )}

      {/* Selected Table & Chair Reservation Panel */}
      <TablePanel
        table={selectedTable}
        selectedChairIds={selectedChairIds}
        onToggleChair={handleToggleChair}
        onSelectAllFree={handleSelectAllFree}
        onClearChairs={handleClearChairs}
        onClose={() => {
          setSelectedTableNumber(null);
          setSelectedChairIds([]);
        }}
        onOpenMenu={handleOpenMenu}
        onStartBooking={() => setReservationOpen(true)}
      />

      {/* Mobile Touch Virtual Joystick & Desktop Hint Bar */}
      <MobileControls joystickRef={joystickRef} hideHints={Boolean(selectedTable)} />

      {/* Food Menu & Cart Modal */}
      <MenuPanel
        isOpen={menuOpen}
        onClose={() => setMenuOpen(false)}
        menuItems={menuItems}
        cart={cart}
        onAddToCart={handleAddToCart}
        onUpdateQty={handleUpdateQty}
        onClearCart={handleClearCart}
        tableContext={menuTableContext}
        selectedTable={selectedTable}
        selectedChairIds={selectedChairIds}
        onProceedToReserve={() => setReservationOpen(true)}
        taxRate={settings?.taxRate ?? 0.08}
      />

      {/* Reservation Workflow Modal */}
      <ReservationModal
        isOpen={reservationOpen}
        onClose={() => setReservationOpen(false)}
        table={selectedTable}
        selectedChairIds={selectedChairIds}
        onToggleChair={handleToggleChair}
        date={date}
        onDateChange={setDate}
        timeSlot={timeSlot}
        onTimeSlotChange={setTimeSlot}
        timeSlots={
          settings?.timeSlots || ['12:00 PM', '1:30 PM', '6:00 PM', '7:30 PM', '9:00 PM', '10:30 PM']
        }
        cart={cart}
        onClearCart={handleClearCart}
        onBookingSuccess={() => {
          fetchTables();
          setSelectedChairIds([]);
        }}
      />

      {/* Admin Dashboard Modal */}
      <AdminDashboard
        isOpen={adminOpen}
        onClose={() => setAdminOpen(false)}
        tables={tables}
        menuItems={menuItems}
        settings={settings}
        onRefreshAll={refreshAll}
      />

      {/* Customer Booking Lookup Modal */}
      <BookingLookupModal isOpen={lookupOpen} onClose={() => setLookupOpen(false)} />

      {/* Initial Loading Splash */}
      {loading && (
        <div className="fixed inset-0 z-50 bg-[#FAF6F0] flex flex-col items-center justify-center gap-3">
          <div className="w-10 h-10 rounded-full border-2 border-[#E5D9CA] border-t-[#E06D53] animate-spin" />
          <p className="font-display text-[28px] tracking-[0.22em] text-[#14213D]">AURELIA</p>
          <p className="text-[13px] text-[#525E75]">Preparing the Dining Room...</p>
        </div>
      )}
    </main>
  );
}
