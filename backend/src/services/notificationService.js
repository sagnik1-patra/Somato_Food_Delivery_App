/**
 * Notification Service
 * Simulates Push, SMS, and Email alerts.
 * Can be hooked up to Twilio (SMS), Resend/Nodemailer (Email), or FCM (Push).
 */

const sendSMS = async (to, message) => {
  console.log(`\n================= [SIMULATED SMS] =================`);
  console.log(`TO: ${to}`);
  console.log(`MESSAGE: ${message}`);
  console.log(`STATUS: Sent Successfully`);
  console.log(`===================================================\n`);
  return { success: true, messageId: `sms_mock_${Math.random().toString(36).substr(2, 9)}` };
};

const sendEmail = async (to, subject, text, html) => {
  console.log(`\n================ [SIMULATED EMAIL] ================`);
  console.log(`TO: ${to}`);
  console.log(`SUBJECT: ${subject}`);
  console.log(`BODY: ${text}`);
  console.log(`STATUS: Sent Successfully`);
  console.log(`===================================================\n`);
  return { success: true, messageId: `email_mock_${Math.random().toString(36).substr(2, 9)}` };
};

const sendPushNotification = async (userId, title, body, data = {}) => {
  console.log(`\n============= [SIMULATED PUSH ALERT] =============`);
  console.log(`USER ID: ${userId}`);
  console.log(`TITLE: ${title}`);
  console.log(`BODY: ${body}`);
  console.log(`METADATA:`, JSON.stringify(data, null, 2));
  console.log(`STATUS: Dispatched Successfully`);
  console.log(`===================================================\n`);
  return { success: true, messageId: `push_mock_${Math.random().toString(36).substr(2, 9)}` };
};

// High level flow helper
const notifyCustomerNewOrder = async (user, order) => {
  await sendSMS(user.phone || '9999999999', `Hi ${user.name}, your Somato order #${order.id.slice(0, 8)} of ₹${order.finalAmount} has been placed successfully!`);
  await sendEmail(
    user.email,
    'Order Placed Successfully - Somato',
    `Your order of ₹${order.finalAmount} has been placed. Tracking ID: ${order.id}`,
    `<p>Your order of ₹${order.finalAmount} has been placed. Tracking ID: ${order.id}</p>`
  );
  await sendPushNotification(user.id, 'Order Placed!', `Your order of ₹${order.finalAmount} has been received and is waiting for restaurant acceptance.`, { orderId: order.id });
};

const notifyOrderAccepted = async (user, order) => {
  await sendPushNotification(
    user.id,
    'Order Accepted!',
    `The restaurant is now preparing your delicious food. Estimated time: ${order.etaMinutes} mins.`,
    { orderId: order.id }
  );
};

const notifyOutForDelivery = async (user, order, driverName) => {
  await sendSMS(user.phone || '9999999999', `Somato order #${order.id.slice(0, 8)} is out for delivery with ${driverName}. Tracking: http://localhost:3000/tracking/${order.id}`);
  await sendPushNotification(
    user.id,
    'Out for Delivery!',
    `Your rider ${driverName} is on the way with your hot meal!`,
    { orderId: order.id }
  );
};

const notifyOrderDelivered = async (user, order) => {
  await sendPushNotification(
    user.id,
    'Delivered!',
    `Enjoy your food! Rate your experience in the Somato app.`,
    { orderId: order.id }
  );
};

module.exports = {
  sendSMS,
  sendEmail,
  sendPushNotification,
  notifyCustomerNewOrder,
  notifyOrderAccepted,
  notifyOutForDelivery,
  notifyOrderDelivered,
};
