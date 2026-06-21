'use client';

import React, { createContext, useContext, useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';

const AuthContext = createContext();

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const router = useRouter();

  const API_URL = 'http://localhost:5000/api';

  useEffect(() => {
    const fetchUser = async () => {
      try {
        const token = localStorage.getItem('somato_token');
        if (!token) {
          setLoading(false);
          return;
        }

        const res = await fetch(`${API_URL}/auth/me`, {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        });

        if (res.ok) {
          const userData = await res.json();
          setUser(userData);
        } else {
          localStorage.removeItem('somato_token');
        }
      } catch (err) {
        console.error('Error fetching current session:', err);
      } finally {
        setLoading(false);
      }
    };

    fetchUser();
  }, []);

  const login = async (email, password) => {
    setError(null);
    try {
      const res = await fetch(`${API_URL}/auth/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password }),
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.message || 'Login failed');
      }

      localStorage.setItem('somato_token', data.token);
      setUser(data.user);
      
      // Redirect based on role
      if (data.user.role === 'ADMIN') router.push('/admin');
      else if (data.user.role === 'RESTAURANT') router.push('/restaurant-partner');
      else if (data.user.role === 'DELIVERY') router.push('/delivery-partner');
      else router.push('/');

      return data.user;
    } catch (err) {
      setError(err.message);
      throw err;
    }
  };

  const register = async (email, name, password, phone, role, referredBy) => {
    setError(null);
    try {
      const res = await fetch(`${API_URL}/auth/register`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, name, password, phone, role, referredBy }),
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.message || 'Registration failed');
      }

      localStorage.setItem('somato_token', data.token);
      setUser(data.user);

      // Redirect based on role
      if (data.user.role === 'ADMIN') router.push('/admin');
      else if (data.user.role === 'RESTAURANT') router.push('/restaurant-partner');
      else if (data.user.role === 'DELIVERY') router.push('/delivery-partner');
      else router.push('/');

      return data.user;
    } catch (err) {
      setError(err.message);
      throw err;
    }
  };

  const logout = () => {
    localStorage.removeItem('somato_token');
    setUser(null);
    router.push('/login');
  };

  const apiCall = async (url, options = {}) => {
    const token = localStorage.getItem('somato_token');
    const headers = {
      'Content-Type': 'application/json',
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...options.headers,
    };

    const res = await fetch(`${API_URL}${url}`, {
      ...options,
      headers,
    });

    if (res.status === 401) {
      logout();
      throw new Error('Session expired');
    }

    return res;
  };

  return (
    <AuthContext.Provider value={{ user, loading, error, login, register, logout, apiCall, API_URL }}>
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => useContext(AuthContext);
