const prisma = require('../config/db');

// Stripe Session simulator
const createStripePayment = async (req, res) => {
  try {
    const { amount, orderId } = req.body;

    if (!amount || !orderId) {
      return res.status(400).json({ message: 'Amount and orderId are required' });
    }

    console.log(`[PAYMENT SIMULATOR] Initiating Stripe payment for Order: ${orderId}, Amount: ₹${amount}`);

    // Generate mock stripe response
    const mockSession = {
      id: `cs_test_${Math.random().toString(36).substr(2, 9)}`,
      url: `http://localhost:3000/checkout?payment_success=true&order_id=${orderId}`,
      amount_total: amount,
    };

    // Update order status if payment is pre-authorized
    await prisma.order.update({
      where: { id: orderId },
      data: {
        paymentStatus: 'COMPLETED',
      },
    });

    return res.json(mockSession);
  } catch (error) {
    console.error('Stripe Payment Error:', error);
    return res.status(500).json({ message: 'Stripe transaction creation failed' });
  }
};

// Razorpay Order simulator
const createRazorpayOrder = async (req, res) => {
  try {
    const { amount, orderId } = req.body;

    if (!amount || !orderId) {
      return res.status(400).json({ message: 'Amount and orderId are required' });
    }

    console.log(`[PAYMENT SIMULATOR] Initiating Razorpay payment order for Order: ${orderId}, Amount: ₹${amount}`);

    const mockRazorpayOrder = {
      id: `order_test_${Math.random().toString(36).substr(2, 9)}`,
      entity: 'order',
      amount: amount * 100, // paise
      amount_paid: 0,
      amount_due: amount * 100,
      currency: 'INR',
      receipt: `receipt_${orderId.slice(0, 8)}`,
      status: 'created',
    };

    return res.json(mockRazorpayOrder);
  } catch (error) {
    console.error('Razorpay Order Error:', error);
    return res.status(500).json({ message: 'Razorpay order creation failed' });
  }
};

const verifyRazorpayPayment = async (req, res) => {
  try {
    const { orderId, razorpayPaymentId, razorpayOrderId, razorpaySignature } = req.body;

    console.log(`[PAYMENT SIMULATOR] Verifying Razorpay payment for Order: ${orderId}, Payment ID: ${razorpayPaymentId}`);

    // Update order payment status
    await prisma.order.update({
      where: { id: orderId },
      data: {
        paymentStatus: 'COMPLETED',
      },
    });

    return res.json({ status: 'success', message: 'Payment verified and captured' });
  } catch (error) {
    console.error('Razorpay Verification Error:', error);
    return res.status(500).json({ message: 'Razorpay validation failed' });
  }
};

module.exports = {
  createStripePayment,
  createRazorpayOrder,
  verifyRazorpayPayment,
};
