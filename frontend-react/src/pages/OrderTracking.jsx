import { useEffect, useState, useCallback } from 'react';
import { useParams, Link } from 'react-router-dom';
import { Package, MapPin, Clock, CheckCircle, XCircle, Truck, ChefHat, Star, RefreshCw } from 'lucide-react';
import api from '../services/api';
import { formatCurrency } from '../utils/helpers';
import { useRealTimeData, formatLastUpdated } from '../hooks/useRealTimeData';
import DeliveryTracking from '../components/delivery/DeliveryTracking';

export default function OrderTracking() {
  const { id } = useParams();
  const [order, setOrder] = useState(null);
  const [timeline, setTimeline] = useState([]);
  const [loading, setLoading] = useState(true);
  const [cancelling, setCancelling] = useState(false);
  const [showReviewForm, setShowReviewForm] = useState(false);
  const [reviewData, setReviewData] = useState({ rating: 5, comment: '' });
  const [submittingReview, setSubmittingReview] = useState(false);

  const fetchOrder = useCallback(async () => {
    try {
      const response = await api.get(`/orders/${id}/track`);
      if (response.success) {
        setOrder(response.data.order);
        setTimeline(response.data.timeline || []);
      }
    } catch (error) {
      console.error('Failed to fetch order:', error);
    } finally {
      setLoading(false);
    }
  }, [id]);

  // Real-time polling every 10 seconds for active orders
  const { lastUpdated, isPolling, refetch } = useRealTimeData(fetchOrder, {
    interval: 10000,
    enabled: true,
    deps: [id]
  });

  const handleCancelOrder = async () => {
    if (!window.confirm('Are you sure you want to cancel this order?')) return;
    
    try {
      setCancelling(true);
      const response = await api.post(`/orders/${id}/cancel`);
      if (response.success) {
        alert('Order cancelled successfully');
        refetch(); // Refresh order data
      }
    } catch (error) {
      console.error('Failed to cancel order:', error);
      alert(error.response?.data?.message || 'Failed to cancel order');
    } finally {
      setCancelling(false);
    }
  };

  const handleSubmitReview = async (e) => {
    e.preventDefault();
    try {
      setSubmittingReview(true);
      const response = await api.post('/reviews', {
        client_id: order.order_items?.[0]?.client_id,
        order_id: order.id,
        rating: reviewData.rating,
        comment: reviewData.comment,
      });
      if (response.success) {
        alert('Review submitted successfully!');
        setShowReviewForm(false);
      }
    } catch (error) {
      console.error('Failed to submit review:', error);
      alert(error.response?.data?.message || 'Failed to submit review');
    } finally {
      setSubmittingReview(false);
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary-500"></div>
      </div>
    );
  }

  if (!order) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="text-center">
          <h2 className="text-2xl font-bold text-gray-900 mb-2">Order not found</h2>
          <p className="text-gray-600 mb-4">The order you're looking for doesn't exist.</p>
          <Link to="/dashboard" className="text-primary-500 hover:text-primary-600 font-medium">
            View My Orders →
          </Link>
        </div>
      </div>
    );
  }

  const statusConfig = {
    pending: { icon: Clock, color: 'text-yellow-500', bg: 'bg-yellow-100' },
    confirmed: { icon: CheckCircle, color: 'text-blue-500', bg: 'bg-blue-100' },
    preparing: { icon: ChefHat, color: 'text-purple-500', bg: 'bg-purple-100' },
    ready: { icon: Package, color: 'text-green-500', bg: 'bg-green-100' },
    on_the_way: { icon: Truck, color: 'text-indigo-500', bg: 'bg-indigo-100' },
    delivered: { icon: CheckCircle, color: 'text-green-600', bg: 'bg-green-100' },
    cancelled: { icon: XCircle, color: 'text-red-500', bg: 'bg-red-100' },
  };

  const currentStatus = statusConfig[order.status] || statusConfig.pending;
  const StatusIcon = currentStatus.icon;

  return (
    <div className="min-h-screen bg-gray-50 py-8">
      <div className="max-w-4xl mx-auto px-4">
        {/* Header */}
        <div className="bg-white rounded-xl shadow-soft p-8 mb-6">
          <div className="flex items-center justify-between mb-6">
            <div>
              <div className="flex items-center gap-3 mb-2">
                <h1 className="text-3xl font-heading font-bold text-gray-900">
                  Order #{order.order_number}
                </h1>
                <button
                  onClick={refetch}
                  className={`p-2 rounded-lg hover:bg-gray-100 transition-colors ${isPolling ? 'animate-spin' : ''}`}
                  title="Refresh order status"
                >
                  <RefreshCw className="w-5 h-5 text-gray-600" />
                </button>
              </div>
              <p className="text-gray-600">
                Track your order in real-time
                {lastUpdated && <span className="ml-2 text-sm">• Updated {formatLastUpdated(lastUpdated)}</span>}
              </p>
            </div>
            <div className={`${currentStatus.bg} ${currentStatus.color} px-6 py-3 rounded-full flex items-center gap-2`}>
              <StatusIcon className="w-5 h-5" />
              <span className="font-bold capitalize">{order.status.replace('_', ' ')}</span>
            </div>
          </div>

          {/* Order Info */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <div>
              <p className="text-sm text-gray-600 mb-1">Restaurant</p>
              <p className="font-semibold text-gray-900">{order.restaurant?.name}</p>
            </div>
            <div>
              <p className="text-sm text-gray-600 mb-1">Total Amount</p>
              <p className="font-semibold text-gray-900">{formatCurrency(order.total_amount)}</p>
            </div>
            <div>
              <p className="text-sm text-gray-600 mb-1">Payment Method</p>
              <p className="font-semibold text-gray-900 capitalize">{order.payment_method}</p>
            </div>
          </div>
        </div>

        {/* Timeline */}
        <div className="bg-white rounded-xl shadow-soft p-8 mb-6">
          <h2 className="text-xl font-heading font-bold text-gray-900 mb-6">Order Timeline</h2>
          <div className="space-y-6">
            {timeline.map((event, index) => {
              const config = statusConfig[event.status] || statusConfig.pending;
              const EventIcon = config.icon;
              const isCompleted = event.completed;

              return (
                <div key={index} className="flex gap-4">
                  <div className={`w-12 h-12 rounded-full flex items-center justify-center flex-shrink-0 ${
                    isCompleted ? config.bg : 'bg-gray-100'
                  }`}>
                    <EventIcon className={`w-6 h-6 ${isCompleted ? config.color : 'text-gray-400'}`} />
                  </div>
                  <div className="flex-1">
                    <h3 className={`font-semibold mb-1 ${isCompleted ? 'text-gray-900' : 'text-gray-400'}`}>
                      {event.label}
                    </h3>
                    <p className={`text-sm ${isCompleted ? 'text-gray-600' : 'text-gray-400'}`}>
                      {event.description || (isCompleted ? 'Completed' : 'Pending')}
                    </p>
                    {event.time && (
                      <p className="text-xs text-gray-500 mt-1">{event.time}</p>
                    )}
                  </div>
                  {isCompleted && (
                    <CheckCircle className="w-5 h-5 text-green-500 flex-shrink-0 mt-1" />
                  )}
                </div>
              );
            })}
          </div>
        </div>

        {/* Live Delivery Tracking - Show only when order is out for delivery */}
        {(order.status === 'on_the_way' || order.status === 'out_for_delivery') && (
          <div className="mb-6">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-xl font-heading font-bold text-gray-900">Live Delivery Tracking</h2>
              {order.tracking_token && (
                <button
                  onClick={() => {
                    const trackingUrl = `${window.location.origin}/tracking/${order.tracking_token}`;
                    navigator.clipboard.writeText(trackingUrl);
                    alert('Tracking link copied to clipboard!');
                  }}
                  className="flex items-center gap-2 px-4 py-2 bg-blue-500 text-white rounded-lg hover:bg-blue-600 transition-colors text-sm"
                >
                  <Package className="w-4 h-4" />
                  Share Tracking Link
                </button>
              )}
            </div>
            <DeliveryTracking orderId={id} />
          </div>
        )}

        {/* Delivery Address */}
        <div className="bg-white rounded-xl shadow-soft p-8 mb-6">
          <div className="flex items-start gap-3">
            <MapPin className="w-6 h-6 text-primary-500 mt-1" />
            <div>
              <h2 className="text-xl font-heading font-bold text-gray-900 mb-2">Delivery Address</h2>
              <p className="text-gray-600">{order.address}</p>
              {order.phone && (
                <p className="text-sm text-gray-500 mt-2">
                  <span className="font-medium">Phone:</span> {order.phone}
                </p>
              )}
            </div>
          </div>
        </div>

        {/* Order Items */}
        <div className="bg-white rounded-xl shadow-soft p-8">
          <h2 className="text-xl font-heading font-bold text-gray-900 mb-6">Order Items</h2>
          <div className="space-y-4">
            {order.order_items?.map((item) => (
              <div key={item.id} className="flex items-center justify-between">
                <div className="flex items-center gap-4">
                  <div className="text-gray-900 font-medium">
                    {item.qty}x {item.product?.name}
                  </div>
                </div>
                <div className="font-semibold text-gray-900">
                  {formatCurrency(item.price * item.qty)}
                </div>
              </div>
            ))}
          </div>

          <div className="border-t mt-6 pt-6">
            <div className="flex items-center justify-between text-lg font-bold">
              <span>Total</span>
              <span className="text-primary-500">{formatCurrency(order.total_amount)}</span>
            </div>
          </div>
        </div>

        {/* Review Form (for delivered orders) */}
        {order.status === 'delivered' && (
          <div className="bg-white rounded-xl shadow-soft p-8 mb-6">
            <h2 className="text-xl font-heading font-bold text-gray-900 mb-4">Rate Your Experience</h2>
            {!showReviewForm ? (
              <button
                onClick={() => setShowReviewForm(true)}
                className="flex items-center gap-2 px-6 py-3 bg-primary-500 text-white rounded-lg font-semibold hover:bg-primary-600 transition-colors"
              >
                <Star className="w-5 h-5" />
                Write a Review
              </button>
            ) : (
              <form onSubmit={handleSubmitReview} className="space-y-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">Rating</label>
                  <div className="flex gap-2">
                    {[1, 2, 3, 4, 5].map((star) => (
                      <button
                        key={star}
                        type="button"
                        onClick={() => setReviewData({ ...reviewData, rating: star })}
                        className="focus:outline-none"
                      >
                        <Star
                          className={`w-8 h-8 transition-colors ${
                            star <= reviewData.rating
                              ? 'fill-yellow-400 text-yellow-400'
                              : 'text-gray-300 hover:text-yellow-400'
                          }`}
                        />
                      </button>
                    ))}
                  </div>
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">Comment (optional)</label>
                  <textarea
                    value={reviewData.comment}
                    onChange={(e) => setReviewData({ ...reviewData, comment: e.target.value })}
                    rows={4}
                    className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-transparent"
                    placeholder="Share your experience..."
                  />
                </div>
                <div className="flex gap-3">
                  <button
                    type="submit"
                    disabled={submittingReview}
                    className="px-6 py-3 bg-primary-500 text-white rounded-lg font-semibold hover:bg-primary-600 disabled:opacity-50 transition-colors"
                  >
                    {submittingReview ? 'Submitting...' : 'Submit Review'}
                  </button>
                  <button
                    type="button"
                    onClick={() => setShowReviewForm(false)}
                    className="px-6 py-3 bg-gray-100 text-gray-700 rounded-lg font-semibold hover:bg-gray-200 transition-colors"
                  >
                    Cancel
                  </button>
                </div>
              </form>
            )}
          </div>
        )}

        {/* Actions */}
        <div className="mt-6 flex gap-4">
          <Link
            to="/orders"
            className="flex-1 bg-gray-100 text-gray-700 py-3 rounded-lg font-semibold hover:bg-gray-200 transition-colors text-center"
          >
            View All Orders
          </Link>
          {order.status === 'pending' && (
            <button 
              onClick={handleCancelOrder}
              disabled={cancelling}
              className="flex-1 bg-red-500 text-white py-3 rounded-lg font-semibold hover:bg-red-600 transition-colors disabled:opacity-50"
            >
              {cancelling ? 'Cancelling...' : 'Cancel Order'}
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
