import { useEffect, useState, useCallback } from 'react';
import { Link } from 'react-router-dom';
import { Package, Clock, CheckCircle, XCircle, Eye, RefreshCw, Truck } from 'lucide-react';
import api from '../services/api';
import { formatCurrency } from '../utils/helpers';
import { useRealTimeData, formatLastUpdated } from '../hooks/useRealTimeData';

export default function Orders() {
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState('all');

  const fetchOrders = useCallback(async () => {
    try {
      const response = await api.get('/orders');
      if (response.success) {
        const ordersData = response.data?.data || response.data || [];
        setOrders(Array.isArray(ordersData) ? ordersData : []);
      }
    } catch (error) {
      console.error('Failed to fetch orders:', error);
    } finally {
      setLoading(false);
    }
  }, []);

  // Real-time polling every 10 seconds
  const { lastUpdated, isPolling, refetch } = useRealTimeData(fetchOrders, {
    interval: 10000,
    enabled: true
  });

  const statusConfig = {
    pending: { icon: Clock, color: 'text-yellow-600', bg: 'bg-yellow-100', label: 'Pending' },
    confirmed: { icon: CheckCircle, color: 'text-blue-600', bg: 'bg-blue-100', label: 'Confirmed' },
    preparing: { icon: Package, color: 'text-purple-600', bg: 'bg-purple-100', label: 'Preparing' },
    ready: { icon: CheckCircle, color: 'text-green-600', bg: 'bg-green-100', label: 'Ready' },
    on_the_way: { icon: Truck, color: 'text-indigo-600', bg: 'bg-indigo-100', label: 'On the Way' },
    delivered: { icon: CheckCircle, color: 'text-green-700', bg: 'bg-green-100', label: 'Delivered' },
    cancelled: { icon: XCircle, color: 'text-red-600', bg: 'bg-red-100', label: 'Cancelled' },
  };

  const filteredOrders = filter === 'all' 
    ? orders 
    : orders.filter(order => order.status === filter);

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary-500"></div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50 py-8">
      <div className="max-w-7xl mx-auto px-4">
        <div className="flex items-center justify-between mb-8">
          <div>
            <h1 className="text-3xl font-heading font-bold text-gray-900">My Orders</h1>
            <p className="text-gray-600 mt-1">{orders.length} total orders</p>
          </div>
          <div className="flex items-center gap-3">
            <button
              onClick={refetch}
              className={`p-2 rounded-lg hover:bg-gray-100 transition-colors ${isPolling ? 'animate-spin' : ''}`}
              title="Refresh orders"
            >
              <RefreshCw className="w-5 h-5 text-gray-600" />
            </button>
            {lastUpdated && (
              <span className="text-sm text-gray-500">
                Updated {formatLastUpdated(lastUpdated)}
              </span>
            )}
          </div>
        </div>

        {/* Filters */}
        <div className="bg-white rounded-xl shadow-soft p-4 mb-6">
          <div className="flex gap-2 overflow-x-auto">
            <button
              onClick={() => setFilter('all')}
              className={`px-4 py-2 rounded-lg font-medium whitespace-nowrap transition-colors ${
                filter === 'all'
                  ? 'bg-primary-500 text-white'
                  : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
              }`}
            >
              All Orders
            </button>
            {Object.entries(statusConfig).map(([status, config]) => (
              <button
                key={status}
                onClick={() => setFilter(status)}
                className={`px-4 py-2 rounded-lg font-medium whitespace-nowrap transition-colors ${
                  filter === status
                    ? 'bg-primary-500 text-white'
                    : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
                }`}
              >
                {config.label}
              </button>
            ))}
          </div>
        </div>

        {/* Orders List */}
        {filteredOrders.length === 0 ? (
          <div className="bg-white rounded-xl shadow-soft p-16 text-center">
            <Package className="w-16 h-16 text-gray-400 mx-auto mb-4" />
            <h3 className="text-xl font-semibold text-gray-900 mb-2">No orders found</h3>
            <p className="text-gray-600 mb-6">
              {filter === 'all' ? "You haven't placed any orders yet" : `No ${statusConfig[filter]?.label.toLowerCase()} orders`}
            </p>
            <Link
              to="/restaurants"
              className="inline-block bg-primary-500 text-white px-8 py-3 rounded-lg font-semibold hover:bg-primary-600 transition-colors"
            >
              Order Now
            </Link>
          </div>
        ) : (
          <div className="space-y-4">
            {filteredOrders.map((order) => {
              const config = statusConfig[order.status] || statusConfig.pending;
              const StatusIcon = config.icon;

              return (
                <div key={order.id} className="bg-white rounded-xl shadow-soft p-6 hover:shadow-md transition-shadow">
                  <div className="flex items-start justify-between mb-4">
                    <div>
                      <h3 className="text-lg font-heading font-bold text-gray-900 mb-1">
                        Order #{order.order_number}
                      </h3>
                      <p className="text-sm text-gray-600">{order.restaurant?.name}</p>
                      <p className="text-xs text-gray-500 mt-1">
                        {new Date(order.created_at).toLocaleDateString()} at{' '}
                        {new Date(order.created_at).toLocaleTimeString()}
                      </p>
                    </div>
                    <div className={`${config.bg} ${config.color} px-4 py-2 rounded-full flex items-center gap-2`}>
                      <StatusIcon className="w-4 h-4" />
                      <span className="font-semibold text-sm">{config.label}</span>
                    </div>
                  </div>

                  <div className="border-t pt-4">
                    <div className="flex items-center justify-between mb-4">
                      <div>
                        <p className="text-sm text-gray-600">Total Amount</p>
                        <p className="text-2xl font-bold text-primary-500">
                          {formatCurrency(order.total_amount)}
                        </p>
                      </div>
                      <div className="text-right">
                        <p className="text-sm text-gray-600 mb-1">Payment Method</p>
                        <p className="font-semibold text-gray-900 capitalize">{order.payment_method}</p>
                      </div>
                    </div>

                    <div className="flex gap-3">
                      <Link
                        to={`/orders/${order.id}`}
                        className="flex-1 bg-primary-500 text-white py-2 rounded-lg font-semibold hover:bg-primary-600 transition-colors flex items-center justify-center gap-2"
                      >
                        <Eye className="w-4 h-4" />
                        Track Order
                      </Link>
                      {order.status === 'delivered' && (
                        <Link
                          to={`/restaurants/${order.restaurant_id}`}
                          className="flex-1 bg-gray-100 text-gray-700 py-2 rounded-lg font-semibold hover:bg-gray-200 transition-colors text-center"
                        >
                          Order Again
                        </Link>
                      )}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
