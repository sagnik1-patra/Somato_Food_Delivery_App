const prisma = require('../config/db');
const { notifyOrderUpdate } = require('../services/socketService');
const { notifyOutForDelivery, notifyOrderDelivered } = require('../services/notificationService');

// Upload KYC
const uploadKyc = async (req, res) => {
  try {
    const { documentType, documentNumber, documentUrl } = req.body;
    const deliveryPartnerId = req.user.id;

    if (!documentType || !documentNumber || !documentUrl) {
      return res.status(400).json({ message: 'All KYC fields are required' });
    }

    const kyc = await prisma.deliveryKyc.upsert({
      where: { deliveryPartnerId },
      update: {
        documentType,
        documentNumber,
        documentUrl,
        status: 'PENDING',
      },
      create: {
        deliveryPartnerId,
        documentType,
        documentNumber,
        documentUrl,
        status: 'PENDING',
      },
    });

    return res.status(201).json(kyc);
  } catch (error) {
    console.error('KYC Upload Error:', error);
    return res.status(500).json({ message: 'Error uploading KYC documents' });
  }
};

// Toggle status (online/offline)
const toggleStatus = async (req, res) => {
  try {
    const { isOnline, latitude, longitude } = req.body;
    const deliveryPartnerId = req.user.id;

    const existingLoc = await prisma.deliveryLocation.findFirst({
      where: { deliveryPartnerId },
    });

    let updatedLoc;
    if (existingLoc) {
      updatedLoc = await prisma.deliveryLocation.update({
        where: { id: existingLoc.id },
        data: {
          isOnline: isOnline ?? existingLoc.isOnline,
          latitude: latitude ? parseFloat(latitude) : existingLoc.latitude,
          longitude: longitude ? parseFloat(longitude) : existingLoc.longitude,
        },
      });
    } else {
      updatedLoc = await prisma.deliveryLocation.create({
        data: {
          deliveryPartnerId,
          isOnline: isOnline ?? true,
          latitude: latitude ? parseFloat(latitude) : 12.9279,
          longitude: longitude ? parseFloat(longitude) : 77.6801,
        },
      });
    }

    return res.json(updatedLoc);
  } catch (error) {
    console.error('Toggle Status Error:', error);
    return res.status(500).json({ message: 'Error toggling delivery partner status' });
  }
};

// Get driver location info and status
const getStatus = async (req, res) => {
  try {
    const deliveryPartnerId = req.user.id;
    let location = await prisma.deliveryLocation.findFirst({
      where: { deliveryPartnerId },
    });

    if (!location) {
      location = await prisma.deliveryLocation.create({
        data: {
          deliveryPartnerId,
          isOnline: false,
          latitude: 12.9279,
          longitude: 77.6801,
        },
      });
    }

    const kyc = await prisma.deliveryKyc.findUnique({
      where: { deliveryPartnerId },
    });

    return res.json({
      location,
      kycApproved: kyc ? kyc.status === 'APPROVED' : false,
      kycStatus: kyc ? kyc.status : 'NOT_SUBMITTED',
    });
  } catch (error) {
    console.error('Get Driver Status Error:', error);
    return res.status(500).json({ message: 'Error fetching driver status' });
  }
};

// Get assigned or nearby pending delivery requests
const getOrders = async (req, res) => {
  try {
    const deliveryPartnerId = req.user.id;

    // Fetch orders assigned specifically to this driver, or general active orders that driver can pick up
    const orders = await prisma.order.findMany({
      where: {
        OR: [
          { deliveryPartnerId },
          {
            status: 'PREPARING',
            deliveryPartnerId: null,
          },
        ],
      },
      include: {
        orderItems: true,
        restaurant: true,
        address: true,
        customer: {
          select: { name: true, phone: true },
        },
      },
      orderBy: { createdAt: 'desc' },
    });

    return res.json(orders);
  } catch (error) {
    console.error('Get Delivery Orders Error:', error);
    return res.status(500).json({ message: 'Error retrieving delivery jobs' });
  }
};

// Update order delivery status (Accept -> Out For Delivery -> Delivered)
const updateDeliveryStatus = async (req, res) => {
  try {
    const { id } = req.params;
    const { status } = req.body; // ACCEPTED, OUT_FOR_DELIVERY, DELIVERED
    const deliveryPartnerId = req.user.id;

    const order = await prisma.order.findUnique({
      where: { id },
      include: {
        customer: true,
      },
    });

    if (!order) {
      return res.status(404).json({ message: 'Order not found' });
    }

    // Prepare update parameters
    const updateData = { status };
    if (status === 'ACCEPTED' || !order.deliveryPartnerId) {
      updateData.deliveryPartnerId = deliveryPartnerId;
    }

    if (status === 'DELIVERED') {
      updateData.paymentStatus = 'COMPLETED'; // auto complete payment upon delivery (especially for COD)
    }

    const updatedOrder = await prisma.order.update({
      where: { id },
      data: updateData,
      include: {
        customer: true,
      },
    });

    // Notify clients real-time via WebSocket
    notifyOrderUpdate(id, status, { driverId: deliveryPartnerId });

    // Send notifications based on state
    if (status === 'OUT_FOR_DELIVERY') {
      await notifyOutForDelivery(order.customer, updatedOrder, req.user.name);
    } else if (status === 'DELIVERED') {
      // Calculate earnings record for delivery rider
      // Standard rider earning: 80% of delivery fee + ₹30 flat bonus incentive
      const riderEarning = (order.deliveryFee * 0.8) + 30.0;
      await prisma.earnings.create({
        data: {
          userId: deliveryPartnerId,
          orderId: id,
          amount: riderEarning,
          commission: 0.0,
          netAmount: riderEarning,
        },
      });

      await notifyOrderDelivered(order.customer, updatedOrder);
    }

    return res.json(updatedOrder);
  } catch (error) {
    console.error('Update Delivery Status Error:', error);
    return res.status(500).json({ message: 'Error updating delivery status' });
  }
};

// Save current driver location
const updateLocation = async (req, res) => {
  try {
    const { latitude, longitude } = req.body;
    const deliveryPartnerId = req.user.id;

    const loc = await prisma.deliveryLocation.findFirst({
      where: { deliveryPartnerId },
    });

    if (loc) {
      await prisma.deliveryLocation.update({
        where: { id: loc.id },
        data: {
          latitude: parseFloat(latitude),
          longitude: parseFloat(longitude),
          updatedAt: new Date(),
        },
      });
    } else {
      await prisma.deliveryLocation.create({
        data: {
          deliveryPartnerId,
          latitude: parseFloat(latitude),
          longitude: parseFloat(longitude),
          isOnline: true,
        },
      });
    }

    return res.json({ success: true, message: 'Location saved' });
  } catch (error) {
    console.error('Update Location Error:', error);
    return res.status(500).json({ message: 'Error updating GPS location' });
  }
};

// Earnings and delivery history
const getEarnings = async (req, res) => {
  try {
    const deliveryPartnerId = req.user.id;

    const history = await prisma.earnings.findMany({
      where: { userId: deliveryPartnerId },
      include: {
        order: {
          include: {
            restaurant: { select: { name: true } },
          },
        },
      },
      orderBy: { createdAt: 'desc' },
    });

    const totalPayout = history.reduce((sum, e) => sum + e.netAmount, 0);

    return res.json({
      totalPayout: parseFloat(totalPayout.toFixed(2)),
      deliveriesCount: history.length,
      history,
    });
  } catch (error) {
    console.error('Get Earnings Error:', error);
    return res.status(500).json({ message: 'Error fetching earnings history' });
  }
};

module.exports = {
  uploadKyc,
  toggleStatus,
  getStatus,
  getOrders,
  updateDeliveryStatus,
  updateLocation,
  getEarnings,
};
