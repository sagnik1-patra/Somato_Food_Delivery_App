'use client';

import React from 'react';
import Link from 'next/link';
import { useAuth } from '@/context/AuthContext';
import { useCart } from '@/context/CartContext';
import { ShoppingCart, User, LogOut, ShieldAlert, Award, Compass, History } from 'lucide-react';
import { useRouter } from 'next/navigation';

export default function Navbar() {
  const { user, logout } = useAuth();
  const { cartItems, getSubtotal } = useCart();
  const router = useRouter();

  const totalItemsCount = cartItems.reduce((sum, item) => sum + item.quantity, 0);

  return (
    <header className="sticky top-0 z-50 w-full bg-white dark:bg-slate-900 border-b border-slate-200 dark:border-slate-800 shadow-sm transition-colors duration-200">
      <div className="container mx-auto px-4 h-16 flex items-center justify-between">
        
        {/* Logo */}
        <Link href="/" className="flex items-center gap-2">
          <span className="text-red-600 dark:text-red-500 font-black text-2xl tracking-tighter sm:text-3xl">
            Somato<span className="text-slate-800 dark:text-white">.</span>
          </span>
        </Link>

        {/* Action Controls */}
        <div className="flex items-center gap-3 sm:gap-6">
          {user ? (
            <>
              {/* Dashboard badge links based on Role */}
              {user.role === 'ADMIN' && (
                <button
                  onClick={() => router.push('/admin')}
                  className="hidden md:flex items-center gap-1 bg-purple-50 text-purple-700 dark:bg-purple-900/30 dark:text-purple-300 px-3 py-1.5 rounded-full text-xs font-semibold hover:bg-purple-100 transition-all"
                >
                  <ShieldAlert size={14} />
                  Admin Panel
                </button>
              )}
              {user.role === 'RESTAURANT' && (
                <button
                  onClick={() => router.push('/restaurant-partner')}
                  className="hidden md:flex items-center gap-1 bg-amber-50 text-amber-700 dark:bg-amber-900/30 dark:text-amber-300 px-3 py-1.5 rounded-full text-xs font-semibold hover:bg-amber-100 transition-all"
                >
                  <Compass size={14} />
                  Partner Dashboard
                </button>
              )}
              {user.role === 'DELIVERY' && (
                <button
                  onClick={() => router.push('/delivery-partner')}
                  className="hidden md:flex items-center gap-1 bg-emerald-50 text-emerald-700 dark:bg-emerald-900/30 dark:text-emerald-300 px-3 py-1.5 rounded-full text-xs font-semibold hover:bg-emerald-100 transition-all"
                >
                  <Compass size={14} />
                  Delivery Panel
                </button>
              )}

              {/* Loyalty Points display */}
              {user.role === 'CUSTOMER' && (
                <div className="flex items-center gap-1 text-slate-600 dark:text-slate-300 bg-slate-100 dark:bg-slate-800 px-3 py-1 rounded-full text-xs font-medium">
                  <Award size={14} className="text-amber-500" />
                  <span className="hidden sm:inline">Points:</span> {user.loyaltyPoints || 0}
                </div>
              )}

              {/* Orders History shortcut */}
              {user.role === 'CUSTOMER' && (
                <Link
                  href="/orders"
                  className="p-2 text-slate-600 hover:text-red-500 dark:text-slate-300 dark:hover:text-red-400 rounded-full hover:bg-slate-100 dark:hover:bg-slate-800 transition"
                  title="My Orders"
                >
                  <History size={20} />
                </Link>
              )}

              {/* Shopping Cart button */}
              {user.role === 'CUSTOMER' && (
                <button
                  onClick={() => router.push('/checkout')}
                  className="relative p-2 text-slate-600 hover:text-red-500 dark:text-slate-300 dark:hover:text-red-400 rounded-full hover:bg-slate-100 dark:hover:bg-slate-800 transition"
                >
                  <ShoppingCart size={20} />
                  {totalItemsCount > 0 && (
                    <span className="absolute -top-1 -right-1 bg-red-600 text-white text-[10px] font-bold w-5 h-5 flex items-center justify-center rounded-full animate-pulse">
                      {totalItemsCount}
                    </span>
                  )}
                </button>
              )}

              {/* User profile identifier and logout */}
              <div className="flex items-center gap-2 border-l border-slate-200 dark:border-slate-800 pl-3 sm:pl-4">
                <div className="hidden sm:flex flex-col text-right">
                  <span className="text-sm font-semibold text-slate-800 dark:text-slate-200 leading-tight">
                    {user.name}
                  </span>
                  <span className="text-[10px] text-slate-400 capitalize">
                    {user.role.toLowerCase()} partner
                  </span>
                </div>
                <button
                  onClick={logout}
                  className="p-2 text-slate-500 hover:text-red-600 dark:text-slate-400 dark:hover:text-red-400 rounded-full hover:bg-red-50 dark:hover:bg-red-950/40 transition"
                  title="Logout"
                >
                  <LogOut size={18} />
                </button>
              </div>
            </>
          ) : (
            <div className="flex items-center gap-2">
              <button
                onClick={() => router.push('/login')}
                className="text-slate-700 dark:text-slate-300 font-semibold text-sm px-4 py-2 hover:text-red-600 transition"
              >
                Log in
              </button>
              <button
                onClick={() => router.push('/register')}
                className="bg-red-600 hover:bg-red-700 text-white font-semibold text-sm px-4 py-2 rounded-xl shadow-md shadow-red-500/20 active:scale-95 transition-all"
              >
                Sign up
              </button>
            </div>
          )}
        </div>
      </div>
    </header>
  );
}
