const prisma = require('../config/db');

// Manage Users
const getUsers = async (req, res) => {
  try {
    const users = await prisma.user.findMany({
      select: {
        id: true,
        email: true,
        name: true,
        phone: true,
        role: true,
        isActive: true,
        loyaltyPoints: true,
        createdAt: true,
      },
      orderBy: { createdAt: 'desc' },
    });
    return res.json(users);
  } catch (error) {
    console.error('Admin Get Users Error:', error);
    return res.status(500).json({ message: 'Error retrieving users' });
  }
};

const toggleUserActive = async (req, res) => {
  try {
    const { id } = req.params;
    const { isActive } = req.body;

    const user = await prisma.user.update({
      where: { id },
      data: { isActive },
      select: { id: true, email: true, isActive: true },
    });

    return res.json(user);
  } catch (error) {
    console.error('Admin Toggle User Status Error:', error);
    return res.status(500).json({ message: 'Error toggling user status' });
  }
};

// Manage Restaurants
const getRestaurants = async (req, res) => {
  try {
    const restaurants = await prisma.restaurant.findMany({
      include: {
        owner: {
          select: { name: true, email: true },
        },
      },
      orderBy: { createdAt: 'desc' },
    });
    const parsed = restaurants.map((r) => ({
      ...r,
      cuisineTypes: r.cuisineTypes ? r.cuisineTypes.split(', ') : [],
    }));
    return res.json(parsed);
  } catch (error) {
    console.error('Admin Get Restaurants Error:', error);
    return res.status(500).json({ message: 'Error retrieving restaurants' });
  }
};

const updateRestaurantAdmin = async (req, res) => {
  try {
    const { id } = req.params;
    const { isActive, commissionRate } = req.body;

    const restaurant = await prisma.restaurant.update({
      where: { id },
      data: {
        isActive,
        commissionRate: commissionRate ? parseFloat(commissionRate) : undefined,
      },
    });

    return res.json(restaurant);
  } catch (error) {
    console.error('Admin Update Restaurant Error:', error);
    return res.status(500).json({ message: 'Error updating restaurant configuration' });
  }
};

// Manage KYC requests
const getKycRequests = async (req, res) => {
  try {
    const requests = await prisma.deliveryKyc.findMany({
      include: {
        deliveryPartner: {
          select: { name: true, email: true, phone: true },
        },
      },
      orderBy: { createdAt: 'desc' },
    });
    return res.json(requests);
  } catch (error) {
    console.error('Admin Get KYC Error:', error);
    return res.status(500).json({ message: 'Error retrieving KYC requests' });
  }
};

const updateKycStatus = async (req, res) => {
  try {
    const { id } = req.params;
    const { status } = req.body; // APPROVED, REJECTED

    const updated = await prisma.deliveryKyc.update({
      where: { id },
      data: { status },
      include: {
        deliveryPartner: true,
      },
    });

    // If approved, initialize/ensure delivery location record is set online
    if (status === 'APPROVED') {
      const existingLoc = await prisma.deliveryLocation.findFirst({
        where: { deliveryPartnerId: updated.deliveryPartnerId },
      });
      if (!existingLoc) {
        await prisma.deliveryLocation.create({
          data: {
            deliveryPartnerId: updated.deliveryPartnerId,
            latitude: 12.9279,
            longitude: 77.6801,
            isOnline: true,
          },
        });
      }
    }

    return res.json(updated);
  } catch (error) {
    console.error('Admin KYC Status Error:', error);
    return res.status(500).json({ message: 'Error updating KYC review status' });
  }
};

// Manage Coupons
const createCoupon = async (req, res) => {
  try {
    const { code, discountType, discountValue, minOrderValue, maxDiscount, activeUntil } = req.body;

    if (!code || !discountType || !discountValue || !activeUntil) {
      return res.status(400).json({ message: 'Code, discount type, value and date are required' });
    }

    const coupon = await prisma.coupon.create({
      data: {
        code: code.toUpperCase(),
        discountType,
        discountValue: parseFloat(discountValue),
        minOrderValue: parseFloat(minOrderValue) || 0.0,
        maxDiscount: maxDiscount ? parseFloat(maxDiscount) : null,
        activeUntil: new Date(activeUntil),
        isActive: true,
      },
    });

    return res.status(201).json(coupon);
  } catch (error) {
    console.error('Admin Create Coupon Error:', error);
    return res.status(500).json({ message: 'Error creating discount code' });
  }
};

// Admin Platform Analytics & Earnings Reports
const getAdminAnalytics = async (req, res) => {
  try {
    // 1. Counters
    const usersCount = await prisma.user.count({ where: { role: 'CUSTOMER' } });
    const restaurantsCount = await prisma.restaurant.count();
    const ridersCount = await prisma.user.count({ where: { role: 'DELIVERY' } });
    const ordersCount = await prisma.order.count();

    // 2. Earnings aggregation (Commission sums)
    // We sum restaurant commissions from completed orders
    const completedOrders = await prisma.order.findMany({
      where: { status: 'DELIVERED' },
      include: { restaurant: true },
    });

    let totalPlatformRevenue = 0;
    let totalGMV = 0; // Gross Merchandise Value

    completedOrders.forEach((order) => {
      totalGMV += order.totalAmount;
      // Admin commission is based on restaurant rates
      const commRate = order.restaurant?.commissionRate || 10.0;
      totalPlatformRevenue += (order.totalAmount * commRate) / 100;
    });

    // Rounding
    totalGMV = parseFloat(totalGMV.toFixed(2));
    totalPlatformRevenue = parseFloat(totalPlatformRevenue.toFixed(2));

    // 3. Platform Growth Chart data
    const analyticsChart = [
      { month: 'Jan', revenue: Math.round(totalPlatformRevenue * 0.4), orders: Math.round(ordersCount * 0.4) },
      { month: 'Feb', revenue: Math.round(totalPlatformRevenue * 0.6), orders: Math.round(ordersCount * 0.5) },
      { month: 'Mar', revenue: Math.round(totalPlatformRevenue * 0.7), orders: Math.round(ordersCount * 0.6) },
      { month: 'Apr', revenue: Math.round(totalPlatformRevenue * 0.8), orders: Math.round(ordersCount * 0.7) },
      { month: 'May', revenue: Math.round(totalPlatformRevenue * 0.9), orders: Math.round(ordersCount * 0.8) },
      { month: 'Jun', revenue: totalPlatformRevenue, orders: ordersCount },
    ];

    // 4. Last 10 system-wide orders
    const recentOrders = await prisma.order.findMany({
      include: {
        customer: { select: { name: true } },
        restaurant: { select: { name: true } },
      },
      orderBy: { createdAt: 'desc' },
      take: 10,
    });

    return res.json({
      metrics: {
        usersCount,
        restaurantsCount,
        ridersCount,
        ordersCount,
        totalGMV,
        totalPlatformRevenue,
      },
      analyticsChart,
      recentOrders,
    });
  } catch (error) {
    console.error('Admin Get Analytics Error:', error);
    return res.status(500).json({ message: 'Error calculating platform analytics' });
  }
};

module.exports = {
  getUsers,
  toggleUserActive,
  getRestaurants,
  updateRestaurantAdmin,
  getKycRequests,
  updateKycStatus,
  createCoupon,
  getAdminAnalytics,
};
