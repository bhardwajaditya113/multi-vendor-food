import { useEffect, useState, useCallback } from 'react';
import { Link } from 'react-router-dom';
import { ShoppingBag, Clock, CheckCircle, Heart, DollarSign, Package, ArrowRight, RefreshCw } from 'lucide-react';
import api from '../../../services/api';
import UserSidebar from '../../../components/layout/UserSidebar';
import { formatCurrency } from '../../../utils/helpers';
import { useRealTimeData, formatLastUpdated } from '../../../hooks/useRealTimeData';
import { useAuthStore } from '../../../store/authStore';

export default function UserDashboard() {
  const { isAuthenticated, token } = useAuthStore();
  const [stats, setStats] = useState(null);
  const [recentOrders, setRecentOrders] = useState([]);
  const [loading, setLoading] = useState(true);

  // Redirect to login if not authenticated
  useEffect(() => {
    if (!isAuthenticated || !token) {
      window.location.href = '/login';
      return;
    }
  }, [isAuthenticated, token]);

  const fetchData = useCallback(async () => {
    try {
      const [dashboardRes, ordersRes] = await Promise.all([
        api.get('/user/dashboard'),
        api.get('/orders')
      ]);
      
      if (dashboardRes.success) {
        setStats(dashboardRes.data);
      }
      
      if (ordersRes.success) {
        const ordersData = ordersRes.data?.data || ordersRes.data || [];
        console.log('Orders data:', ordersData); // Debug log
        setRecentOrders(Array.isArray(ordersData) ? ordersData.slice(0, 5) : []);
      }
    } catch (error) {
      console.error('Failed to fetch dashboard:', error);
    } finally {
      setLoading(false);
    }
  }, []);

  // Real-time polling every 10 seconds
  const { lastUpdated, isPolling, refetch } = useRealTimeData(fetchData, {
    interval: 10000,
    enabled: true
  });

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary-500"></div>
      </div>
    );
  }

  const statCards = [
    { icon: ShoppingBag, label: 'Total Orders', value: stats?.total_orders || 0, color: 'bg-blue-500', link: '/orders' },
    { icon: Clock, label: 'Pending Orders', value: stats?.pending_orders || 0, color: 'bg-yellow-500', link: '/orders?status=pending' },
    { icon: CheckCircle, label: 'Completed', value: stats?.completed_orders || 0, color: 'bg-green-500', link: '/orders?status=delivered' },
    { icon: Heart, label: 'Wishlist', value: stats?.wishlist_count || 0, color: 'bg-pink-500', link: '/wishlist' },
    { icon: DollarSign, label: 'Total Spent', value: `₹${stats?.total_spent || 0}`, color: 'bg-purple-500', link: '/orders' },
  ];

  const statusConfig = {
    pending: { color: 'text-yellow-600', bg: 'bg-yellow-100' },
    confirmed: { color: 'text-blue-600', bg: 'bg-blue-100' },
    preparing: { color: 'text-purple-600', bg: 'bg-purple-100' },
    ready: { color: 'text-green-600', bg: 'bg-green-100' },
    on_the_way: { color: 'text-indigo-600', bg: 'bg-indigo-100' },
    delivered: { color: 'text-green-700', bg: 'bg-green-100' },
    cancelled: { color: 'text-red-600', bg: 'bg-red-100' },
  };

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <div className="bg-white border-b">
        <div className="max-w-7xl mx-auto px-4 py-6">
          <div className="flex items-center justify-between">
            <div>
              <h1 className="text-3xl font-heading font-bold text-gray-900">My Dashboard</h1>
              <p className="text-gray-600 mt-1">Welcome back! Here's your account overview</p>
            </div>
            <div className="flex items-center gap-3">
              <button
                onClick={refetch}
                className={`p-2 rounded-lg hover:bg-gray-100 transition-colors ${isPolling ? 'animate-spin' : ''}`}
                title="Refresh data"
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
          <UserSidebar />

          {/* Main Content */}
          <div className="flex-1">
            {/* Stats Grid */}
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5 gap-4 mb-8">
              {statCards.map((stat, index) => (
                <Link
                  key={index}
                  to={stat.link}
                  className="bg-white rounded-xl shadow-soft p-6 hover:shadow-md transition-shadow"
                >
                  <div className="flex items-center justify-between mb-4">
                    <div className={`${stat.color} w-12 h-12 rounded-lg flex items-center justify-center`}>
                      <stat.icon className="w-6 h-6 text-white" />
                    </div>
                  </div>
                  <h3 className="text-2xl font-bold text-gray-900 mb-1">{stat.value}</h3>
                  <p className="text-sm text-gray-600">{stat.label}</p>
                </Link>
              ))}
            </div>

            {/* Recent Orders */}
            <div className="bg-white rounded-xl shadow-soft p-6 mb-8">
              <div className="flex items-center justify-between mb-6">
                <h2 className="text-xl font-heading font-bold text-gray-900">Recent Orders</h2>
                <Link to="/orders" className="flex items-center gap-1 text-primary-500 hover:text-primary-600 font-medium">
                  View All <ArrowRight className="w-4 h-4" />
                </Link>
              </div>
              {recentOrders.length === 0 ? (
                <div className="text-center py-8">
                  <Package className="w-12 h-12 text-gray-400 mx-auto mb-3" />
                  <p className="text-gray-600">No orders yet</p>
                  <Link to="/restaurants" className="text-primary-500 hover:underline">Start ordering</Link>
                </div>
              ) : (
                <div className="space-y-4">
                  {recentOrders.map((order) => {
                    const config = statusConfig[order.status] || statusConfig.pending;
                    console.log('Order:', order.id, 'Status:', order.status); // Debug log
                    return (
                      <div
                        key={order.id}
                        className="flex items-center justify-between p-4 border rounded-lg hover:border-primary-300 hover:bg-primary-50/50 transition-colors"
                      >
                        <Link to={`/orders/${order.id}`} className="flex-1">
                          <p className="font-semibold text-gray-900">Order #{order.order_number}</p>
                          <p className="text-sm text-gray-600">
                            {new Date(order.created_at).toLocaleDateString()} • {order.order_items?.length || 0} items
                          </p>
                        </Link>
                        <div className="text-right flex items-center gap-3">
                          <div>
                            <p className="font-bold text-primary-500">{formatCurrency(order.total_amount)}</p>
                            <span className={`text-xs font-semibold px-2 py-1 rounded-full ${config.bg} ${config.color} capitalize`}>
                              {order.status?.replace('_', ' ')}
                            </span>
                          </div>
                          {console.log('Order status for track button:', order.id, order.status, order.tracking_token) || ((order.status === 'ready' || order.status === 'on_the_way' || order.status === 'out_for_delivery') && order.tracking_token && (
                            <div className="flex gap-2">
                              <Link to={`/tracking/${order.tracking_token}`} className="px-3 py-2 bg-orange-500 text-white rounded-lg text-sm font-medium hover:bg-orange-600">
                                Track
                              </Link>
                              <button
                                onClick={() => {
                                  const trackingUrl = `${window.location.origin}/tracking/${order.tracking_token}`;
                                  navigator.clipboard.writeText(trackingUrl);
                                  alert('Tracking link copied to clipboard!');
                                }}
                                className="px-3 py-2 bg-blue-500 text-white rounded-lg text-sm font-medium hover:bg-blue-600"
                                title="Copy shareable tracking link"
                              >
                                Share
                              </button>
                            </div>
                          ))}
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>

            {/* Quick Actions */}
            <div className="bg-white rounded-xl shadow-soft p-6">
              <h2 className="text-xl font-heading font-bold mb-6">Quick Actions</h2>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <Link
                  to="/restaurants"
                  className="flex items-center gap-4 p-4 border-2 border-gray-200 rounded-lg hover:border-primary-500 hover:bg-primary-50 transition-colors"
                >
                  <ShoppingBag className="w-8 h-8 text-primary-500" />
                  <div>
                    <h3 className="font-semibold text-gray-900">Order Food</h3>
                    <p className="text-sm text-gray-600">Browse restaurants</p>
                  </div>
                </Link>

                <Link
                  to="/orders"
                  className="flex items-center gap-4 p-4 border-2 border-gray-200 rounded-lg hover:border-primary-500 hover:bg-primary-50 transition-colors"
                >
                  <Clock className="w-8 h-8 text-primary-500" />
                  <div>
                    <h3 className="font-semibold text-gray-900">Track Orders</h3>
                    <p className="text-sm text-gray-600">View order status</p>
                  </div>
                </Link>

                <Link
                  to="/wishlist"
                  className="flex items-center gap-4 p-4 border-2 border-gray-200 rounded-lg hover:border-primary-500 hover:bg-primary-50 transition-colors"
                >
                  <Heart className="w-8 h-8 text-primary-500" />
                  <div>
                    <h3 className="font-semibold text-gray-900">Wishlist</h3>
                    <p className="text-sm text-gray-600">View saved items</p>
                  </div>
                </Link>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
