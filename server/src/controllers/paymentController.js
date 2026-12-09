import crypto from 'crypto';
import Razorpay from 'razorpay';
import { sendError, sendSuccess } from '../utils/apiResponse.js';
import { supabaseAdmin } from '../config/supabase.js';
import { sendOrderConfirmationEmail } from '../services/emailService.js';
import { decrementStockForItems, restoreStockForItems } from '../services/inventoryService.js';
import { createOrderNotification } from '../services/notificationService.js';
import {
  calculateItemCount,
  calculateOrderTotal,
  resolveOrderItems,
} from '../services/orderPricingService.js';

let razorpayInstance;

const getRazorpayInstance = () => {
  if (!razorpayInstance) {
    razorpayInstance = new Razorpay({
      key_id: process.env.RAZORPAY_KEY_ID,
      key_secret: process.env.RAZORPAY_KEY_SECRET,
    });
  }
  return razorpayInstance;
};

const getUserId = (req) => req.user?.id || 'guest';
const getUserEmail = (req) => req.user?.email || '';
const getUserName = (req) => req.user?.user_metadata?.full_name || req.user?.email?.split('@')[0] || '';

const isValidSignature = (orderId, paymentId, signature, secret) => {
  if (!signature || !secret) return false;
  const expected = crypto
    .createHmac('sha256', secret)
    .update(`${orderId}|${paymentId}`)
    .digest('hex');
  const expectedBuf = Buffer.from(expected, 'utf8');
  const actualBuf = Buffer.from(String(signature), 'utf8');
  return expectedBuf.length === actualBuf.length && crypto.timingSafeEqual(expectedBuf, actualBuf);
};

export const createRazorpayOrder = async (req, res, next) => {
  try {
    const { amount, items } = req.body || {};

    let payableAmount = Number(amount);
    if (Array.isArray(items) && items.length > 0) {
      const resolvedItems = supabaseAdmin ? await resolveOrderItems(items) : items;
      payableAmount = calculateOrderTotal(resolvedItems, { includeCodFee: false });
    }

    if (!Number.isFinite(payableAmount) || payableAmount <= 0) {
      return sendError(res, 400, 'Invalid amount');
    }

    const amountInPaise = Math.round(payableAmount * 100);
    const hasRazorpayKeys = Boolean(process.env.RAZORPAY_KEY_ID && process.env.RAZORPAY_KEY_SECRET);

    if (!hasRazorpayKeys) {
      if (process.env.NODE_ENV === 'production') {
        return sendError(res, 503, 'Online payment gateway is not configured');
      }
      console.warn('Razorpay credentials not configured. Returning mock order for non-production.');
      return sendSuccess(
        res,
        { id: `mock_order_${Date.now()}`, amount: amountInPaise, currency: 'INR', is_mock: true },
        'Mock Order Created'
      );
    }

    const instance = getRazorpayInstance();

    const options = {
      amount: amountInPaise,
      currency: 'INR',
      receipt: `rcpt_${Date.now()}`,
    };

    const order = await instance.orders.create(options);

    return sendSuccess(
      res,
      { ...order, key_id: process.env.RAZORPAY_KEY_ID, is_mock: false },
      'Razorpay order created'
    );
  } catch (error) {
    console.error('Razorpay create order error:', error);
    return next(error);
  }
};

export const verifyPaymentAndCreateOrder = async (req, res, next) => {
  try {
    const {
      razorpay_payment_id,
      razorpay_order_id,
      razorpay_signature,
      items,
      address,
      paymentMethod,
      itemCount,
      product,
    } = req.body || {};

    if (!Array.isArray(items) || items.length === 0) {
      return sendError(res, 400, 'Order items are required');
    }

    if (!razorpay_order_id || !razorpay_payment_id) {
      return sendError(res, 400, 'Payment verification details are required');
    }

    const isMockOrder = String(razorpay_order_id).startsWith('mock_');
    const canUseMockOrder =
      isMockOrder &&
      process.env.NODE_ENV !== 'production' &&
      !process.env.RAZORPAY_KEY_SECRET;

    if (isMockOrder && !canUseMockOrder) {
      return sendError(res, 400, 'Mock payments are not allowed');
    }

    if (!isMockOrder) {
      if (!process.env.RAZORPAY_KEY_SECRET) {
        return sendError(res, 503, 'Online payment verification is not configured');
      }
      if (!isValidSignature(razorpay_order_id, razorpay_payment_id, razorpay_signature, process.env.RAZORPAY_KEY_SECRET)) {
        return sendError(res, 400, 'Invalid payment signature');
      }
    }

    const userId = getUserId(req);
    const userEmail = getUserEmail(req);
    const userName = getUserName(req);

    // Prevent duplicate order creation if payment verification is retried
    if (supabaseAdmin) {
      const { data: existingOrder, error: existingError } = await supabaseAdmin
        .from('orders')
        .select('*')
        .eq('razorpay_payment_id', String(razorpay_payment_id))
        .eq('user_id', userId)
        .maybeSingle();

      if (existingError) throw existingError;
      if (existingOrder) {
        return sendSuccess(res, existingOrder, 'Payment already verified', 200);
      }
    }

    const orderItems = supabaseAdmin ? await resolveOrderItems(items) : items;
    const authoritativeTotal = calculateOrderTotal(orderItems, { includeCodFee: false });
    const resolvedItemCount = calculateItemCount(orderItems, itemCount);

    if (!supabaseAdmin) {
      const mockOrder = {
        id: `local-${Date.now()}`,
        user_id: userId,
        status: 'Paid',
        payment_method: paymentMethod,
        total: authoritativeTotal,
        item_count: resolvedItemCount,
        product: product || 'Vedha Craft Order',
        items: orderItems,
        address: address || null,
        razorpay_payment_id,
        razorpay_order_id,
      };

      if (userEmail) {
        sendOrderConfirmationEmail({
          email: userEmail,
          name: userName,
          orderId: mockOrder.id,
          items: orderItems,
          total: authoritativeTotal,
          address: address || null,
        }).catch((err) => console.error('Background email error:', err));
      }

      return sendSuccess(res, mockOrder, 'Payment verified and order created', 201);
    }

    await decrementStockForItems(orderItems);

    const { data, error } = await supabaseAdmin
      .from('orders')
      .insert([
        {
          user_id: userId,
          status: 'Paid',
          payment_method: paymentMethod,
          total: authoritativeTotal,
          item_count: resolvedItemCount,
          product: product || 'Vedha Craft Order',
          items: orderItems,
          address: address || null,
          status_history: [{ status: 'Paid', at: new Date().toISOString() }],
          razorpay_payment_id: String(razorpay_payment_id),
          razorpay_order_id: String(razorpay_order_id),
        },
      ])
      .select()
      .single();

    if (error) {
      await restoreStockForItems(orderItems);
      throw error;
    }

    if (userEmail) {
      sendOrderConfirmationEmail({
        email: userEmail,
        name: userName,
        orderId: data.id,
        items: data.items || [],
        total: data.total,
        address: data.address || null,
      }).catch((err) => console.error('Background email error:', err));
    }

    createOrderNotification({
      userId,
      orderId: data.id,
      title: 'Payment Confirmed',
      message: `Your payment of Rs.${data.total} was successful and your order has been placed.`,
    }).catch((err) => console.error('Notification error:', err));

    return sendSuccess(res, data, 'Payment verified and order created', 201);
  } catch (error) {
    console.error('Razorpay verify error:', error);
    return next(error);
  }
};
