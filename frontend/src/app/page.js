'use client';

import React, { useState, useEffect } from 'react';
import Navbar from '@/components/Navbar';
import Footer from '@/components/Footer';
import { useAuth } from '@/context/AuthContext';
import { Search, SlidersHorizontal, Star, Clock, MapPin, Bike, Sparkles, AlertCircle, RefreshCw } from 'lucide-react';
import { useRouter } from 'next/navigation';

export default function HomePage() {
  const { user, apiCall } = useAuth();
  const router = useRouter();

  // Search/Filters states
  const [restaurants, setRestaurants] = useState([]);
  const [recommendations, setRecommendations] = useState([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [activeCategory, setActiveCategory] = useState('');
  const [filterRating, setFilterRating] = useState('');
  const [filterVeg, setFilterVeg] = useState(false);
  const [filterTime, setFilterTime] = useState('');
  const [filterDistance, setFilterDistance] = useState('');
  const [sortBy, setSortBy] = useState('rating'); // 'rating' or 'price' or 'time'

  const [loading, setLoading] = useState(true);
  const [recLoading, setRecLoading] = useState(false);
  const [error, setError] = useState('');

  // Categories list
  const categories = [
    { name: 'Pizza', image: 'https://images.unsplash.com/photo-1513104890138-7c749659a591?w=120&h=120&fit=crop' },
    { name: 'Biryani', image: 'https://images.unsplash.com/photo-1585938338392-50a59970d2ee?w=120&h=120&fit=crop' },
    { name: 'North Indian', image: 'https://images.unsplash.com/photo-1603894584373-5ac82b2ae398?w=120&h=120&fit=crop' },
    { name: 'South Indian', image: 'https://images.unsplash.com/photo-1668236543090-82eba5ee5976?w=120&h=120&fit=crop' },
    { name: 'Fast Food', image: 'https://images.unsplash.com/photo-1568901346375-23c9450c58cd?w=120&h=120&fit=crop' },
    { name: 'Desserts', image: 'https://images.unsplash.com/photo-1606313564200-e75d5e30476c?w=120&h=120&fit=crop' },
    { name: 'Beverages', image: 'https://images.unsplash.com/photo-1514432324607-a09d9b4aefdd?w=120&h=120&fit=crop' }
  ];

  const fetchRestaurants = async () => {
    setLoading(true);
    try {
      let query = `?search=${searchQuery || activeCategory}`;
      if (filterRating) query += `&rating=${filterRating}`;
      if (filterVeg) query += `&veg=true`;
      if (filterTime) query += `&delivery_time=${filterTime}`;
      if (filterDistance) query += `&distance=${filterDistance}`;

      // Default user location proxies (Bangalore)
      query += `&lat=12.9279&lng=77.6801`;

      const res = await fetch(`http://localhost:5000/api/customer/restaurants${query}`);
      if (!res.ok) throw new Error('Failed to fetch restaurants');
      let data = await res.ok ? await res.json() : [];
      
      // Sort data client-side for immediate response
      if (sortBy === 'rating') {
        data.sort((a, b) => b.rating - a.rating);
      } else if (sortBy === 'price') {
        data.sort((a, b) => a.deliveryFeeBase - b.deliveryFeeBase);
      } else if (sortBy === 'time') {
        data.sort((a, b) => a.deliveryTimeEst - b.deliveryTimeEst);
      }

      setRestaurants(data);
    } catch (err) {
      console.error(err);
      setError('Could not load restaurant listings. Please ensure server is running.');
    } finally {
      setLoading(false);
    }
  };

  const fetchRecommendations = async () => {
    if (!user || user.role !== 'CUSTOMER') return;
    setRecLoading(true);
    try {
      const res = await apiCall('/customer/recommendations');
      if (res.ok) {
        const data = await res.json();
        setRecommendations(data);
      }
    } catch (err) {
      console.error('Error fetching recommendations:', err);
    } finally {
      setRecLoading(false);
    }
  };

  useEffect(() => {
    fetchRestaurants();
  }, [searchQuery, activeCategory, filterRating, filterVeg, filterTime, filterDistance, sortBy]);

  useEffect(() => {
    fetchRecommendations();
  }, [user]);

  const handleClearFilters = () => {
    setSearchQuery('');
    setActiveCategory('');
    setFilterRating('');
    setFilterVeg(false);
    setFilterTime('');
    setFilterDistance('');
    setSortBy('rating');
  };

  return (
    <div className="min-h-screen flex flex-col bg-slate-50 dark:bg-slate-900 transition-colors duration-200">
      <Navbar />

      {/* Hero Section */}
      <section className="relative w-full h-[280px] sm:h-[340px] flex flex-col justify-center items-center px-4 overflow-hidden bg-gradient-to-r from-red-600 to-rose-500 text-white">
        <div className="absolute inset-0 opacity-10 bg-[url('https://images.unsplash.com/photo-1504674900247-0877df9cc836?w=1200')] bg-cover bg-center mix-blend-overlay"></div>
        
        <div className="relative text-center max-w-2xl w-full z-10 space-y-4">
          <h1 className="text-3xl sm:text-5xl font-black tracking-tight animate-fade-in">
            Find the Best Food in Bangalore
          </h1>
          <p className="text-white/90 text-sm sm:text-lg font-medium">
            Discover restaurants, cuisines, and local street eats delivered to your doorstep.
          </p>

          {/* Large search input */}
          <div className="relative max-w-xl mx-auto w-full pt-2">
            <span className="absolute inset-y-0 left-0 pl-4.5 flex items-center text-slate-400">
              <Search size={20} />
            </span>
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => {
                setActiveCategory('');
                setSearchQuery(e.target.value);
              }}
              placeholder="Search restaurant names, cuisines or dishes..."
              className="w-full pl-12 pr-4 py-3.5 bg-white dark:bg-slate-800 border-none rounded-2xl text-slate-800 dark:text-slate-100 placeholder-slate-400 shadow-xl focus:outline-none focus:ring-2 focus:ring-red-400 transition-all text-sm sm:text-base"
            />
          </div>
        </div>
      </section>

      {/* AI Recommendations Section */}
      {user && user.role === 'CUSTOMER' && recommendations.length > 0 && (
        <section className="container mx-auto px-4 py-8 animate-slide-up">
          <div className="flex items-center gap-2 mb-5">
            <div className="bg-amber-100 dark:bg-amber-950/30 p-1.5 rounded-lg text-amber-600 dark:text-amber-400">
              <Sparkles size={20} className="animate-bounce-subtle" />
            </div>
            <h2 className="text-xl sm:text-2xl font-black text-slate-800 dark:text-slate-100">
              AI-Powered Recommendations for You
            </h2>
          </div>

          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-4">
            {recommendations.map((item) => (
              <div
                key={item.id}
                onClick={() => router.push(`/restaurant/${item.restaurantId}`)}
                className="bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700/60 rounded-2xl p-3 flex flex-col cursor-pointer food-card-hover"
              >
                <img
                  src={item.imageUrl || 'https://images.unsplash.com/photo-1546069901-ba9599a7e63c?w=200'}
                  alt={item.name}
                  className="w-full h-28 object-cover rounded-xl mb-2.5"
                />
                <span className={`text-[9px] font-bold px-2 py-0.5 rounded-full w-fit mb-1.5 ${
                  item.isVeg ? 'bg-green-50 text-green-700 dark:bg-green-950/30 dark:text-green-400' : 'bg-red-50 text-red-700 dark:bg-red-950/30 dark:text-red-400'
                }`}>
                  {item.isVeg ? 'Veg' : 'Non-Veg'}
                </span>
                <h3 className="text-xs font-bold text-slate-800 dark:text-slate-100 line-clamp-1">
                  {item.name}
                </h3>
                <p className="text-[10px] text-slate-400 line-clamp-1 mb-2">
                  {item.restaurant?.name || 'Restaurant'}
                </p>
                <p className="text-xs font-black text-red-500 mt-auto">
                  ₹{item.price}
                </p>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* Main Browse Grid */}
      <main className="container mx-auto px-4 py-8 flex-1">
        
        {/* Quick Cuisines */}
        <div className="mb-10">
          <h2 className="text-xl sm:text-2xl font-black text-slate-800 dark:text-slate-100 mb-5">
            Inspiration for your first order
          </h2>
          <div className="flex gap-4 overflow-x-auto pb-4 snap-x">
            {categories.map((cat) => (
              <button
                key={cat.name}
                onClick={() => {
                  setSearchQuery('');
                  setActiveCategory(activeCategory === cat.name ? '' : cat.name);
                }}
                className={`flex-shrink-0 flex flex-col items-center gap-2.5 text-center snap-start ${
                  activeCategory === cat.name ? 'scale-105 font-bold' : ''
                }`}
              >
                <div className={`w-16 h-16 sm:w-20 sm:h-20 rounded-full overflow-hidden border-2 transition-all duration-200 ${
                  activeCategory === cat.name ? 'border-red-500 scale-105 shadow-md' : 'border-transparent'
                }`}>
                  <img src={cat.image} alt={cat.name} className="w-full h-full object-cover" />
                </div>
                <span className="text-xs sm:text-sm text-slate-700 dark:text-slate-300">
                  {cat.name}
                </span>
              </button>
            ))}
          </div>
        </div>

        {/* Filter Controls Row */}
        <div className="flex flex-col gap-4 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-2xl p-4 mb-8 shadow-sm">
          
          <div className="flex flex-wrap items-center justify-between gap-4">
            
            <div className="flex flex-wrap items-center gap-2.5">
              <span className="text-slate-500 dark:text-slate-400 text-xs font-bold flex items-center gap-1.5 uppercase pl-1">
                <SlidersHorizontal size={14} />
                Filters
              </span>

              {/* Rating selection */}
              <select
                value={filterRating}
                onChange={(e) => setFilterRating(e.target.value)}
                className="bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-xs font-semibold px-3 py-1.5 rounded-xl text-slate-700 dark:text-slate-300 focus:outline-none focus:ring-1 focus:ring-red-400"
              >
                <option value="">Rating (Any)</option>
                <option value="4.5">4.5+ Gold</option>
                <option value="4.0">4.0+ Top</option>
                <option value="3.5">3.5+ Good</option>
              </select>

              {/* Veg toggle */}
              <button
                onClick={() => setFilterVeg(!filterVeg)}
                className={`text-xs font-bold px-3 py-1.5 rounded-xl border transition-all ${
                  filterVeg
                    ? 'bg-green-50 border-green-500 text-green-700 dark:bg-green-950/30 dark:text-green-400'
                    : 'bg-slate-50 border-slate-200 dark:bg-slate-900 dark:border-slate-700 text-slate-700 dark:text-slate-300'
                }`}
              >
                Pure Veg
              </button>

              {/* Delivery Time select */}
              <select
                value={filterTime}
                onChange={(e) => setFilterTime(e.target.value)}
                className="bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-xs font-semibold px-3 py-1.5 rounded-xl text-slate-700 dark:text-slate-300 focus:outline-none focus:ring-1 focus:ring-red-400"
              >
                <option value="">Delivery Time (Any)</option>
                <option value="20">Under 20 mins</option>
                <option value="30">Under 30 mins</option>
                <option value="45">Under 45 mins</option>
              </select>

              {/* Distance select */}
              <select
                value={filterDistance}
                onChange={(e) => setFilterDistance(e.target.value)}
                className="bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-xs font-semibold px-3 py-1.5 rounded-xl text-slate-700 dark:text-slate-300 focus:outline-none focus:ring-1 focus:ring-red-400"
              >
                <option value="">Distance (Any)</option>
                <option value="1">Within 1 km</option>
                <option value="2">Within 2 km</option>
                <option value="5">Within 5 km</option>
              </select>
            </div>

            {/* Sorting selection */}
            <div className="flex items-center gap-2">
              <span className="text-slate-400 text-xs font-medium">Sort by</span>
              <select
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value)}
                className="bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-xs font-bold px-3 py-1.5 rounded-xl text-slate-700 dark:text-slate-300 focus:outline-none focus:ring-1 focus:ring-red-400"
              >
                <option value="rating">Rating: High to Low</option>
                <option value="price">Delivery Fee: Low to High</option>
                <option value="time">Delivery Time: Fast First</option>
              </select>

              {/* Reset button */}
              {(searchQuery || activeCategory || filterRating || filterVeg || filterTime || filterDistance) && (
                <button
                  onClick={handleClearFilters}
                  className="p-1.5 text-slate-400 hover:text-red-500 hover:bg-slate-100 dark:hover:bg-slate-700 rounded-full transition"
                  title="Clear All Filters"
                >
                  <RefreshCw size={14} />
                </button>
              )}
            </div>

          </div>
        </div>

        {/* Restaurant Listings Grid */}
        {loading ? (
          <div className="flex flex-col items-center justify-center py-20 space-y-3">
            <div className="animate-spin rounded-full h-10 w-10 border-4 border-red-500 border-t-transparent"></div>
            <p className="text-slate-500 text-sm font-medium">Retrieving active restaurants...</p>
          </div>
        ) : error ? (
          <div className="max-w-md mx-auto text-center py-16 bg-white dark:bg-slate-800 rounded-3xl p-8 border border-slate-200 dark:border-slate-700">
            <AlertCircle size={40} className="mx-auto text-red-500 mb-3" />
            <h3 className="text-lg font-black text-slate-800 dark:text-slate-100 mb-1">Could not reach backend</h3>
            <p className="text-xs text-slate-500 dark:text-slate-400 mb-4">{error}</p>
            <button
              onClick={fetchRestaurants}
              className="bg-slate-800 hover:bg-slate-900 text-white text-xs font-bold px-4 py-2 rounded-xl transition"
            >
              Retry Connection
            </button>
          </div>
        ) : restaurants.length === 0 ? (
          <div className="text-center py-20">
            <p className="text-slate-400 text-lg font-bold">No restaurants found matching your criteria.</p>
            <button
              onClick={handleClearFilters}
              className="text-brand font-bold text-sm underline mt-2"
            >
              Clear filters and view all
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6 animate-fade-in">
            {restaurants.map((rest) => (
              <div
                key={rest.id}
                onClick={() => router.push(`/restaurant/${rest.id}`)}
                className="bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-3xl overflow-hidden cursor-pointer shadow-sm food-card-hover flex flex-col"
              >
                
                {/* Banner image */}
                <div className="relative h-48 w-full bg-slate-100">
                  <img
                    src={rest.bannerUrl || 'https://images.unsplash.com/photo-1552566626-52f8b828add9?w=400'}
                    alt={rest.name}
                    className="w-full h-full object-cover"
                  />
                  <div className="absolute top-4 left-4 flex gap-1.5">
                    {rest.isVeg && (
                      <span className="bg-green-600 text-white text-[9px] font-black uppercase px-2.5 py-1 rounded-full shadow-md">
                        Veg
                      </span>
                    )}
                    {rest.isNonVeg && (
                      <span className="bg-red-600 text-white text-[9px] font-black uppercase px-2.5 py-1 rounded-full shadow-md">
                        Non-Veg
                      </span>
                    )}
                  </div>
                  <div className="absolute bottom-4 right-4 bg-white/95 dark:bg-slate-850/95 backdrop-blur px-2.5 py-1 rounded-lg text-slate-800 dark:text-white text-xs font-black flex items-center gap-1 shadow-md">
                    <Star size={14} className="fill-amber-400 text-amber-400" />
                    {rest.rating} ({rest.ratingCount})
                  </div>
                </div>

                {/* Information Card content */}
                <div className="p-5 flex-1 flex flex-col space-y-3">
                  <div className="space-y-1">
                    <h3 className="text-lg font-black text-slate-800 dark:text-slate-100 leading-tight line-clamp-1">
                      {rest.name}
                    </h3>
                    <p className="text-xs text-slate-400 line-clamp-1">
                      {rest.cuisineTypes.join(', ')}
                    </p>
                  </div>
                  
                  <p className="text-xs text-slate-500 dark:text-slate-400 line-clamp-2">
                    {rest.description}
                  </p>

                  <div className="pt-3 border-t border-slate-100 dark:border-slate-700/60 flex items-center justify-between text-[11px] text-slate-500 dark:text-slate-400 font-bold mt-auto">
                    <span className="flex items-center gap-1">
                      <Clock size={14} className="text-slate-400" />
                      {rest.deliveryTimeEst} mins
                    </span>
                    <span className="flex items-center gap-1">
                      <MapPin size={14} className="text-slate-400" />
                      {rest.distanceEst} km away
                    </span>
                    <span className="flex items-center gap-1 text-slate-700 dark:text-slate-300 font-black">
                      <Bike size={14} className="text-red-500" />
                      ₹{rest.deliveryFeeBase} delivery
                    </span>
                  </div>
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
