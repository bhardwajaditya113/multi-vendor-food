import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { MapPin, CreditCard, Wallet, Banknote, ArrowLeft, Check, Loader2 } from 'lucide-react';
import { useCartStore } from '../store/cartStore';
import { useAuthStore } from '../store/authStore';
import { formatCurrency } from '../utils/helpers';
import api from '../services/api';
import { initRazorpayPayment } from '../services/payment';

export default function Checkout() {
  const navigate = useNavigate();
  const { items, getTotalAmount, clearCart } = useCartStore();
  const { user } = useAuthStore();

  const [loading, setLoading] = useState(false);
  const [paymentLoading, setPaymentLoading] = useState(false);
  const [step, setStep] = useState(1); // 1: Address, 2: Payment, 3: Confirmation

  const [formData, setFormData] = useState({
    // Address
    address: '',
    city: '',
    state: '',
    zip_code: '',
    phone: '',
    delivery_instructions: '',
    // Payment
    payment_method: 'cash',
    card_number: '',
    card_name: '',
    card_expiry: '',
    card_cvv: '',
  });

  const deliveryFee = 5.00;
  const subtotal = getTotalAmount();
  const total = subtotal + deliveryFee;

  const handleChange = (e) => {
    setFormData({
      ...formData,
      [e.target.name]: e.target.value,
    });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    
    if (step === 1) {
      // Validate address
      if (!formData.address || !formData.city || !formData.phone) {
        alert('Please fill in all required address fields');
        return;
      }
      setStep(2);
      return;
    }

    if (step === 2) {
      // Place order
      try {
        setLoading(true);
        
        const orderData = {
          delivery_address: formData.address,
          city: formData.city,
          state: formData.state,
          zip_code: formData.zip_code,
          phone: formData.phone,
          delivery_instructions: formData.delivery_instructions,
          payment_method: formData.payment_method,
          items: items.map(item => ({
            product_id: item.id,
            quantity: item.quantity,
            price: item.price,
          })),
        };

        const response = await api.post('/orders', orderData);
        
        if (response.success) {
          const orderId = response.data.id;
          
          // If payment method is Razorpay, initiate payment
          if (formData.payment_method === 'razorpay') {
            setPaymentLoading(true);
            await initRazorpayPayment({
              amount: total,
              orderId: orderId,
              customerName: user?.name || '',
              customerEmail: user?.email || '',
              customerPhone: formData.phone,
              onSuccess: (paymentData) => {
                setPaymentLoading(false);
                clearCart();
                navigate(`/orders/${orderId}`, { 
                  state: { paymentSuccess: true, paymentId: paymentData.razorpay_payment_id } 
                });
              },
              onFailure: (error) => {
                setPaymentLoading(false);
                console.error('Payment failed:', error);
                alert('Payment failed. Your order has been placed but payment is pending. Please try again from your orders page.');
                navigate(`/orders/${orderId}`);
              },
              onDismiss: () => {
                setPaymentLoading(false);
                alert('Payment cancelled. Your order has been placed but payment is pending.');
                navigate(`/orders/${orderId}`);
              },
            });
          } else {
            // Cash on delivery or other methods
            clearCart();
            navigate(`/orders/${orderId}`);
          }
        }
      } catch (error) {
        console.error('Failed to place order:', error);
        alert('Failed to place order. Please try again.');
      } finally {
        setLoading(false);
      }
    }
  };

  if (items.length === 0) {
    navigate('/cart');
    return null;
  }

  return (
    <div className="min-h-screen bg-gray-50 py-8">
      <div className="max-w-7xl mx-auto px-4">
        {/* Header */}
        <div className="mb-8">
          <button
            onClick={() => step === 1 ? navigate('/cart') : setStep(step - 1)}
            className="flex items-center gap-2 text-gray-600 hover:text-gray-900 mb-4"
          >
            <ArrowLeft className="w-5 h-5" />
            Back
          </button>
          <h1 className="text-3xl font-heading font-bold text-gray-900">Checkout</h1>
        </div>

        {/* Progress Steps */}
        <div className="mb-8">
          <div className="flex items-center justify-center gap-4">
            {[1, 2].map((s) => (
              <div key={s} className="flex items-center">
                <div
                  className={`w-10 h-10 rounded-full flex items-center justify-center font-bold ${
                    step >= s
                      ? 'bg-primary-500 text-white'
                      : 'bg-gray-200 text-gray-500'
                  }`}
                >
                  {step > s ? <Check className="w-6 h-6" /> : s}
                </div>
                <span
                  className={`ml-2 font-medium ${
                    step >= s ? 'text-gray-900' : 'text-gray-500'
                  }`}
                >
                  {s === 1 ? 'Delivery Address' : 'Payment'}
                </span>
                {s < 2 && (
                  <div
                    className={`w-20 h-1 mx-4 ${
                      step > s ? 'bg-primary-500' : 'bg-gray-200'
                    }`}
                  />
                )}
              </div>
            ))}
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          {/* Form */}
          <div className="lg:col-span-2">
            <form onSubmit={handleSubmit} className="bg-white rounded-xl shadow-soft p-8">
              {/* Step 1: Address */}
              {step === 1 && (
                <div>
                  <div className="flex items-center gap-3 mb-6">
                    <div className="w-12 h-12 bg-primary-100 rounded-full flex items-center justify-center">
                      <MapPin className="w-6 h-6 text-primary-500" />
                    </div>
                    <div>
                      <h2 className="text-xl font-heading font-bold text-gray-900">
                        Delivery Address
                      </h2>
                      <p className="text-sm text-gray-600">Where should we deliver your order?</p>
                    </div>
                  </div>

                  <div className="space-y-4">
                    <div>
                      <label className="block text-sm font-semibold text-gray-900 mb-2">
                        Street Address *
                      </label>
                      <input
                        type="text"
                        name="address"
                        value={formData.address}
                        onChange={handleChange}
                        placeholder="123 Main Street, Apt 4B"
                        required
                        className="w-full px-4 py-3 border-2 border-gray-200 rounded-lg focus:border-primary-500 focus:outline-none"
                      />
                    </div>

                    <div className="grid grid-cols-2 gap-4">
                      <div>
                        <label className="block text-sm font-semibold text-gray-900 mb-2">
                          City *
                        </label>
                        <input
                          type="text"
                          name="city"
                          value={formData.city}
                          onChange={handleChange}
                          required
                          className="w-full px-4 py-3 border-2 border-gray-200 rounded-lg focus:border-primary-500 focus:outline-none"
                        />
                      </div>
                      <div>
                        <label className="block text-sm font-semibold text-gray-900 mb-2">
                          State
                        </label>
                        <input
                          type="text"
                          name="state"
                          value={formData.state}
                          onChange={handleChange}
                          className="w-full px-4 py-3 border-2 border-gray-200 rounded-lg focus:border-primary-500 focus:outline-none"
                        />
                      </div>
                    </div>

                    <div className="grid grid-cols-2 gap-4">
                      <div>
                        <label className="block text-sm font-semibold text-gray-900 mb-2">
                          ZIP Code
                        </label>
                        <input
                          type="text"
                          name="zip_code"
                          value={formData.zip_code}
                          onChange={handleChange}
                          className="w-full px-4 py-3 border-2 border-gray-200 rounded-lg focus:border-primary-500 focus:outline-none"
                        />
                      </div>
                      <div>
                        <label className="block text-sm font-semibold text-gray-900 mb-2">
                          Phone Number *
                        </label>
                        <input
                          type="tel"
                          name="phone"
                          value={formData.phone}
                          onChange={handleChange}
                          required
                          className="w-full px-4 py-3 border-2 border-gray-200 rounded-lg focus:border-primary-500 focus:outline-none"
                        />
                      </div>
                    </div>

                    <div>
                      <label className="block text-sm font-semibold text-gray-900 mb-2">
                        Delivery Instructions (Optional)
                      </label>
                      <textarea
                        name="delivery_instructions"
                        value={formData.delivery_instructions}
                        onChange={handleChange}
                        rows={3}
                        placeholder="e.g., Ring the doorbell, Leave at door"
                        className="w-full px-4 py-3 border-2 border-gray-200 rounded-lg focus:border-primary-500 focus:outline-none resize-none"
                      />
                    </div>
                  </div>
                </div>
              )}

              {/* Step 2: Payment */}
              {step === 2 && (
                <div>
                  <div className="flex items-center gap-3 mb-6">
                    <div className="w-12 h-12 bg-primary-100 rounded-full flex items-center justify-center">
                      <CreditCard className="w-6 h-6 text-primary-500" />
                    </div>
                    <div>
                      <h2 className="text-xl font-heading font-bold text-gray-900">
                        Payment Method
                      </h2>
                      <p className="text-sm text-gray-600">Choose how you'd like to pay</p>
                    </div>
                  </div>

                  <div className="space-y-4 mb-6">
                    {/* Cash on Delivery */}
                    <label className="flex items-center gap-4 p-4 border-2 border-gray-200 rounded-lg cursor-pointer hover:border-primary-500 transition-colors">
                      <input
                        type="radio"
                        name="payment_method"
                        value="cash"
                        checked={formData.payment_method === 'cash'}
                        onChange={handleChange}
                        className="w-5 h-5 text-primary-500"
                      />
                      <Banknote className="w-6 h-6 text-gray-600" />
                      <div className="flex-1">
                        <p className="font-semibold text-gray-900">Cash on Delivery</p>
                        <p className="text-sm text-gray-600">Pay when you receive your order</p>
                      </div>
                    </label>

                    {/* Credit/Debit Card */}
                    <label className="flex items-center gap-4 p-4 border-2 border-gray-200 rounded-lg cursor-pointer hover:border-primary-500 transition-colors opacity-50">
                      <input
                        type="radio"
                        name="payment_method"
                        value="card"
                        checked={formData.payment_method === 'card'}
                        onChange={handleChange}
                        className="w-5 h-5 text-primary-500"
                        disabled
                      />
                      <CreditCard className="w-6 h-6 text-gray-600" />
                      <div className="flex-1">
                        <p className="font-semibold text-gray-900">Credit/Debit Card</p>
                        <p className="text-sm text-gray-600">Coming soon - Use Razorpay instead</p>
                      </div>
                    </label>

                    {/* Razorpay - Online Payment */}
                    <label className={`flex items-center gap-4 p-4 border-2 rounded-lg cursor-pointer transition-colors ${formData.payment_method === 'razorpay' ? 'border-primary-500 bg-primary-50' : 'border-gray-200 hover:border-primary-500'}`}>
                      <input
                        type="radio"
                        name="payment_method"
                        value="razorpay"
                        checked={formData.payment_method === 'razorpay'}
                        onChange={handleChange}
                        className="w-5 h-5 text-primary-500"
                      />
                      <div className="w-6 h-6 flex items-center justify-center">
                        <svg viewBox="0 0 24 24" className="w-6 h-6" fill="none">
                          <path d="M3 10L12 3L21 10V21H3V10Z" stroke="#2563eb" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
                          <path d="M9 21V15H15V21" stroke="#2563eb" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
                        </svg>
                      </div>
                      <div className="flex-1">
                        <p className="font-semibold text-gray-900">Razorpay</p>
                        <p className="text-sm text-gray-600">Cards, UPI, NetBanking, Wallets</p>
                      </div>
                      <span className="text-xs bg-green-100 text-green-800 px-2 py-1 rounded-full font-medium">Recommended</span>
                    </label>

                    {/* Digital Wallet */}
                    <label className="flex items-center gap-4 p-4 border-2 border-gray-200 rounded-lg cursor-pointer hover:border-primary-500 transition-colors opacity-50">
                      <input
                        type="radio"
                        name="payment_method"
                        value="wallet"
                        checked={formData.payment_method === 'wallet'}
                        onChange={handleChange}
                        className="w-5 h-5 text-primary-500"
                        disabled
                      />
                      <Wallet className="w-6 h-6 text-gray-600" />
                      <div className="flex-1">
                        <p className="font-semibold text-gray-900">Digital Wallet</p>
                        <p className="text-sm text-gray-600">Use Razorpay for wallet payments</p>
                      </div>
                    </label>
                  </div>

                  {/* Razorpay info */}
                  {formData.payment_method === 'razorpay' && (
                    <div className="p-4 bg-blue-50 rounded-lg border border-blue-200 mb-6">
                      <div className="flex items-start gap-3">
                        <div className="w-8 h-8 bg-blue-500 rounded-full flex items-center justify-center flex-shrink-0">
                          <Check className="w-4 h-4 text-white" />
                        </div>
                        <div>
                          <p className="font-semibold text-blue-900">Secure Payment with Razorpay</p>
                          <ul className="text-sm text-blue-700 mt-1 space-y-1">
                            <li>✓ Credit/Debit Cards (Visa, Mastercard, RuPay)</li>
                            <li>✓ UPI (Google Pay, PhonePe, Paytm)</li>
                            <li>✓ Net Banking (All major banks)</li>
                            <li>✓ Wallets (Paytm, Mobikwik, Freecharge)</li>
                          </ul>
                        </div>
                      </div>
                    </div>
                  )}

                  {/* Remove old card details section since Razorpay handles it */}
                  {formData.payment_method === 'card' && (
                    <div className="space-y-4 p-4 bg-gray-50 rounded-lg">
                      <div>
                        <label className="block text-sm font-semibold text-gray-900 mb-2">
                          Card Number
                        </label>
                        <input
                          type="text"
                          name="card_number"
                          value={formData.card_number}
                          onChange={handleChange}
                          placeholder="1234 5678 9012 3456"
                          className="w-full px-4 py-3 border-2 border-gray-200 rounded-lg focus:border-primary-500 focus:outline-none"
                        />
                      </div>

                      <div>
                        <label className="block text-sm font-semibold text-gray-900 mb-2">
                          Cardholder Name
                        </label>
                        <input
                          type="text"
                          name="card_name"
                          value={formData.card_name}
                          onChange={handleChange}
                          placeholder="John Doe"
                          className="w-full px-4 py-3 border-2 border-gray-200 rounded-lg focus:border-primary-500 focus:outline-none"
                        />
                      </div>

                      <div className="grid grid-cols-2 gap-4">
                        <div>
                          <label className="block text-sm font-semibold text-gray-900 mb-2">
                            Expiry Date
                          </label>
                          <input
                            type="text"
                            name="card_expiry"
                            value={formData.card_expiry}
                            onChange={handleChange}
                            placeholder="MM/YY"
                            className="w-full px-4 py-3 border-2 border-gray-200 rounded-lg focus:border-primary-500 focus:outline-none"
                          />
                        </div>
                        <div>
                          <label className="block text-sm font-semibold text-gray-900 mb-2">
                            CVV
                          </label>
                          <input
                            type="text"
                            name="card_cvv"
                            value={formData.card_cvv}
                            onChange={handleChange}
                            placeholder="123"
                            className="w-full px-4 py-3 border-2 border-gray-200 rounded-lg focus:border-primary-500 focus:outline-none"
                          />
                        </div>
                      </div>
                    </div>
                  )}
                </div>
              )}

              {/* Submit Button */}
              <button
                type="submit"
                disabled={loading || paymentLoading}
                className="w-full mt-6 bg-primary-500 text-white py-4 rounded-lg font-bold hover:bg-primary-600 transition-colors disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2"
              >
                {(loading || paymentLoading) && <Loader2 className="w-5 h-5 animate-spin" />}
                {loading || paymentLoading 
                  ? 'Processing...' 
                  : step === 1 
                    ? 'Continue to Payment' 
                    : formData.payment_method === 'razorpay'
                      ? 'Pay with Razorpay'
                      : 'Place Order'}
              </button>
            </form>
          </div>

          {/* Order Summary */}
          <div className="lg:col-span-1">
            <div className="bg-white rounded-xl shadow-soft p-6 sticky top-4">
              <h2 className="text-xl font-heading font-bold text-gray-900 mb-6">Order Summary</h2>

              <div className="space-y-3 mb-6 max-h-64 overflow-y-auto">
                {items.map((item) => (
                  <div key={item.id} className="flex gap-3">
                    <div className="flex-1">
                      <p className="font-medium text-gray-900">{item.name}</p>
                      <p className="text-sm text-gray-600">Qty: {item.quantity}</p>
                    </div>
                    <span className="font-semibold text-gray-900">
                      {formatCurrency(item.price * item.quantity)}
                    </span>
                  </div>
                ))}
              </div>

              <div className="space-y-3 pt-4 border-t">
                <div className="flex items-center justify-between text-gray-600">
                  <span>Subtotal</span>
                  <span className="font-semibold">{formatCurrency(subtotal)}</span>
                </div>
                <div className="flex items-center justify-between text-gray-600">
                  <span>Delivery Fee</span>
                  <span className="font-semibold">{formatCurrency(deliveryFee)}</span>
                </div>
                <div className="flex items-center justify-between pt-3 border-t">
                  <span className="text-lg font-bold text-gray-900">Total</span>
                  <span className="text-2xl font-bold text-primary-500">
                    {formatCurrency(total)}
                  </span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
