// src/pages/Warehouse.jsx
import React, { useCallback, useEffect, useMemo, useState } from "react";
import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip as ChartTooltip,
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
  BarChart,
  Bar,
  Legend,
} from "recharts";
import {
  LayoutDashboard,
  ShoppingBag,
  Star,
  DollarSign,
  TrendingUp,
  Package,
  Clock,
  CheckCircle,
  AlertCircle,
  Download,
  RefreshCw,
} from "lucide-react";
import { motion } from "framer-motion";
import api from "../services/api";
import { useAuth } from "../context/AuthContext";
import { Link } from "react-router-dom";

/**
 * Artist Insights Dashboard
 * - Uses /orders/my and /reviews/artist/:artistId endpoints only
 * - Produces rich analytics derived from orders + reviews
 */

export default function Warehouse() {
  const { user } = useAuth();
  const artistId = user?.id || user?._id || null;

  // UI state
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [orders, setOrders] = useState([]);
  const [reviews, setReviews] = useState([]);

  // UI controls
  const [rangeDays, setRangeDays] = useState(30); // 7 | 30 | 90 | 0 (all)
  const [refreshToggle, setRefreshToggle] = useState(false);

  // Fetch data
  const loadDashboard = useCallback(async () => {
    if (!artistId) {
      setError("Artist ID missing — please login.");
      setLoading(false);
      return;
    }
    try {
      setLoading(true);
      setError(null);

      const oRes = await api.get("/orders/my");
      const rRes = await api.get(`/reviews/artist/${artistId}`);

      // Defensive extraction
      const ordersPayload = Array.isArray(oRes?.data) ? oRes.data : oRes?.data?.data ?? oRes?.data ?? [];
      const reviewsPayload = Array.isArray(rRes?.data) ? rRes.data : rRes?.data?.data ?? rRes?.data ?? [];

      // Normalize fields: ensure customer object exists
      const normalizedOrders = ordersPayload.map((o) => normalizeOrder(o));
      const normalizedReviews = reviewsPayload.map((r) => normalizeReview(r));

      setOrders(normalizedOrders);
      setReviews(normalizedReviews);
    } catch (err) {
      console.error("Load error", err);
      setError(err?.response?.data?.message || err.message || "Failed to load dashboard");
    } finally {
      setLoading(false);
    }
  }, [artistId]);

  useEffect(() => {
    loadDashboard();
  }, [loadDashboard, refreshToggle]);

  // Apply date-range filter to orders
  const filteredOrders = useMemo(() => {
    if (!orders?.length) return [];
    if (!rangeDays || rangeDays <= 0) return orders;
    const limitTs = Date.now() - rangeDays * 24 * 60 * 60 * 1000;
    return orders.filter((o) => new Date(o.createdAt).getTime() >= limitTs);
  }, [orders, rangeDays]);

  // Basic stats
  const stats = useMemo(() => {
    const completed = filteredOrders.filter((o) => (o.status || "").toLowerCase() === "completed");
    const active = filteredOrders.filter((o) =>
      ["pending", "in_progress", "in-progress", "inprogress", "delivered"].includes((o.status || "").toLowerCase().replace("-", "_"))
    );
    const earnings = completed.reduce((s, o) => s + Number(o.price || 0), 0);
    const avgOrderValue = filteredOrders.length ? earnings / filteredOrders.length : 0;
    const totalReviews = reviews.length;
    const avgRating = reviews.length ? (reviews.reduce((a, r) => a + Number(r.rating || 0), 0) / reviews.length) : (user?.avgRating || 0);

    return {
      totalEarnings: earnings,
      activeOrders: active.length,
      completedOrders: completed.length,
      totalOrders: filteredOrders.length,
      avgOrderValue,
      totalReviews,
      avgRating: isFinite(avgRating) ? Number(avgRating).toFixed(1) : "N/A",
    };
  }, [filteredOrders, reviews, user]);

  // Revenue over time (line)
  const revenueData = useMemo(() => {
    const map = {};
    const completed = filteredOrders.filter((o) => (o.status || "").toLowerCase() === "completed");
    completed.forEach((o) => {
      const d = new Date(o.updatedAt || o.createdAt || Date.now());
      const label = d.toLocaleDateString("en-US", { month: "short", day: "numeric" });
      map[label] = (map[label] || 0) + Number(o.price || 0);
    });
    return Object.keys(map)
      .sort((a, b) => new Date(a) - new Date(b))
      .map((k) => ({ date: k, amount: +map[k].toFixed(2) }));
  }, [filteredOrders]);

  // Orders per day for bar chart
  const ordersByDay = useMemo(() => {
    const map = {};
    filteredOrders.forEach((o) => {
      const label = new Date(o.createdAt).toLocaleDateString("en-US", { month: "short", day: "numeric" });
      map[label] = (map[label] || 0) + 1;
    });
    return Object.keys(map)
      .sort((a, b) => new Date(a) - new Date(b))
      .map((k) => ({ date: k, count: map[k] }));
  }, [filteredOrders]);

  // Status Pie
  const statusData = useMemo(() => {
    const counts = { pending: 0, in_progress: 0, completed: 0, cancelled: 0, delivered: 0 };
    filteredOrders.forEach((o) => {
      const s = ((o.status || "pending").toLowerCase() || "pending").replace("-", "_");
      if (counts[s] !== undefined) counts[s] += 1;
      else counts.in_progress += 1;
    });
    const mapping = [
      { name: "Pending", value: counts.pending, color: "#f59e0b" },
      { name: "In Progress", value: counts.in_progress, color: "#3b82f6" },
      { name: "Completed", value: counts.completed + counts.delivered, color: "#10b981" },
      { name: "Cancelled", value: counts.cancelled, color: "#ef4444" },
    ];
    return mapping.filter((m) => m.value > 0);
  }, [filteredOrders]);

  // Top customers, top titles, top earning items
  const prominent = useMemo(() => {
    const byCustomer = {};
    const byTitle = {};
    filteredOrders.forEach((o) => {
      const custKey = o.customer?.id || o.customer?.username || "unknown";
      byCustomer[custKey] = byCustomer[custKey] || { id: custKey, username: o.customer?.username || custKey, count: 0, spent: 0 };
      byCustomer[custKey].count += 1;
      byCustomer[custKey].spent += Number(o.price || 0);

      const titleKey = (o.title || "Untitled").trim();
      byTitle[titleKey] = byTitle[titleKey] || { title: titleKey, count: 0, earnings: 0 };
      byTitle[titleKey].count += 1;
      byTitle[titleKey].earnings += Number(o.price || 0);
    });

    const topCustomers = Object.values(byCustomer).sort((a, b) => b.count - a.count).slice(0, 6);
    const topTitlesByCount = Object.values(byTitle).sort((a, b) => b.count - a.count).slice(0, 6);
    const topTitlesByEarnings = Object.values(byTitle).sort((a, b) => b.earnings - a.earnings).slice(0, 6);

    return { topCustomers, topTitlesByCount, topTitlesByEarnings };
  }, [filteredOrders]);

  // Heatmap: dayOfWeek (0 Sun - 6 Sat) x hour (0-23)
  const heatmap = useMemo(() => {
    const grid = Array.from({ length: 7 }, () => Array(24).fill(0));
    filteredOrders.forEach((o) => {
      const dt = new Date(o.createdAt);
      const d = dt.getDay();
      const h = dt.getHours();
      grid[d][h] += 1;
    });
    // compute max for color scaling
    const max = grid.flat().reduce((m, v) => Math.max(m, v), 0);
    return { grid, max };
  }, [filteredOrders]);

  // Extra insights
  const insights = useMemo(() => {
    // busiest day
    const dayCounts = Array(7).fill(0); // 0 Sun ... 6 Sat
    filteredOrders.forEach((o) => {
      dayCounts[new Date(o.createdAt).getDay()] += 1;
    });
    const dayNames = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
    const busiestDayIndex = dayCounts.indexOf(Math.max(...dayCounts));
    const busiestDay = dayNames[busiestDayIndex] || "N/A";

    // busiest hour
    const hourCounts = Array(24).fill(0);
    filteredOrders.forEach((o) => hourCounts[new Date(o.createdAt).getHours()]++);
    const busiestHour = hourCounts.indexOf(Math.max(...hourCounts));

    // returning customer rate
    const customers = {};
    orders.forEach((o) => {
      const id = o.customer?.id || o.customer?.username || "unknown";
      customers[id] = (customers[id] || 0) + 1;
    });
    const returningCount = Object.values(customers).filter((c) => c > 1).length;
    const uniqueCustomers = Object.keys(customers).length;
    const returningRate = uniqueCustomers ? Math.round((returningCount / uniqueCustomers) * 100) : 0;

    // top earning item
    const earningsByTitle = {};
    filteredOrders.forEach((o) => {
      const t = (o.title || "Untitled").trim();
      earningsByTitle[t] = (earningsByTitle[t] || 0) + Number(o.price || 0);
    });
    const topItem = Object.entries(earningsByTitle)
      .map(([title, earning]) => ({ title, earning }))
      .sort((a, b) => b.earning - a.earning)[0];

    return {
      busiestDay,
      busiestHour,
      returningRate,
      uniqueCustomers,
      topItem: topItem || null,
    };
  }, [filteredOrders, orders]);

  // CSV export
  const exportCSV = useCallback(() => {
    const items = filteredOrders.map((o) => ({
      id: o.id || o._id || "",
      title: o.title || "",
      customer: o.customer?.username || o.customer?.id || "",
      price: o.price || 0,
      status: o.status || "",
      createdAt: o.createdAt || "",
    }));
    const headers = Object.keys(items[0] || {});
    const csv = [headers.join(","), ...items.map((row) => headers.map((h) => JSON.stringify(row[h] ?? "")).join(","))].join("\n");
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `orders_export_${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  }, [filteredOrders]);

  // small helper for heat color
  const heatColor = (value, max) => {
    if (!value) return "#f8fafc";
    const intensity = max ? value / max : 0;
    // interpolate from light to deep (use hsl for nicer tint)
    const hue = 205; // teal-blue
    const lightness = 92 - intensity * 50; // from 92% -> 42%
    return `hsl(${hue} 80% ${lightness}%)`;
  };

  // Loading UI
  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-screen bg-slate-50 p-6">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-indigo-600" />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-50 pb-12">
      <div className="max-w-7xl mx-auto px-4">
        <motion.div initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.4 }} className="flex items-center justify-between py-6">
          <div>
            <h1 className="text-2xl font-semibold flex items-center gap-3 text-slate-800">
              <LayoutDashboard className="text-indigo-600" />
              Artist Insights
            </h1>
            <p className="text-sm text-slate-500 mt-1">Actionable insights & activity heatmap for your studio</p>
          </div>

          <div className="flex items-center gap-3">
            <div className="text-sm text-slate-600">Range:</div>
            <div className="flex gap-2">
              {[7, 30, 90, 0].map((d) => (
                <button
                  key={d}
                  onClick={() => setRangeDays(d)}
                  className={`px-3 py-1 rounded-md text-sm font-medium ${rangeDays === d ? "bg-indigo-600 text-white" : "bg-white border border-slate-200 text-slate-700"}`}
                >
                  {d === 0 ? "All" : `Last ${d}d`}
                </button>
              ))}
            </div>

            <button
              onClick={() => setRefreshToggle((s) => !s)}
              className="px-3 py-2 rounded-md bg-white border border-slate-200 hover:shadow-sm"
              title="Refresh"
            >
              <RefreshCw className="w-4 h-4" />
            </button>

            <button onClick={exportCSV} className="px-3 py-2 rounded-md bg-indigo-600 text-white hover:bg-indigo-700 flex items-center gap-2">
              <Download className="w-4 h-4" /> Export CSV
            </button>
          </div>
        </motion.div>

        {error && <div className="mb-4 text-red-600">{error}</div>}

        {/* Summary cards */}
        <div className="grid grid-cols-1 md:grid-cols-3 lg:grid-cols-6 gap-4">
          <KpiCard title="Total Earnings" value={formatCurrency(stats.totalEarnings)} hint="Completed orders earnings" icon={<DollarSign />} />
          <KpiCard title="Orders" value={stats.totalOrders} hint="Total orders in range" icon={<ShoppingBag />} />
          <KpiCard title="Completed" value={stats.completedOrders} hint="Completed orders" icon={<CheckCircle />} />
          <KpiCard title="Active" value={stats.activeOrders} hint="Pending / in progress" icon={<Clock />} />
          <KpiCard title="Avg Order Value" value={formatCurrency(stats.avgOrderValue)} hint="Average order value" icon={<TrendingUp />} />
          <KpiCard title="Avg Rating" value={stats.avgRating} hint={`${stats.totalReviews} reviews`} icon={<Star />} />
        </div>

        <div className="mt-6 grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Left: revenue + orders by day */}
          <div className="lg:col-span-2 space-y-6">
            {/* Revenue */}
            <Panel title="Revenue Over Time" subtitle="Completed-order earnings">
              {revenueData.length > 0 ? (
                <div className="h-56">
                  <ResponsiveContainer width="100%" height="100%">
                    <LineChart data={revenueData}>
                      <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" />
                      <XAxis dataKey="date" stroke="#94a3b8" />
                      <YAxis stroke="#94a3b8" />
                      <ChartTooltip formatter={(val) => formatCurrency(val)} />
                      <Line type="monotone" dataKey="amount" stroke="#10b981" strokeWidth={3} dot={{ r: 2 }} />
                    </LineChart>
                  </ResponsiveContainer>
                </div>
              ) : (
                <EmptyState message="No revenue data in the selected range." />
              )}
            </Panel>

            {/* Orders by day */}
            <Panel title="Orders by Day" subtitle="Order count per day">
              {ordersByDay.length > 0 ? (
                <div className="h-48">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={ordersByDay}>
                      <CartesianGrid strokeDasharray="3 3" />
                      <XAxis dataKey="date" />
                      <YAxis />
                      <ChartTooltip />
                      <Bar dataKey="count" fill="#6366f1" radius={[6,6,0,0]} />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              ) : (
                <EmptyState message="No orders to show." />
              )}
            </Panel>

            {/* Top Titles by earnings (bar) */}
            <Panel title="Top Works (by earnings)" subtitle="Which titles generate the most revenue">
              {prominent.topTitlesByEarnings.length > 0 ? (
                <div className="h-44">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={prominent.topTitlesByEarnings.map(t => ({ title: shorten(t.title, 22), earnings: +t.earnings.toFixed(2) }))} layout="vertical">
                      <CartesianGrid strokeDasharray="3 3" vertical={false} />
                      <XAxis type="number" />
                      <YAxis dataKey="title" type="category" width={140} />
                      <ChartTooltip formatter={(val) => formatCurrency(val)} />
                      <Bar dataKey="earnings" fill="#06b6d4" radius={[6,6,6,6]} />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              ) : (
                <EmptyState message="No items earned revenue yet." />
              )}
            </Panel>
          </div>

          {/* Right column: status pie, insights, top customers */}
          <div className="space-y-6">
            <Panel title="Order Status" subtitle="Distribution">
              {statusData.length > 0 ? (
                <div className="flex flex-col lg:flex-row gap-4 items-center">
                  <div className="w-full h-44">
                    <ResponsiveContainer width="100%" height="100%">
                      <PieChart>
                        <Pie data={statusData} dataKey="value" nameKey="name" innerRadius={48} outerRadius={80} paddingAngle={3}>
                          {statusData.map((entry, index) => <Cell key={index} fill={entry.color} />)}
                        </Pie>
                        <ChartTooltip />
                        <Legend />
                      </PieChart>
                    </ResponsiveContainer>
                  </div>
                </div>
              ) : (
                <EmptyState message="No orders yet." />
              )}
            </Panel>

            <Panel title="Quick Insights" subtitle="Auto-generated highlights">
              <div className="space-y-3 text-sm text-slate-700">
                <InsightRow label="Busiest day" value={`${insights.busiestDay}`} />
                <InsightRow label="Busiest hour" value={`${insights.busiestHour}:00 - ${insights.busiestHour + 1}:00`} />
                <InsightRow label="Returning customers" value={`${insights.returningRate}%`} />
                <InsightRow label="Unique customers" value={`${insights.uniqueCustomers}`} />
                <InsightRow label="Top earning work" value={insights.topItem ? `${shorten(insights.topItem.title, 28)} (${formatCurrency(insights.topItem.earning)})` : "N/A"} />
              </div>
            </Panel>

            <Panel title="Top Customers" subtitle="Repeat customers & spend">
              {prominent.topCustomers.length > 0 ? (
                <div className="space-y-3">
                  {prominent.topCustomers.map((c) => (
                    <div key={c.id} className="flex items-center justify-between">
                      <div className="flex items-center gap-3">
                        <div className="w-9 h-9 rounded-full bg-slate-100 flex items-center justify-center text-slate-600 font-medium">{(c.username || "U").slice(0,1).toUpperCase()}</div>
                        <div>
                          <div className="text-sm font-medium">{c.username}</div>
                          <div className="text-xs text-slate-400">{c.count} orders</div>
                        </div>
                      </div>
                      <div className="text-sm font-semibold">{formatCurrency(c.spent)}</div>
                    </div>
                  ))}
                </div>
              ) : (
                <EmptyState message="No customers yet." />
              )}
            </Panel>
          </div>
        </div>

        {/* Heatmap + Orders table */}
        <div className="mt-6 grid grid-cols-1 lg:grid-cols-3 gap-6">
          <div className="lg:col-span-1 bg-white rounded-2xl p-4 border border-slate-100">
            <h3 className="text-sm font-semibold text-slate-800 mb-3">Activity Heatmap</h3>
            <p className="text-xs text-slate-500 mb-3">Rows: Sunday → Saturday. Columns: 0:00 → 23:00</p>
            <div className="overflow-auto">
              <div className="grid grid-cols-24 gap-0 text-[10px]">
                {/* header hours */}
                <div className="col-span-24 mb-2">
                  <div className="flex gap-0 -ml-2">
                    <div className="w-9 mr-2 text-xs text-slate-500">Day\Hour</div>
                    {Array.from({ length: 24 }).map((_, h) => (
                      <div key={h} className="w-6 text-[9px] text-center">{h}</div>
                    ))}
                  </div>
                </div>

                {heatmap.grid.map((row, day) => (
                  <div key={day} className="flex items-center gap-0 -ml-2 mb-1">
                    <div className="w-9 mr-2 text-xs font-medium text-slate-600">{["Sun","Mon","Tue","Wed","Thu","Fri","Sat"][day]}</div>
                    {row.map((val, h) => (
                      <div
                        key={h}
                        className="w-6 h-6 rounded-sm border border-slate-100"
                        title={`${["Sun","Mon","Tue","Wed","Thu","Fri","Sat"][day]} ${h}:00 — ${val} orders`}
                        style={{ backgroundColor: heatColor(val, heatmap.max) }}
                      />
                    ))}
                  </div>
                ))}
              </div>
              <div className="mt-3 text-xs text-slate-500">Max orders in a cell: {heatmap.max}</div>
            </div>
          </div>

          {/* Orders table */}
          <div className="lg:col-span-2 bg-white rounded-2xl p-4 border border-slate-100 overflow-hidden">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-sm font-semibold text-slate-800">Recent Orders (filtered)</h3>
              <div className="text-xs text-slate-500">{filteredOrders.length} orders</div>
            </div>

            <div className="overflow-x-auto">
              <table className="min-w-full text-sm">
                <thead className="text-xs text-slate-500 uppercase">
                  <tr>
                    <th className="px-3 py-2 text-left">Client</th>
                    <th className="px-3 py-2 text-left">Title</th>
                    <th className="px-3 py-2 text-right">Price</th>
                    <th className="px-3 py-2 text-left">Status</th>
                    <th className="px-3 py-2 text-left">Ordered</th>
                    <th className="px-3 py-2 text-left">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y">
                  {filteredOrders.slice(0, 50).map((order) => (
                    <tr key={order._id || order.id}>
                      <td className="px-3 py-3">
                        <div className="flex items-center gap-3">
                          <div className="w-8 h-8 rounded-full bg-slate-100 flex items-center justify-center text-slate-600">{(order.customer?.username || "U").slice(0,1).toUpperCase()}</div>
                          <div>
                            <div className="font-medium">{order.customer?.username || order.customer?.id || "Unknown"}</div>
                            <div className="text-xs text-slate-400">{order.customer?.email || ""}</div>
                          </div>
                        </div>
                      </td>
                      <td className="px-3 py-3 max-w-[240px] truncate">{order.title}</td>
                      <td className="px-3 py-3 text-right font-semibold">{formatCurrency(order.price)}</td>
                      <td className="px-3 py-3">
                        <StatusBadge status={order.status} />
                      </td>
                      <td className="px-3 py-3 text-slate-500">{new Date(order.createdAt).toLocaleString()}</td>
                      <td className="px-3 py-3">
                        <Link to={`/orders/${order._id || order.id}`} className="text-indigo-600 hover:underline">Open</Link>
                      </td>
                    </tr>
                  ))}
                  {filteredOrders.length === 0 && (
                    <tr>
                      <td colSpan="6" className="text-center py-8 text-slate-400">No orders in this range.</td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>

        <div className="mt-6 text-xs text-slate-500">Tip: Click "Export CSV" to download the visible orders for offline analysis.</div>
      </div>
    </div>
  );
}

/* -------------------------
   Helper & subcomponents
   ------------------------- */

function normalizeOrder(o) {
  // Defensive mapping — adapt to various API shapes
  const order = o || {};
  const customer = order.customer
    ? (typeof order.customer === "object" ? order.customer : { id: order.customer })
    : { id: order.customerId || (order.customer && order.customer.id) || "unknown", username: (order.customerName || order.customerUsername) || "Unknown" };

  return {
    _id: order._id || order.id || order.orderId || "",
    id: order._id || order.id || order.orderId || "",
    title: order.title || order.name || (order.product && order.product.title) || "Untitled",
    price: Number(order.price || order.amount || 0),
    status: (order.status || "pending").toString(),
    createdAt: order.createdAt || order.created_at || order.date || new Date().toISOString(),
    updatedAt: order.updatedAt || order.updated_at || order.updated || order.createdAt,
    customer: {
      id: customer.id || customer._id || "",
      username: customer.username || customer.name || customer.displayName || "Anonymous",
      email: customer.email || "",
      avatarUrl: customer.avatar || customer.avatarUrl || customer.picture || "",
    },
    // extra props preserved
    raw: order,
  };
}

function normalizeReview(r) {
  const rev = r || {};
  const customer = rev.customer || (rev.author || {});
  return {
    _id: rev._id || rev.id || "",
    rating: Number(rev.rating || rev.stars || 0),
    comment: rev.comment || rev.text || rev.feedback || "",
    createdAt: rev.createdAt || rev.date || new Date().toISOString(),
    customer: {
      id: customer.id || customer._id || "",
      username: customer.username || customer.name || "Anonymous",
      avatarUrl: customer.avatar || customer.avatarUrl || "",
    },
    raw: rev,
  };
}

function KpiCard({ title, value, hint, icon }) {
  return (
    <div className="bg-white p-4 rounded-xl border border-slate-100 shadow-sm flex items-start gap-3">
      <div className="w-11 h-11 rounded-lg bg-indigo-50 flex items-center justify-center text-indigo-600">{icon}</div>
      <div>
        <div className="text-xs text-slate-500">{title}</div>
        <div className="text-lg font-semibold text-slate-800">{value}</div>
        {hint && <div className="text-xs text-slate-400 mt-1">{hint}</div>}
      </div>
    </div>
  );
}

function Panel({ title, subtitle, children }) {
  return (
    <motion.div initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.3 }} className="bg-white rounded-2xl p-4 border border-slate-100 shadow-sm">
      <div className="flex items-center justify-between mb-3">
        <div>
          <div className="text-sm font-semibold text-slate-800">{title}</div>
          {subtitle && <div className="text-xs text-slate-400">{subtitle}</div>}
        </div>
      </div>
      <div>{children}</div>
    </motion.div>
  );
}

function StatusBadge({ status = "pending" }) {
  const s = (status || "pending").toString().toLowerCase().replace("-", "_");
  const map = {
    pending: { label: "Pending", classes: "bg-amber-50 text-amber-700 border-amber-100" },
    in_progress: { label: "In Progress", classes: "bg-blue-50 text-blue-700 border-blue-100" },
    delivered: { label: "Delivered", classes: "bg-purple-50 text-purple-700 border-purple-100" },
    completed: { label: "Completed", classes: "bg-emerald-50 text-emerald-700 border-emerald-100" },
    cancelled: { label: "Cancelled", classes: "bg-red-50 text-red-700 border-red-100" },
  };
  const cfg = map[s] || { label: status, classes: "bg-slate-50 text-slate-700 border-slate-100" };
  return <span className={`px-2 py-1 rounded-full text-xs font-medium border ${cfg.classes}`}>{cfg.label}</span>;
}

function EmptyState({ message }) {
  return <div className="py-8 text-center text-sm text-slate-400">{message}</div>;
}

function InsightRow({ label, value }) {
  return (
    <div className="flex items-center justify-between">
      <div className="text-xs text-slate-500">{label}</div>
      <div className="text-sm font-medium text-slate-700">{value}</div>
    </div>
  );
}

function formatCurrency(v) {
  const n = Number(v || 0);
  return new Intl.NumberFormat(typeof window !== "undefined" ? navigator.language || "en-US" : "en-US", {
    style: "currency",
    currency: "USD",
  }).format(n);
}

function shorten(s, len = 18) {
  if (!s) return s;
  return s.length > len ? s.slice(0, len - 1) + "…" : s;
}
