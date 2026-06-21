const prisma = require('../config/db');
const { notifyOrderUpdate, notifyNewOrder } = require('../services/socketService');

// Register restaurant
const registerRestaurant = async (req, res) => {
  try {
    const { name, description, address, city, logoUrl, bannerUrl, cuisineTypes, isVeg, isNonVeg } = req.body;
    const ownerId = req.user.id;

    // Check if user already owns a restaurant
    const existing = await prisma.restaurant.findFirst({
      where: { ownerId },
    });

    if (existing) {
      return res.status(400).json({ message: 'User already owns a restaurant' });
    }

    const restaurant = await prisma.restaurant.create({
      data: {
        ownerId,
        name,
        description,
        address,
        city,
        logoUrl,
        bannerUrl,
        cuisineTypes: Array.isArray(cuisineTypes) ? cuisineTypes.join(', ') : (cuisineTypes || ''),
        isVeg: isVeg || false,
        isNonVeg: isNonVeg || true,
      },
    });

    return res.status(201).json(restaurant);
  } catch (error) {
    console.error('Register Restaurant Error:', error);
    return res.status(500).json({ message: 'Error registering restaurant' });
  }
};

// Get restaurant profile
const getProfile = async (req, res) => {
  try {
    const restaurant = await prisma.restaurant.findFirst({
      where: { ownerId: req.user.id },
    });

    if (!restaurant) {
      return res.status(404).json({ message: 'Restaurant profile not found. Please register first.' });
    }

    return res.json({
      ...restaurant,
      cuisineTypes: restaurant.cuisineTypes ? restaurant.cuisineTypes.split(', ') : [],
    });
  } catch (error) {
    console.error('Get Profile Error:', error);
    return res.status(500).json({ message: 'Error fetching profile' });
  }
};

// Update profile
const updateProfile = async (req, res) => {
  try {
    const { name, description, address, city, logoUrl, bannerUrl, cuisineTypes, isVeg, isNonVeg, isActive } = req.body;
    const ownerId = req.user.id;

    const restaurant = await prisma.restaurant.findFirst({
      where: { ownerId },
    });

    if (!restaurant) {
      return res.status(404).json({ message: 'Restaurant profile not found' });
    }

    const updated = await prisma.restaurant.update({
      where: { id: restaurant.id },
      data: {
        name,
        description,
        address,
        city,
        logoUrl,
        bannerUrl,
        cuisineTypes: Array.isArray(cuisineTypes) ? cuisineTypes.join(', ') : (cuisineTypes || ''),
        isVeg,
        isNonVeg,
        isActive,
      },
    });

    return res.json(updated);
  } catch (error) {
    console.error('Update Profile Error:', error);
    return res.status(500).json({ message: 'Error updating profile' });
  }
};

// Manage menu items
const getMenu = async (req, res) => {
  try {
    const restaurant = await prisma.restaurant.findFirst({
      where: { ownerId: req.user.id },
    });
    if (!restaurant) {
      return res.status(404).json({ message: 'Restaurant profile not found' });
    }

    const items = await prisma.menuItem.findMany({
      where: { restaurantId: restaurant.id },
    });

    return res.json(items);
  } catch (error) {
    console.error('Get Menu Error:', error);
    return res.status(500).json({ message: 'Error fetching menu items' });
  }
};

const addMenuItem = async (req, res) => {
  try {
    const { name, description, price, imageUrl, category, isVeg } = req.body;
    const restaurant = await prisma.restaurant.findFirst({
      where: { ownerId: req.user.id },
    });
    if (!restaurant) {
      return res.status(404).json({ message: 'Restaurant profile not found' });
    }

    const item = await prisma.menuItem.create({
      data: {
        restaurantId: restaurant.id,
        name,
        description,
        price: parseFloat(price),
        imageUrl,
        category,
        isVeg: isVeg || true,
      },
    });

    return res.status(201).json(item);
  } catch (error) {
    console.error('Add Menu Item Error:', error);
    return res.status(500).json({ message: 'Error adding menu item' });
  }
};

const updateMenuItem = async (req, res) => {
  try {
    const { id } = req.params;
    const { name, description, price, imageUrl, category, isVeg, isAvailable } = req.body;

    const item = await prisma.menuItem.findUnique({ where: { id } });
    if (!item) {
      return res.status(404).json({ message: 'Menu item not found' });
    }

    const restaurant = await prisma.restaurant.findUnique({
      where: { id: item.restaurantId },
    });
    if (restaurant.ownerId !== req.user.id) {
      return res.status(403).json({ message: 'Forbidden' });
    }

    const updated = await prisma.menuItem.update({
      where: { id },
      data: {
        name,
        description,
        price: price ? parseFloat(price) : undefined,
        imageUrl,
        category,
        isVeg,
        isAvailable,
      },
    });

    return res.json(updated);
  } catch (error) {
    console.error('Update Menu Item Error:', error);
    return res.status(500).json({ message: 'Error updating menu item' });
  }
};

const deleteMenuItem = async (req, res) => {
  try {
    const { id } = req.params;

    const item = await prisma.menuItem.findUnique({ where: { id } });
    if (!item) {
      return res.status(404).json({ message: 'Menu item not found' });
    }

    const restaurant = await prisma.restaurant.findUnique({
      where: { id: item.restaurantId },
    });
    if (restaurant.ownerId !== req.user.id) {
      return res.status(403).json({ message: 'Forbidden' });
    }

    await prisma.menuItem.delete({ where: { id } });
    return res.json({ message: 'Menu item deleted successfully' });
  } catch (error) {
    console.error('Delete Menu Item Error:', error);
    return res.status(500).json({ message: 'Error deleting menu item' });
  }
};

// View Orders
const getOrders = async (req, res) => {
  try {
    const restaurant = await prisma.restaurant.findFirst({
      where: { ownerId: req.user.id },
    });
    if (!restaurant) {
      return res.status(404).json({ message: 'Restaurant profile not found' });
    }

    const orders = await prisma.order.findMany({
      where: { restaurantId: restaurant.id },
      include: {
        orderItems: true,
        customer: {
          select: { name: true, phone: true, email: true },
        },
        address: true,
        deliveryPartner: {
          select: { name: true, phone: true },
        },
      },
      orderBy: { createdAt: 'desc' },
    });

    return res.json(orders);
  } catch (error) {
    console.error('Get Restaurant Orders Error:', error);
    return res.status(500).json({ message: 'Error fetching orders' });
  }
};

// Accept / Preparation / Order updates
const updateOrderStatus = async (req, res) => {
  try {
    const { id } = req.params;
    const { status } = req.body; // PENDING, ACCEPTED, PREPARING, OUT_FOR_DELIVERY, DELIVERED, CANCELLED

    const order = await prisma.order.findUnique({
      where: { id },
      include: {
        restaurant: true,
      },
    });

    if (!order) {
      return res.status(404).json({ message: 'Order not found' });
    }

    if (order.restaurant.ownerId !== req.user.id) {
      return res.status(403).json({ message: 'Forbidden' });
    }

    const updatedOrder = await prisma.order.update({
      where: { id },
      data: { status },
      include: {
        customer: true,
      },
    });

    // Notify Customer real-time
    notifyOrderUpdate(id, status);

    // Dynamic auto-driver simulation for quick test
    // If order accepted, we assign our demo delivery partner in the database to showcase full tracking flow
    if (status === 'ACCEPTED') {
      const demoDriver = await prisma.user.findFirst({
        where: { role: 'DELIVERY' },
      });
      if (demoDriver) {
        await prisma.order.update({
          where: { id },
          data: {
            deliveryPartnerId: demoDriver.id,
            status: 'PREPARING',
          },
        });
        notifyOrderUpdate(id, 'PREPARING', { driverId: demoDriver.id });
      }
    }

    return res.json(updatedOrder);
  } catch (error) {
    console.error('Update Order Status Error:', error);
    return res.status(500).json({ message: 'Error updating order status' });
  }
};

// Analytics Dashboard
const getAnalytics = async (req, res) => {
  try {
    const restaurant = await prisma.restaurant.findFirst({
      where: { ownerId: req.user.id },
    });

    if (!restaurant) {
      return res.status(404).json({ message: 'Restaurant profile not found' });
    }

    // Calc totals
    const orders = await prisma.order.findMany({
      where: {
        restaurantId: restaurant.id,
        status: 'DELIVERED',
      },
    });

    const totalOrders = orders.length;
    const totalSales = orders.reduce((sum, o) => sum + o.totalAmount, 0);
    
    // Commission calculated
    const commission = parseFloat(((totalSales * restaurant.commissionRate) / 100).toFixed(2));
    const netEarnings = parseFloat((totalSales - commission).toFixed(2));

    // Get menu counts
    const totalItemsCount = await prisma.menuItem.count({
      where: { restaurantId: restaurant.id },
    });

    // Simulated sales chart data
    const salesChart = [
      { name: 'Mon', sales: Math.round(totalSales * 0.1) },
      { name: 'Tue', sales: Math.round(totalSales * 0.12) },
      { name: 'Wed', sales: Math.round(totalSales * 0.15) },
      { name: 'Thu', sales: Math.round(totalSales * 0.13) },
      { name: 'Fri', sales: Math.round(totalSales * 0.22) },
      { name: 'Sat', sales: Math.round(totalSales * 0.18) },
      { name: 'Sun', sales: Math.round(totalSales * 0.1) },
    ];

    return res.json({
      totalOrders,
      totalSales,
      commission,
      netEarnings,
      totalItemsCount,
      salesChart,
    });
  } catch (error) {
    console.error('Get Analytics Error:', error);
    return res.status(500).json({ message: 'Error fetching analytics' });
  }
};

module.exports = {
  registerRestaurant,
  getProfile,
  updateProfile,
  getMenu,
  addMenuItem,
  updateMenuItem,
  deleteMenuItem,
  getOrders,
  updateOrderStatus,
  getAnalytics,
};
