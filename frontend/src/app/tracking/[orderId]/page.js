'use client';

import React, { useState, useEffect, use } from 'react';
import Navbar from '@/components/Navbar';
import Footer from '@/components/Footer';
import { useAuth } from '@/context/AuthContext';
import { io } from 'socket.io-client';
import { Clock, MapPin, Bike, Phone, Star, ShieldCheck, AlertCircle, ShoppingBag, Check } from 'lucide-react';
import { useRouter } from 'next/navigation';

export default function TrackingPage({ params: paramsPromise }) {
  const params = use(paramsPromise);
  const { orderId } = params;

  const { user, apiCall } = useAuth();
  const router = useRouter();

  const [order, setOrder] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  
  // Real-time states
  const [status, setStatus] = useState('PENDING');
  const [driverLoc, setDriverLoc] = useState({ latitude: 12.9279, longitude: 77.6801 });
  const [eta, setEta] = useState(30);

  // Review states
  const [showReviewForm, setShowReviewForm] = useState(false);
  const [foodRating, setFoodRating] = useState(5);
  const [deliveryRating, setDeliveryRating] = useState(5);
  const [comment, setComment] = useState('');
  const [reviewSubmitting, setReviewSubmitting] = useState(false);
  const [reviewSubmitted, setReviewSubmitted] = useState(false);

  // Simulation position: percentage of path covered by driver (0 to 100)
  const [pathPercent, setPathPercent] = useState(0);

  const fetchOrderDetails = async () => {
    try {
      const res = await apiCall(`/customer/orders/${orderId}`);
      if (!res.ok) throw new Error('Order not found');
      const data = await res.json();
      setOrder(data);
      setStatus(data.status);
      setEta(data.etaMinutes);
      
      if (data.deliveryPartner && data.deliveryPartner.locations && data.deliveryPartner.locations.length > 0) {
        setDriverLoc({
          latitude: data.deliveryPartner.locations[0].latitude,
          longitude: data.deliveryPartner.locations[0].longitude,
        });
      }
    } catch (err) {
      console.error(err);
      setError('Could not retrieve order details.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchOrderDetails();
  }, [orderId]);

  // WebSocket Live Updates
  useEffect(() => {
    const socket = io('http://localhost:5000');

    socket.emit('join_order', orderId);

    socket.on('order_status_updated', (data) => {
      console.log('WS order status updated:', data);
      setStatus(data.status);
      if (data.driverId) {
        fetchOrderDetails(); // refetch to get driver information
      }
    });

    socket.on('location_updated', (data) => {
      console.log('WS location updated:', data);
      setDriverLoc({
        latitude: data.latitude,
        longitude: data.longitude,
      });
    });

    return () => {
      socket.disconnect();
    };
  }, [orderId]);

  // Simulated GPS movement loop for visual demonstration
  useEffect(() => {
    if (status !== 'OUT_FOR_DELIVERY') {
      if (status === 'DELIVERED') setPathPercent(100);
      else setPathPercent(0);
      return;
    }

    const interval = setInterval(() => {
      setPathPercent((prev) => {
        if (prev >= 100) {
          clearInterval(interval);
          return 100;
        }
        return prev + 5; // move 5% closer every 2 seconds
      });
    }, 2000);

    return () => clearInterval(interval);
  }, [status]);

  const handleReviewSubmit = async (e) => {
    e.preventDefault();
    setReviewSubmitting(true);
    try {
      const res = await apiCall('/customer/reviews', {
        method: 'POST',
        body: JSON.stringify({
          orderId,
          foodRating,
          deliveryRating,
          comment,
        }),
      });

      if (res.ok) {
        setReviewSubmitted(true);
        setShowReviewForm(false);
      }
    } catch (err) {
      console.error(err);
    } finally {
      setReviewSubmitting(false);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen flex flex-col bg-slate-50 dark:bg-slate-900 text-slate-800 dark:text-slate-200">
        <Navbar />
        <div className="flex-1 flex flex-col items-center justify-center py-20 space-y-3">
          <div className="animate-spin rounded-full h-10 w-10 border-4 border-red-500 border-t-transparent"></div>
          <p className="text-slate-500 text-sm font-medium">Connecting to live tracking...</p>
        </div>
        <Footer />
      </div>
    );
  }

  if (error || !order) {
    return (
      <div className="min-h-screen flex flex-col bg-slate-50 dark:bg-slate-900 text-slate-800 dark:text-slate-200">
        <Navbar />
        <div className="flex-1 flex flex-col items-center justify-center py-20 text-center">
          <AlertCircle size={40} className="text-red-500 mb-3" />
          <p className="text-slate-400 text-sm font-bold mb-4">{error || 'Order tracking not available.'}</p>
          <button onClick={() => router.push('/')} className="bg-brand text-white text-xs font-bold px-4 py-2 rounded-xl">
            Back to Home
          </button>
        </div>
        <Footer />
      </div>
    );
  }

  const statusSteps = [
    { key: 'PENDING', label: 'Placed', desc: 'Awaiting restaurant acceptance' },
    { key: 'PREPARING', label: 'Cooking', desc: 'Preparing hot meal' },
    { key: 'OUT_FOR_DELIVERY', label: 'On the Way', desc: 'Rider is carrying food' },
    { key: 'DELIVERED', label: 'Delivered', desc: 'Enjoy your food!' },
  ];

  const getStepIndex = (curStatus) => {
    if (curStatus === 'PENDING') return 0;
    if (curStatus === 'ACCEPTED' || curStatus === 'PREPARING') return 1;
    if (curStatus === 'OUT_FOR_DELIVERY') return 2;
    if (curStatus === 'DELIVERED') return 3;
    return -1;
  };

  const activeStep = getStepIndex(status);

  return (
    <div className="min-h-screen flex flex-col bg-slate-50 dark:bg-slate-900 transition-colors duration-200">
      <Navbar />

      <main className="container mx-auto px-4 py-8 flex-1 flex flex-col lg:flex-row gap-8 max-w-6xl">
        
        {/* Left Column: Tracking Status & Details */}
        <section className="flex-1 space-y-6">
          <div className="bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-3xl p-6 shadow-sm space-y-6">
            
            <div className="flex items-start justify-between flex-wrap gap-4 border-b border-slate-100 dark:border-slate-750 pb-4">
              <div className="space-y-1">
                <span className="text-[10px] text-red-500 font-black uppercase tracking-wider">
                  Live order tracking
                </span>
                <h1 className="text-xl sm:text-2xl font-black text-slate-800 dark:text-slate-100 leading-none">
                  Order #{order.id.slice(0, 8)}
                </h1>
                <p className="text-[11px] text-slate-400">
                  Placed from <span className="font-bold">{order.restaurant.name}</span>
                </p>
              </div>

              {status !== 'DELIVERED' && status !== 'CANCELLED' && (
                <div className="bg-red-50 dark:bg-red-950/30 border border-red-200 dark:border-red-900/40 p-3 rounded-2xl flex items-center gap-3">
                  <Clock size={28} className="text-red-500 animate-pulse" />
                  <div>
                    <p className="text-[10px] text-slate-400 font-bold uppercase tracking-wider leading-tight">Estimated Time</p>
                    <h3 className="text-base sm:text-lg font-black text-slate-800 dark:text-slate-100 leading-none">{eta} Mins</h3>
                  </div>
                </div>
              )}
            </div>

            {/* Checkpoints Tracker */}
            <div className="grid grid-cols-4 gap-2 relative py-4">
              {/* Progress Line */}
              <div className="absolute top-[28px] left-[12%] right-[12%] h-[3px] bg-slate-100 dark:bg-slate-700 z-0">
                <div
                  className="h-full bg-red-500 transition-all duration-500"
                  style={{ width: `${activeStep * 33.33}%` }}
                />
              </div>

              {statusSteps.map((step, idx) => {
                const isPassed = idx <= activeStep;
                const isActive = idx === activeStep;
                return (
                  <div key={step.key} className="flex flex-col items-center text-center relative z-10 space-y-2">
                    <div className={`w-8 h-8 rounded-full flex items-center justify-center border-2 transition-all ${
                      isPassed
                        ? 'bg-red-500 border-red-500 text-white'
                        : 'bg-white dark:bg-slate-800 border-slate-200 dark:border-slate-700 text-slate-400'
                    } ${isActive ? 'ring-4 ring-red-500/25 animate-pulse' : ''}`}>
                      {isPassed && idx < activeStep ? <Check size={14} /> : <span className="text-xs font-bold">{idx + 1}</span>}
                    </div>
                    <div>
                      <h4 className={`text-xs font-black leading-tight ${isPassed ? 'text-slate-800 dark:text-slate-100' : 'text-slate-400'}`}>
                        {step.label}
                      </h4>
                      <p className="text-[9px] text-slate-400 hidden sm:block leading-tight mt-0.5">{step.desc}</p>
                    </div>
                  </div>
                );
              })}
            </div>

            {/* Delivery Partner detail card */}
            {order.deliveryPartner && (
              <div className="bg-slate-50 dark:bg-slate-900/60 rounded-3xl p-5 border border-slate-100 dark:border-slate-800 flex items-center justify-between">
                <div className="flex items-center gap-3.5">
                  <div className="bg-red-500 text-white p-3 rounded-2xl shadow-md">
                    <Bike size={24} />
                  </div>
                  <div>
                    <p className="text-[10px] text-slate-400 font-bold uppercase tracking-wider">Your Delivery Valet</p>
                    <h3 className="text-sm sm:text-base font-black text-slate-800 dark:text-slate-100">{order.deliveryPartner.name}</h3>
                    <p className="text-xs text-slate-400 flex items-center gap-1 mt-0.5">
                      <ShieldCheck size={14} className="text-emerald-500" /> Somato Verified Partner
                    </p>
                  </div>
                </div>

                <a
                  href={`tel:${order.deliveryPartner.phone}`}
                  className="bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300 p-3 rounded-2xl hover:bg-slate-100 transition shadow-sm"
                >
                  <Phone size={18} />
                </a>
              </div>
            )}

            {/* Customer Review triggers upon order DELIVERY */}
            {status === 'DELIVERED' && !reviewSubmitted && (
              <div className="bg-red-50/40 dark:bg-red-950/10 border border-red-200/50 dark:border-red-900/30 p-5 rounded-3xl space-y-4">
                <div className="flex items-center justify-between">
                  <h3 className="text-sm font-black text-slate-800 dark:text-slate-100">
                    How was your dining experience?
                  </h3>
                  <button
                    onClick={() => setShowReviewForm(!showReviewForm)}
                    className="bg-brand text-white text-xs font-bold px-3 py-1.5 rounded-xl shadow-md"
                  >
                    Rate Order
                  </button>
                </div>

                {showReviewForm && (
                  <form onSubmit={handleReviewSubmit} className="space-y-4 pt-2">
                    <div className="grid grid-cols-2 gap-4">
                      <div className="space-y-1">
                        <label className="text-[10px] font-bold text-slate-400 uppercase">Food Quality (1-5)</label>
                        <div className="flex gap-1.5 text-amber-400">
                          {[1, 2, 3, 4, 5].map((val) => (
                            <button key={val} type="button" onClick={() => setFoodRating(val)}>
                              <Star size={18} className={val <= foodRating ? 'fill-amber-400' : 'text-slate-300'} />
                            </button>
                          ))}
                        </div>
                      </div>
                      <div className="space-y-1">
                        <label className="text-[10px] font-bold text-slate-400 uppercase">Rider Service (1-5)</label>
                        <div className="flex gap-1.5 text-amber-400">
                          {[1, 2, 3, 4, 5].map((val) => (
                            <button key={val} type="button" onClick={() => setDeliveryRating(val)}>
                              <Star size={18} className={val <= deliveryRating ? 'fill-amber-400' : 'text-slate-300'} />
                            </button>
                          ))}
                        </div>
                      </div>
                    </div>

                    <div className="space-y-1">
                      <label className="text-[10px] font-bold text-slate-400 uppercase">Review Description</label>
                      <textarea
                        value={comment}
                        onChange={(e) => setComment(e.target.value)}
                        placeholder="Write a brief comment about food tastes and rider time..."
                        rows={3}
                        className="w-full text-xs p-3 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-xl focus:outline-none focus:ring-1 focus:ring-brand"
                      />
                    </div>

                    <button
                      type="submit"
                      disabled={reviewSubmitting}
                      className="bg-brand hover:bg-brand-hover text-white text-xs font-bold py-2 px-5 rounded-xl flex items-center justify-center"
                    >
                      {reviewSubmitting ? <Loader2 className="animate-spin" size={14} /> : 'Submit Feedback'}
                    </button>
                  </form>
                )}
              </div>
            )}

            {reviewSubmitted && (
              <div className="bg-emerald-50 dark:bg-emerald-950/20 text-emerald-600 dark:text-emerald-400 text-xs p-4 rounded-2xl border border-emerald-200 dark:border-emerald-900/30 text-center font-bold">
                Thank you for your valuable feedback! Rating saved.
              </div>
            )}

          </div>
        </section>

        {/* Right Column: Visual Maps Navigation Simulator */}
        <aside className="w-full lg:w-96 shrink-0 space-y-6">
          <div className="bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-3xl overflow-hidden shadow-sm flex flex-col h-[320px] sm:h-[400px]">
            
            <div className="bg-slate-900 text-white p-4 flex items-center justify-between text-xs font-black">
              <span>RIDER TRAVEL SIMULATOR</span>
              <span className="bg-red-500 text-[10px] px-2 py-0.5 rounded-full uppercase">LIVE</span>
            </div>

            {/* Travel Path Animate wrapper */}
            <div className="flex-1 bg-slate-150 dark:bg-slate-950 relative overflow-hidden flex items-center justify-center p-8">
              
              {/* Abstract City Grid Backdrop */}
              <div className="absolute inset-0 opacity-15 bg-[radial-gradient(#e2e8f0_1.5px,transparent_1.5px)] [background-size:20px_20px] dark:bg-[radial-gradient(#334155_1.5px,transparent_1.5px)]"></div>
              
              {/* Connecting path line */}
              <svg className="w-full h-full absolute inset-0 z-0 px-10 py-10 pointer-events-none">
                <path
                  id="deliveryPath"
                  d="M 50,250 C 150,180 200,80 300,50"
                  fill="none"
                  stroke="#cbd5e1"
                  strokeWidth="6"
                  strokeLinecap="round"
                />
                <path
                  d="M 50,250 C 150,180 200,80 300,50"
                  fill="none"
                  stroke="#e23744"
                  strokeWidth="6"
                  strokeLinecap="round"
                  strokeDasharray="300"
                  strokeDashoffset={300 - (pathPercent * 3)}
                  className="transition-all duration-1000"
                />
              </svg>

              {/* Pin 1: Restaurant Pin */}
              <div className="absolute bottom-[40px] left-[35px] z-10 flex flex-col items-center">
                <div className="bg-white dark:bg-slate-800 border-2 border-red-500 p-1.5 rounded-full shadow-md text-red-500">
                  <ShoppingBag size={16} className="fill-red-500" />
                </div>
                <span className="text-[9px] font-bold bg-slate-900 text-white dark:bg-slate-800 dark:border dark:border-slate-700 px-1.5 py-0.5 rounded shadow mt-1">
                  Kitchen
                </span>
              </div>

              {/* Pin 2: Customer Address Pin */}
              <div className="absolute top-[40px] right-[35px] z-10 flex flex-col items-center">
                <div className="bg-red-500 text-white p-1.5 rounded-full shadow-md">
                  <MapPin size={16} className="fill-white" />
                </div>
                <span className="text-[9px] font-bold bg-slate-900 text-white dark:bg-slate-800 dark:border dark:border-slate-700 px-1.5 py-0.5 rounded shadow mt-1">
                  Home
                </span>
              </div>

              {/* Moving Driver Point */}
              {status === 'OUT_FOR_DELIVERY' || status === 'DELIVERED' ? (
                <div
                  className="absolute z-20 flex flex-col items-center transition-all duration-1000"
                  style={{
                    // Approximate path calculation based on percentage (left/top interpolation)
                    left: `${35 + (pathPercent * 0.65)}%`,
                    top: `${80 - (pathPercent * 0.68)}%`,
                  }}
                >
                  <div className="bg-amber-500 text-white p-2 rounded-full shadow-lg border-2 border-white animate-bounce-subtle">
                    <Bike size={20} />
                  </div>
                  <span className="text-[8px] font-black uppercase tracking-wider bg-amber-500 text-white px-1.5 py-0.5 rounded shadow mt-1">
                    Rider
                  </span>
                </div>
              ) : (
                <div className="absolute text-center bg-white/90 dark:bg-slate-800/90 backdrop-blur p-4 border rounded-2xl shadow max-w-[200px] z-20">
                  <p className="text-[10px] font-bold text-slate-500 uppercase">Simulator Status</p>
                  <p className="text-xs text-slate-700 dark:text-slate-300 mt-1">
                    {status === 'PENDING' ? 'Waiting for acceptance...' : 'Food is being prepared in the kitchen.'}
                  </p>
                </div>
              )}

            </div>

            <div className="bg-slate-100 dark:bg-slate-900/30 p-4 text-[10px] text-slate-400 font-bold border-t border-slate-200 dark:border-slate-700/80 text-center flex items-center justify-center gap-1.5 uppercase">
              <ShieldCheck size={14} className="text-emerald-500" />
              Live Satellite GPS coordinates synchronized
            </div>

          </div>
        </aside>
      </main>

      <Footer />
    </div>
  );
}
