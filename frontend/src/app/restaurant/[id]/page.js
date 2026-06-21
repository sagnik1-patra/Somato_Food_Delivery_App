'use client';

import React, { useState, useEffect, use } from 'react';
import Navbar from '@/components/Navbar';
import Footer from '@/components/Footer';
import { useCart } from '@/context/CartContext';
import { useAuth } from '@/context/AuthContext';
import { Star, Clock, MapPin, Bike, Sparkles, Plus, Minus, ArrowRight, AlertTriangle } from 'lucide-react';
import { useRouter } from 'next/navigation';

export default function RestaurantDetailPage({ params: paramsPromise }) {
  const params = use(paramsPromise);
  const { id: restaurantId } = params;
  
  const { cartItems, addToCart, updateQuantity, clearCart, getSubtotal } = useCart();
  const { user } = useAuth();
  const router = useRouter();

  const [restaurant, setRestaurant] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [activeCategory, setActiveCategory] = useState('All');
  
  // Conflict modal state
  const [conflictOpen, setConflictOpen] = useState(false);
  const [pendingItem, setPendingItem] = useState(null);

  const fetchRestaurant = async () => {
    try {
      const res = await fetch(`http://localhost:5000/api/customer/restaurants/${restaurantId}`);
      if (!res.ok) throw new Error('Restaurant not found');
      const data = await res.json();
      setRestaurant(data);
    } catch (err) {
      console.error(err);
      setError('Could not load restaurant information.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchRestaurant();
  }, [restaurantId]);

  if (loading) {
    return (
      <div className="min-h-screen flex flex-col bg-slate-50 dark:bg-slate-900 text-slate-800 dark:text-slate-200">
        <Navbar />
        <div className="flex-1 flex flex-col items-center justify-center py-20 space-y-3">
          <div className="animate-spin rounded-full h-10 w-10 border-4 border-red-500 border-t-transparent"></div>
          <p className="text-slate-500 text-sm font-medium">Loading restaurant and menu...</p>
        </div>
        <Footer />
      </div>
    );
  }

  if (error || !restaurant) {
    return (
      <div className="min-h-screen flex flex-col bg-slate-50 dark:bg-slate-900 text-slate-800 dark:text-slate-200">
        <Navbar />
        <div className="flex-1 flex flex-col items-center justify-center py-20 text-center">
          <p className="text-slate-400 text-lg font-bold mb-4">{error || 'Restaurant not found'}</p>
          <button
            onClick={() => router.push('/')}
            className="bg-brand text-white text-sm font-bold px-6 py-2 rounded-xl transition"
          >
            Back to listings
          </button>
        </div>
        <Footer />
      </div>
    );
  }

  // Get categories from menu items
  const menuCategories = ['All', ...new Set(restaurant.menuItems.map((item) => item.category))];

  // Filter menu items
  const filteredItems = activeCategory === 'All'
    ? restaurant.menuItems
    : restaurant.menuItems.filter((item) => item.category === activeCategory);

  const handleAddItem = (item) => {
    if (!user) {
      router.push('/login');
      return;
    }
    if (user.role !== 'CUSTOMER') {
      alert('Only customers can add items to the cart');
      return;
    }

    const res = addToCart(item, {
      id: restaurant.id,
      name: restaurant.name,
      deliveryFeeBase: restaurant.deliveryFeeBase,
    });

    if (res && res.conflict) {
      setPendingItem(item);
      setConflictOpen(true);
    }
  };

  const handleResolveConflict = () => {
    clearCart();
    addToCart(pendingItem, {
      id: restaurant.id,
      name: restaurant.name,
      deliveryFeeBase: restaurant.deliveryFeeBase,
    });
    setConflictOpen(false);
    setPendingItem(null);
  };

  // Check if item is already in cart to display count
  const getItemCartQuantity = (itemId) => {
    const cartItem = cartItems.find((item) => item.id === itemId);
    return cartItem ? cartItem.quantity : 0;
  };

  return (
    <div className="min-h-screen flex flex-col bg-slate-50 dark:bg-slate-900 transition-colors duration-200">
      <Navbar />

      {/* Restaurant Header Banner */}
      <section className="relative w-full h-[220px] sm:h-[300px] overflow-hidden">
        <img
          src={restaurant.bannerUrl || 'https://images.unsplash.com/photo-1552566626-52f8b828add9?w=1200'}
          alt={restaurant.name}
          className="w-full h-full object-cover"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/40 to-transparent"></div>
        <div className="absolute bottom-6 left-0 w-full text-white px-4 sm:px-8">
          <div className="container mx-auto space-y-2">
            <h1 className="text-2xl sm:text-4xl font-black tracking-tight">{restaurant.name}</h1>
            <p className="text-white/80 text-xs sm:text-sm line-clamp-1">{restaurant.cuisineTypes.join(', ')}</p>
            <p className="text-white/70 text-xs line-clamp-2 max-w-2xl">{restaurant.description}</p>
          </div>
        </div>
      </section>

      {/* Quick Details Row */}
      <section className="bg-white dark:bg-slate-800 border-b border-slate-200 dark:border-slate-700/80 transition-colors py-4 px-4">
        <div className="container mx-auto flex flex-wrap items-center gap-6 text-xs sm:text-sm text-slate-600 dark:text-slate-300 font-semibold">
          <div className="flex items-center gap-1.5 bg-red-50 dark:bg-red-950/20 text-red-600 dark:text-red-400 px-3 py-1.5 rounded-xl font-black">
            <Star size={16} className="fill-red-500 text-red-500" />
            {restaurant.rating} ({restaurant.ratingCount}+ ratings)
          </div>
          <div className="flex items-center gap-1.5">
            <Clock size={16} className="text-slate-400" />
            Est. Delivery Time: {restaurant.deliveryTimeEst} mins
          </div>
          <div className="flex items-center gap-1.5">
            <MapPin size={16} className="text-slate-400" />
            Distance: {restaurant.distanceEst} km
          </div>
          <div className="flex items-center gap-1.5 text-slate-800 dark:text-slate-200 font-bold">
            <Bike size={16} className="text-red-500" />
            ₹{restaurant.deliveryFeeBase} Delivery Fee
          </div>
        </div>
      </section>

      {/* Menu / Body Layout */}
      <main className="container mx-auto px-4 py-8 flex-1 flex flex-col md:flex-row gap-8">
        
        {/* Left Side: Categories sidebar */}
        <aside className="w-full md:w-56 shrink-0 flex md:flex-col gap-2 overflow-x-auto md:overflow-x-visible pb-3 md:pb-0 scrollbar-none">
          <span className="hidden md:inline text-[10px] font-bold text-slate-400 dark:text-slate-500 uppercase tracking-wider pl-2 mb-2">
            Categories
          </span>
          {menuCategories.map((cat) => (
            <button
              key={cat}
              onClick={() => setActiveCategory(cat)}
              className={`flex-shrink-0 md:w-full text-left px-4 py-2.5 rounded-xl text-xs sm:text-sm font-bold transition-all border ${
                activeCategory === cat
                  ? 'bg-red-50 border-red-200 text-red-600 dark:bg-red-950/30 dark:border-red-900/40 dark:text-red-400'
                  : 'bg-white dark:bg-slate-800 border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-400 hover:bg-slate-50'
              }`}
            >
              {cat}
            </button>
          ))}
        </aside>

        {/* Right Side: Menu Items Grid */}
        <section className="flex-1 space-y-6">
          <h2 className="text-lg sm:text-xl font-black text-slate-800 dark:text-slate-100 pl-1">
            {activeCategory} Menu Items ({filteredItems.length})
          </h2>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            {filteredItems.map((item) => {
              const q = getItemCartQuantity(item.id);
              return (
                <div
                  key={item.id}
                  className="bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700/80 rounded-2xl p-4 flex gap-4 transition-all"
                >
                  {/* Left: details */}
                  <div className="flex-1 flex flex-col justify-between">
                    <div className="space-y-1">
                      <div className="flex items-center gap-2">
                        <span className={`w-3.5 h-3.5 flex items-center justify-center border-2 rounded ${
                          item.isVeg ? 'border-green-500' : 'border-red-500'
                        }`} title={item.isVeg ? 'Veg' : 'Non-Veg'}>
                          <span className={`w-1.5 h-1.5 rounded-full ${
                            item.isVeg ? 'bg-green-500' : 'bg-red-500'
                          }`} />
                        </span>
                        <span className="text-[10px] text-slate-400 dark:text-slate-500 font-bold uppercase tracking-wider">
                          {item.category}
                        </span>
                      </div>
                      <h3 className="text-sm sm:text-base font-black text-slate-800 dark:text-slate-100">
                        {item.name}
                      </h3>
                      <p className="text-xs text-slate-500 dark:text-slate-400 line-clamp-2">
                        {item.description}
                      </p>
                    </div>

                    <p className="text-sm sm:text-base font-black text-slate-800 dark:text-slate-100 mt-2">
                      ₹{item.price}
                    </p>
                  </div>

                  {/* Right: image and Add controls */}
                  <div className="relative w-28 h-28 sm:w-32 sm:h-32 shrink-0">
                    <img
                      src={item.imageUrl || 'https://images.unsplash.com/photo-1546069901-ba9599a7e63c?w=300'}
                      alt={item.name}
                      className="w-full h-full object-cover rounded-xl border border-slate-100 dark:border-slate-700"
                    />
                    <div className="absolute -bottom-2 left-1/2 -translate-x-1/2 shadow-lg">
                      {q > 0 ? (
                        <div className="flex items-center bg-red-600 text-white rounded-xl py-1 px-2.5 gap-2.5 font-bold text-sm">
                          <button onClick={() => updateQuantity(item.id, q - 1)} className="hover:scale-110 active:scale-90">
                            <Minus size={14} />
                          </button>
                          <span>{q}</span>
                          <button onClick={() => updateQuantity(item.id, q + 1)} className="hover:scale-110 active:scale-90">
                            <Plus size={14} />
                          </button>
                        </div>
                      ) : (
                        <button
                          onClick={() => handleAddItem(item)}
                          className="bg-white dark:bg-slate-700 text-red-600 dark:text-red-400 border border-red-200 dark:border-slate-650 hover:bg-red-50 dark:hover:bg-slate-600 font-bold px-4 py-1.5 rounded-xl text-xs uppercase tracking-wider flex items-center gap-1 active:scale-95 transition-all"
                        >
                          <Plus size={12} />
                          Add
                        </button>
                      )}
                    </div>
                  </div>

                </div>
              );
            })}
          </div>
        </section>
      </main>

      {/* Floating Bottom Cart Bar */}
      {cartItems.length > 0 && user && user.role === 'CUSTOMER' && (
        <div className="sticky bottom-0 z-40 w-full bg-white dark:bg-slate-900 border-t border-slate-200 dark:border-slate-800 shadow-xl py-4 px-4 animate-slide-up">
          <div className="container mx-auto flex items-center justify-between">
            <div>
              <p className="text-xs text-slate-400 dark:text-slate-500 font-bold uppercase tracking-wider">
                Cart Items Summary
              </p>
              <h4 className="text-sm font-black text-slate-800 dark:text-slate-100">
                {cartItems.reduce((sum, item) => sum + item.quantity, 0)} Items Added • <span className="text-red-500">₹{getSubtotal()}</span>
              </h4>
            </div>

            <button
              onClick={() => router.push('/checkout')}
              className="bg-brand hover:bg-brand-hover text-white text-xs sm:text-sm font-bold py-2.5 px-5 rounded-xl flex items-center gap-1.5 shadow-md shadow-red-500/20 active:scale-95 transition-all"
            >
              Proceed to checkout
              <ArrowRight size={16} />
            </button>
          </div>
        </div>
      )}

      {/* Restaurant Conflict Confirmation Dialog */}
      {conflictOpen && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-3xl p-6 max-w-md w-full shadow-2xl space-y-4 animate-scale-up">
            <div className="flex gap-3">
              <div className="bg-amber-100 text-amber-600 p-2 rounded-2xl h-10 w-10 shrink-0 flex items-center justify-center">
                <AlertTriangle size={20} />
              </div>
              <div className="space-y-1">
                <h3 className="text-base sm:text-lg font-black text-slate-800 dark:text-slate-100">
                  Replace items in cart?
                </h3>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  You already have items in your cart from another restaurant. Your cart can only contain items from one restaurant at a time.
                </p>
              </div>
            </div>

            <div className="flex justify-end gap-2.5 pt-2">
              <button
                onClick={() => {
                  setConflictOpen(false);
                  setPendingItem(null);
                }}
                className="bg-slate-100 hover:bg-slate-200 dark:bg-slate-900/60 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-300 font-bold px-4 py-2 rounded-xl text-xs transition"
              >
                Cancel
              </button>
              <button
                onClick={handleResolveConflict}
                className="bg-brand hover:bg-brand-hover text-white font-bold px-4 py-2 rounded-xl text-xs shadow-md shadow-red-500/10 transition"
              >
                Clear Cart & Add
              </button>
            </div>
          </div>
        </div>
      )}

      <Footer />
    </div>
  );
}
