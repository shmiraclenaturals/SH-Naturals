import React, { useState } from 'react';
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

const STATUS_BADGE_MAP: Record<OrderStatus, string> = {
  pending: 'bg-amber-50 text-amber-800 border-amber-200',
  confirmed: 'bg-sky-50 text-sky-800 border-sky-200',
  dispatched: 'bg-indigo-50 text-indigo-800 border-indigo-200',
  delivered: 'bg-emerald-50 text-emerald-800 border-emerald-200',
  cancelled: 'bg-rose-50 text-rose-800 border-rose-200',
};

export const AdminDashboardOrders: React.FC<AdminDashboardOrdersProps> = ({
  orders,
  canEdit,
  onUpdateOrderStatus,
  onDeleteOrder,
  showToast,
}) => {
  const [orderSearchQuery, setOrderSearchQuery] = useState('');
  const [orderStatusFilter, setOrderStatusFilter] = useState<'all' | OrderStatus>('all');
  const [orderDateFilter, setOrderDateFilter] = useState<'all' | 'today'>('all');
  const [updatingOrderId, setUpdatingOrderId] = useState<string | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  const todayKey = getTodayDateKey();
  const todayOrders = orders.filter(
    (o) => formatFirestoreDateKey(o.createdAt, o.dateKey) === todayKey
  );
  const todayActiveOrders = todayOrders.filter((o) => o.status !== 'cancelled');
  const todaySalesTotal = todayActiveOrders.reduce(
    (sum, o) => sum + (Number(o.totalAmountPkr) || 0),
    0
  );
  const hasSalesToday = todayActiveOrders.length > 0 && todaySalesTotal > 0;

  const allActiveOrders = orders.filter((o) => o.status !== 'cancelled');
  const totalAllTimeRevenue = allActiveOrders.reduce(
    (sum, o) => sum + (Number(o.totalAmountPkr) || 0),
    0
  );
  const pendingOrdersCount = orders.filter((o) => o.status === 'pending').length;
  const deliveredOrdersCount = orders.filter((o) => o.status === 'delivered').length;

  const filteredOrders = orders.filter((o) => {
    const orderDate = formatFirestoreDateKey(o.createdAt, o.dateKey);
    if (orderDateFilter === 'today' && orderDate !== todayKey) return false;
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

  return (
    <div className="space-y-6">
      {/* Daily Sales Hero Strip */}
      <div className="bg-[#2A1208] bg-obsidian-glow text-white rounded-xl p-5 sm:p-6 border border-[#4A2312] flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="space-y-2">
          <div className="flex flex-wrap items-center gap-2.5 text-xs">
            <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-white/10 text-orange-300 font-mono tabular-nums">
              <Calendar className="w-3.5 h-3.5" />
              <span>{todayKey}</span>
            </span>
            <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-white/10 text-orange-100 font-medium">
              <ShieldCheck className="w-3.5 h-3.5 text-orange-300" />
              <span>Live Store Sync</span>
            </span>
          </div>

          <h2 className="font-display text-xl sm:text-2xl font-bold tracking-tight">
            {hasSalesToday
              ? `آج کی سیل: Rs. ${todaySalesTotal.toLocaleString()} (${todayActiveOrders.length} آرڈرز)`
              : 'آج ابھی تک کوئی نیا آرڈر درج نہیں ہوا'}
          </h2>
          <p className="text-xs sm:text-sm text-orange-100/80">
            {hasSalesToday
              ? 'آج موصول ہونے والے تمام آرڈرز اور کسٹمرز کی مکمل تفصیلات نیچے موجود ہیں۔'
              : 'جیسے ہی کوئی کسٹمر آرڈر پلیس کرے گا، فوراً اسٹیٹس اور رقم کے ساتھ یہاں ظاہر ہو جائے گا۔'}
          </p>
        </div>

        <div className="px-5 py-3.5 rounded-xl bg-white/5 border border-white/10 shrink-0 text-left md:text-right">
          <span className="text-[11px] font-mono uppercase tracking-wider text-orange-200/75 block">
            Today&apos;s Revenue
          </span>
          <span className="font-display text-2xl sm:text-3xl font-bold text-orange-300 tabular-nums">
            Rs. {todaySalesTotal.toLocaleString()}
          </span>
        </div>
      </div>

      {/* 4-Column Flat Hairline KPI Summary Grid */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white rounded-xl p-4 sm:p-5 border border-[#F0D6C4] space-y-1.5">
          <div className="flex items-center justify-between text-xs text-[#7D5A4A] font-medium">
            <span>آج کی سیل (Today)</span>
            <TrendingUp className="w-4 h-4 text-[#EA580C]" />
          </div>
          <p className="font-display text-xl sm:text-2xl font-bold text-[#231109] tabular-nums">
            Rs. {todaySalesTotal.toLocaleString()}
          </p>
          <p className="text-[11px] font-mono text-[#7D5A4A] tabular-nums">
            {todayActiveOrders.length} active today
          </p>
        </div>

        <div className="bg-white rounded-xl p-4 sm:p-5 border border-[#F0D6C4] space-y-1.5">
          <div className="flex items-center justify-between text-xs text-[#7D5A4A] font-medium">
            <span>کل آرڈرز (Orders)</span>
            <ShoppingBag className="w-4 h-4 text-[#231109]" />
          </div>
          <p className="font-display text-xl sm:text-2xl font-bold text-[#231109] tabular-nums">
            {orders.length}
          </p>
          <p className="text-[11px] font-mono text-amber-700 tabular-nums">
            {pendingOrdersCount} pending review
          </p>
        </div>

        <div className="bg-white rounded-xl p-4 sm:p-5 border border-[#F0D6C4] space-y-1.5">
          <div className="flex items-center justify-between text-xs text-[#7D5A4A] font-medium">
            <span>ڈیلیور شدہ (Delivered)</span>
            <Truck className="w-4 h-4 text-emerald-600" />
          </div>
          <p className="font-display text-xl sm:text-2xl font-bold text-[#231109] tabular-nums">
            {deliveredOrdersCount}
          </p>
          <p className="text-[11px] font-mono text-[#7D5A4A]">Completed orders</p>
        </div>

        <div className="bg-white rounded-xl p-4 sm:p-5 border border-[#F0D6C4] space-y-1.5">
          <div className="flex items-center justify-between text-xs text-[#7D5A4A] font-medium">
            <span>مجموعی سیل (Total)</span>
            <BarChart3 className="w-4 h-4 text-[#EA580C]" />
          </div>
          <p className="font-display text-xl sm:text-2xl font-bold text-[#C2410C] tabular-nums">
            Rs. {totalAllTimeRevenue.toLocaleString()}
          </p>
          <p className="text-[11px] font-mono text-[#7D5A4A] tabular-nums">
            {allActiveOrders.length} non-cancelled
          </p>
        </div>
      </div>

      {/* Orders Toolbar + Feed */}
      <div className="bg-white rounded-xl border border-[#F0D6C4] p-4 sm:p-6 space-y-5">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 border-b border-[#F5E2D4] pb-4">
          <div>
            <h3 className="font-display text-base sm:text-lg font-bold text-[#231109]">
              کسٹمرز کے آرڈرز (Customer Orders)
            </h3>
            <p className="text-xs text-[#7D5A4A] mt-0.5">
              ہر آرڈر کا نمبر، کسٹمر تفصیلات، واٹس ایپ رابطہ اور اسٹیٹس کنٹرول
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <div className="relative flex-1 sm:flex-initial">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-[#9A7563]" />
              <input
                type="text"
                value={orderSearchQuery}
                onChange={(e) => setOrderSearchQuery(e.target.value)}
                placeholder="Search order #, name, phone..."
                className="w-full sm:w-56 min-h-[42px] pl-9 pr-3 py-2 rounded-xl border border-[#F0D6C4] bg-[#FFF9F5] focus:bg-white text-xs text-[#231109] focus:outline-none focus:border-[#EA580C]"
              />
            </div>

            <div className="flex items-center bg-[#FFF9F5] border border-[#F0D6C4] rounded-xl p-1 text-xs font-semibold">
              <button
                type="button"
                onClick={() => setOrderDateFilter('all')}
                className={`min-h-[34px] px-3 rounded-lg cursor-pointer transition-colors ${
                  orderDateFilter === 'all' ? 'bg-[#2A1208] text-white' : 'text-[#5C3D2E] hover:text-[#231109]'
                }`}
              >
                All ({orders.length})
              </button>
              <button
                type="button"
                onClick={() => setOrderDateFilter('today')}
                className={`min-h-[34px] px-3 rounded-lg cursor-pointer transition-colors ${
                  orderDateFilter === 'today' ? 'bg-[#2A1208] text-white' : 'text-[#5C3D2E] hover:text-[#231109]'
                }`}
              >
                Today ({todayOrders.length})
              </button>
            </div>

            <select
              value={orderStatusFilter}
              onChange={(e) => setOrderStatusFilter(e.target.value as 'all' | OrderStatus)}
              className="min-h-[42px] px-3 py-2 rounded-xl border border-[#F0D6C4] bg-[#FFF9F5] text-xs font-semibold text-[#231109] cursor-pointer focus:outline-none focus:border-[#EA580C]"
            >
              <option value="all">All Statuses</option>
              <option value="pending">Pending</option>
              <option value="confirmed">Confirmed</option>
              <option value="dispatched">Dispatched</option>
              <option value="delivered">Delivered</option>
              <option value="cancelled">Cancelled</option>
            </select>
          </div>
        </div>

        {/* Empty State */}
        {filteredOrders.length === 0 ? (
          <div className="bg-[#FFF9F5] border border-dashed border-[#E6C4AE] rounded-xl p-10 text-center space-y-2">
            <ShoppingBag className="w-10 h-10 text-[#C2410C]/40 mx-auto" />
            <h4 className="font-display text-sm font-bold text-[#231109]">
              {orders.length === 0
                ? 'ابھی تک کوئی آرڈر موصول نہیں ہوا'
                : 'اس فلٹر کے مطابق کوئی آرڈر نہیں ملا'}
            </h4>
            <p className="text-xs text-[#7D5A4A] max-w-md mx-auto">
              جب کسٹمر چیک آؤٹ کرے گا تو آرڈر کی مکمل تفصیل، پتہ اور پروڈکٹس کی تصاویر یہاں نظر آئیں گی۔
            </p>
          </div>
        ) : (
          <div className="space-y-4">
            {filteredOrders.map((order) => {
              const cleanWaPhone = (order.customerPhone || '').replace(/[^0-9]/g, '');
              const waTarget = cleanWaPhone.startsWith('0')
                ? '92' + cleanWaPhone.slice(1)
                : cleanWaPhone;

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
                      <span className="text-xs font-mono text-[#7D5A4A] tabular-nums">
                        {formatFirestoreDateTime(order.createdAt, order.createdAtMs)}
                      </span>
                      <span
                        className={`px-2.5 py-0.5 rounded-md border text-[11px] font-bold uppercase ${
                          STATUS_BADGE_MAP[order.status] || STATUS_BADGE_MAP.pending
                        }`}
                      >
                        {order.status}
                      </span>
                      <span className="text-xs font-medium text-[#7D5A4A]">
                        · {order.paymentMethod}
                      </span>
                    </div>

                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-sm font-mono font-bold text-[#231109] tabular-nums px-2.5 py-1 rounded-lg bg-white border border-[#F0D6C4]">
                        Rs. {Number(order.totalAmountPkr || 0).toLocaleString()}
                      </span>

                      {canEdit && onUpdateOrderStatus && (
                        <select
                          value={order.status}
                          disabled={updatingOrderId === order.id}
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
                            className="w-9 h-9 rounded-lg border border-[#F0D6C4] hover:border-rose-200 hover:bg-rose-50 text-[#7D5A4A] hover:text-rose-600 flex items-center justify-center cursor-pointer transition-colors"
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
                      <h4 className="text-[11px] font-mono uppercase tracking-wider text-[#7D5A4A] border-b border-[#F0D6C4] pb-1.5">
                        Customer Details (کسٹمر تفصیلات)
                      </h4>

                      <div className="flex items-start gap-2.5 text-xs">
                        <User className="w-4 h-4 text-[#EA580C] shrink-0 mt-0.5" />
                        <div>
                          <span className="text-[11px] text-[#7D5A4A] block">Name</span>
                          <span className="font-bold text-[#231109] text-sm">{order.customerName}</span>
                        </div>
                      </div>

                      <div className="flex items-center justify-between gap-2 text-xs">
                        <div className="flex items-start gap-2.5">
                          <PhoneCall className="w-4 h-4 text-[#EA580C] shrink-0 mt-0.5" />
                          <div>
                            <span className="text-[11px] text-[#7D5A4A] block">Phone / WhatsApp</span>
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
                        <MapPin className="w-4 h-4 text-[#9A7563] shrink-0 mt-0.5" />
                        <div>
                          <span className="text-[11px] text-[#7D5A4A] block">Delivery Address</span>
                          <span className="font-medium text-[#5C3D2E] leading-relaxed">
                            {order.customerCity ? `${order.customerCity} — ` : ''}
                            {order.customerAddress}
                          </span>
                        </div>
                      </div>

                      {order.customerEmail && (
                        <div className="flex items-center gap-2 text-[11px] text-[#7D5A4A] pt-1.5 border-t border-[#F0D6C4]">
                          <Mail className="w-3.5 h-3.5 text-[#9A7563] shrink-0" />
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
                      <h4 className="text-[11px] font-mono uppercase tracking-wider text-[#7D5A4A] pb-1">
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
                                className="w-14 h-14 rounded-lg object-cover border border-[#F0D6C4] bg-white shrink-0"
                              />
                              <div className="min-w-0 flex-1 space-y-0.5">
                                <p className="text-xs font-bold text-[#231109] truncate">
                                  {item.nameEnglish}
                                </p>
                                <p className="text-[11px] text-[#7D5A4A] font-urdu truncate">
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
