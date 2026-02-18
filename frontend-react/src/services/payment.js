import api from './api';

// Razorpay payment service
export const paymentApi = {
  // Get Razorpay config
  getConfig: () => api.get('/payment/config'),
  
  // Create a Razorpay order
  createOrder: (amount, orderId = null) => 
    api.post('/payment/create-order', { amount, order_id: orderId }),
  
  // Verify payment after completion
  verifyPayment: (data) => api.post('/payment/verify', data),
};

// Load Razorpay script dynamically
export const loadRazorpayScript = () => {
  return new Promise((resolve, reject) => {
    // Check if already loaded
    if (window.Razorpay) {
      resolve(true);
      return;
    }

    const script = document.createElement('script');
    script.src = 'https://checkout.razorpay.com/v1/checkout.js';
    script.async = true;
    script.onload = () => resolve(true);
    script.onerror = () => reject(new Error('Failed to load Razorpay SDK'));
    document.body.appendChild(script);
  });
};

// Initialize Razorpay payment
export const initRazorpayPayment = async ({
  amount,
  orderId = null,
  customerName,
  customerEmail,
  customerPhone,
  onSuccess,
  onFailure,
  onDismiss,
}) => {
  try {
    // Load Razorpay script if not already loaded
    await loadRazorpayScript();

    // Get config from backend
    const configResponse = await paymentApi.getConfig();
    if (!configResponse.success) {
      throw new Error('Failed to get payment config');
    }
    const config = configResponse.data;

    // Create order on backend
    const orderResponse = await paymentApi.createOrder(amount, orderId);
    if (!orderResponse.success) {
      throw new Error('Failed to create payment order');
    }
    const { razorpay_order_id, amount: amountInPaise, currency, key } = orderResponse.data;

    // Razorpay options
    const options = {
      key: key || config.key,
      amount: amountInPaise,
      currency: currency || 'INR',
      name: config.name || 'Food Marketplace',
      description: config.description || 'Food Order Payment',
      image: config.image || '/logo.png',
      order_id: razorpay_order_id,
      prefill: {
        name: customerName || '',
        email: customerEmail || '',
        contact: customerPhone || '',
      },
      theme: {
        color: '#f97316', // Orange color matching the app theme
      },
      handler: async function (response) {
        try {
          // Verify payment on backend
          const verifyResponse = await paymentApi.verifyPayment({
            razorpay_order_id: response.razorpay_order_id,
            razorpay_payment_id: response.razorpay_payment_id,
            razorpay_signature: response.razorpay_signature,
            order_id: orderId,
          });

          if (verifyResponse.success) {
            onSuccess && onSuccess({
              ...response,
              ...verifyResponse.data,
            });
          } else {
            onFailure && onFailure(new Error('Payment verification failed'));
          }
        } catch (error) {
          console.error('Payment verification error:', error);
          onFailure && onFailure(error);
        }
      },
      modal: {
        ondismiss: function () {
          onDismiss && onDismiss();
        },
        escape: true,
        animation: true,
      },
    };

    // Create Razorpay instance and open checkout
    const razorpay = new window.Razorpay(options);
    
    razorpay.on('payment.failed', function (response) {
      console.error('Payment failed:', response.error);
      onFailure && onFailure({
        code: response.error.code,
        description: response.error.description,
        reason: response.error.reason,
      });
    });

    razorpay.open();
    
    return razorpay;
  } catch (error) {
    console.error('Razorpay initialization error:', error);
    onFailure && onFailure(error);
    throw error;
  }
};

export default paymentApi;
