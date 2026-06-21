'use client';

import React, { useState, useEffect } from 'react';
import Navbar from '@/components/Navbar';
import Footer from '@/components/Footer';
import { useAuth } from '@/context/AuthContext';
import { ShoppingBag, ChevronRight, AlertCircle, Calendar, CreditCard, Clock } from 'lucide-react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';

export default function OrderHistoryPage() {
  const { user, apiCall } = useAuth();
  const router = useRouter();

  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const fetchOrders = async () => {
    try {
      const res = await apiCall('/customer/orders');
      if (!res.ok) throw new Error('Failed to retrieve orders');
      const data = await res.json();
      setOrders(data);
    } catch (err) {
      console.error(err);
      setError('Could not fetch order history.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (!user) {
      router.push('/login');
      return;
    }
    if (user.role !== 'CUSTOMER') {
      router.push('/');
      return;
    }
    fetchOrders();
  }, [user]);

  const getStatusColor = (status) => {
    switch (status) {
      case 'PENDING':
        return 'bg-amber-50 text-amber-700 dark:bg-amber-950/20 dark:text-amber-400 border border-amber-200/50';
      case 'ACCEPTED':
      case 'PREPARING':
        return 'bg-blue-50 text-blue-700 dark:bg-blue-950/20 dark:text-blue-400 border border-blue-200/50';
      case 'OUT_FOR_DELIVERY':
        return 'bg-purple-50 text-purple-700 dark:bg-purple-950/20 dark:text-purple-400 border border-purple-200/50';
      case 'DELIVERED':
        return 'bg-emerald-50 text-emerald-700 dark:bg-emerald-950/20 dark:text-emerald-400 border border-emerald-200/50';
      default:
        return 'bg-red-50 text-red-700 dark:bg-red-950/20 dark:text-red-400 border border-red-200/50';
    }
  };

  return (
    <div className="min-h-screen flex flex-col bg-slate-50 dark:bg-slate-900 transition-colors duration-200">
      <Navbar />

      <main className="container mx-auto px-4 py-8 flex-1 max-w-4xl space-y-6">
        <h1 className="text-xl sm:text-2xl font-black text-slate-800 dark:text-slate-100">
          My Order History
        </h1>

        {loading ? (
          <div className="flex flex-col items-center justify-center py-20 space-y-3">
            <div className="animate-spin rounded-full h-10 w-10 border-4 border-red-500 border-t-transparent"></div>
            <p className="text-slate-500 text-sm font-medium">Retrieving your orders...</p>
          </div>
        ) : error ? (
          <div className="bg-white dark:bg-slate-800 p-8 rounded-3xl text-center border border-slate-200 dark:border-slate-700 max-w-md mx-auto">
            <AlertCircle className="mx-auto text-red-500 mb-3" size={32} />
            <p className="text-sm text-slate-500 font-bold">{error}</p>
          </div>
        ) : orders.length === 0 ? (
          <div className="bg-white dark:bg-slate-800 p-12 rounded-3xl text-center border border-slate-200 dark:border-slate-700 max-w-md mx-auto">
            <ShoppingBag className="mx-auto text-slate-350 dark:text-slate-600 mb-4" size={48} />
            <h3 className="text-base sm:text-lg font-black text-slate-800 dark:text-slate-100">No orders found</h3>
            <p className="text-xs text-slate-400 mt-1">Looks like you haven't ordered anything yet.</p>
            <button
              onClick={() => router.push('/')}
              className="bg-brand text-white text-xs font-bold px-5 py-2.5 rounded-xl mt-5 hover:bg-brand-hover shadow-md active:scale-95 transition-all"
            >
              Order Now
            </button>
          </div>
        ) : (
          <div className="space-y-4">
            {orders.map((order) => (
              <div
                key={order.id}
                className="bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700/80 rounded-3xl p-5 sm:p-6 shadow-sm hover:shadow-md transition-all flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4"
              >
                <div className="space-y-3 flex-1">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="text-[10px] font-bold text-slate-400 font-mono">
                      #{order.id.slice(0, 8)}
                    </span>
                    <span className={`text-[10px] font-black uppercase px-2 py-0.5 rounded-md ${getStatusColor(order.status)}`}>
                      {order.status.replace(/_/g, ' ')}
                    </span>
                  </div>

                  <div className="space-y-1">
                    <h3 className="text-base sm:text-lg font-black text-slate-800 dark:text-slate-100 leading-tight">
                      {order.restaurant.name}
                    </h3>
                    <p className="text-xs text-slate-450 dark:text-slate-400">
                      {order.orderItems.map((item) => `${item.name} (x${item.quantity})`).join(', ')}
                    </p>
                  </div>

                  <div className="flex items-center gap-4 text-[10px] text-slate-400 font-bold uppercase tracking-wider">
                    <span className="flex items-center gap-1">
                      <Calendar size={13} />
                      {new Date(order.createdAt).toLocaleDateString()}
                    </span>
                    <span className="flex items-center gap-1">
                      <CreditCard size={13} />
                      ₹{order.finalAmount} ({order.paymentMethod})
                    </span>
                  </div>
                </div>

                <div className="flex items-center gap-2.5 self-stretch sm:self-center justify-end sm:justify-start border-t sm:border-t-0 border-slate-100 dark:border-slate-750 pt-3 sm:pt-0">
                  <Link
                    href={`/tracking/${order.id}`}
                    className="flex-1 sm:flex-initial text-center bg-slate-100 hover:bg-slate-200 dark:bg-slate-700 dark:hover:bg-slate-650 text-slate-800 dark:text-slate-200 font-bold px-4 py-2 rounded-xl text-xs transition"
                  >
                    View details
                  </Link>
                  {order.status !== 'DELIVERED' && order.status !== 'CANCELLED' && (
                    <Link
                      href={`/tracking/${order.id}`}
                      className="flex-1 sm:flex-initial text-center bg-brand hover:bg-brand-hover text-white font-bold px-4 py-2 rounded-xl text-xs shadow-md shadow-red-500/10 flex items-center justify-center gap-1 transition"
                    >
                      Track Order
                      <ChevronRight size={14} />
                    </Link>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </main>

      <Footer />
    </div>
  );
}
