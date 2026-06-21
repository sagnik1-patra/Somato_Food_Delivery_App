const prisma = require('../config/db');
const { calculateDistance, predictETA, calculateDeliveryFee, getAIRecommendations } = require('../services/aiRecommendationService');
const { notifyCustomerNewOrder, notifyNewOrder } = require('../services/socketService');

// 1. Get Restaurants with complex filters
const getRestaurants = async (req, res) => {
  try {
    const { search, rating, price, veg, delivery_time, distance, lat, lng } = req.query;

    const whereClause = { isActive: true };

    // Search filter: matches restaurant name or cuisine tags
    if (search) {
      whereClause.OR = [
        { name: { contains: search, mode: 'insensitive' } },
        { cuisineTypes: { contains: search, mode: 'insensitive' } },
      ];
    }

    // Veg / Non-veg filter
    if (veg === 'true') {
      whereClause.isVeg = true;
    }

    // Rating filter
    if (rating) {
      whereClause.rating = { gte: parseFloat(rating) };
    }

    // Price category filter
    // e.g. 1 = budget (< 150), 2 = mid (150-400), 3 = premium (400+)
    if (price) {
      if (price === '1') {
        whereClause.deliveryFeeBase = { lte: 25 }; // Proxies budget
      } else if (price === '2') {
        whereClause.deliveryFeeBase = { gt: 25, lte: 40 };
      } else if (price === '3') {
        whereClause.deliveryFeeBase = { gt: 40 };
      }
    }

    // Max delivery time filter
    if (delivery_time) {
      whereClause.deliveryTimeEst = { lte: parseInt(delivery_time) };
    }

    let restaurants = await prisma.restaurant.findMany({
      where: whereClause,
      include: {
        menuItems: true,
      },
    });

    // Distance and Location Filter (requires customer lat/lng)
    const userLat = lat ? parseFloat(lat) : 12.9279; // Default to Bangalore coordinates
    const userLng = lng ? parseFloat(lng) : 77.6801;

    // Calculate actual distance dynamically for each restaurant
    restaurants = restaurants.map((r) => {
      // Simulate real restaurant coordinates if they are dynamic, or use fixed ones
      // We simulate restaurant coordinates around Bangalore HSR/Bellandur area
      const rLat = userLat + (Math.random() - 0.5) * 0.05;
      const rLng = userLng + (Math.random() - 0.5) * 0.05;
      const dist = parseFloat(calculateDistance(userLat, userLng, rLat, rLng).toFixed(1));
      const deliveryFee = parseFloat(calculateDeliveryFee(dist).toFixed(1));
      const eta = predictETA(dist);

      return {
        ...r,
        cuisineTypes: r.cuisineTypes ? r.cuisineTypes.split(', ') : [],
        distanceEst: dist,
        deliveryFeeBase: deliveryFee,
        deliveryTimeEst: eta,
      };
    });

    // Filter by max distance if requested
    if (distance) {
      const maxDistance = parseFloat(distance);
      restaurants = restaurants.filter((r) => r.distanceEst <= maxDistance);
    }

    return res.json(restaurants);
  } catch (error) {
    console.error('Get Restaurants Error:', error);
    return res.status(500).json({ message: 'Error retrieving restaurants' });
  }
};

// 2. Get Restaurant details and menus
const getRestaurantDetails = async (req, res) => {
  try {
    const { id } = req.params;

    const restaurant = await prisma.restaurant.findUnique({
      where: { id },
      include: {
        menuItems: {
          where: { isAvailable: true },
        },
      },
    });

    if (!restaurant) {
      return res.status(404).json({ message: 'Restaurant not found' });
    }

    return res.json({
      ...restaurant,
      cuisineTypes: restaurant.cuisineTypes ? restaurant.cuisineTypes.split(', ') : [],
    });
  } catch (error) {
    console.error('Get Restaurant Details Error:', error);
    return res.status(500).json({ message: 'Error retrieving restaurant details' });
  }
};

// 3. Place new order
const placeOrder = async (req, res) => {
  try {
    const { restaurantId, addressId, items, paymentMethod, couponCode } = req.body;
    const customerId = req.user.id;

    if (!restaurantId || !addressId || !items || items.length === 0) {
      return res.status(400).json({ message: 'Incomplete order information' });
    }

    // 1. Fetch restaurant
    const restaurant = await prisma.restaurant.findUnique({
      where: { id: restaurantId },
    });
    if (!restaurant) {
      return res.status(404).json({ message: 'Restaurant not found' });
    }

    // 2. Verify Address
    const address = await prisma.address.findUnique({
      where: { id: addressId },
    });
    if (!address || address.userId !== customerId) {
      return res.status(400).json({ message: 'Invalid delivery address' });
    }

    // 3. Calculate order total
    let totalAmount = 0;
    const orderItemsData = [];

    for (const item of items) {
      const menuItem = await prisma.menuItem.findUnique({
        where: { id: item.menuItemId },
      });

      if (!menuItem || menuItem.restaurantId !== restaurantId) {
        return res.status(400).json({ message: `Menu item ${item.menuItemId} is invalid` });
      }

      totalAmount += menuItem.price * item.quantity;
      orderItemsData.push({
        menuItemId: menuItem.id,
        name: menuItem.name,
        price: menuItem.price,
        quantity: item.quantity,
      });
    }

    // 4. Calculate Distance & Delivery Fee
    // Calculate distance between customer address and center coordinates
    const distance = calculateDistance(12.9279, 77.6801, address.latitude, address.longitude);
    const deliveryFee = parseFloat(calculateDeliveryFee(distance).toFixed(1));
    const eta = predictETA(distance);

    // 5. Coupon discount validation
    let discountAmount = 0.0;
    let couponId = null;

    if (couponCode) {
      const coupon = await prisma.coupon.findUnique({
        where: { code: couponCode.toUpperCase() },
      });

      if (coupon && coupon.isActive && new Date() < new Date(coupon.activeUntil)) {
        if (totalAmount >= coupon.minOrderValue) {
          if (coupon.discountType === 'PERCENTAGE') {
            discountAmount = (totalAmount * coupon.discountValue) / 100;
            if (coupon.maxDiscount && discountAmount > coupon.maxDiscount) {
              discountAmount = coupon.maxDiscount;
            }
          } else {
            discountAmount = coupon.discountValue;
          }
          couponId = coupon.id;
        }
      }
    }

    const finalAmount = Math.max(0, totalAmount - discountAmount + deliveryFee);

    // 6. Create database records in a transaction
    const order = await prisma.$transaction(async (tx) => {
      const newOrder = await tx.order.create({
        data: {
          customerId,
          restaurantId,
          status: 'PENDING',
          totalAmount,
          discountAmount,
          deliveryFee,
          finalAmount,
          addressId,
          paymentMethod: paymentMethod || 'COD',
          paymentStatus: paymentMethod === 'COD' ? 'PENDING' : 'COMPLETED',
          couponId,
          etaMinutes: eta,
          orderItems: {
            create: orderItemsData,
          },
        },
        include: {
          orderItems: true,
          restaurant: true,
          customer: true,
        },
      });

      // Update customer loyalty points (1 point per ₹100 spent)
      const pointsEarned = Math.floor(finalAmount / 100);
      if (pointsEarned > 0) {
        await tx.user.update({
          where: { id: customerId },
          data: { loyaltyPoints: { increment: pointsEarned } },
        });
      }

      return newOrder;
    });

    // 7. Push Notifications via WebSockets and mock channels
    notifyNewOrder(restaurantId, order);
    await notifyCustomerNewOrder(req.user, order);

    return res.status(201).json(order);
  } catch (error) {
    console.error('Place Order Error:', error);
    return res.status(500).json({ message: 'Error processing order' });
  }
};

// 4. Get order history
const getOrderHistory = async (req, res) => {
  try {
    const orders = await prisma.order.findMany({
      where: { customerId: req.user.id },
      include: {
        orderItems: true,
        restaurant: true,
        deliveryPartner: {
          select: { name: true, phone: true },
        },
      },
      orderBy: { createdAt: 'desc' },
    });
    return res.json(orders);
  } catch (error) {
    console.error('Get Orders Error:', error);
    return res.status(500).json({ message: 'Error fetching order history' });
  }
};

// 5. Get order detail and live tracking state
const getOrderDetail = async (req, res) => {
  try {
    const { id } = req.params;
    const order = await prisma.order.findUnique({
      where: { id },
      include: {
        orderItems: true,
        restaurant: true,
        address: true,
        deliveryPartner: {
          select: {
            id: true,
            name: true,
            phone: true,
            locations: {
              take: 1,
              orderBy: { updatedAt: 'desc' },
            },
          },
        },
      },
    });

    if (!order || (order.customerId !== req.user.id && req.user.role === 'CUSTOMER')) {
      return res.status(404).json({ message: 'Order not found' });
    }

    return res.json(order);
  } catch (error) {
    console.error('Get Order Detail Error:', error);
    return res.status(500).json({ message: 'Error fetching order details' });
  }
};

// 6. Review order
const addReview = async (req, res) => {
  try {
    const { orderId, foodRating, deliveryRating, comment } = req.body;
    const customerId = req.user.id;

    const order = await prisma.order.findUnique({
      where: { id: orderId },
    });

    if (!order || order.customerId !== customerId) {
      return res.status(400).json({ message: 'Invalid order' });
    }

    // Create review
    const review = await prisma.review.create({
      data: {
        orderId,
        customerId,
        restaurantId: order.restaurantId,
        foodRating: parseInt(foodRating),
        deliveryRating: parseInt(deliveryRating),
        comment,
      },
    });

    // Update restaurant's cumulative rating
    const reviews = await prisma.review.findMany({
      where: { restaurantId: order.restaurantId },
    });

    const totalRating = reviews.reduce((sum, r) => sum + r.foodRating, 0);
    const newRating = parseFloat((totalRating / reviews.length).toFixed(1));

    await prisma.restaurant.update({
      where: { id: order.restaurantId },
      data: {
        rating: newRating,
        ratingCount: reviews.length,
      },
    });

    return res.status(201).json(review);
  } catch (error) {
    console.error('Add Review Error:', error);
    return res.status(500).json({ message: 'Error creating review' });
  }
};

// 7. Address operations
const addAddress = async (req, res) => {
  try {
    const { title, street, city, state, postalCode, latitude, longitude } = req.body;
    const userId = req.user.id;

    const address = await prisma.address.create({
      data: {
        userId,
        title,
        street,
        city,
        state,
        postalCode,
        latitude: parseFloat(latitude) || 12.9279,
        longitude: parseFloat(longitude) || 77.6801,
      },
    });

    return res.status(201).json(address);
  } catch (error) {
    console.error('Add Address Error:', error);
    return res.status(500).json({ message: 'Error creating address' });
  }
};

const getAddresses = async (req, res) => {
  try {
    const addresses = await prisma.address.findMany({
      where: { userId: req.user.id },
    });
    return res.json(addresses);
  } catch (error) {
    console.error('Get Addresses Error:', error);
    return res.status(500).json({ message: 'Error fetching addresses' });
  }
};

// 8. Coupons
const getCoupons = async (req, res) => {
  try {
    const coupons = await prisma.coupon.findMany({
      where: {
        isActive: true,
        activeUntil: { gte: new Date() },
      },
    });
    return res.json(coupons);
  } catch (error) {
    console.error('Get Coupons Error:', error);
    return res.status(500).json({ message: 'Error fetching coupons' });
  }
};

// 9. AI Recommendations
const getRecommendations = async (req, res) => {
  try {
    const items = await getAIRecommendations(req.user.id);
    return res.json(items);
  } catch (error) {
    console.error('Recommendations API Error:', error);
    return res.status(500).json({ message: 'Error fetching recommendations' });
  }
};

module.exports = {
  getRestaurants,
  getRestaurantDetails,
  placeOrder,
  getOrderHistory,
  getOrderDetail,
  addReview,
  addAddress,
  getAddresses,
  getCoupons,
  getRecommendations,
};
