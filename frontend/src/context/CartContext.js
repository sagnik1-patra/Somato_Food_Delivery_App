'use client';

import React, { createContext, useContext, useState, useEffect } from 'react';

const CartContext = createContext();

export const CartProvider = ({ children }) => {
  const [cartItems, setCartItems] = useState([]);
  const [restaurantId, setRestaurantId] = useState(null);
  const [restaurantName, setRestaurantName] = useState('');
  const [deliveryFee, setDeliveryFee] = useState(35); // default base fee

  // Load cart from localStorage on mount
  useEffect(() => {
    const savedCart = localStorage.getItem('somato_cart');
    const savedRestId = localStorage.getItem('somato_cart_rest_id');
    const savedRestName = localStorage.getItem('somato_cart_rest_name');
    const savedFee = localStorage.getItem('somato_cart_fee');

    if (savedCart) setCartItems(JSON.parse(savedCart));
    if (savedRestId) setRestaurantId(savedRestId);
    if (savedRestName) setRestaurantName(savedRestName);
    if (savedFee) setDeliveryFee(parseFloat(savedFee));
  }, []);

  // Save cart to localStorage when it changes
  const saveCart = (items, restId, restName, fee) => {
    setCartItems(items);
    setRestaurantId(restId);
    setRestaurantName(restName);
    setDeliveryFee(fee);

    localStorage.setItem('somato_cart', JSON.stringify(items));
    if (restId) {
      localStorage.setItem('somato_cart_rest_id', restId);
      localStorage.setItem('somato_cart_rest_name', restName);
      localStorage.setItem('somato_cart_fee', fee.toString());
    } else {
      localStorage.removeItem('somato_cart_rest_id');
      localStorage.removeItem('somato_cart_rest_name');
      localStorage.removeItem('somato_cart_fee');
    }
  };

  const addToCart = (item, restInfo) => {
    // Check if adding item from a different restaurant
    if (restaurantId && restaurantId !== restInfo.id) {
      // Return false to indicate restaurant conflict. The page can prompt the user.
      return { conflict: true };
    }

    const existingIndex = cartItems.findIndex((cartItem) => cartItem.id === item.id);
    let updatedItems = [];

    if (existingIndex > -1) {
      updatedItems = [...cartItems];
      updatedItems[existingIndex].quantity += 1;
    } else {
      updatedItems = [...cartItems, { ...item, quantity: 1 }];
    }

    saveCart(updatedItems, restInfo.id, restInfo.name, restInfo.deliveryFeeBase || 35);
    return { success: true };
  };

  const updateQuantity = (itemId, quantity) => {
    if (quantity <= 0) {
      removeFromCart(itemId);
      return;
    }

    const updatedItems = cartItems.map((item) =>
      item.id === itemId ? { ...item, quantity } : item
    );

    saveCart(updatedItems, restaurantId, restaurantName, deliveryFee);
  };

  const removeFromCart = (itemId) => {
    const updatedItems = cartItems.filter((item) => item.id !== itemId);

    if (updatedItems.length === 0) {
      clearCart();
    } else {
      saveCart(updatedItems, restaurantId, restaurantName, deliveryFee);
    }
  };

  const clearCart = () => {
    saveCart([], null, '', 35);
  };

  const getSubtotal = () => {
    return cartItems.reduce((sum, item) => sum + item.price * item.quantity, 0);
  };

  const getCartTotal = () => {
    return getSubtotal() + deliveryFee;
  };

  return (
    <CartContext.Provider
      value={{
        cartItems,
        restaurantId,
        restaurantName,
        deliveryFee,
        addToCart,
        updateQuantity,
        removeFromCart,
        clearCart,
        getSubtotal,
        getCartTotal,
      }}
    >
      {children}
    </CartContext.Provider>
  );
};

export const useCart = () => useContext(CartContext);
