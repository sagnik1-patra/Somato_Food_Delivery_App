const prisma = require('../config/db');

// Calculate distance in kilometers using the Haversine formula
const calculateDistance = (lat1, lon1, lat2, lon2) => {
  const R = 6371; // Radius of the earth in km
  const dLat = deg2rad(lat2 - lat1);
  const dLon = deg2rad(lon2 - lon1);
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(deg2rad(lat1)) *
      Math.cos(deg2rad(lat2)) *
      Math.sin(dLon / 2) *
      Math.sin(dLon / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  const d = R * c; // Distance in km
  return d;
};

const deg2rad = (deg) => {
  return deg * (Math.PI / 180);
};

/**
 * Predicts estimated delivery time (ETA) based on distance and standard prep time
 */
const predictETA = (distanceKm) => {
  const prepTime = 15; // 15 mins base preparation time
  const travelSpeed = 20; // 20 km/hr average delivery speed in city traffic
  const travelTime = (distanceKm / travelSpeed) * 60; // Travel time in minutes
  const buffer = 5; // buffer/traffic delays
  return Math.round(prepTime + travelTime + buffer);
};

/**
 * Calculates delivery fee based on distance:
 * Base fee up to 2km: $30/₹30, additional $10/₹10 per km.
 */
const calculateDeliveryFee = (distanceKm) => {
  const baseFee = 35.0;
  if (distanceKm <= 2) return baseFee;
  const extraDist = distanceKm - 2;
  const extraFee = Math.ceil(extraDist) * 10;
  return baseFee + extraFee;
};

/**
 * AI-powered recommendation system:
 * Generates suggestions based on past order cuisines or popular items
 */
const getAIRecommendations = async (userId) => {
  try {
    // 1. Get user's order history
    const pastOrders = await prisma.order.findMany({
      where: {
        customerId: userId,
        status: 'DELIVERED',
      },
      include: {
        orderItems: {
          include: {
            menuItem: {
              include: {
                restaurant: true,
              },
            },
          },
        },
      },
      orderBy: { createdAt: 'desc' },
      take: 5,
    });

    // 2. Extract favorite cuisines
    const favoriteCuisines = new Set();
    pastOrders.forEach((order) => {
      order.orderItems.forEach((item) => {
        if (item.menuItem && item.menuItem.restaurant) {
          item.menuItem.restaurant.cuisineTypes.forEach((cuisine) => {
            favoriteCuisines.add(cuisine);
          });
        }
      });
    });

    const favoriteCuisineList = Array.from(favoriteCuisines);

    let recommendedItems = [];

    if (favoriteCuisineList.length > 0) {
      // Fetch items matching customer favorite cuisines
      recommendedItems = await prisma.menuItem.findMany({
        where: {
          restaurant: {
            cuisineTypes: {
              hasSome: favoriteCuisineList,
            },
            isActive: true,
          },
          isAvailable: true,
        },
        include: {
          restaurant: true,
        },
        take: 6,
      });
    }

    // If no past history or not enough items, return trending/top-rated items
    if (recommendedItems.length < 3) {
      const topItems = await prisma.menuItem.findMany({
        where: {
          restaurant: {
            rating: { gte: 4.3 },
            isActive: true,
          },
          isAvailable: true,
        },
        include: {
          restaurant: true,
        },
        take: 6,
      });

      // Filter out duplicates
      const existingIds = new Set(recommendedItems.map((item) => item.id));
      topItems.forEach((item) => {
        if (!existingIds.has(item.id)) {
          recommendedItems.push(item);
        }
      });
    }

    return recommendedItems.slice(0, 6);
  } catch (error) {
    console.error('Error generating AI recommendations:', error);
    // Fallback: return any available items
    return prisma.menuItem.findMany({
      where: { isAvailable: true },
      include: { restaurant: true },
      take: 6,
    });
  }
};

module.exports = {
  calculateDistance,
  predictETA,
  calculateDeliveryFee,
  getAIRecommendations,
};
