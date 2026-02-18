import { useEffect, useState, useCallback } from 'react';
import { ShoppingBag, Eye, RefreshCw, ArrowLeft, Truck, CheckCircle, Clock, Package } from 'lucide-react';
import { Link } from 'react-router-dom';
import api from '../../../services/api';
import { formatCurrency } from '../../../utils/helpers';
import AdminSidebar from '../../../components/layout/AdminSidebar';
import { useRealTimeData, formatLastUpdated } from '../../../hooks/useRealTimeData';

export default function AdminOrders() {
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [filter, setFilter] = useState('all');
  const [updatingOrder, setUpdatingOrder] = useState(null);

  const fetchOrders = useCallback(async () => {
    try {
      const params = {};
      if (search) params.search = search;
      if (filter !== 'all') params.status = filter;

      const response = await api.get('/admin/orders', { params });
      if (response.success) {
        setOrders(response.data.data || response.data);
      }
    } catch (error) {
      console.error('Failed to fetch orders:', error);
    } finally {
      setLoading(false);
    }
  }, [search, filter]);

  // Real-time polling every 10 seconds
  const { lastUpdated, isPolling, refetch } = useRealTimeData(fetchOrders, {
    interval: 10000,
    enabled: true,
    deps: [search, filter]
  });

  const handleStatusUpdate = async (orderId, newStatus) => {
    try {
      setUpdatingOrder(orderId);
      const response = await api.put(`/admin/orders/${orderId}/status`, { status: newStatus });
      if (response.success) {
        refetch();
      }
    } catch (error) {
      console.error('Failed to update status:', error);
      alert('Failed to update order status');
    } finally {
      setUpdatingOrder(null);
    }
  };

  const statusConfig = {
    pending: { icon: Clock, color: 'text-yellow-600', bg: 'bg-yellow-100' },
    confirmed: { icon: CheckCircle, color: 'text-blue-600', bg: 'bg-blue-100' },
    preparing: { icon: Package, color: 'text-purple-600', bg: 'bg-purple-100' },
    ready: { icon: CheckCircle, color: 'text-green-600', bg: 'bg-green-100' },
    on_the_way: { icon: Truck, color: 'text-indigo-600', bg: 'bg-indigo-100' },
    delivered: { icon: CheckCircle, color: 'text-green-700', bg: 'bg-green-100' },
    cancelled: { icon: Clock, color: 'text-red-600', bg: 'bg-red-100' },
  };

  const nextStatus = {
    pending: 'confirmed',
    confirmed: 'preparing',
    preparing: 'ready',
    ready: 'on_the_way',
    on_the_way: 'delivered',
  };

  const nextStatusLabel = {
    pending: 'Confirm',
    confirmed: 'Start Preparing',
    preparing: 'Mark Ready',
    ready: 'Out for Delivery',
    on_the_way: 'Mark Delivered',
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary-500"></div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50">
      <div className="bg-white border-b">
        <div className="max-w-7xl mx-auto px-4 py-6">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-4">
              <Link to="/admin/dashboard" className="p-2 hover:bg-gray-100 rounded-lg">
                <ArrowLeft className="w-5 h-5" />
              </Link>
              <div>
                <h1 className="text-3xl font-heading font-bold text-gray-900">All Orders</h1>
                <p className="text-gray-600 mt-1">{orders.length} total orders</p>
              </div>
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
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-4 py-8">
        <div className="flex gap-8">
          {/* Sidebar */}
          <AdminSidebar />

          {/* Main Content */}
          <div className="flex-1">
        {/* Filters */}
        <div className="bg-white rounded-xl shadow-soft p-4 mb-6">
          <div className="flex flex-col md:flex-row gap-4">
            <input
              type="text"
              placeholder="Search by order number or customer name..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="flex-1 px-4 py-2 border-2 border-gray-200 rounded-lg focus:border-primary-500 focus:outline-none"
            />
            <div className="flex gap-2 overflow-x-auto">
              {['all', 'pending', 'confirmed', 'preparing', 'ready', 'on_the_way', 'delivered', 'cancelled'].map((status) => (
                <button
                  key={status}
                  onClick={() => setFilter(status)}
                  className={`px-4 py-2 rounded-lg font-medium whitespace-nowrap transition-colors ${
                    filter === status
                      ? 'bg-primary-500 text-white'
                      : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
                  }`}
                >
                  {status.replace('_', ' ').toUpperCase()}
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Orders Table */}
        <div className="bg-white rounded-xl shadow-soft overflow-hidden">
          {orders.length === 0 ? (
            <div className="p-16 text-center">
              <ShoppingBag className="w-16 h-16 text-gray-400 mx-auto mb-4" />
              <h3 className="text-xl font-semibold text-gray-900 mb-2">No orders found</h3>
              <p className="text-gray-600">Try adjusting your search or filters</p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead className="bg-gray-50 border-b">
                  <tr>
                    <th className="px-6 py-3 text-left text-xs font-semibold text-gray-600 uppercase">Order #</th>
                    <th className="px-6 py-3 text-left text-xs font-semibold text-gray-600 uppercase">Customer</th>
                    <th className="px-6 py-3 text-left text-xs font-semibold text-gray-600 uppercase">Restaurant</th>
                    <th className="px-6 py-3 text-left text-xs font-semibold text-gray-600 uppercase">Amount</th>
                    <th className="px-6 py-3 text-left text-xs font-semibold text-gray-600 uppercase">Status</th>
                    <th className="px-6 py-3 text-left text-xs font-semibold text-gray-600 uppercase">Date</th>
                    <th className="px-6 py-3 text-right text-xs font-semibold text-gray-600 uppercase">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-200">
                  {orders.map((order) => {
                    const config = statusConfig[order.status] || statusConfig.pending;
                    return (
                      <tr key={order.id} className="hover:bg-gray-50">
                        <td className="px-6 py-4">
                          <span className="font-semibold text-gray-900">#{order.order_number}</span>
                        </td>
                        <td className="px-6 py-4">
                          <div>
                            <p className="font-medium text-gray-900">{order.user?.name}</p>
                            <p className="text-sm text-gray-600">{order.user?.email}</p>
                          </div>
                        </td>
                        <td className="px-6 py-4 text-gray-900">
                          {order.order_items?.[0]?.product?.client?.name || 'N/A'}
                        </td>
                        <td className="px-6 py-4">
                          <span className="font-semibold text-gray-900">{formatCurrency(order.total_amount)}</span>
                        </td>
                        <td className="px-6 py-4">
                          <span className={`inline-flex px-3 py-1 rounded-full text-xs font-semibold ${config.bg} ${config.color}`}>
                            {order.status.replace('_', ' ')}
                          </span>
                        </td>
                        <td className="px-6 py-4 text-gray-600">
                          {new Date(order.created_at).toLocaleDateString()}
                        </td>
                        <td className="px-6 py-4 text-right">
                          <div className="flex items-center justify-end gap-2">
                            {nextStatus[order.status] && (
                              <button
                                onClick={() => handleStatusUpdate(order.id, nextStatus[order.status])}
                                disabled={updatingOrder === order.id}
                                className="px-3 py-1 bg-primary-500 text-white text-xs font-semibold rounded-lg hover:bg-primary-600 transition-colors disabled:opacity-50"
                              >
                                {updatingOrder === order.id ? '...' : nextStatusLabel[order.status]}
                              </button>
                            )}
                            <Link
                              to={`/orders/${order.id}`}
                              className="inline-flex items-center gap-1 text-primary-500 hover:text-primary-600 font-medium"
                            >
                              <Eye className="w-4 h-4" />
                              View
                            </Link>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>
          </div>
        </div>
      </div>
    </div>
  );
}
