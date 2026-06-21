'use client';

import React from 'react';

export default function Footer() {
  return (
    <footer className="bg-slate-900 text-slate-400 py-12 mt-auto border-t border-slate-800 transition-colors duration-200">
      <div className="container mx-auto px-4">
        <div className="flex flex-col md:flex-row justify-between items-center gap-6 border-b border-slate-800 pb-8 mb-8">
          
          <span className="text-white font-black text-3xl tracking-tighter">
            Somato<span className="text-red-500">.</span>
          </span>

          <div className="flex flex-wrap justify-center gap-6 text-sm">
            <a href="#" className="hover:text-white transition-colors duration-150">About</a>
            <a href="#" className="hover:text-white transition-colors duration-150">Blog</a>
            <a href="#" className="hover:text-white transition-colors duration-150">Careers</a>
            <a href="#" className="hover:text-white transition-colors duration-150">Merchant Partner Terms</a>
            <a href="#" className="hover:text-white transition-colors duration-150">Privacy Policy</a>
          </div>
        </div>

        <div className="flex flex-col sm:flex-row justify-between items-center text-xs gap-4 text-center sm:text-left">
          <p>© {new Date().getFullYear()} Somato Ltd. All rights reserved. Designed with premium HSR-tailored colors.</p>
          
          <div className="flex gap-4">
            <span className="bg-slate-800 text-slate-200 px-3 py-1.5 rounded font-medium">INR ₹</span>
            <span className="bg-slate-800 text-slate-200 px-3 py-1.5 rounded font-medium">English</span>
          </div>
        </div>
      </div>
    </footer>
  );
}
