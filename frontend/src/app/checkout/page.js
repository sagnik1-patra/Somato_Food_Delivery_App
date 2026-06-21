'use client';

import React, { useState, useEffect } from 'react';
import Navbar from '@/components/Navbar';
import Footer from '@/components/Footer';
import { useCart } from '@/context/CartContext';
import { useAuth } from '@/context/AuthContext';
import { useRouter } from 'next/navigation';
import { MapPin, Tag, CreditCard, Banknote, ShieldCheck, Trash2, Plus, Loader2 } from 'lucide-react';

export default function CheckoutPage() {
  const { cartItems, restaurantId, restaurantName, deliveryFee, getSubtotal, getCartTotal, clearCart, updateQuantity } = useCart();
  const { user, apiCall } = useAuth();
  const router = useRouter();

  // Address states
  const [addresses, setAddresses] = useState([]);
  const [selectedAddressId, setSelectedAddressId] = useState('');
  const [showAddressForm, setShowAddressForm] = useState(false);
  const [addressTitle, setAddressTitle] = useState('Home'); // Home, Work, Other
  const [addressStreet, setAddressStreet] = useState('');
  const [addressCity, setAddressCity] = useState('Bangalore');
  const [addressState, setAddressState] = useState('Karnataka');
  const [addressZip, setAddressZip] = useState('');
  const [addressLoading, setAddressLoading] = useState(false);

  // Coupon states
  const [couponCode, setCouponCode] = useState('');
  const [appliedCoupon, setAppliedCoupon] = useState(null);
  const [couponError, setCouponError] = useState('');

  // Payment states
  const [paymentMethod, setPaymentMethod] = useState('COD'); // COD, STRIPE, RAZORPAY
  const [submittingOrder, setSubmittingOrder] = useState(false);
  const [error, setError] = useState('');

  const fetchAddresses = async () => {
    if (!user) return;
    try {
      const res = await apiCall('/customer/addresses');
      if (res.ok) {
        const data = await res.json();
        setAddresses(data);
        if (data.length > 0) {
          setSelectedAddressId(data[0].id);
        }
      }
    } catch (err) {
      console.error(err);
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
    fetchAddresses();
  }, [user]);

  const handleAddAddress = async (e) => {
    e.preventDefault();
    if (!addressStreet || !addressZip) return;
    setAddressLoading(true);
    try {
      const res = await apiCall('/customer/addresses', {
        method: 'POST',
        body: JSON.stringify({
          title: addressTitle,
          street: addressStreet,
          city: addressCity,
          state: addressState,
          postalCode: addressZip,
          latitude: 12.9279 + (Math.random() - 0.5) * 0.02, // Simulate offset HSR
          longitude: 77.6801 + (Math.random() - 0.5) * 0.02,
        }),
      });

      if (res.ok) {
        const newAddress = await res.json();
        setAddresses([...addresses, newAddress]);
        setSelectedAddressId(newAddress.id);
        setShowAddressForm(false);
        setAddressStreet('');
        setAddressZip('');
      }
    } catch (err) {
      console.error(err);
    } finally {
      setAddressLoading(false);
    }
  };

  const handleApplyCoupon = async () => {
    setCouponError('');
    setAppliedCoupon(null);
    if (!couponCode) return;
    try {
      const res = await apiCall('/customer/coupons');
      if (res.ok) {
        const coupons = await res.json();
        const found = coupons.find((c) => c.code === couponCode.toUpperCase());
        if (found) {
          const subtotal = getSubtotal();
          if (subtotal < found.minOrderValue) {
            setCouponError(`Min order value required: ₹${found.minOrderValue}`);
          } else {
            setAppliedCoupon(found);
          }
        } else {
          setCouponError('Invalid or expired coupon code');
        }
      }
    } catch (err) {
      console.error(err);
    }
  };

  const getDiscountAmount = () => {
    if (!appliedCoupon) return 0;
    const subtotal = getSubtotal();
    if (appliedCoupon.discountType === 'PERCENTAGE') {
      let discount = (subtotal * appliedCoupon.discountValue) / 100;
      if (appliedCoupon.maxDiscount && discount > appliedCoupon.maxDiscount) {
        discount = appliedCoupon.maxDiscount;
      }
      return discount;
    }
    return appliedCoupon.discountValue;
  };

  const getFinalTotal = () => {
    return Math.max(0, getSubtotal() - getDiscountAmount() + deliveryFee);
  };

  const handlePlaceOrder = async () => {
    if (!selectedAddressId) {
      setError('Please select or add a delivery address');
      return;
    }
    setError('');
    setSubmittingOrder(true);

    try {
      // 1. Create order record
      const orderRes = await apiCall('/customer/orders', {
        method: 'POST',
        body: JSON.stringify({
          restaurantId,
          addressId: selectedAddressId,
          items: cartItems.map((item) => ({
            menuItemId: item.id,
            quantity: item.quantity,
          })),
          paymentMethod,
          couponCode: appliedCoupon ? appliedCoupon.code : null,
        }),
      });

      const orderData = await orderRes.json();
      if (!orderRes.ok) {
        throw new Error(orderData.message || 'Failed to place order');
      }

      // 2. Perform payments flow
      if (paymentMethod === 'COD') {
        clearCart();
        router.push(`/tracking/${orderData.id}`);
      } else {
        // Online Gateway Sim (Stripe/Razorpay)
        const paymentEndpoint = paymentMethod === 'STRIPE' ? '/payments/stripe' : '/payments/razorpay';
        const payRes = await apiCall(paymentEndpoint, {
          method: 'POST',
          body: JSON.stringify({
            amount: getFinalTotal(),
            orderId: orderData.id,
          }),
        });

        if (payRes.ok) {
          clearCart();
          // Simulated Stripe checkout redirect or direct verify Razorpay
          alert(`Simulating secure online gateway. Completing ₹${getFinalTotal()} transaction...`);
          router.push(`/tracking/${orderData.id}`);
        } else {
          setError('Payment pre-authorization failed. Please try COD.');
        }
      }
    } catch (err) {
      console.error(err);
      setError(err.message || 'Error placement order');
    } finally {
      setSubmittingOrder(false);
    }
  };

  if (cartItems.length === 0) {
    return (
      <div className="min-h-screen flex flex-col bg-slate-50 dark:bg-slate-900 text-slate-800 dark:text-slate-200">
        <Navbar />
        <div className="flex-1 flex flex-col items-center justify-center py-20 text-center">
          <p className="text-slate-400 text-lg font-bold mb-4">Your cart is currently empty.</p>
          <button
            onClick={() => router.push('/')}
            className="bg-brand text-white text-sm font-bold px-6 py-2 rounded-xl transition"
          >
            Find food items
          </button>
        </div>
        <Footer />
      </div>
    );
  }

  return (
    <div className="min-h-screen flex flex-col bg-slate-50 dark:bg-slate-900 transition-colors duration-200">
      <Navbar />

      <main className="container mx-auto px-4 py-8 flex-1 flex flex-col lg:flex-row gap-8 max-w-6xl">
        {/* Left column: address and checkout forms */}
        <section className="flex-1 space-y-6">
          <h1 className="text-xl sm:text-2xl font-black text-slate-800 dark:text-slate-100">
            Secure Checkout
          </h1>

          {/* Delivery Address Box */}
          <div className="bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-3xl p-6 space-y-4 shadow-sm">
            <div className="flex items-center justify-between">
              <h2 className="text-sm sm:text-base font-black text-slate-800 dark:text-slate-100 flex items-center gap-1.5">
                <MapPin size={18} className="text-red-500" />
                Delivery Address
              </h2>
              {!showAddressForm && (
                <button
                  onClick={() => setShowAddressForm(true)}
                  className="text-red-500 hover:text-red-600 text-xs font-bold flex items-center gap-1"
                >
                  <Plus size={14} /> Add Address
                </button>
              )}
            </div>

            {/* List saved addresses */}
            {!showAddressForm && (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2">
                {addresses.length === 0 ? (
                  <p className="text-xs text-slate-400 font-bold col-span-2">
                    No addresses found. Please add a new delivery location.
                  </p>
                ) : (
                  addresses.map((addr) => (
                    <div
                      key={addr.id}
                      onClick={() => setSelectedAddressId(addr.id)}
                      className={`border rounded-2xl p-4 cursor-pointer relative transition-all ${
                        selectedAddressId === addr.id
                          ? 'border-red-500 bg-red-50/20 dark:bg-red-950/10'
                          : 'border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-750'
                      }`}
                    >
                      <span className="text-[10px] font-black uppercase bg-slate-100 dark:bg-slate-700 px-2 py-0.5 rounded text-slate-700 dark:text-slate-350">
                        {addr.title}
                      </span>
                      <p className="text-xs text-slate-600 dark:text-slate-300 mt-2 font-medium">
                        {addr.street}
                      </p>
                      <p className="text-[10px] text-slate-400 mt-0.5">
                        {addr.city}, {addr.postalCode}
                      </p>
                    </div>
                  ))
                )}
              </div>
            )}

            {/* Address Add form */}
            {showAddressForm && (
              <form onSubmit={handleAddAddress} className="space-y-3 pt-2">
                <div className="grid grid-cols-3 gap-2">
                  {['Home', 'Work', 'Other'].map((title) => (
                    <button
                      key={title}
                      type="button"
                      onClick={() => setAddressTitle(title)}
                      className={`py-1.5 rounded-xl text-xs font-bold border ${
                        addressTitle === title
                          ? 'bg-red-500 border-red-500 text-white'
                          : 'bg-white border-slate-200 dark:bg-slate-900 dark:border-slate-700 text-slate-600 dark:text-slate-300'
                      }`}
                    >
                      {title}
                    </button>
                  ))}
                </div>

                <div className="space-y-1">
                  <label className="text-[10px] font-bold text-slate-400 uppercase">Street Address</label>
                  <input
                    type="text"
                    value={addressStreet}
                    onChange={(e) => setAddressStreet(e.target.value)}
                    placeholder="e.g. Flat 102, HSR Residency"
                    className="w-full text-xs p-2.5 bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-xl focus:outline-none"
                    required
                  />
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div className="space-y-1">
                    <label className="text-[10px] font-bold text-slate-400 uppercase">Zip Code</label>
                    <input
                      type="text"
                      value={addressZip}
                      onChange={(e) => setAddressZip(e.target.value)}
                      placeholder="e.g. 560103"
                      className="w-full text-xs p-2.5 bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-xl focus:outline-none"
                      required
                    />
                  </div>
                  <div className="space-y-1">
                    <label className="text-[10px] font-bold text-slate-400 uppercase">City</label>
                    <input
                      type="text"
                      value={addressCity}
                      disabled
                      className="w-full text-xs p-2.5 bg-slate-100 dark:bg-slate-900/60 border border-slate-200 dark:border-slate-700 rounded-xl cursor-not-allowed"
                    />
                  </div>
                </div>

                <div className="flex gap-2 pt-2">
                  <button
                    type="button"
                    onClick={() => setShowAddressForm(false)}
                    className="flex-1 bg-slate-100 hover:bg-slate-200 dark:bg-slate-900 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-300 text-xs font-bold py-2 rounded-xl"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={addressLoading}
                    className="flex-1 bg-red-500 hover:bg-red-600 disabled:bg-slate-400 text-white text-xs font-bold py-2 rounded-xl flex items-center justify-center"
                  >
                    {addressLoading ? <Loader2 className="animate-spin" size={14} /> : 'Save Address'}
                  </button>
                </div>
              </form>
            )}

          </div>

          {/* Payment Method Selector */}
          <div className="bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-3xl p-6 space-y-4 shadow-sm">
            <h2 className="text-sm sm:text-base font-black text-slate-800 dark:text-slate-100 flex items-center gap-1.5">
              <CreditCard size={18} className="text-red-500" />
              Select Payment Method
            </h2>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-2">
              {[
                { id: 'COD', title: 'Cash on Delivery', desc: 'Pay rider in cash/UPI', icon: Banknote },
                { id: 'STRIPE', title: 'Stripe Gateway', desc: 'Secure card checkout', icon: CreditCard },
                { id: 'RAZORPAY', title: 'Razorpay Pay', desc: 'UPI, Netbanking, Card', icon: CreditCard },
              ].map((method) => {
                const Icon = method.icon;
                return (
                  <div
                    key={method.id}
                    onClick={() => setPaymentMethod(method.id)}
                    className={`border rounded-2xl p-4 cursor-pointer flex items-center gap-3 transition-all ${
                      paymentMethod === method.id
                        ? 'border-red-500 bg-red-50/20 dark:bg-red-950/10'
                        : 'border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-750'
                    }`}
                  >
                    <div className={`p-2 rounded-xl ${paymentMethod === method.id ? 'bg-red-500 text-white' : 'bg-slate-100 dark:bg-slate-700 text-slate-400'}`}>
                      <Icon size={18} />
                    </div>
                    <div>
                      <h4 className="text-xs font-bold text-slate-800 dark:text-slate-100 leading-tight">
                        {method.title}
                      </h4>
                      <p className="text-[10px] text-slate-400 mt-0.5">
                        {method.desc}
                      </p>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

        </section>

        {/* Right column: Cart overview & Billing details */}
        <aside className="w-full lg:w-96 shrink-0 space-y-6">
          <div className="bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-3xl p-6 shadow-sm flex flex-col space-y-5">
            
            <div>
              <h2 className="text-sm font-black text-slate-400 uppercase tracking-wider">
                Order Items Summary
              </h2>
              <span className="text-xs text-slate-500 dark:text-slate-400">
                From {restaurantName}
              </span>
            </div>

            {/* Cart Items list */}
            <div className="space-y-4 max-h-52 overflow-y-auto pr-1">
              {cartItems.map((item) => (
                <div key={item.id} className="flex justify-between items-start text-xs font-medium">
                  <div className="space-y-0.5">
                    <h4 className="text-slate-800 dark:text-slate-200 font-bold">{item.name}</h4>
                    <p className="text-[10px] text-slate-400">₹{item.price} x {item.quantity}</p>
                  </div>
                  <span className="font-bold text-slate-800 dark:text-slate-100">
                    ₹{item.price * item.quantity}
                  </span>
                </div>
              ))}
            </div>

            {/* Coupon Application block */}
            <div className="pt-4 border-t border-slate-150 dark:border-slate-700 space-y-2">
              <div className="flex gap-2">
                <div className="relative flex-1">
                  <span className="absolute inset-y-0 left-0 pl-3 flex items-center text-slate-400">
                    <Tag size={14} />
                  </span>
                  <input
                    type="text"
                    value={couponCode}
                    onChange={(e) => setCouponCode(e.target.value)}
                    placeholder="Enter Coupon (e.g. SOMATO50)"
                    disabled={!!appliedCoupon}
                    className="w-full pl-8 pr-3 py-2 bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-xl text-xs focus:outline-none uppercase"
                  />
                </div>
                {appliedCoupon ? (
                  <button
                    onClick={() => {
                      setAppliedCoupon(null);
                      setCouponCode('');
                    }}
                    className="bg-slate-100 hover:bg-slate-200 dark:bg-slate-700 dark:hover:bg-slate-650 text-slate-600 dark:text-slate-300 text-xs font-bold px-3 py-2 rounded-xl transition"
                  >
                    Remove
                  </button>
                ) : (
                  <button
                    onClick={handleApplyCoupon}
                    className="bg-slate-800 hover:bg-slate-950 text-white text-xs font-bold px-4 py-2 rounded-xl transition"
                  >
                    Apply
                  </button>
                )}
              </div>
              
              {couponError && <p className="text-[10px] text-red-500 font-bold pl-1">{couponError}</p>}
              {appliedCoupon && (
                <p className="text-[10px] text-green-600 dark:text-green-400 font-bold pl-1">
                  🎉 {appliedCoupon.code} applied successfully!
                </p>
              )}
            </div>

            {/* Billing breakdown */}
            <div className="pt-4 border-t border-slate-150 dark:border-slate-700 space-y-2.5 text-xs font-bold">
              <div className="flex justify-between text-slate-500">
                <span>Subtotal</span>
                <span>₹{getSubtotal()}</span>
              </div>
              {appliedCoupon && (
                <div className="flex justify-between text-green-600 dark:text-green-400">
                  <span>Promo Discount ({appliedCoupon.discountValue}{appliedCoupon.discountType === 'PERCENTAGE' ? '%' : ' OFF'})</span>
                  <span>- ₹{getDiscountAmount()}</span>
                </div>
              )}
              <div className="flex justify-between text-slate-500">
                <span>Delivery Fee</span>
                <span>₹{deliveryFee}</span>
              </div>
              
              <div className="flex justify-between text-sm sm:text-base font-black text-slate-800 dark:text-slate-100 pt-2.5 border-t border-slate-100 dark:border-slate-700/60">
                <span>Grand Total</span>
                <span className="text-red-500">₹{getFinalTotal()}</span>
              </div>
            </div>

            {error && (
              <div className="bg-red-50 dark:bg-red-950/20 text-red-500 dark:text-red-400 text-[11px] p-3 rounded-xl border border-red-200 dark:border-red-900/30">
                {error}
              </div>
            )}

            {/* Place Order Button */}
            <button
              onClick={handlePlaceOrder}
              disabled={submittingOrder}
              className="w-full flex items-center justify-center gap-2 bg-brand hover:bg-brand-hover disabled:bg-slate-400 text-white font-bold py-3 px-4 rounded-xl shadow-lg shadow-red-500/25 active:scale-98 transition-all duration-200"
            >
              {submittingOrder ? (
                <Loader2 className="animate-spin" size={18} />
              ) : (
                `Place Order • ₹${getFinalTotal()}`
              )}
            </button>

            <div className="flex items-center justify-center gap-1.5 text-[10px] text-slate-400 text-center pt-2">
              <ShieldCheck size={14} className="text-emerald-500" />
              100% Secure Encrypted Transactions
            </div>

          </div>
        </aside>
      </main>

      <Footer />
    </div>
  );
}
