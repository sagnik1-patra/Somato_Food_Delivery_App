'use client';

import React, { useState, useEffect } from 'react';
import Navbar from '@/components/Navbar';
import Footer from '@/components/Footer';
import { useAuth } from '@/context/AuthContext';
import { ShoppingBag, ChevronRight, Compass, Users, Check, X, ShieldAlert, Award, FileText, AlertTriangle, Plus, Trash2, Edit3, DollarSign, ListOrdered, BarChart2 } from 'lucide-react';
import { io } from 'socket.io-client';

export default function RestaurantPartnerDashboard() {
  const { user, apiCall } = useAuth();
  
  // Dashboard navigation tab
  const [activeTab, setActiveTab] = useState('orders'); // 'orders' or 'menu' or 'profile' or 'analytics'

  // Restaurant details states
  const [restaurant, setRestaurant] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  // Forms states (Restaurant signup)
  const [restName, setRestName] = useState('');
  const [restDesc, setRestDesc] = useState('');
  const [restAddr, setRestAddr] = useState('');
  const [restCity, setRestCity] = useState('Bangalore');
  const [restCuisines, setRestCuisines] = useState('');
  const [restIsVeg, setRestIsVeg] = useState(false);
  const [restIsNonVeg, setRestIsNonVeg] = useState(true);
  const [restLogo, setRestLogo] = useState('');
  const [restBanner, setRestBanner] = useState('');

  // Orders list
  const [orders, setOrders] = useState([]);
  
  // Menu list & CRUD form
  const [menuItems, setMenuItems] = useState([]);
  const [showMenuForm, setShowMenuForm] = useState(false);
  const [menuItemId, setMenuItemId] = useState(null); // set if editing
  const [itemName, setItemName] = useState('');
  const [itemDesc, setItemDesc] = useState('');
  const [itemPrice, setItemPrice] = useState('');
  const [itemCategory, setItemCategory] = useState('Mains');
  const [itemIsVeg, setItemIsVeg] = useState(true);
  const [itemImg, setItemImg] = useState('');

  // Analytics states
  const [analytics, setAnalytics] = useState(null);

  const fetchRestaurantProfile = async () => {
    try {
      const res = await apiCall('/restaurant/profile');
      if (res.ok) {
        const data = await res.json();
        setRestaurant(data);
        fetchOrders();
        fetchMenu();
        fetchAnalytics();
      } else {
        setRestaurant(null);
      }
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const fetchOrders = async () => {
    try {
      const res = await apiCall('/restaurant/orders');
      if (res.ok) {
        const data = await res.json();
        setOrders(data);
      }
    } catch (err) {
      console.error(err);
    }
  };

  const fetchMenu = async () => {
    try {
      const res = await apiCall('/restaurant/menu');
      if (res.ok) {
        const data = await res.json();
        setMenuItems(data);
      }
    } catch (err) {
      console.error(err);
    }
  };

  const fetchAnalytics = async () => {
    try {
      const res = await apiCall('/restaurant/analytics');
      if (res.ok) {
        const data = await res.json();
        setAnalytics(data);
      }
    } catch (err) {
      console.error(err);
    }
  };

  useEffect(() => {
    if (user && user.role === 'RESTAURANT') {
      fetchRestaurantProfile();
    }
  }, [user]);

  // WebSocket Live alerts for incoming orders
  useEffect(() => {
    if (!restaurant) return;
    const socket = io('http://localhost:5000');
    socket.emit('join_restaurant', restaurant.id);

    socket.on('new_order_received', (order) => {
      alert(`🔔 New Order Received! Order ID: #${order.id.slice(0, 8)}`);
      fetchOrders();
      fetchAnalytics();
    });

    return () => {
      socket.disconnect();
    };
  }, [restaurant]);

  // Handle restaurant register
  const handleRegisterRestaurant = async (e) => {
    e.preventDefault();
    if (!restName || !restAddr) return;
    setLoading(true);
    try {
      const res = await apiCall('/restaurant/register', {
        method: 'POST',
        body: JSON.stringify({
          name: restName,
          description: restDesc,
          address: restAddr,
          city: restCity,
          cuisineTypes: restCuisines.split(',').map((c) => c.trim()),
          isVeg: restIsVeg,
          isNonVeg: restIsNonVeg,
          logoUrl: restLogo || 'https://images.unsplash.com/photo-1552566626-52f8b828add9?w=150',
          bannerUrl: restBanner || 'https://images.unsplash.com/photo-1552566626-52f8b828add9?w=800',
        }),
      });

      if (res.ok) {
        const data = await res.json();
        setRestaurant(data);
        fetchRestaurantProfile();
      }
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  // Update order status
  const handleUpdateOrderStatus = async (orderId, newStatus) => {
    try {
      const res = await apiCall(`/restaurant/orders/${orderId}/status`, {
        method: 'PUT',
        body: JSON.stringify({ status: newStatus }),
      });
      if (res.ok) {
        fetchOrders();
        fetchAnalytics();
      }
    } catch (err) {
      console.error(err);
    }
  };

  // Menu CRUD actions
  const handleSaveMenuItem = async (e) => {
    e.preventDefault();
    try {
      const url = menuItemId ? `/restaurant/menu/${menuItemId}` : '/restaurant/menu';
      const method = menuItemId ? 'PUT' : 'POST';

      const res = await apiCall(url, {
        method,
        body: JSON.stringify({
          name: itemName,
          description: itemDesc,
          price: parseFloat(itemPrice),
          category: itemCategory,
          isVeg: itemIsVeg,
          imageUrl: itemImg || 'https://images.unsplash.com/photo-1546069901-ba9599a7e63c?w=400',
        }),
      });

      if (res.ok) {
        setShowMenuForm(false);
        setMenuItemId(null);
        setItemName('');
        setItemDesc('');
        setItemPrice('');
        setItemImg('');
        fetchMenu();
      }
    } catch (err) {
      console.error(err);
    }
  };

  const handleEditMenuClick = (item) => {
    setMenuItemId(item.id);
    setItemName(item.name);
    setItemDesc(item.description);
    setItemPrice(item.price.toString());
    setItemCategory(item.category);
    setItemIsVeg(item.isVeg);
    setItemImg(item.imageUrl || '');
    setShowMenuForm(true);
  };

  const handleDeleteMenuClick = async (itemId) => {
    if (!confirm('Are you sure you want to delete this menu item?')) return;
    try {
      const res = await apiCall(`/restaurant/menu/${itemId}`, { method: 'DELETE' });
      if (res.ok) {
        fetchMenu();
      }
    } catch (err) {
      console.error(err);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen flex flex-col bg-slate-50 dark:bg-slate-900 text-slate-800 dark:text-slate-200">
        <Navbar />
        <div className="flex-1 flex flex-col items-center justify-center py-20">
          <div className="animate-spin rounded-full h-10 w-10 border-4 border-red-500 border-t-transparent"></div>
          <p className="text-slate-500 text-sm font-medium mt-3">Loading Merchant profile...</p>
        </div>
        <Footer />
      </div>
    );
  }

  // If no restaurant, show restaurant creation profile form
  if (!restaurant) {
    return (
      <div className="min-h-screen flex flex-col bg-slate-50 dark:bg-slate-900 text-slate-800 dark:text-slate-200">
        <Navbar />
        <main className="container mx-auto px-4 py-12 flex-1 max-w-xl">
          <div className="bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-3xl p-8 shadow-md space-y-6">
            
            <div className="text-center space-y-1">
              <h1 className="text-xl sm:text-2xl font-black text-slate-800 dark:text-slate-100">
                Register Restaurant Profile
              </h1>
              <p className="text-xs text-slate-400">
                Provide details to list your food menu and accept orders on Somato.
              </p>
            </div>

            <form onSubmit={handleRegisterRestaurant} className="space-y-4">
              <div className="space-y-1">
                <label className="text-[10px] font-bold text-slate-400 uppercase pl-1">Restaurant Name *</label>
                <input
                  type="text"
                  value={restName}
                  onChange={(e) => setRestName(e.target.value)}
                  placeholder="e.g. Pizza Palazzo"
                  className="w-full text-xs p-2.5 bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-xl focus:outline-none"
                  required
                />
              </div>

              <div className="space-y-1">
                <label className="text-[10px] font-bold text-slate-400 uppercase pl-1">Description</label>
                <textarea
                  value={restDesc}
                  onChange={(e) => setRestDesc(e.target.value)}
                  placeholder="Write a brief tagline or culinary style..."
                  rows={2}
                  className="w-full text-xs p-2.5 bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-xl focus:outline-none"
                />
              </div>

              <div className="space-y-1">
                <label className="text-[10px] font-bold text-slate-400 uppercase pl-1">Address *</label>
                <input
                  type="text"
                  value={restAddr}
                  onChange={(e) => setRestAddr(e.target.value)}
                  placeholder="e.g. 24th Main Road, HSR Layout"
                  className="w-full text-xs p-2.5 bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-xl focus:outline-none"
                  required
                />
              </div>

              <div className="space-y-1">
                <label className="text-[10px] font-bold text-slate-400 uppercase pl-1">Cuisines (Comma Separated)</label>
                <input
                  type="text"
                  value={restCuisines}
                  onChange={(e) => setRestCuisines(e.target.value)}
                  placeholder="e.g. Italian, Fast Food, Dessert"
                  className="w-full text-xs p-2.5 bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-xl focus:outline-none"
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div className="flex items-center justify-between border border-slate-200 dark:border-slate-700 rounded-xl p-2.5">
                  <span className="text-xs text-slate-700 dark:text-slate-350">Serves Veg</span>
                  <input type="checkbox" checked={restIsVeg} onChange={(e) => setRestIsVeg(e.target.checked)} />
                </div>
                <div className="flex items-center justify-between border border-slate-200 dark:border-slate-700 rounded-xl p-2.5">
                  <span className="text-xs text-slate-700 dark:text-slate-350">Serves Non-Veg</span>
                  <input type="checkbox" checked={restIsNonVeg} onChange={(e) => setRestIsNonVeg(e.target.checked)} />
                </div>
              </div>

              <button
                type="submit"
                className="w-full bg-brand hover:bg-brand-hover text-white font-bold py-3 px-4 rounded-xl shadow-lg active:scale-95 transition-all text-xs"
              >
                Register Restaurant
              </button>
            </form>
          </div>
        </main>
        <Footer />
      </div>
    );
  }

  return (
    <div className="min-h-screen flex flex-col bg-slate-50 dark:bg-slate-900 transition-colors duration-200">
      <Navbar />

      <div className="container mx-auto px-4 py-8 flex-1 max-w-6xl space-y-6">
        
        {/* Merchant Info block */}
        <div className="bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-3xl p-6 shadow-sm flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
          <div className="flex items-center gap-4">
            <img
              src={restaurant.logoUrl || 'https://images.unsplash.com/photo-1552566626-52f8b828add9?w=150'}
              alt={restaurant.name}
              className="w-16 h-16 object-cover rounded-2xl border dark:border-slate-700"
            />
            <div>
              <h1 className="text-xl sm:text-2xl font-black text-slate-800 dark:text-slate-100 leading-none">
                {restaurant.name}
              </h1>
              <p className="text-xs text-slate-400 mt-1">{restaurant.address}, {restaurant.city}</p>
              <div className="flex gap-2 mt-2">
                <span className="text-[9px] font-black uppercase bg-emerald-50 text-emerald-700 px-2 py-0.5 rounded">
                  Active Partner
                </span>
                <span className="text-[9px] font-black uppercase bg-slate-100 text-slate-600 px-2 py-0.5 rounded">
                  Comm: {restaurant.commissionRate}%
                </span>
              </div>
            </div>
          </div>

          {/* Quick tab controls */}
          <div className="flex flex-wrap gap-2">
            {[
              { id: 'orders', title: 'Orders Box', icon: ListOrdered },
              { id: 'menu', title: 'Food Menu', icon: FileText },
              { id: 'analytics', title: 'Sales Analytics', icon: BarChart2 },
            ].map((tab) => {
              const Icon = tab.icon;
              return (
                <button
                  key={tab.id}
                  onClick={() => {
                    setActiveTab(tab.id);
                    setShowMenuForm(false);
                  }}
                  className={`flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-bold transition-all border ${
                    activeTab === tab.id
                      ? 'bg-red-500 border-red-500 text-white shadow-md shadow-red-500/10'
                      : 'bg-white dark:bg-slate-850 border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-350 hover:bg-slate-50'
                  }`}
                >
                  <Icon size={14} />
                  {tab.title}
                </button>
              );
            })}
          </div>
        </div>

        {/* Tab 1: Orders list */}
        {activeTab === 'orders' && (
          <div className="space-y-4">
            <h2 className="text-lg font-black text-slate-800 dark:text-slate-100 pl-1">
              Active Received Orders ({orders.filter((o) => o.status !== 'DELIVERED' && o.status !== 'CANCELLED').length})
            </h2>

            {orders.length === 0 ? (
              <div className="bg-white dark:bg-slate-800 border rounded-3xl p-10 text-center text-slate-400">
                No orders received yet. Once customers order, they will appear here in real-time.
              </div>
            ) : (
              <div className="space-y-4">
                {orders.map((order) => (
                  <div
                    key={order.id}
                    className="bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-3xl p-5 shadow-sm space-y-4"
                  >
                    <div className="flex items-center justify-between flex-wrap gap-2 border-b dark:border-slate-750 pb-3">
                      <div>
                        <span className="text-[10px] font-bold text-slate-400 font-mono">
                          ORDER #{order.id.slice(0, 8)}
                        </span>
                        <h4 className="text-xs text-slate-500 mt-0.5">
                          Customer: <span className="font-bold text-slate-700 dark:text-slate-200">{order.customer.name}</span>
                        </h4>
                      </div>
                      <span className={`text-[9px] font-black uppercase px-2 py-0.5 rounded bg-slate-100 text-slate-600`}>
                        Status: {order.status}
                      </span>
                    </div>

                    <div className="flex justify-between items-center text-xs font-semibold">
                      <div className="space-y-1">
                        {order.orderItems.map((item) => (
                          <p key={item.id} className="text-slate-650 dark:text-slate-350">
                            • {item.name} <span className="text-red-500">x{item.quantity}</span>
                          </p>
                        ))}
                      </div>
                      <span className="font-black text-sm text-slate-800 dark:text-slate-100">
                        Total Payout: ₹{order.totalAmount}
                      </span>
                    </div>

                    {/* Actions button group */}
                    <div className="flex justify-end gap-2 border-t dark:border-slate-750 pt-3">
                      {order.status === 'PENDING' && (
                        <>
                          <button
                            onClick={() => handleUpdateOrderStatus(order.id, 'CANCELLED')}
                            className="bg-slate-100 hover:bg-slate-200 dark:bg-slate-900 text-slate-700 dark:text-slate-300 text-xs font-bold px-4 py-2 rounded-xl transition"
                          >
                            Reject
                          </button>
                          <button
                            onClick={() => handleUpdateOrderStatus(order.id, 'ACCEPTED')}
                            className="bg-red-500 hover:bg-red-600 text-white text-xs font-bold px-4 py-2 rounded-xl shadow-md transition"
                          >
                            Accept & Cook
                          </button>
                        </>
                      )}
                      {order.status === 'PREPARING' && (
                        <button
                          onClick={() => handleUpdateOrderStatus(order.id, 'OUT_FOR_DELIVERY')}
                          className="bg-emerald-500 hover:bg-emerald-600 text-white text-xs font-bold px-4 py-2 rounded-xl shadow-md transition"
                        >
                          Mark Ready / Handover to Rider
                        </button>
                      )}
                      {order.status === 'OUT_FOR_DELIVERY' && (
                        <span className="text-[10px] text-slate-400 font-bold uppercase tracking-wider pl-1 py-2">
                          Rider Swift is on the way to deliver
                        </span>
                      )}
                      {order.status === 'DELIVERED' && (
                        <span className="text-[10px] text-emerald-500 font-bold uppercase tracking-wider pl-1 py-2 flex items-center gap-1">
                          <Check size={14} /> Completed & Dispatched
                        </span>
                      )}
                    </div>

                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* Tab 2: Menu Editor CRUD */}
        {activeTab === 'menu' && (
          <div className="space-y-4">
            
            <div className="flex justify-between items-center pl-1">
              <h2 className="text-lg font-black text-slate-800 dark:text-slate-100">
                Menu Items ({menuItems.length})
              </h2>
              {!showMenuForm && (
                <button
                  onClick={() => {
                    setMenuItemId(null);
                    setItemName('');
                    setItemDesc('');
                    setItemPrice('');
                    setItemImg('');
                    setShowMenuForm(true);
                  }}
                  className="bg-red-500 hover:bg-red-600 text-white text-xs font-bold px-4 py-2 rounded-xl flex items-center gap-1 shadow-md shadow-red-500/10 transition"
                >
                  <Plus size={14} /> Add Menu Item
                </button>
              )}
            </div>

            {/* Menu creation/editing form */}
            {showMenuForm && (
              <form onSubmit={handleSaveMenuItem} className="bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-3xl p-6 space-y-4 shadow-sm max-w-xl">
                <h3 className="text-base font-black text-slate-800 dark:text-slate-100">
                  {menuItemId ? 'Edit Menu Item' : 'Add New Menu Item'}
                </h3>

                <div className="space-y-1">
                  <label className="text-[10px] font-bold text-slate-400 uppercase pl-1">Item Title *</label>
                  <input
                    type="text"
                    value={itemName}
                    onChange={(e) => setItemName(e.target.value)}
                    placeholder="e.g. Margherita Pizza"
                    className="w-full text-xs p-2.5 bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-xl focus:outline-none"
                    required
                  />
                </div>

                <div className="space-y-1">
                  <label className="text-[10px] font-bold text-slate-400 uppercase pl-1">Description</label>
                  <textarea
                    value={itemDesc}
                    onChange={(e) => setItemDesc(e.target.value)}
                    placeholder="Explain ingredients, preparation method..."
                    rows={2}
                    className="w-full text-xs p-2.5 bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-xl focus:outline-none"
                  />
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div className="space-y-1">
                    <label className="text-[10px] font-bold text-slate-400 uppercase pl-1">Price (INR ₹) *</label>
                    <input
                      type="number"
                      value={itemPrice}
                      onChange={(e) => setItemPrice(e.target.value)}
                      placeholder="e.g. 299"
                      className="w-full text-xs p-2.5 bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-xl focus:outline-none"
                      required
                    />
                  </div>
                  <div className="space-y-1">
                    <label className="text-[10px] font-bold text-slate-400 uppercase pl-1">Category</label>
                    <select
                      value={itemCategory}
                      onChange={(e) => setItemCategory(e.target.value)}
                      className="w-full text-xs p-2.5 bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-xl focus:outline-none"
                    >
                      <option value="Starters">Starters</option>
                      <option value="Mains">Mains</option>
                      <option value="Desserts">Desserts</option>
                      <option value="Beverages">Beverages</option>
                    </select>
                  </div>
                </div>

                <div className="flex items-center justify-between border border-slate-200 dark:border-slate-700 rounded-xl p-2.5">
                  <span className="text-xs text-slate-700 dark:text-slate-350">Vegetarian Diet Dish</span>
                  <input type="checkbox" checked={itemIsVeg} onChange={(e) => setItemIsVeg(e.target.checked)} />
                </div>

                <div className="space-y-1">
                  <label className="text-[10px] font-bold text-slate-400 uppercase pl-1">Image URL</label>
                  <input
                    type="text"
                    value={itemImg}
                    onChange={(e) => setItemImg(e.target.value)}
                    placeholder="https://images.unsplash.com/..."
                    className="w-full text-xs p-2.5 bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-xl focus:outline-none"
                  />
                </div>

                <div className="flex gap-2 pt-2">
                  <button
                    type="button"
                    onClick={() => setShowMenuForm(false)}
                    className="flex-1 bg-slate-100 hover:bg-slate-200 dark:bg-slate-900 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-300 text-xs font-bold py-2.5 rounded-xl transition"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className="flex-1 bg-red-500 hover:bg-red-600 text-white text-xs font-bold py-2.5 rounded-xl shadow-md transition"
                  >
                    Save Dish Item
                  </button>
                </div>
              </form>
            )}

            {/* Menu grid */}
            {!showMenuForm && (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {menuItems.map((item) => (
                  <div
                    key={item.id}
                    className="bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-3xl p-4 flex gap-4"
                  >
                    <img
                      src={item.imageUrl || 'https://images.unsplash.com/photo-1546069901-ba9599a7e63c?w=150'}
                      alt={item.name}
                      className="w-20 h-20 object-cover rounded-xl border dark:border-slate-700"
                    />

                    <div className="flex-1 flex flex-col justify-between">
                      <div className="space-y-0.5">
                        <div className="flex items-center gap-1.5">
                          <span className={`w-3 h-3 flex items-center justify-center border rounded ${item.isVeg ? 'border-green-500' : 'border-red-500'}`}>
                            <span className={`w-1 h-1 rounded-full ${item.isVeg ? 'bg-green-500' : 'bg-red-500'}`} />
                          </span>
                          <span className="text-[9px] text-slate-400 font-bold uppercase">{item.category}</span>
                        </div>
                        <h4 className="text-sm sm:text-base font-black text-slate-800 dark:text-slate-100 line-clamp-1">{item.name}</h4>
                        <p className="text-xs text-slate-400 line-clamp-1">{item.description}</p>
                      </div>

                      <div className="flex items-center justify-between mt-2">
                        <span className="text-sm font-black text-slate-800 dark:text-slate-100">₹{item.price}</span>
                        
                        <div className="flex gap-1">
                          <button
                            onClick={() => handleEditMenuClick(item)}
                            className="p-1.5 text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-700 rounded-lg transition"
                          >
                            <Edit3 size={14} />
                          </button>
                          <button
                            onClick={() => handleDeleteMenuClick(item.id)}
                            className="p-1.5 text-slate-400 hover:text-red-500 hover:bg-red-50 dark:hover:bg-red-950/30 rounded-lg transition"
                          >
                            <Trash2 size={14} />
                          </button>
                        </div>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* Tab 3: Sales Analytics dashboard */}
        {activeTab === 'analytics' && analytics && (
          <div className="space-y-6">
            
            {/* Metrics cards row */}
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
              {[
                { label: 'Completed Orders', value: analytics.totalOrders, icon: ListOrdered, color: 'text-blue-500 bg-blue-50 dark:bg-blue-950/20' },
                { label: 'Gross Revenue', value: `₹${analytics.totalSales}`, icon: DollarSign, color: 'text-amber-500 bg-amber-50 dark:bg-amber-950/20' },
                { label: 'Platform Comm.', value: `₹${analytics.commission}`, icon: ShieldAlert, color: 'text-red-500 bg-red-50 dark:bg-red-950/20' },
                { label: 'Net Earnings', value: `₹${analytics.netEarnings}`, icon: Award, color: 'text-emerald-500 bg-emerald-50 dark:bg-emerald-950/20' },
              ].map((card, idx) => {
                const Icon = card.icon;
                return (
                  <div key={idx} className="bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-3xl p-5 shadow-sm flex items-center gap-4">
                    <div className={`p-3 rounded-2xl ${card.color}`}>
                      <Icon size={20} />
                    </div>
                    <div>
                      <p className="text-[10px] text-slate-400 font-bold uppercase tracking-wider leading-tight">{card.label}</p>
                      <h3 className="text-base sm:text-lg font-black text-slate-800 dark:text-slate-100 leading-none mt-1">{card.value}</h3>
                    </div>
                  </div>
                );
              })}
            </div>

            {/* Simulated Sales reports visual */}
            <div className="bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-3xl p-6 shadow-sm space-y-4">
              <h3 className="text-sm font-black text-slate-800 dark:text-slate-100 uppercase tracking-wider">
                Weekly Sales Trends
              </h3>
              
              <div className="h-44 flex items-end gap-3 pt-6 px-4">
                {analytics.salesChart.map((bar, idx) => (
                  <div key={idx} className="flex-1 flex flex-col items-center gap-2 group cursor-pointer h-full justify-end">
                    <div className="text-[9px] font-black text-slate-400 opacity-0 group-hover:opacity-100 transition-all">
                      ₹{bar.sales}
                    </div>
                    <div
                      className="w-full bg-red-500 hover:bg-red-600 rounded-t-lg transition-all duration-500"
                      style={{ height: `${Math.max(10, (bar.sales / analytics.totalSales) * 300)}%` }}
                    />
                    <span className="text-[10px] font-bold text-slate-550 dark:text-slate-450 mt-1">
                      {bar.name}
                    </span>
                  </div>
                ))}
              </div>
            </div>

          </div>
        )}

      </div>

      <Footer />
    </div>
  );
}
