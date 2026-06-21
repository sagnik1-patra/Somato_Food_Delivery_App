'use client';

import React, { useState, useEffect, useRef } from 'react';
import Navbar from '@/components/Navbar';
import Footer from '@/components/Footer';
import { useAuth } from '@/context/AuthContext';
import { useRouter } from 'next/navigation';
import { io } from 'socket.io-client';
import {
  Bike, ShieldCheck, Power, MapPin, Clock, DollarSign,
  CheckCircle2, XCircle, Upload, AlertTriangle, Award, Loader2,
  Navigation, Package, IndianRupee, History
} from 'lucide-react';

export default function DeliveryPartnerDashboard() {
  const { user, apiCall } = useAuth();
  const router = useRouter();

  const [activeTab, setActiveTab] = useState('orders');
  const [loading, setLoading] = useState(true);

  // Status / KYC
  const [driverStatus, setDriverStatus] = useState(null);
  const [isOnline, setIsOnline] = useState(false);
  const [togglingStatus, setTogglingStatus] = useState(false);

  // KYC form
  const [kycDocType, setKycDocType] = useState('DRIVING_LICENSE');
  const [kycDocNumber, setKycDocNumber] = useState('');
  const [kycDocUrl, setKycDocUrl] = useState('');
  const [kycSubmitting, setKycSubmitting] = useState(false);
  const [kycSuccess, setKycSuccess] = useState(false);

  // Orders
  const [orders, setOrders] = useState([]);
  const [updatingOrderId, setUpdatingOrderId] = useState(null);

  // Earnings
  const [earnings, setEarnings] = useState(null);

  // GPS Simulation
  const [simulating, setSimulating] = useState(false);
  const simRef = useRef(null);

  const fetchStatus = async () => {
    try {
      const res = await apiCall('/delivery/status');
      if (res.ok) {
        const data = await res.json();
        setDriverStatus(data);
        setIsOnline(data.location?.isOnline || false);
      }
    } catch (err) {
      console.error(err);
    }
  };

  const fetchOrders = async () => {
    try {
      const res = await apiCall('/delivery/orders');
      if (res.ok) {
        const data = await res.json();
        setOrders(data);
      }
    } catch (err) {
      console.error(err);
    }
  };

  const fetchEarnings = async () => {
    try {
      const res = await apiCall('/delivery/earnings');
      if (res.ok) {
        const data = await res.json();
        setEarnings(data);
      }
    } catch (err) {
      console.error(err);
    }
  };

  useEffect(() => {
    if (!user) { router.push('/login'); return; }
    if (user.role !== 'DELIVERY') { router.push('/'); return; }

    const init = async () => {
      await fetchStatus();
      await fetchOrders();
      await fetchEarnings();
      setLoading(false);
    };
    init();
  }, [user]);

  // Real-time socket for new delivery requests
  useEffect(() => {
    const socket = io('http://localhost:5000');
    socket.emit('join_admin'); // Admin room for system notifications

    socket.on('admin_order_update', () => {
      fetchOrders();
    });

    return () => socket.disconnect();
  }, []);

  const handleToggleStatus = async () => {
    setTogglingStatus(true);
    try {
      const newStatus = !isOnline;
      const res = await apiCall('/delivery/status', {
        method: 'PUT',
        body: JSON.stringify({ isOnline: newStatus, latitude: 12.9279, longitude: 77.6801 }),
      });
      if (res.ok) {
        setIsOnline(newStatus);
        fetchStatus();
      }
    } catch (err) {
      console.error(err);
    } finally {
      setTogglingStatus(false);
    }
  };

  const handleKycSubmit = async (e) => {
    e.preventDefault();
    if (!kycDocNumber || !kycDocUrl) return;
    setKycSubmitting(true);
    try {
      const res = await apiCall('/delivery/kyc', {
        method: 'POST',
        body: JSON.stringify({
          documentType: kycDocType,
          documentNumber: kycDocNumber,
          documentUrl: kycDocUrl,
        }),
      });
      if (res.ok) {
        setKycSuccess(true);
        fetchStatus();
      }
    } catch (err) {
      console.error(err);
    } finally {
      setKycSubmitting(false);
    }
  };

  const handleUpdateOrderStatus = async (orderId, newStatus) => {
    setUpdatingOrderId(orderId);
    try {
      const res = await apiCall(`/delivery/orders/${orderId}/status`, {
        method: 'PUT',
        body: JSON.stringify({ status: newStatus }),
      });
      if (res.ok) {
        fetchOrders();
        fetchEarnings();
      }
    } catch (err) {
      console.error(err);
    } finally {
      setUpdatingOrderId(null);
    }
  };

  // GPS Simulator — sends incremented lat/lng to backend every 3 seconds
  const startGPSSimulation = (orderId) => {
    setSimulating(true);
    let lat = 12.9279;
    let lng = 77.6801;
    simRef.current = setInterval(async () => {
      lat += 0.0005;
      lng += 0.0005;
      // Update backend location
      await apiCall('/delivery/location', {
        method: 'POST',
        body: JSON.stringify({ latitude: lat, longitude: lng }),
      });
      // Broadcast via socket (for real-time tracking on customer screen)
      const socket = io('http://localhost:5000');
      socket.emit('update_location', { orderId, driverId: user.id, latitude: lat, longitude: lng });
      setTimeout(() => socket.disconnect(), 500);
    }, 3000);
  };

  const stopGPSSimulation = () => {
    if (simRef.current) clearInterval(simRef.current);
    setSimulating(false);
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

  const kycApproved = driverStatus?.kycApproved;
  const kycStatus = driverStatus?.kycStatus;

  return (
    <div className="min-h-screen flex flex-col bg-slate-50 dark:bg-slate-900 transition-colors">
      <Navbar />

      <div className="container mx-auto px-4 py-8 flex-1 max-w-5xl space-y-6">

        {/* Header Info Card */}
        <div className="bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-3xl p-6 shadow-sm flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
          <div className="flex items-center gap-4">
            <div className={`p-4 rounded-2xl ${isOnline ? 'bg-emerald-500 text-white' : 'bg-slate-200 dark:bg-slate-700 text-slate-500'}`}>
              <Bike size={28} />
            </div>
            <div>
              <h1 className="text-xl font-black text-slate-800 dark:text-slate-100">{user?.name}</h1>
              <p className="text-xs text-slate-400 mt-0.5">Delivery Partner • Somato Fleet</p>
              <div className="flex items-center gap-2 mt-1">
                <span className={`text-[9px] font-black uppercase px-2 py-0.5 rounded-full ${
                  kycApproved
                    ? 'bg-emerald-50 text-emerald-700 dark:bg-emerald-950/30 dark:text-emerald-400'
                    : 'bg-amber-50 text-amber-700 dark:bg-amber-950/30 dark:text-amber-400'
                }`}>
                  KYC: {kycStatus}
                </span>
                <span className={`text-[9px] font-black uppercase px-2 py-0.5 rounded-full ${
                  isOnline
                    ? 'bg-emerald-50 text-emerald-700 dark:bg-emerald-950/30 dark:text-emerald-400'
                    : 'bg-slate-100 text-slate-600 dark:bg-slate-700 dark:text-slate-400'
                }`}>
                  {isOnline ? '🟢 Online' : '⚫ Offline'}
                </span>
              </div>
            </div>
          </div>

          {/* Online/Offline Toggle */}
          <div className="flex flex-col items-end gap-3">
            <button
              onClick={handleToggleStatus}
              disabled={togglingStatus || !kycApproved}
              className={`flex items-center gap-2 font-bold px-6 py-3 rounded-2xl text-sm shadow-md transition-all active:scale-95 ${
                isOnline
                  ? 'bg-slate-200 hover:bg-slate-300 dark:bg-slate-700 dark:hover:bg-slate-600 text-slate-700 dark:text-slate-200'
                  : 'bg-emerald-500 hover:bg-emerald-600 text-white shadow-emerald-500/20'
              } disabled:opacity-50 disabled:cursor-not-allowed`}
              title={!kycApproved ? 'KYC must be approved first' : ''}
            >
              {togglingStatus ? <Loader2 size={16} className="animate-spin" /> : <Power size={16} />}
              {isOnline ? 'Go Offline' : 'Go Online'}
            </button>
            {!kycApproved && (
              <p className="text-[10px] text-amber-500 font-bold flex items-center gap-1">
                <AlertTriangle size={12} /> KYC approval required to go online
              </p>
            )}
          </div>
        </div>

        {/* Tab Navigation */}
        <div className="flex gap-2 flex-wrap">
          {[
            { id: 'orders', label: 'Delivery Requests', icon: Package },
            { id: 'kyc', label: 'KYC Documents', icon: ShieldCheck },
            { id: 'earnings', label: 'Earnings', icon: IndianRupee },
          ].map((tab) => {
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

        {/* Tab: Delivery Orders */}
        {activeTab === 'orders' && (
          <div className="space-y-4">
            <h2 className="text-lg font-black text-slate-800 dark:text-slate-100 pl-1">
              Active Delivery Jobs ({orders.filter(o => o.status !== 'DELIVERED' && o.status !== 'CANCELLED').length})
            </h2>

            {orders.length === 0 ? (
              <div className="bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-3xl p-10 text-center">
                <Package className="mx-auto text-slate-300 dark:text-slate-600 mb-3" size={40} />
                <p className="text-sm text-slate-400 font-bold">No delivery jobs available right now.</p>
                <p className="text-xs text-slate-400 mt-1">Go online and stay active to receive order requests.</p>
              </div>
            ) : (
              <div className="space-y-4">
                {orders.map((order) => (
                  <div key={order.id} className="bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-3xl p-5 shadow-sm space-y-4">
                    <div className="flex items-start justify-between flex-wrap gap-2">
                      <div>
                        <span className="text-[10px] font-bold text-slate-400 font-mono">#{order.id.slice(0, 8)}</span>
                        <h3 className="text-sm font-black text-slate-800 dark:text-slate-100 mt-0.5">
                          {order.restaurant.name}
                        </h3>
                        <p className="text-xs text-slate-400 flex items-center gap-1 mt-0.5">
                          <MapPin size={12} /> {order.restaurant.address}
                        </p>
                      </div>
                      <span className={`text-[9px] font-black uppercase px-2.5 py-1 rounded-lg ${
                        order.status === 'PREPARING' ? 'bg-blue-50 text-blue-600 dark:bg-blue-950/20 dark:text-blue-400' :
                        order.status === 'OUT_FOR_DELIVERY' ? 'bg-purple-50 text-purple-600 dark:bg-purple-950/20 dark:text-purple-400' :
                        order.status === 'DELIVERED' ? 'bg-emerald-50 text-emerald-600 dark:bg-emerald-950/20 dark:text-emerald-400' :
                        'bg-amber-50 text-amber-600 dark:bg-amber-950/20 dark:text-amber-400'
                      }`}>
                        {order.status.replace(/_/g, ' ')}
                      </span>
                    </div>

                    <div className="bg-slate-50 dark:bg-slate-900/50 rounded-2xl p-3 space-y-1 text-xs">
                      <p className="font-bold text-slate-700 dark:text-slate-300">
                        📍 Deliver to: <span className="font-normal text-slate-500">{order.address?.street}, {order.address?.city}</span>
                      </p>
                      <p className="font-bold text-slate-700 dark:text-slate-300">
                        👤 Customer: <span className="font-normal text-slate-500">{order.customer?.name}</span>
                      </p>
                      <p className="font-bold text-slate-700 dark:text-slate-300">
                        💰 Order Value: <span className="font-black text-red-500">₹{order.finalAmount}</span>
                      </p>
                    </div>

                    {/* Action Buttons */}
                    <div className="flex flex-wrap gap-2 border-t border-slate-100 dark:border-slate-750 pt-3">
                      {order.status === 'PREPARING' && !order.deliveryPartnerId && (
                        <button
                          onClick={() => handleUpdateOrderStatus(order.id, 'ACCEPTED')}
                          disabled={updatingOrderId === order.id}
                          className="flex items-center gap-1.5 bg-emerald-500 hover:bg-emerald-600 text-white text-xs font-bold px-4 py-2 rounded-xl shadow-md transition active:scale-95"
                        >
                          {updatingOrderId === order.id ? <Loader2 size={14} className="animate-spin" /> : <CheckCircle2 size={14} />}
                          Accept Delivery
                        </button>
                      )}

                      {order.status === 'PREPARING' && order.deliveryPartnerId === user?.id && (
                        <button
                          onClick={() => {
                            handleUpdateOrderStatus(order.id, 'OUT_FOR_DELIVERY');
                            startGPSSimulation(order.id);
                          }}
                          disabled={updatingOrderId === order.id}
                          className="flex items-center gap-1.5 bg-blue-500 hover:bg-blue-600 text-white text-xs font-bold px-4 py-2 rounded-xl shadow-md transition active:scale-95"
                        >
                          {updatingOrderId === order.id ? <Loader2 size={14} className="animate-spin" /> : <Navigation size={14} />}
                          Start Delivery
                        </button>
                      )}

                      {order.status === 'OUT_FOR_DELIVERY' && order.deliveryPartnerId === user?.id && (
                        <>
                          {simulating && (
                            <button
                              onClick={stopGPSSimulation}
                              className="flex items-center gap-1 bg-amber-500 text-white text-xs font-bold px-3 py-2 rounded-xl transition"
                            >
                              <MapPin size={13} className="animate-pulse" /> Stop GPS Sim
                            </button>
                          )}
                          <button
                            onClick={() => {
                              stopGPSSimulation();
                              handleUpdateOrderStatus(order.id, 'DELIVERED');
                            }}
                            disabled={updatingOrderId === order.id}
                            className="flex items-center gap-1.5 bg-red-500 hover:bg-red-600 text-white text-xs font-bold px-4 py-2 rounded-xl shadow-md transition active:scale-95"
                          >
                            {updatingOrderId === order.id ? <Loader2 size={14} className="animate-spin" /> : <CheckCircle2 size={14} />}
                            Mark Delivered
                          </button>
                        </>
                      )}

                      {order.status === 'DELIVERED' && (
                        <span className="text-[10px] text-emerald-500 font-bold flex items-center gap-1">
                          <CheckCircle2 size={14} /> Successfully Delivered
                        </span>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* Tab: KYC Documents */}
        {activeTab === 'kyc' && (
          <div className="max-w-lg space-y-4">
            <h2 className="text-lg font-black text-slate-800 dark:text-slate-100 pl-1">KYC Verification</h2>

            {/* Status Banner */}
            <div className={`rounded-2xl p-4 border flex items-center gap-3 ${
              kycApproved
                ? 'bg-emerald-50 border-emerald-200 dark:bg-emerald-950/20 dark:border-emerald-900/30'
                : kycStatus === 'PENDING'
                ? 'bg-amber-50 border-amber-200 dark:bg-amber-950/20 dark:border-amber-900/30'
                : 'bg-slate-50 border-slate-200 dark:bg-slate-800 dark:border-slate-700'
            }`}>
              {kycApproved ? (
                <><ShieldCheck size={20} className="text-emerald-500" />
                <div>
                  <p className="text-xs font-black text-emerald-700 dark:text-emerald-400">KYC Approved</p>
                  <p className="text-[10px] text-emerald-600/80 dark:text-emerald-500/80">Documents verified. You can go online and accept deliveries.</p>
                </div></>
              ) : kycStatus === 'PENDING' ? (
                <><AlertTriangle size={20} className="text-amber-500" />
                <div>
                  <p className="text-xs font-black text-amber-700 dark:text-amber-400">KYC Under Review</p>
                  <p className="text-[10px] text-amber-600/80 dark:text-amber-500/80">Documents submitted. Admin will verify within 24 hours.</p>
                </div></>
              ) : (
                <><AlertTriangle size={20} className="text-slate-500" />
                <div>
                  <p className="text-xs font-black text-slate-700 dark:text-slate-300">KYC Not Submitted</p>
                  <p className="text-[10px] text-slate-500">Upload your government ID to activate your account.</p>
                </div></>
              )}
            </div>

            {kycSuccess && (
              <div className="bg-emerald-50 dark:bg-emerald-950/20 text-emerald-600 text-xs font-bold p-3 rounded-2xl border border-emerald-200 dark:border-emerald-900/30">
                ✅ KYC documents submitted successfully! Pending admin review.
              </div>
            )}

            {!kycApproved && kycStatus !== 'PENDING' && (
              <form onSubmit={handleKycSubmit} className="bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-3xl p-6 space-y-4 shadow-sm">
                <h3 className="text-sm font-black text-slate-800 dark:text-slate-100">Upload Identity Document</h3>

                <div className="space-y-1">
                  <label className="text-[10px] font-bold text-slate-400 uppercase">Document Type</label>
                  <select
                    value={kycDocType}
                    onChange={(e) => setKycDocType(e.target.value)}
                    className="w-full text-xs p-2.5 bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-xl focus:outline-none"
                  >
                    <option value="DRIVING_LICENSE">Driving License</option>
                    <option value="AADHAAR">Aadhaar Card</option>
                    <option value="PAN">PAN Card</option>
                  </select>
                </div>

                <div className="space-y-1">
                  <label className="text-[10px] font-bold text-slate-400 uppercase">Document Number</label>
                  <input
                    type="text"
                    value={kycDocNumber}
                    onChange={(e) => setKycDocNumber(e.target.value)}
                    placeholder="e.g. KA-53-2023-0192837"
                    className="w-full text-xs p-2.5 bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-xl focus:outline-none uppercase"
                    required
                  />
                </div>

                <div className="space-y-1">
                  <label className="text-[10px] font-bold text-slate-400 uppercase">Document Image URL</label>
                  <input
                    type="text"
                    value={kycDocUrl}
                    onChange={(e) => setKycDocUrl(e.target.value)}
                    placeholder="https://images.unsplash.com/..."
                    className="w-full text-xs p-2.5 bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-xl focus:outline-none"
                    required
                  />
                  <p className="text-[9px] text-slate-400 pl-1">In production, this would be a Cloudinary upload URL.</p>
                </div>

                <button
                  type="submit"
                  disabled={kycSubmitting}
                  className="w-full flex items-center justify-center gap-2 bg-brand text-white text-xs font-bold py-3 rounded-xl shadow-md transition active:scale-95"
                >
                  {kycSubmitting ? <Loader2 size={14} className="animate-spin" /> : <Upload size={14} />}
                  Submit KYC Documents
                </button>
              </form>
            )}
          </div>
        )}

        {/* Tab: Earnings */}
        {activeTab === 'earnings' && earnings && (
          <div className="space-y-6">
            <h2 className="text-lg font-black text-slate-800 dark:text-slate-100 pl-1">Earnings Dashboard</h2>

            {/* Summary Cards */}
            <div className="grid grid-cols-2 gap-4">
              <div className="bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-3xl p-5 shadow-sm">
                <div className="flex items-center gap-3 mb-3">
                  <div className="bg-emerald-50 dark:bg-emerald-950/20 p-2.5 rounded-xl text-emerald-500">
                    <IndianRupee size={20} />
                  </div>
                  <p className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Total Payout</p>
                </div>
                <h3 className="text-2xl font-black text-slate-800 dark:text-slate-100">₹{earnings.totalPayout}</h3>
                <p className="text-[10px] text-slate-400 mt-1">Lifetime earnings</p>
              </div>

              <div className="bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-3xl p-5 shadow-sm">
                <div className="flex items-center gap-3 mb-3">
                  <div className="bg-blue-50 dark:bg-blue-950/20 p-2.5 rounded-xl text-blue-500">
                    <History size={20} />
                  </div>
                  <p className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Total Deliveries</p>
                </div>
                <h3 className="text-2xl font-black text-slate-800 dark:text-slate-100">{earnings.deliveriesCount}</h3>
                <p className="text-[10px] text-slate-400 mt-1">Completed drops</p>
              </div>
            </div>

            {/* Earnings History */}
            {earnings.history.length === 0 ? (
              <div className="bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-3xl p-10 text-center">
                <p className="text-sm text-slate-400 font-bold">No earnings history yet.</p>
                <p className="text-xs text-slate-400 mt-1">Complete your first delivery to start earning!</p>
              </div>
            ) : (
              <div className="bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-3xl shadow-sm overflow-hidden">
                <div className="p-4 border-b border-slate-100 dark:border-slate-700">
                  <h3 className="text-sm font-black text-slate-800 dark:text-slate-100">Delivery History</h3>
                </div>
                <div className="divide-y divide-slate-100 dark:divide-slate-700/50">
                  {earnings.history.map((record) => (
                    <div key={record.id} className="p-4 flex justify-between items-center">
                      <div>
                        <p className="text-xs font-bold text-slate-700 dark:text-slate-200">
                          {record.order?.restaurant?.name || 'Restaurant'}
                        </p>
                        <p className="text-[10px] text-slate-400 mt-0.5">
                          Order #{record.orderId.slice(0, 8)} • {new Date(record.createdAt).toLocaleDateString()}
                        </p>
                      </div>
                      <span className="text-sm font-black text-emerald-500">+₹{record.netAmount}</span>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}

      </div>

      <Footer />
    </div>
  );
}
