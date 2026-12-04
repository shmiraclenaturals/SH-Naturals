import React, { useMemo, useState } from 'react';
import {
  ShoppingBag,
  TrendingUp,
  Truck,
  BarChart3,
  Search,
  Calendar,
  ShieldCheck,
  User,
  PhoneCall,
  MapPin,
  Mail,
  MessageCircle,
  Trash2,
  CalendarDays,
  ChevronRight,
  RotateCcw,
  Download,
  Copy,
  Check,
} from 'lucide-react';
import {
  CustomerOrder,
  OrderStatus,
  getTodayDateKey,
  formatFirestoreDateKey,
  formatFirestoreDateTime,
} from '../../utils/firebaseStore';
import { getValidProductImageUrl, handleProductImageError } from '../../utils/productImages';

interface AdminDashboardOrdersProps {
  orders: CustomerOrder[];
  canEdit: boolean;
  onUpdateOrderStatus?: (orderId: string, status: OrderStatus) => Promise<void>;
  onDeleteOrder?: (orderId: string) => Promise<void>;
  showToast: (msg: string) => void;
}

type DatePreset = 'today' | 'yesterday' | 'week' | 'month' | 'custom' | 'all';

const STATUS_BADGE_MAP: Record<OrderStatus, string> = {
  pending: 'bg-amber-50 text-amber-800 border-amber-200',
  confirmed: 'bg-sky-50 text-sky-800 border-sky-200',
  dispatched: 'bg-indigo-50 text-indigo-800 border-indigo-200',
  delivered: 'bg-emerald-50 text-emerald-800 border-emerald-200',
  cancelled: 'bg-rose-50 text-rose-800 border-rose-200',
};

function formatDateKeyFromDate(dt: Date): string {
  const y = dt.getFullYear();
  const m = String(dt.getMonth() + 1).padStart(2, '0');
  const d = String(dt.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

function shiftDateKey(baseKey: string, deltaDays: number): string {
  const [y, m, d] = baseKey.split('-').map(Number);
  const dt = new Date(y, (m || 1) - 1, d || 1);
  dt.setDate(dt.getDate() + deltaDays);
  return formatDateKeyFromDate(dt);
}

function formatReadableDateLabel(dateKey: string): string {
  if (!dateKey || !/^\d{4}-\d{2}-\d{2}$/.test(dateKey)) return dateKey;
  const [y, m, d] = dateKey.split('-').map(Number);
  const dt = new Date(y, m - 1, d);
  return dt.toLocaleDateString('en-PK', {
    weekday: 'short',
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });
}

export const AdminDashboardOrders: React.FC<AdminDashboardOrdersProps> = ({
  orders,
  canEdit,
  onUpdateOrderStatus,
  onDeleteOrder,
  showToast,
}) => {
  const todayKey = getTodayDateKey();
  const yesterdayKey = shiftDateKey(todayKey, -1);
  const weekStartKey = shiftDateKey(todayKey, -6);
  const monthStartKey = `${todayKey.slice(0, 7)}-01`;

  const [datePreset, setDatePreset] = useState<DatePreset>('week');
  const [fromDate, setFromDate] = useState<string>(weekStartKey);
  const [toDate, setToDate] = useState<string>(todayKey);

  const [orderSearchQuery, setOrderSearchQuery] = useState('');
  const [orderStatusFilter, setOrderStatusFilter] = useState<'all' | OrderStatus>('all');
  const [updatingOrderId, setUpdatingOrderId] = useState<string | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [copiedOrderId, setCopiedOrderId] = useState<string | null>(null);

  const applyPreset = (preset: DatePreset) => {
    setDatePreset(preset);
    if (preset === 'today') {
      setFromDate(todayKey);
      setToDate(todayKey);
    } else if (preset === 'yesterday') {
      setFromDate(yesterdayKey);
      setToDate(yesterdayKey);
    } else if (preset === 'week') {
      setFromDate(weekStartKey);
      setToDate(todayKey);
    } else if (preset === 'month') {
      setFromDate(monthStartKey);
      setToDate(todayKey);
    }
  };

  const handleFromDateChange = (nextFrom: string) => {
    if (!nextFrom) return;
    setDatePreset('custom');
    setFromDate(nextFrom);
    if (!toDate || toDate < nextFrom) {
      setToDate(nextFrom);
    }
  };

  const handleToDateChange = (nextTo: string) => {
    if (!nextTo) return;
    setDatePreset('custom');
    setToDate(nextTo);
    if (!fromDate || fromDate > nextTo) {
      setFromDate(nextTo);
    }
  };

  const handlePickSingleDay = (dayKey: string) => {
    if (!dayKey) return;
    if (dayKey === todayKey) {
      setDatePreset('today');
    } else if (dayKey === yesterdayKey) {
      setDatePreset('yesterday');
    } else {
      setDatePreset('custom');
    }
    setFromDate(dayKey);
    setToDate(dayKey);
  };

  const resolvedStart = fromDate <= toDate ? fromDate : toDate;
  const resolvedEnd = fromDate <= toDate ? toDate : fromDate;
  const isSingleDayView = datePreset !== 'all' && resolvedStart === resolvedEnd;

  const periodOrders = useMemo(() => {
    if (datePreset === 'all') return orders;
    return orders.filter((o) => {
      const orderDate = formatFirestoreDateKey(o.createdAt || o.createdAtMs, o.dateKey);
      return orderDate >= resolvedStart && orderDate <= resolvedEnd;
    });
  }, [orders, datePreset, resolvedStart, resolvedEnd]);

  const periodActiveOrders = useMemo(
    () => periodOrders.filter((o) => o.status !== 'cancelled'),
    [periodOrders]
  );

  const periodSalesTotal = useMemo(
    () => periodActiveOrders.reduce((sum, o) => sum + (Number(o.totalAmountPkr) || 0), 0),
    [periodActiveOrders]
  );

  const periodPendingCount = useMemo(
    () => periodOrders.filter((o) => o.status === 'pending').length,
    [periodOrders]
  );

  const periodDeliveredCount = useMemo(
    () => periodOrders.filter((o) => o.status === 'delivered').length,
    [periodOrders]
  );

  const allActiveOrders = useMemo(
    () => orders.filter((o) => o.status !== 'cancelled'),
    [orders]
  );

  const totalAllTimeRevenue = useMemo(
    () => allActiveOrders.reduce((sum, o) => sum + (Number(o.totalAmountPkr) || 0), 0),
    [allActiveOrders]
  );

  const dailyBreakdown = useMemo(() => {
    const map = new Map<string, { dateKey: string; count: number; cancelledCount: number; revenue: number }>();
    for (const o of periodOrders) {
      const key = formatFirestoreDateKey(o.createdAt || o.createdAtMs, o.dateKey);
      const curr = map.get(key) || { dateKey: key, count: 0, cancelledCount: 0, revenue: 0 };
      if (o.status === 'cancelled') {
        curr.cancelledCount += 1;
      } else {
        curr.count += 1;
        curr.revenue += Number(o.totalAmountPkr) || 0;
      }
      map.set(key, curr);
    }
    return Array.from(map.values()).sort((a, b) => b.dateKey.localeCompare(a.dateKey));
  }, [periodOrders]);

  const periodLabelUrdu = useMemo(() => {
    if (datePreset === 'today' || (isSingleDayView && resolvedStart === todayKey)) {
      return `آج (${todayKey})`;
    }
    if (datePreset === 'yesterday' || (isSingleDayView && resolvedStart === yesterdayKey)) {
      return `کل (${yesterdayKey})`;
    }
    if (datePreset === 'week') {
      return `گزشتہ 7 دن (${resolvedStart} تا ${resolvedEnd})`;
    }
    if (datePreset === 'month') {
      return `اس مہینے (${resolvedStart} تا ${resolvedEnd})`;
    }
    if (datePreset === 'all') {
      return 'مکمل تاریخ (All Time)';
    }
    if (isSingleDayView) {
      return `${resolvedStart}`;
    }
    return `${resolvedStart} تا ${resolvedEnd}`;
  }, [datePreset, isSingleDayView, resolvedStart, resolvedEnd, todayKey, yesterdayKey]);

  const periodBadgeEn = useMemo(() => {
    if (datePreset === 'all') return 'All Dates';
    if (isSingleDayView) return formatReadableDateLabel(resolvedStart);
    return `${resolvedStart} → ${resolvedEnd}`;
  }, [datePreset, isSingleDayView, resolvedStart, resolvedEnd]);

  const statusCounts = useMemo(() => {
    const counts: Record<'all' | OrderStatus, number> = {
      all: periodOrders.length,
      pending: 0,
      confirmed: 0,
      dispatched: 0,
      delivered: 0,
      cancelled: 0,
    };
    for (const o of periodOrders) {
      if (o.status in counts) {
        counts[o.status] += 1;
      }
    }
    return counts;
  }, [periodOrders]);

  const filteredOrders = useMemo(() => {
    return periodOrders.filter((o) => {
      if (orderStatusFilter !== 'all' && o.status !== orderStatusFilter) return false;
      if (orderSearchQuery.trim()) {
        const q = orderSearchQuery.toLowerCase().trim();
        return (
          o.orderNumber.toLowerCase().includes(q) ||
          o.customerName.toLowerCase().includes(q) ||
          o.customerPhone.toLowerCase().includes(q) ||
          o.customerAddress.toLowerCase().includes(q) ||
          (o.customerEmail || '').toLowerCase().includes(q)
        );
      }
      return true;
    });
  }, [periodOrders, orderStatusFilter, orderSearchQuery]);

  const handleExportFilteredCsv = () => {
    if (filteredOrders.length === 0) {
      showToast('ایکسپورٹ کرنے کے لیے کوئی آرڈر موجود نہیں');
      return;
    }
    const escapeCell = (val: unknown) => {
      const str = String(val ?? '').replace(/\r?\n/g, ' ');
      return `"${str.replace(/"/g, '""')}"`;
    };
    const header = [
      'Order #',
      'Date Key',
      'Created At',
      'Status',
      'Payment Method',
      'Customer Name',
      'Phone',
      'City',
      'Address',
      'Items',
      'Total PKR',
    ];
    const rows = filteredOrders.map((o) => {
      const itemSummary = (o.items || [])
        .map((it) => `${it.quantity}x ${it.nameEnglish} (Rs.${it.pricePkr})`)
        .join(' | ');
      return [
        escapeCell(o.orderNumber),
        escapeCell(formatFirestoreDateKey(o.createdAt || o.createdAtMs, o.dateKey)),
        escapeCell(formatFirestoreDateTime(o.createdAt, o.createdAtMs)),
        escapeCell(o.status),
        escapeCell(o.paymentMethod),
        escapeCell(o.customerName),
        escapeCell(o.customerPhone),
        escapeCell(o.customerCity || ''),
        escapeCell(o.customerAddress),
        escapeCell(itemSummary),
        escapeCell(Number(o.totalAmountPkr || 0)),
      ].join(',');
    });
    const csvContent = '\uFEFF' + [header.map(escapeCell).join(','), ...rows].join('\r\n');
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `sh-miracle-orders-${resolvedStart || 'all'}.csv`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
    showToast(`${filteredOrders.length} آرڈرز کی CSV فائل ڈاؤنلوڈ ہو گئی!`);
  };

  const handleCopyDispatchSlip = async (order: CustomerOrder) => {
    const itemsText = (order.items || [])
      .map((it) => `- ${it.quantity}x ${it.nameEnglish} (Rs. ${(it.quantity * it.pricePkr).toLocaleString()})`)
      .join('\n');
    const slip = [
      `SH MIRACLE NATURALS — DISPATCH SLIP`,
      `Order #: ${order.orderNumber} (${order.status.toUpperCase()})`,
      `Customer: ${order.customerName}`,
      `Phone: ${order.customerPhone}`,
      `Address: ${order.customerCity ? `${order.customerCity} — ` : ''}${order.customerAddress}`,
      order.specialInstructions ? `Note: ${order.specialInstructions}` : null,
      `Items:\n${itemsText}`,
      `${order.paymentMethod === 'COD' ? 'COD' : 'WhatsApp'} Total: Rs. ${Number(order.totalAmountPkr || 0).toLocaleString()}`,
    ]
      .filter(Boolean)
      .join('\n');

    try {
      await navigator.clipboard.writeText(slip);
      setCopiedOrderId(order.id);
      showToast(`آرڈر #${order.orderNumber} کی ڈسپیچ سلپ کاپی ہو گئی!`);
      window.setTimeout(() => {
        setCopiedOrderId((prev) => (prev === order.id ? null : prev));
      }, 2000);
    } catch {
      showToast('سلپ کاپی نہیں ہو سکی — براہ کرم دستی طور پر کاپی کریں');
    }
  };

  return (
    <div className="space-y-6">
      {/* Interactive Calendar & Date Range Selector Bar */}
      <div className="bg-white rounded-xl border border-[#F0D6C4] p-4 sm:p-5 space-y-4">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-lg bg-[#FFF1E6] border border-[#F0D6C4] text-[#C2410C] flex items-center justify-center shrink-0">
              <CalendarDays className="w-4 h-4" />
            </div>
            <div>
              <h3 className="font-display text-sm sm:text-base font-bold text-[#231109]">
                تاریخ اور کیلنڈر سیلز فلٹر (Sales Calendar & Date Range)
              </h3>
              <p className="text-xs text-[#5C3D2E]">
                آج، کل، پورا ہفتہ یا کیلنڈر سے اپنی مرضی کی کسی بھی تاریخ کی سیل چیک کریں
              </p>
            </div>
          </div>

          {/* Quick Presets */}
          <div className="flex flex-wrap items-center gap-1.5">
            {[
              { id: 'today' as const, label: 'آج (Today)' },
              { id: 'yesterday' as const, label: 'کل (Yesterday)' },
              { id: 'week' as const, label: 'اس ہفتے (7 Days)' },
              { id: 'month' as const, label: 'اس مہینے (Month)' },
              { id: 'all' as const, label: 'مکمل تاریخ (All)' },
            ].map((preset) => {
              const active = datePreset === preset.id;
              return (
                <button
                  key={preset.id}
                  type="button"
                  onClick={() => applyPreset(preset.id)}
                  className={`min-h-[38px] px-3 py-1.5 rounded-lg text-xs font-bold border transition-colors cursor-pointer whitespace-nowrap ${
                    active
                      ? 'bg-[#2A1208] text-white border-[#2A1208]'
                      : 'bg-[#FFF9F5] hover:bg-[#FFF1E6] text-[#5C3D2E] border-[#F0D6C4]'
                  }`}
                >
                  {preset.label}
                </button>
              );
            })}
          </div>
        </div>

        {/* Custom Calendar Pickers: From Date, To Date & Single Day Jump */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-3 border-t border-[#F5E2D4]">
          <div className="space-y-1">
            <label className="block text-[11px] font-bold text-[#5C3D2E]">
              شروع کی تاریخ (From Date)
            </label>
            <input
              type="date"
              value={datePreset === 'all' ? '' : resolvedStart}
              max={todayKey}
              onChange={(e) => handleFromDateChange(e.target.value)}
              className="w-full min-h-[42px] px-3 py-2 rounded-xl border border-[#F0D6C4] bg-[#FFF9F5] focus:bg-white text-xs font-mono font-semibold text-[#231109] focus:outline-none focus:border-[#EA580C] tabular-nums"
            />
          </div>

          <div className="space-y-1">
            <label className="block text-[11px] font-bold text-[#5C3D2E]">
              آخری تاریخ (To Date)
            </label>
            <input
              type="date"
              value={datePreset === 'all' ? '' : resolvedEnd}
              max={todayKey}
              onChange={(e) => handleToDateChange(e.target.value)}
              className="w-full min-h-[42px] px-3 py-2 rounded-xl border border-[#F0D6C4] bg-[#FFF9F5] focus:bg-white text-xs font-mono font-semibold text-[#231109] focus:outline-none focus:border-[#EA580C] tabular-nums"
            />
          </div>

          <div className="space-y-1">
            <label className="block text-[11px] font-bold text-[#5C3D2E]">
              کسی ایک دن کی سیل دیکھیں (Single Day)
            </label>
            <div className="flex items-center gap-2">
              <input
                type="date"
                value={isSingleDayView ? resolvedStart : ''}
                max={todayKey}
                onChange={(e) => handlePickSingleDay(e.target.value)}
                className="flex-1 min-h-[42px] px-3 py-2 rounded-xl border border-[#F0D6C4] bg-[#FFF9F5] focus:bg-white text-xs font-mono font-semibold text-[#231109] focus:outline-none focus:border-[#EA580C] tabular-nums"
              />
              {datePreset !== 'week' && (
                <button
                  type="button"
                  onClick={() => applyPreset('week')}
                  title="Reset to Last 7 Days"
                  className="min-h-[42px] px-3 rounded-xl border border-[#F0D6C4] bg-[#FFF9F5] hover:bg-[#FFF1E6] text-[#5C3D2E] hover:text-[#231109] text-xs font-bold inline-flex items-center gap-1 cursor-pointer shrink-0"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  <span>Reset</span>
                </button>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Selected Period Sales Hero Strip */}
      <div className="bg-[#2A1208] bg-obsidian-glow text-white rounded-xl p-5 sm:p-6 border border-[#4A2312] flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="space-y-2">
          <div className="flex flex-wrap items-center gap-2 text-xs">
            <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-white/10 text-orange-300 font-mono tabular-nums">
              <Calendar className="w-3.5 h-3.5" />
              <span>{periodBadgeEn}</span>
            </span>
            <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-white/10 text-orange-100 font-medium">
              <ShieldCheck className="w-3.5 h-3.5 text-orange-300" />
              <span>{periodLabelUrdu}</span>
            </span>
          </div>

          <h2 className="font-display text-xl sm:text-2xl font-bold tracking-tight">
            {periodActiveOrders.length > 0
              ? `${periodLabelUrdu} کی سیل: Rs. ${periodSalesTotal.toLocaleString()} (${periodActiveOrders.length} آرڈرز)`
              : `${periodLabelUrdu} میں کوئی فعال آرڈر نہیں ملا`}
          </h2>
          <p className="text-xs sm:text-sm text-orange-100/80">
            {periodActiveOrders.length > 0
              ? 'اوپر کیلنڈر سے آپ کسی بھی تاریخ، کل، یا ہفتے کی سیل اور آرڈرز کی مکمل تفصیل دیکھ سکتے ہیں۔'
              : 'اس منتخب تاریخ یا مدت میں کوئی آرڈر درج نہیں ہوا — اوپر سے دوسری تاریخ یا "مکمل تاریخ" منتخب کریں۔'}
          </p>
        </div>

        <div className="px-5 py-3.5 rounded-xl bg-white/5 border border-white/10 shrink-0 text-left md:text-right">
          <span className="text-[11px] font-mono uppercase tracking-wider text-orange-200/75 block">
            {datePreset === 'all' ? 'Total Revenue' : 'Selected Period Sales'}
          </span>
          <span className="font-display text-2xl sm:text-3xl font-bold text-orange-300 tabular-nums">
            Rs. {periodSalesTotal.toLocaleString()}
          </span>
        </div>
      </div>

      {/* 4-Column Flat Hairline KPI Summary Grid */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white rounded-xl p-4 sm:p-5 border border-[#F0D6C4] space-y-1.5">
          <div className="flex items-center justify-between text-xs text-[#5C3D2E] font-medium">
            <span>منتخب مدت کی سیل (Period)</span>
            <TrendingUp className="w-4 h-4 text-[#EA580C]" />
          </div>
          <p className="font-display text-xl sm:text-2xl font-bold text-[#231109] tabular-nums">
            Rs. {periodSalesTotal.toLocaleString()}
          </p>
          <p className="text-[11px] font-mono text-[#5C3D2E] tabular-nums">
            {periodActiveOrders.length} active orders
          </p>
        </div>

        <div className="bg-white rounded-xl p-4 sm:p-5 border border-[#F0D6C4] space-y-1.5">
          <div className="flex items-center justify-between text-xs text-[#5C3D2E] font-medium">
            <span>منتخب مدت کے آرڈرز</span>
            <ShoppingBag className="w-4 h-4 text-[#231109]" />
          </div>
          <p className="font-display text-xl sm:text-2xl font-bold text-[#231109] tabular-nums">
            {periodOrders.length}
          </p>
          <p className="text-[11px] font-mono text-amber-800 tabular-nums">
            {periodPendingCount} pending review
          </p>
        </div>

        <div className="bg-white rounded-xl p-4 sm:p-5 border border-[#F0D6C4] space-y-1.5">
          <div className="flex items-center justify-between text-xs text-[#5C3D2E] font-medium">
            <span>ڈیلیور شدہ (Delivered)</span>
            <Truck className="w-4 h-4 text-emerald-700" />
          </div>
          <p className="font-display text-xl sm:text-2xl font-bold text-[#231109] tabular-nums">
            {periodDeliveredCount}
          </p>
          <p className="text-[11px] font-mono text-[#5C3D2E]">In selected dates</p>
        </div>

        <div className="bg-white rounded-xl p-4 sm:p-5 border border-[#F0D6C4] space-y-1.5">
          <div className="flex items-center justify-between text-xs text-[#5C3D2E] font-medium">
            <span>مجموعی سیل (All Time)</span>
            <BarChart3 className="w-4 h-4 text-[#EA580C]" />
          </div>
          <p className="font-display text-xl sm:text-2xl font-bold text-[#C2410C] tabular-nums">
            Rs. {totalAllTimeRevenue.toLocaleString()}
          </p>
          <p className="text-[11px] font-mono text-[#5C3D2E] tabular-nums">
            {allActiveOrders.length} total non-cancelled
          </p>
        </div>
      </div>

      {/* Day-by-Day Sales Breakdown (shown when inspecting multi-day ranges or All Time) */}
      {!isSingleDayView && dailyBreakdown.length > 0 && (
        <div className="bg-white rounded-xl border border-[#F0D6C4] p-4 sm:p-5 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#F5E2D4] pb-3">
            <div>
              <h3 className="font-display text-sm sm:text-base font-bold text-[#231109]">
                دن کے حساب سے سیلز ریکارڈ (Day-by-Day Breakdown)
              </h3>
              <p className="text-xs text-[#5C3D2E]">
                کسی بھی دن پر کلک کر کے صرف اس دن کی مکمل سیل اور آرڈرز الگ دیکھیں
              </p>
            </div>
            <span className="text-xs font-mono text-[#5C3D2E] tabular-nums">
              {dailyBreakdown.length} active days
            </span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5">
            {dailyBreakdown.map((day) => {
              const isTodayRow = day.dateKey === todayKey;
              const isYesterdayRow = day.dateKey === yesterdayKey;
              return (
                <button
                  key={day.dateKey}
                  type="button"
                  onClick={() => handlePickSingleDay(day.dateKey)}
                  className="text-left p-3.5 rounded-xl border border-[#F0D6C4] bg-[#FFF9F5] hover:bg-[#FFF1E6] hover:border-[#EA580C] transition-colors cursor-pointer flex items-center justify-between gap-2 group"
                >
                  <div className="min-w-0">
                    <div className="flex items-center gap-1.5">
                      <span className="font-mono text-xs font-bold text-[#231109] tabular-nums">
                        {day.dateKey}
                      </span>
                      {isTodayRow && (
                        <span className="text-[10px] font-bold text-[#C2410C]">· Today</span>
                      )}
                      {isYesterdayRow && (
                        <span className="text-[10px] font-bold text-[#5C3D2E]">· Yesterday</span>
                      )}
                    </div>
                    <p className="text-sm font-display font-bold text-[#C2410C] tabular-nums mt-0.5">
                      Rs. {day.revenue.toLocaleString()}
                    </p>
                    <p className="text-[11px] font-mono text-[#5C3D2E] tabular-nums">
                      {day.count} active{day.cancelledCount > 0 ? ` · ${day.cancelledCount} cancelled` : ''}
                    </p>
                  </div>
                  <ChevronRight className="w-4 h-4 text-[#5C3D2E] group-hover:text-[#C2410C] shrink-0" />
                </button>
              );
            })}
          </div>
        </div>
      )}

      {/* Orders Toolbar + Status Chips + Feed */}
      <div className="bg-white rounded-xl border border-[#F0D6C4] p-4 sm:p-6 space-y-5">
        <div className="space-y-3 border-b border-[#F5E2D4] pb-4">
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
            <div>
              <h3 className="font-display text-base sm:text-lg font-bold text-[#231109]">
                منتخب مدت کے آرڈرز (Filtered Customer Orders · {filteredOrders.length})
              </h3>
              <p className="text-xs text-[#5C3D2E] mt-0.5">
                ہر آرڈر کا نمبر، کسٹمر تفصیلات، واٹس ایپ رابطہ، ڈسپیچ سلپ اور اسٹیٹس کنٹرول
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2.5">
              <div className="relative flex-1 sm:flex-initial min-w-[180px]">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-[#5C3D2E]" aria-hidden="true" />
                <input
                  type="text"
                  value={orderSearchQuery}
                  onChange={(e) => setOrderSearchQuery(e.target.value)}
                  placeholder="Search order #, name, phone..."
                  aria-label="Search customer orders"
                  className="w-full sm:w-56 min-h-[42px] pl-9 pr-3 py-2 rounded-xl border border-[#F0D6C4] bg-[#FFF9F5] focus:bg-white text-xs text-[#231109] focus:outline-none focus:border-[#EA580C]"
                />
              </div>

              <select
                value={orderStatusFilter}
                onChange={(e) => setOrderStatusFilter(e.target.value as 'all' | OrderStatus)}
                aria-label="Filter orders by status"
                className="min-h-[42px] px-3 py-2 rounded-xl border border-[#F0D6C4] bg-[#FFF9F5] text-xs font-semibold text-[#231109] cursor-pointer focus:outline-none focus:border-[#EA580C]"
              >
                <option value="all">All Statuses ({statusCounts.all})</option>
                <option value="pending">Pending ({statusCounts.pending})</option>
                <option value="confirmed">Confirmed ({statusCounts.confirmed})</option>
                <option value="dispatched">Dispatched ({statusCounts.dispatched})</option>
                <option value="delivered">Delivered ({statusCounts.delivered})</option>
                <option value="cancelled">Cancelled ({statusCounts.cancelled})</option>
              </select>

              <button
                type="button"
                onClick={handleExportFilteredCsv}
                disabled={filteredOrders.length === 0}
                className="min-h-[42px] px-3.5 py-2 rounded-xl bg-[#2A1208] hover:bg-[#C2410C] disabled:opacity-45 text-white text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer transition-colors"
              >
                <Download className="w-3.5 h-3.5 text-orange-300" aria-hidden="true" />
                <span>Export CSV ({filteredOrders.length})</span>
              </button>
            </div>
          </div>

          {/* Clickable Status Filter Chips with Period Counts */}
          <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pt-1">
            {([
              { id: 'all' as const, label: 'All' },
              { id: 'pending' as const, label: 'Pending' },
              { id: 'confirmed' as const, label: 'Confirmed' },
              { id: 'dispatched' as const, label: 'Dispatched' },
              { id: 'delivered' as const, label: 'Delivered' },
              { id: 'cancelled' as const, label: 'Cancelled' },
            ]).map((chip) => {
              const active = orderStatusFilter === chip.id;
              return (
                <button
                  key={chip.id}
                  type="button"
                  onClick={() => setOrderStatusFilter(chip.id)}
                  className={`min-h-[34px] px-3 py-1 rounded-lg text-xs font-bold border whitespace-nowrap transition-colors cursor-pointer tabular-nums ${
                    active
                      ? 'bg-[#C2410C] text-white border-[#C2410C]'
                      : 'bg-[#FFF9F5] hover:bg-[#FFF1E6] text-[#5C3D2E] border-[#F0D6C4]'
                  }`}
                >
                  {chip.label} ({statusCounts[chip.id]})
                </button>
              );
            })}
          </div>
        </div>

        {/* Empty State */}
        {filteredOrders.length === 0 ? (
          <div className="bg-[#FFF9F5] border border-dashed border-[#E6C4AE] rounded-xl p-10 text-center space-y-2">
            <ShoppingBag className="w-10 h-10 text-[#C2410C]/40 mx-auto" />
            <h4 className="font-display text-sm font-bold text-[#231109]">
              {orders.length === 0
                ? 'ابھی تک کوئی آرڈر موصول نہیں ہوا'
                : 'منتخب تاریخ یا فلٹر کے مطابق کوئی آرڈر نہیں ملا'}
            </h4>
            <p className="text-xs text-[#5C3D2E] max-w-md mx-auto">
              {orders.length === 0
                ? 'جب کسٹمر چیک آؤٹ کرے گا تو آرڈر کی مکمل تفصیل، پتہ اور پروڈکٹس کی تصاویر یہاں نظر آئیں گی۔'
                : 'اوپر کیلنڈر سے دوسری تاریخ منتخب کریں یا "مکمل تاریخ (All)" پر کلک کریں۔'}
            </p>
          </div>
        ) : (
          <div className="space-y-4">
            {filteredOrders.map((order) => {
              const cleanWaPhone = (order.customerPhone || '').replace(/[^0-9]/g, '');
              const waTarget = cleanWaPhone.startsWith('0')
                ? '92' + cleanWaPhone.slice(1)
                : cleanWaPhone;
              const isCopied = copiedOrderId === order.id;

              return (
                <div
                  key={order.id}
                  className="rounded-xl border border-[#F0D6C4] bg-white overflow-hidden"
                >
                  {/* Order Top Meta Row */}
                  <div className="bg-[#FFF9F5] px-4 py-3 border-b border-[#F0D6C4] flex flex-wrap items-center justify-between gap-3">
                    <div className="flex flex-wrap items-center gap-2.5">
                      <span className="px-2.5 py-1 rounded-md bg-[#2A1208] text-orange-100 font-mono text-xs font-bold tabular-nums">
                        #{order.orderNumber}
                      </span>
                      <span className="text-xs font-mono text-[#5C3D2E] tabular-nums">
                        {formatFirestoreDateTime(order.createdAt, order.createdAtMs)}
                      </span>
                      <span
                        className={`px-2.5 py-0.5 rounded-md border text-[11px] font-bold uppercase ${
                          STATUS_BADGE_MAP[order.status] || STATUS_BADGE_MAP.pending
                        }`}
                      >
                        {order.status}
                      </span>
                      <span className="text-xs font-medium text-[#5C3D2E]">
                        · {order.paymentMethod}
                      </span>
                    </div>

                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-sm font-mono font-bold text-[#231109] tabular-nums px-2.5 py-1 rounded-lg bg-white border border-[#F0D6C4]">
                        Rs. {Number(order.totalAmountPkr || 0).toLocaleString()}
                      </span>

                      <button
                        type="button"
                        onClick={() => handleCopyDispatchSlip(order)}
                        aria-label={`Copy dispatch slip for order ${order.orderNumber}`}
                        className={`min-h-[38px] px-2.5 py-1.5 rounded-lg border text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer transition-colors ${
                          isCopied
                            ? 'bg-emerald-50 border-emerald-300 text-emerald-800'
                            : 'bg-white border-[#F0D6C4] hover:border-[#EA580C] text-[#5C3D2E] hover:text-[#231109]'
                        }`}
                      >
                        {isCopied ? (
                          <>
                            <Check className="w-3.5 h-3.5 text-emerald-700" aria-hidden="true" />
                            <span>Copied</span>
                          </>
                        ) : (
                          <>
                            <Copy className="w-3.5 h-3.5 text-[#C2410C]" aria-hidden="true" />
                            <span>Copy Slip</span>
                          </>
                        )}
                      </button>

                      {canEdit && onUpdateOrderStatus && (
                        <select
                          value={order.status}
                          disabled={updatingOrderId === order.id}
                          aria-label={`Update status for order ${order.orderNumber}`}
                          onChange={async (e) => {
                            const nextStatus = e.target.value as OrderStatus;
                            setUpdatingOrderId(order.id);
                            try {
                              await onUpdateOrderStatus(order.id, nextStatus);
                              showToast(`آرڈر #${order.orderNumber} کا اسٹیٹس "${nextStatus}" کر دیا گیا`);
                            } finally {
                              setUpdatingOrderId(null);
                            }
                          }}
                          className="min-h-[38px] px-2.5 py-1.5 rounded-lg border border-[#F0D6C4] bg-white text-xs font-semibold text-[#5C3D2E] cursor-pointer focus:outline-none focus:border-[#EA580C]"
                        >
                          <option value="pending">Pending</option>
                          <option value="confirmed">Confirmed</option>
                          <option value="dispatched">Dispatched</option>
                          <option value="delivered">Delivered</option>
                          <option value="cancelled">Cancelled</option>
                        </select>
                      )}

                      {canEdit && onDeleteOrder && (
                        confirmDeleteId === order.id ? (
                          <div className="flex items-center gap-1">
                            <button
                              type="button"
                              onClick={async () => {
                                await onDeleteOrder(order.id);
                                setConfirmDeleteId(null);
                                showToast(`آرڈر #${order.orderNumber} ڈیلیٹ کر دیا گیا`);
                              }}
                              className="min-h-[38px] px-2.5 rounded-lg bg-rose-600 text-white text-xs font-bold cursor-pointer"
                            >
                              Confirm
                            </button>
                            <button
                              type="button"
                              onClick={() => setConfirmDeleteId(null)}
                              className="min-h-[38px] px-2.5 rounded-lg border border-[#F0D6C4] bg-white text-[#5C3D2E] text-xs font-semibold cursor-pointer"
                            >
                              Cancel
                            </button>
                          </div>
                        ) : (
                          <button
                            type="button"
                            onClick={() => setConfirmDeleteId(order.id)}
                            aria-label={`Delete order ${order.orderNumber}`}
                            className="w-9 h-9 rounded-lg border border-[#F0D6C4] hover:border-rose-200 hover:bg-rose-50 text-[#5C3D2E] hover:text-rose-700 flex items-center justify-center cursor-pointer transition-colors"
                            title="Delete Order"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        )
                      )}
                    </div>
                  </div>

                  {/* Order Body */}
                  <div className="p-4 grid grid-cols-1 lg:grid-cols-12 gap-4">
                    {/* Customer Contact Panel */}
                    <div className="lg:col-span-5 bg-[#FFF9F5] rounded-xl p-4 border border-[#F0D6C4] space-y-2.5">
                      <h4 className="text-[11px] font-mono uppercase tracking-wider text-[#5C3D2E] border-b border-[#F0D6C4] pb-1.5">
                        Customer Details (کسٹمر تفصیلات)
                      </h4>

                      <div className="flex items-start gap-2.5 text-xs">
                        <User className="w-4 h-4 text-[#EA580C] shrink-0 mt-0.5" />
                        <div>
                          <span className="text-[11px] text-[#5C3D2E] block">Name</span>
                          <span className="font-bold text-[#231109] text-sm">{order.customerName}</span>
                        </div>
                      </div>

                      <div className="flex items-center justify-between gap-2 text-xs">
                        <div className="flex items-start gap-2.5">
                          <PhoneCall className="w-4 h-4 text-[#EA580C] shrink-0 mt-0.5" />
                          <div>
                            <span className="text-[11px] text-[#5C3D2E] block">Phone / WhatsApp</span>
                            <span className="font-mono font-bold text-[#231109] text-sm tabular-nums">
                              {order.customerPhone}
                            </span>
                          </div>
                        </div>
                        {waTarget && (
                          <a
                            href={`https://wa.me/${waTarget}`}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="min-h-[36px] px-3 py-1.5 rounded-lg bg-[#C2410C] hover:bg-[#9A3412] text-white text-xs font-bold inline-flex items-center gap-1.5 transition-colors"
                          >
                            <MessageCircle className="w-3.5 h-3.5" />
                            <span>WhatsApp</span>
                          </a>
                        )}
                      </div>

                      <div className="flex items-start gap-2.5 text-xs">
                        <MapPin className="w-4 h-4 text-[#5C3D2E] shrink-0 mt-0.5" />
                        <div>
                          <span className="text-[11px] text-[#5C3D2E] block">Delivery Address</span>
                          <span className="font-medium text-[#5C3D2E] leading-relaxed">
                            {order.customerCity ? `${order.customerCity} — ` : ''}
                            {order.customerAddress}
                          </span>
                        </div>
                      </div>

                      {order.customerEmail && (
                        <div className="flex items-center gap-2 text-[11px] text-[#5C3D2E] pt-1.5 border-t border-[#F0D6C4]">
                          <Mail className="w-3.5 h-3.5 text-[#5C3D2E] shrink-0" />
                          <span className="truncate font-mono">{order.customerEmail}</span>
                        </div>
                      )}

                      {order.specialInstructions && (
                        <div className="p-2.5 rounded-lg bg-amber-50 border border-amber-200 text-xs text-amber-900">
                          Note: {order.specialInstructions}
                        </div>
                      )}
                    </div>

                    {/* Items Grid */}
                    <div className="lg:col-span-7 space-y-2.5">
                      <h4 className="text-[11px] font-mono uppercase tracking-wider text-[#5C3D2E] pb-1">
                        Ordered Items ({order.items?.length || 0})
                      </h4>

                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                        {(order.items || []).map((item, idx) => {
                          const imgSrc = getValidProductImageUrl(
                            item.imageUrl,
                            'soaps',
                            item.productId
                          );
                          return (
                            <div
                              key={`${order.id}-${item.productId}-${idx}`}
                              className="flex items-center gap-3 p-3 rounded-xl bg-[#FFF9F5] border border-[#F0D6C4]"
                            >
                              <img
                                src={imgSrc}
                                alt={item.nameEnglish}
                                onError={(e) => handleProductImageError(e, 'soaps', item.productId)}
                                className="w-14 h-14 rounded-lg object-contain p-0.5 border border-[#F0D6C4] bg-white shrink-0"
                              />
                              <div className="min-w-0 flex-1 space-y-0.5">
                                <p className="text-xs font-bold text-[#231109] truncate">
                                  {item.nameEnglish}
                                </p>
                                <p className="text-[11px] text-[#5C3D2E] font-urdu truncate">
                                  {item.nameUrdu}
                                </p>
                                <div className="flex items-center justify-between pt-1 text-xs font-mono tabular-nums">
                                  <span className="text-[#5C3D2E]">
                                    {item.quantity} × Rs. {item.pricePkr}
                                  </span>
                                  <span className="font-bold text-[#C2410C]">
                                    Rs. {(item.quantity * item.pricePkr).toLocaleString()}
                                  </span>
                                </div>
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
};
