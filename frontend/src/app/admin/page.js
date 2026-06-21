'use client';

import React, { useState, useEffect } from 'react';
import Navbar from '@/components/Navbar';
import Footer from '@/components/Footer';
import { useAuth } from '@/context/AuthContext';
import { useRouter } from 'next/navigation';
import {
  Users, Store, Bike, ShoppingBag, TrendingUp, DollarSign,
  CheckCircle2, XCircle, AlertTriangle, BarChart2, Tag,
  RefreshCw, Loader2, Shield, Activity
} from 'lucide-react';

export default function AdminDashboard() {
  const { user, apiCall } = useAuth();
  const router = useRouter();

  const [activeTab, setActiveTab] = useState('overview');
  const [loading, setLoading] = useState(true);

  const [analytics, setAnalytics] = useState(null);
  const [users, setUsers] = useState([]);
  const [restaurants, setRestaurants] = useState([]);
  const [kycRequests, setKycRequests] = useState([]);

  // Coupon form
  const [couponCode, setCouponCode] = useState('');
  const [couponType, setCouponType] = useState('PERCENTAGE');
  const [couponValue, setCouponValue] = useState('');
  const [couponMin, setCouponMin] = useState('');
  const [couponMax, setCouponMax] = useState('');
  const [couponExpiry, setCouponExpiry] = useState('');
  const [couponCreating, setCouponCreating] = useState(false);
  const [couponSuccess, setCouponSuccess] = useState(false);

  const fetchAll = async () => {
    setLoading(true);
    try {
      const [analyticsRes, usersRes, restaurantsRes, kycRes] = await Promise.all([
        apiCall('/admin/analytics'),
        apiCall('/admin/users'),
        apiCall('/admin/restaurants'),
        apiCall('/admin/delivery-kyc'),
      ]);

      if (analyticsRes.ok) setAnalytics(await analyticsRes.json());
      if (usersRes.ok) setUsers(await usersRes.json());
      if (restaurantsRes.ok) setRestaurants(await restaurantsRes.json());
      if (kycRes.ok) setKycRequests(await kycRes.json());
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (!user) { router.push('/login'); return; }
    if (user.role !== 'ADMIN') { router.push('/'); return; }
    fetchAll();
  }, [user]);

  const handleToggleUser = async (userId, isActive) => {
    await apiCall(`/admin/users/${userId}/status`, {
      method: 'PUT',
      body: JSON.stringify({ isActive: !isActive }),
    });
    fetchAll();
  };

  const handleUpdateRestaurant = async (restId, data) => {
    await apiCall(`/admin/restaurants/${restId}`, {
      method: 'PUT',
      body: JSON.stringify(data),
    });
    fetchAll();
  };

  const handleKycAction = async (kycId, status) => {
    await apiCall(`/admin/delivery-kyc/${kycId}`, {
      method: 'PUT',
      body: JSON.stringify({ status }),
    });
    fetchAll();
  };

  const handleCreateCoupon = async (e) => {
    e.preventDefault();
    setCouponCreating(true);
    setCouponSuccess(false);
    try {
      const res = await apiCall('/admin/coupons', {
        method: 'POST',
        body: JSON.stringify({
          code: couponCode,
          discountType: couponType,
          discountValue: couponValue,
          minOrderValue: couponMin || 0,
          maxDiscount: couponMax || null,
          activeUntil: couponExpiry,
        }),
      });
      if (res.ok) {
        setCouponSuccess(true);
        setCouponCode('');
        setCouponValue('');
        setCouponMin('');
        setCouponMax('');
        setCouponExpiry('');
      }
    } catch (err) {
      console.error(err);
    } finally {
      setCouponCreating(false);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen flex flex-col bg-slate-50 dark:bg-slate-900">
        <Navbar />
        <div className="flex-1 flex items-center justify-center">
          <div className="animate-spin rounded-full h-10 w-10 border-4 border-red-500 border-t-transparent" />
        </div>
        <Footer />
      </div>
    );
  }

  const tabs = [
    { id: 'overview', label: 'Overview', icon: BarChart2 },
    { id: 'users', label: 'Users', icon: Users },
    { id: 'restaurants', label: 'Restaurants', icon: Store },
    { id: 'kyc', label: 'KYC Requests', icon: Shield },
    { id: 'coupons', label: 'Coupons', icon: Tag },
  ];

  return (
    <div className="min-h-screen flex flex-col bg-slate-50 dark:bg-slate-900 transition-colors">
      <Navbar />

      <div className="container mx-auto px-4 py-8 flex-1 max-w-7xl space-y-6">

        {/* Admin Header */}
        <div className="bg-gradient-to-r from-slate-900 to-slate-800 rounded-3xl p-6 text-white flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
          <div className="flex items-center gap-4">
            <div className="bg-red-500 p-3 rounded-2xl">
              <Shield size={28} />
            </div>
            <div>
              <p className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Somato Control Center</p>
              <h1 className="text-xl sm:text-2xl font-black">Admin Dashboard</h1>
              <p className="text-xs text-slate-400 mt-0.5">Welcome back, {user?.name}</p>
            </div>
          </div>
          <button
            onClick={fetchAll}
            className="flex items-center gap-2 bg-white/10 hover:bg-white/20 text-white text-xs font-bold px-4 py-2 rounded-xl transition"
          >
            <RefreshCw size={14} />
            Refresh Data
          </button>
        </div>

        {/* Tab Nav */}
        <div className="flex gap-2 flex-wrap">
          {tabs.map((tab) => {
            const Icon = tab.icon;
            return (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id)}
                className={`flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-bold border transition-all ${
                  activeTab === tab.id
                    ? 'bg-red-500 border-red-500 text-white shadow-md'
                    : 'bg-white dark:bg-slate-800 border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-400 hover:bg-slate-50'
                }`}
              >
                <Icon size={14} />
                {tab.label}
              </button>
            );
          })}
        </div>

        {/* Overview Tab */}
        {activeTab === 'overview' && analytics && (
          <div className="space-y-6">
            {/* Metric Cards */}
            <div className="grid grid-cols-2 lg:grid-cols-3 gap-4">
              {[
                { label: 'Total Customers', value: analytics.metrics.usersCount, icon: Users, color: 'text-blue-500 bg-blue-50 dark:bg-blue-950/20' },
                { label: 'Restaurants', value: analytics.metrics.restaurantsCount, icon: Store, color: 'text-amber-500 bg-amber-50 dark:bg-amber-950/20' },
                { label: 'Delivery Riders', value: analytics.metrics.ridersCount, icon: Bike, color: 'text-purple-500 bg-purple-50 dark:bg-purple-950/20' },
                { label: 'Total Orders', value: analytics.metrics.ordersCount, icon: ShoppingBag, color: 'text-slate-500 bg-slate-50 dark:bg-slate-700' },
                { label: 'Gross GMV', value: `₹${analytics.metrics.totalGMV}`, icon: TrendingUp, color: 'text-emerald-500 bg-emerald-50 dark:bg-emerald-950/20' },
                { label: 'Platform Revenue', value: `₹${analytics.metrics.totalPlatformRevenue}`, icon: DollarSign, color: 'text-red-500 bg-red-50 dark:bg-red-950/20' },
              ].map((card, idx) => {
                const Icon = card.icon;
                return (
                  <div key={idx} className="bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-3xl p-5 shadow-sm">
                    <div className="flex items-center gap-3 mb-3">
                      <div className={`p-2.5 rounded-2xl ${card.color}`}>
                        <Icon size={18} />
                      </div>
                      <p className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">{card.label}</p>
                    </div>
                    <h3 className="text-2xl font-black text-slate-800 dark:text-slate-100">{card.value}</h3>
                  </div>
                );
              })}
            </div>

            {/* Platform Revenue Chart */}
            <div className="bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-3xl p-6 shadow-sm">
              <h3 className="text-sm font-black text-slate-800 dark:text-slate-100 mb-1">Platform Revenue Trend</h3>
              <p className="text-[10px] text-slate-400 mb-5">Monthly commission collected from restaurants</p>
              <div className="h-48 flex items-end gap-3">
                {analytics.analyticsChart.map((bar, idx) => (
                  <div key={idx} className="flex-1 flex flex-col items-center gap-2 group h-full justify-end">
                    <div className="text-[9px] font-black text-slate-400 opacity-0 group-hover:opacity-100 transition">
                      ₹{bar.revenue}
                    </div>
                    <div
                      className="w-full bg-gradient-to-t from-red-500 to-rose-400 rounded-t-lg hover:from-red-600 hover:to-rose-500 transition-all duration-500 cursor-pointer"
                      style={{ height: `${Math.max(8, (bar.revenue / (analytics.metrics.totalPlatformRevenue || 1)) * 100)}%` }}
                    />
                    <span className="text-[10px] font-bold text-slate-500 dark:text-slate-400">{bar.month}</span>
                  </div>
                ))}
              </div>
            </div>

            {/* Recent Orders Table */}
            <div className="bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-3xl shadow-sm overflow-hidden">
              <div className="p-5 border-b border-slate-100 dark:border-slate-700 flex items-center justify-between">
                <h3 className="text-sm font-black text-slate-800 dark:text-slate-100">Recent System Orders</h3>
                <span className="text-[10px] text-slate-400 font-bold uppercase">Live Feed</span>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-xs">
                  <thead>
                    <tr className="bg-slate-50 dark:bg-slate-900/40 border-b border-slate-100 dark:border-slate-700">
                      <th className="text-left px-5 py-3 font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider text-[10px]">Order</th>
                      <th className="text-left px-5 py-3 font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider text-[10px]">Customer</th>
                      <th className="text-left px-5 py-3 font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider text-[10px]">Restaurant</th>
                      <th className="text-left px-5 py-3 font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider text-[10px]">Status</th>
                      <th className="text-right px-5 py-3 font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider text-[10px]">Amount</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 dark:divide-slate-700/50">
                    {analytics.recentOrders.map((order) => (
                      <tr key={order.id} className="hover:bg-slate-50 dark:hover:bg-slate-750 transition">
                        <td className="px-5 py-3 font-mono text-slate-500 dark:text-slate-400">#{order.id.slice(0, 8)}</td>
                        <td className="px-5 py-3 font-semibold text-slate-700 dark:text-slate-200">{order.customer?.name}</td>
                        <td className="px-5 py-3 text-slate-500 dark:text-slate-400">{order.restaurant?.name}</td>
                        <td className="px-5 py-3">
                          <span className={`text-[9px] font-black uppercase px-2 py-0.5 rounded ${
                            order.status === 'DELIVERED' ? 'bg-emerald-50 text-emerald-600 dark:bg-emerald-950/20 dark:text-emerald-400' :
                            order.status === 'CANCELLED' ? 'bg-red-50 text-red-600 dark:bg-red-950/20 dark:text-red-400' :
                            'bg-amber-50 text-amber-600 dark:bg-amber-950/20 dark:text-amber-400'
                          }`}>
                            {order.status.replace(/_/g, ' ')}
                          </span>
                        </td>
                        <td className="px-5 py-3 text-right font-black text-slate-800 dark:text-slate-100">₹{order.finalAmount}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        )}

        {/* Users Tab */}
        {activeTab === 'users' && (
          <div className="space-y-4">
            <h2 className="text-lg font-black text-slate-800 dark:text-slate-100 pl-1">
              All Platform Users ({users.length})
            </h2>
            <div className="bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-3xl shadow-sm overflow-hidden">
              <div className="overflow-x-auto">
                <table className="w-full text-xs">
                  <thead>
                    <tr className="bg-slate-50 dark:bg-slate-900/40 border-b border-slate-100 dark:border-slate-700">
                      {['Name', 'Email', 'Role', 'Loyalty Pts', 'Status', 'Actions'].map((h) => (
                        <th key={h} className="text-left px-4 py-3 font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider text-[10px]">{h}</th>
                      ))}
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 dark:divide-slate-700/50">
                    {users.map((u) => (
                      <tr key={u.id} className="hover:bg-slate-50 dark:hover:bg-slate-750 transition">
                        <td className="px-4 py-3 font-semibold text-slate-700 dark:text-slate-200">{u.name}</td>
                        <td className="px-4 py-3 text-slate-500 dark:text-slate-400">{u.email}</td>
                        <td className="px-4 py-3">
                          <span className={`text-[9px] font-black uppercase px-2 py-0.5 rounded-full ${
                            u.role === 'ADMIN' ? 'bg-purple-50 text-purple-600 dark:bg-purple-950/20 dark:text-purple-400' :
                            u.role === 'RESTAURANT' ? 'bg-amber-50 text-amber-600 dark:bg-amber-950/20 dark:text-amber-400' :
                            u.role === 'DELIVERY' ? 'bg-emerald-50 text-emerald-600 dark:bg-emerald-950/20 dark:text-emerald-400' :
                            'bg-blue-50 text-blue-600 dark:bg-blue-950/20 dark:text-blue-400'
                          }`}>
                            {u.role}
                          </span>
                        </td>
                        <td className="px-4 py-3 font-bold text-amber-500">{u.loyaltyPoints}</td>
                        <td className="px-4 py-3">
                          <span className={`text-[9px] font-black uppercase px-2 py-0.5 rounded ${
                            u.isActive ? 'bg-emerald-50 text-emerald-600' : 'bg-red-50 text-red-600'
                          }`}>
                            {u.isActive ? 'Active' : 'Disabled'}
                          </span>
                        </td>
                        <td className="px-4 py-3">
                          {u.role !== 'ADMIN' && (
                            <button
                              onClick={() => handleToggleUser(u.id, u.isActive)}
                              className={`text-[9px] font-black uppercase px-2.5 py-1 rounded-lg border transition ${
                                u.isActive
                                  ? 'border-red-200 text-red-600 hover:bg-red-50 dark:border-red-900/30 dark:text-red-400'
                                  : 'border-emerald-200 text-emerald-600 hover:bg-emerald-50 dark:border-emerald-900/30 dark:text-emerald-400'
                              }`}
                            >
                              {u.isActive ? 'Disable' : 'Activate'}
                            </button>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        )}

        {/* Restaurants Tab */}
        {activeTab === 'restaurants' && (
          <div className="space-y-4">
            <h2 className="text-lg font-black text-slate-800 dark:text-slate-100 pl-1">
              Restaurant Partners ({restaurants.length})
            </h2>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {restaurants.map((rest) => (
                <div key={rest.id} className="bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-3xl p-5 shadow-sm space-y-3">
                  <div className="flex items-start gap-3">
                    <img
                      src={rest.logoUrl || 'https://images.unsplash.com/photo-1552566626-52f8b828add9?w=80'}
                      alt={rest.name}
                      className="w-12 h-12 object-cover rounded-xl border dark:border-slate-700"
                    />
                    <div className="flex-1">
                      <h3 className="text-sm font-black text-slate-800 dark:text-slate-100">{rest.name}</h3>
                      <p className="text-[10px] text-slate-400">{rest.owner?.name} • {rest.city}</p>
                      <p className="text-[10px] text-slate-400">{rest.cuisineTypes?.join(', ')}</p>
                    </div>
                    <span className={`text-[9px] font-black uppercase px-2 py-0.5 rounded-full ${
                      rest.isActive ? 'bg-emerald-50 text-emerald-600' : 'bg-red-50 text-red-600'
                    }`}>
                      {rest.isActive ? 'Live' : 'Paused'}
                    </span>
                  </div>

                  <div className="flex items-center justify-between text-[10px] font-bold text-slate-500">
                    <span>⭐ {rest.rating} ({rest.ratingCount})</span>
                    <span>Commission: {rest.commissionRate}%</span>
                  </div>

                  <div className="flex gap-2 pt-1 border-t border-slate-100 dark:border-slate-700">
                    <button
                      onClick={() => handleUpdateRestaurant(rest.id, { isActive: !rest.isActive })}
                      className={`flex-1 text-[10px] font-bold px-3 py-1.5 rounded-xl border transition ${
                        rest.isActive
                          ? 'border-red-200 text-red-600 hover:bg-red-50'
                          : 'border-emerald-200 text-emerald-600 hover:bg-emerald-50'
                      }`}
                    >
                      {rest.isActive ? 'Suspend' : 'Activate'}
                    </button>
                    <button
                      onClick={() => {
                        const rate = prompt(`Set commission rate for ${rest.name}:`, rest.commissionRate);
                        if (rate) handleUpdateRestaurant(rest.id, { commissionRate: parseFloat(rate) });
                      }}
                      className="flex-1 text-[10px] font-bold px-3 py-1.5 rounded-xl border border-amber-200 text-amber-600 hover:bg-amber-50 transition"
                    >
                      Set Commission
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* KYC Tab */}
        {activeTab === 'kyc' && (
          <div className="space-y-4">
            <h2 className="text-lg font-black text-slate-800 dark:text-slate-100 pl-1">
              Delivery Partner KYC Reviews ({kycRequests.filter(k => k.status === 'PENDING').length} Pending)
            </h2>
            {kycRequests.length === 0 ? (
              <div className="bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-3xl p-10 text-center">
                <p className="text-slate-400 text-sm font-bold">No KYC requests found.</p>
              </div>
            ) : (
              <div className="space-y-4">
                {kycRequests.map((kyc) => (
                  <div key={kyc.id} className="bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-3xl p-5 shadow-sm">
                    <div className="flex items-start justify-between flex-wrap gap-3">
                      <div className="space-y-1">
                        <h3 className="text-sm font-black text-slate-800 dark:text-slate-100">{kyc.deliveryPartner?.name}</h3>
                        <p className="text-[10px] text-slate-400">{kyc.deliveryPartner?.email}</p>
                        <p className="text-[10px] text-slate-500">
                          <span className="font-bold">{kyc.documentType}:</span> {kyc.documentNumber}
                        </p>
                      </div>
                      <span className={`text-[9px] font-black uppercase px-2.5 py-1 rounded-full ${
                        kyc.status === 'APPROVED' ? 'bg-emerald-50 text-emerald-600' :
                        kyc.status === 'REJECTED' ? 'bg-red-50 text-red-600' :
                        'bg-amber-50 text-amber-600'
                      }`}>
                        {kyc.status}
                      </span>
                    </div>

                    <div className="mt-3 flex items-center gap-3">
                      <a
                        href={kyc.documentUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-[10px] text-blue-500 hover:underline font-bold"
                      >
                        View Document →
                      </a>
                    </div>

                    {kyc.status === 'PENDING' && (
                      <div className="flex gap-2 mt-3 pt-3 border-t border-slate-100 dark:border-slate-700">
                        <button
                          onClick={() => handleKycAction(kyc.id, 'REJECTED')}
                          className="flex items-center gap-1 flex-1 justify-center text-[10px] font-bold px-3 py-2 rounded-xl border border-red-200 text-red-600 hover:bg-red-50 transition"
                        >
                          <XCircle size={12} /> Reject
                        </button>
                        <button
                          onClick={() => handleKycAction(kyc.id, 'APPROVED')}
                          className="flex items-center gap-1 flex-1 justify-center text-[10px] font-bold px-3 py-2 rounded-xl bg-emerald-500 text-white hover:bg-emerald-600 transition shadow-md"
                        >
                          <CheckCircle2 size={12} /> Approve KYC
                        </button>
                      </div>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* Coupons Tab */}
        {activeTab === 'coupons' && (
          <div className="max-w-lg space-y-5">
            <h2 className="text-lg font-black text-slate-800 dark:text-slate-100 pl-1">Create Discount Coupon</h2>

            {couponSuccess && (
              <div className="bg-emerald-50 dark:bg-emerald-950/20 text-emerald-600 text-xs font-bold p-3 rounded-2xl border border-emerald-200 dark:border-emerald-900/30">
                ✅ Coupon created successfully!
              </div>
            )}

            <form onSubmit={handleCreateCoupon} className="bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-3xl p-6 space-y-4 shadow-sm">
              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1">
                  <label className="text-[10px] font-bold text-slate-400 uppercase pl-1">Coupon Code *</label>
                  <input
                    type="text"
                    value={couponCode}
                    onChange={(e) => setCouponCode(e.target.value.toUpperCase())}
                    placeholder="e.g. MONSOON30"
                    className="w-full text-xs p-2.5 bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-xl focus:outline-none uppercase font-mono"
                    required
                  />
                </div>
                <div className="space-y-1">
                  <label className="text-[10px] font-bold text-slate-400 uppercase pl-1">Discount Type</label>
                  <select
                    value={couponType}
                    onChange={(e) => setCouponType(e.target.value)}
                    className="w-full text-xs p-2.5 bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-xl focus:outline-none"
                  >
                    <option value="PERCENTAGE">Percentage (%)</option>
                    <option value="FIXED">Fixed Amount (₹)</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1">
                  <label className="text-[10px] font-bold text-slate-400 uppercase pl-1">
                    Discount Value {couponType === 'PERCENTAGE' ? '(%)' : '(₹)'} *
                  </label>
                  <input
                    type="number"
                    value={couponValue}
                    onChange={(e) => setCouponValue(e.target.value)}
                    placeholder={couponType === 'PERCENTAGE' ? 'e.g. 30' : 'e.g. 100'}
                    className="w-full text-xs p-2.5 bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-xl focus:outline-none"
                    required
                  />
                </div>
                <div className="space-y-1">
                  <label className="text-[10px] font-bold text-slate-400 uppercase pl-1">Min Order Value (₹)</label>
                  <input
                    type="number"
                    value={couponMin}
                    onChange={(e) => setCouponMin(e.target.value)}
                    placeholder="e.g. 200"
                    className="w-full text-xs p-2.5 bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-xl focus:outline-none"
                  />
                </div>
              </div>

              {couponType === 'PERCENTAGE' && (
                <div className="space-y-1">
                  <label className="text-[10px] font-bold text-slate-400 uppercase pl-1">Max Discount Cap (₹)</label>
                  <input
                    type="number"
                    value={couponMax}
                    onChange={(e) => setCouponMax(e.target.value)}
                    placeholder="e.g. 150 (optional)"
                    className="w-full text-xs p-2.5 bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-xl focus:outline-none"
                  />
                </div>
              )}

              <div className="space-y-1">
                <label className="text-[10px] font-bold text-slate-400 uppercase pl-1">Expiry Date *</label>
                <input
                  type="date"
                  value={couponExpiry}
                  onChange={(e) => setCouponExpiry(e.target.value)}
                  className="w-full text-xs p-2.5 bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-xl focus:outline-none"
                  required
                />
              </div>

              <button
                type="submit"
                disabled={couponCreating}
                className="w-full flex items-center justify-center gap-2 bg-brand text-white text-xs font-bold py-3 rounded-xl shadow-md transition active:scale-95"
              >
                {couponCreating ? <Loader2 size={14} className="animate-spin" /> : <Tag size={14} />}
                Create Coupon Code
              </button>
            </form>
          </div>
        )}

      </div>

      <Footer />
    </div>
  );
}
