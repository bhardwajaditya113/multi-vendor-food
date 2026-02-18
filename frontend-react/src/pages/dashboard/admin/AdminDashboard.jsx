import { useEffect, useState, useCallback } from 'react';
import { Link } from 'react-router-dom';
import { Users, Store, ShoppingBag, DollarSign, TrendingUp, Package, RefreshCw, Clock, CheckCircle } from 'lucide-react';
import api from '../../../services/api';
import { formatCurrency } from '../../../utils/helpers';
import AdminSidebar from '../../../components/layout/AdminSidebar';
import { useRealTimeData, formatLastUpdated } from '../../../hooks/useRealTimeData';

export default function AdminDashboard() {
  const [stats, setStats] = useState({
    total_users: 0,
    total_vendors: 0,
    total_orders: 0,
    total_revenue: 0,
    pending_approvals: 0,
    active_products: 0,
    today_orders: 0,
    today_revenue: 0,
    monthly_orders: 0,
    monthly_revenue: 0,
  });
  const [recentOrders, setRecentOrders] = useState([]);
  const [loading, setLoading] = useState(true);

  const fetchData = useCallback(async () => {
    try {
      const [dashboardRes, ordersRes] = await Promise.all([
        api.get('/admin/dashboard'),
        api.get('/admin/orders', { params: { per_page: 5 } })
      ]);
      
      if (dashboardRes.success) {
        setStats(dashboardRes.data);
      }
      
      if (ordersRes.success) {
        const ordersData = ordersRes.data?.data || ordersRes.data || [];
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
    { icon: Users, label: 'Total Users', value: stats.total_users, color: 'bg-blue-500', link: '/admin/users' },
    { icon: Store, label: 'Total Restaurants', value: stats.total_vendors, color: 'bg-purple-500', link: '/admin/restaurants' },
    { icon: ShoppingBag, label: 'Total Orders', value: stats.total_orders, color: 'bg-green-500', link: '/admin/orders' },
    { icon: DollarSign, label: 'Total Revenue', value: formatCurrency(stats.total_revenue), color: 'bg-yellow-500' },
    { icon: TrendingUp, label: 'Pending Approvals', value: stats.pending_approvals, color: 'bg-orange-500', link: '/admin/approvals' },
    { icon: Package, label: 'Active Products', value: stats.active_products, color: 'bg-teal-500', link: '/admin/products' },
  ];

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <div className="bg-white border-b">
        <div className="max-w-7xl mx-auto px-4 py-6">
          <div className="flex items-center justify-between">
            <div>
              <h1 className="text-3xl font-heading font-bold text-gray-900">Admin Dashboard</h1>
              <p className="text-gray-600 mt-1">Platform overview and management</p>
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
              <Link
                to="/admin/reports"
                className="bg-gray-100 text-gray-700 px-6 py-3 rounded-lg font-semibold hover:bg-gray-200 transition-colors"
              >
                Reports
              </Link>
              <Link
                to="/admin/settings"
                className="bg-primary-500 text-white px-6 py-3 rounded-lg font-semibold hover:bg-primary-600 transition-colors"
              >
                Settings
              </Link>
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
            {/* Today's Stats */}
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
              <div className="bg-gradient-to-r from-blue-500 to-blue-600 rounded-xl p-4 text-white">
                <div className="flex items-center gap-2 mb-2">
                  <Clock className="w-5 h-5" />
                  <span className="font-medium">Today's Orders</span>
                </div>
                <p className="text-3xl font-bold">{stats.today_orders}</p>
              </div>
              <div className="bg-gradient-to-r from-green-500 to-green-600 rounded-xl p-4 text-white">
                <div className="flex items-center gap-2 mb-2">
                  <DollarSign className="w-5 h-5" />
                  <span className="font-medium">Today's Revenue</span>
                </div>
                <p className="text-3xl font-bold">{formatCurrency(stats.today_revenue)}</p>
              </div>
              <div className="bg-gradient-to-r from-purple-500 to-purple-600 rounded-xl p-4 text-white">
                <div className="flex items-center gap-2 mb-2">
                  <ShoppingBag className="w-5 h-5" />
                  <span className="font-medium">Monthly Orders</span>
                </div>
                <p className="text-3xl font-bold">{stats.monthly_orders}</p>
              </div>
              <div className="bg-gradient-to-r from-orange-500 to-orange-600 rounded-xl p-4 text-white">
                <div className="flex items-center gap-2 mb-2">
                  <TrendingUp className="w-5 h-5" />
                  <span className="font-medium">Monthly Revenue</span>
                </div>
                <p className="text-3xl font-bold">{formatCurrency(stats.monthly_revenue)}</p>
              </div>
            </div>

            {/* Stats Grid */}
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 mb-8">
          {statCards.map((stat, index) => (
            <div
              key={index}
              className="bg-white rounded-xl shadow-soft p-6 hover:shadow-md transition-shadow"
            >
              <div className="flex items-center justify-between mb-4">
                <div className={`${stat.color} w-12 h-12 rounded-lg flex items-center justify-center`}>
                  <stat.icon className="w-6 h-6 text-white" />
                </div>
                {stat.link && (
                  <Link to={stat.link} className="text-primary-500 hover:text-primary-600 text-sm font-medium">
                    View →
                  </Link>
                )}
              </div>
              <h3 className="text-3xl font-bold text-gray-900 mb-1">{stat.value}</h3>
              <p className="text-sm text-gray-600">{stat.label}</p>
            </div>
          ))}
        </div>

        {/* Management Sections */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-8">
          {/* User Management */}
          <div className="bg-white rounded-xl shadow-soft p-6">
            <div className="flex items-center justify-between mb-6">
              <h2 className="text-xl font-heading font-bold">User Management</h2>
              <Link to="/admin/users" className="text-primary-500 hover:text-primary-600 text-sm font-medium">
                View All →
              </Link>
            </div>
            <div className="space-y-3">
              <Link
                to="/admin/users"
                className="flex items-center gap-4 p-4 border-2 border-gray-200 rounded-lg hover:border-primary-500 hover:bg-primary-50 transition-colors"
              >
                <Users className="w-6 h-6 text-primary-500" />
                <div className="flex-1">
                  <h3 className="font-semibold text-gray-900">Manage Users</h3>
                  <p className="text-sm text-gray-600">View, edit, and deactivate users</p>
                </div>
              </Link>

              <Link
                to="/admin/users/new"
                className="flex items-center gap-4 p-4 border-2 border-gray-200 rounded-lg hover:border-primary-500 hover:bg-primary-50 transition-colors"
              >
                <Users className="w-6 h-6 text-primary-500" />
                <div className="flex-1">
                  <h3 className="font-semibold text-gray-900">Add New User</h3>
                  <p className="text-sm text-gray-600">Create a new user account</p>
                </div>
              </Link>
            </div>
          </div>

          {/* Restaurant Management */}
          <div className="bg-white rounded-xl shadow-soft p-6">
            <div className="flex items-center justify-between mb-6">
              <h2 className="text-xl font-heading font-bold">Restaurant Management</h2>
              <Link to="/admin/restaurants" className="text-primary-500 hover:text-primary-600 text-sm font-medium">
                View All →
              </Link>
            </div>
            <div className="space-y-3">
              <Link
                to="/admin/restaurants"
                className="flex items-center gap-4 p-4 border-2 border-gray-200 rounded-lg hover:border-primary-500 hover:bg-primary-50 transition-colors"
              >
                <Store className="w-6 h-6 text-primary-500" />
                <div className="flex-1">
                  <h3 className="font-semibold text-gray-900">Manage Restaurants</h3>
                  <p className="text-sm text-gray-600">Approve, edit, and manage restaurants</p>
                </div>
              </Link>

              <Link
                to="/admin/approvals"
                className="flex items-center gap-4 p-4 border-2 border-gray-200 rounded-lg hover:border-primary-500 hover:bg-primary-50 transition-colors"
              >
                <TrendingUp className="w-6 h-6 text-primary-500" />
                <div className="flex-1">
                  <h3 className="font-semibold text-gray-900">Pending Approvals</h3>
                  <p className="text-sm text-gray-600">{stats.pending_approvals} restaurants awaiting approval</p>
                </div>
              </Link>
            </div>
          </div>

          {/* Order Management */}
          <div className="bg-white rounded-xl shadow-soft p-6">
            <div className="flex items-center justify-between mb-6">
              <h2 className="text-xl font-heading font-bold">Order Management</h2>
              <Link to="/admin/orders" className="text-primary-500 hover:text-primary-600 text-sm font-medium">
                View All →
              </Link>
            </div>
            <div className="space-y-3">
              <Link
                to="/admin/orders"
                className="flex items-center gap-4 p-4 border-2 border-gray-200 rounded-lg hover:border-primary-500 hover:bg-primary-50 transition-colors"
              >
                <ShoppingBag className="w-6 h-6 text-primary-500" />
                <div className="flex-1">
                  <h3 className="font-semibold text-gray-900">All Orders</h3>
                  <p className="text-sm text-gray-600">View and manage all platform orders</p>
                </div>
              </Link>

              <Link
                to="/admin/orders?status=pending"
                className="flex items-center gap-4 p-4 border-2 border-gray-200 rounded-lg hover:border-primary-500 hover:bg-primary-50 transition-colors"
              >
                <TrendingUp className="w-6 h-6 text-primary-500" />
                <div className="flex-1">
                  <h3 className="font-semibold text-gray-900">Disputed Orders</h3>
                  <p className="text-sm text-gray-600">Handle order issues and disputes</p>
                </div>
              </Link>
            </div>
          </div>

          {/* Analytics */}
          <div className="bg-white rounded-xl shadow-soft p-6">
            <div className="flex items-center justify-between mb-6">
              <h2 className="text-xl font-heading font-bold">Analytics & Reports</h2>
              <Link to="/admin/reports" className="text-primary-500 hover:text-primary-600 text-sm font-medium">
                View All →
              </Link>
            </div>
            <div className="space-y-3">
              <Link
                to="/admin/reports/revenue"
                className="flex items-center gap-4 p-4 border-2 border-gray-200 rounded-lg hover:border-primary-500 hover:bg-primary-50 transition-colors"
              >
                <DollarSign className="w-6 h-6 text-primary-500" />
                <div className="flex-1">
                  <h3 className="font-semibold text-gray-900">Revenue Reports</h3>
                  <p className="text-sm text-gray-600">View detailed revenue analytics</p>
                </div>
              </Link>

              <Link
                to="/admin/reports/performance"
                className="flex items-center gap-4 p-4 border-2 border-gray-200 rounded-lg hover:border-primary-500 hover:bg-primary-50 transition-colors"
              >
                <TrendingUp className="w-6 h-6 text-primary-500" />
                <div className="flex-1">
                  <h3 className="font-semibold text-gray-900">Performance Metrics</h3>
                  <p className="text-sm text-gray-600">Platform performance and KPIs</p>
                </div>
              </Link>
            </div>
          </div>
        </div>

        {/* Recent Orders */}
        <div className="bg-white rounded-xl shadow-soft p-6">
          <div className="flex items-center justify-between mb-6">
            <h2 className="text-xl font-heading font-bold">Recent Orders</h2>
            <Link to="/admin/orders" className="text-primary-500 hover:text-primary-600 text-sm font-medium">
              View All →
            </Link>
          </div>
          {recentOrders.length === 0 ? (
            <div className="text-center py-8 text-gray-500">
              <ShoppingBag className="w-12 h-12 mx-auto mb-2 opacity-50" />
              <p>No recent orders</p>
            </div>
          ) : (
            <div className="space-y-3">
              {recentOrders.map((order) => (
                <div key={order.id} className="flex items-center justify-between p-4 border rounded-lg hover:bg-gray-50">
                  <div>
                    <p className="font-semibold text-gray-900">#{order.order_number}</p>
                    <p className="text-sm text-gray-600">{order.user?.name || order.name}</p>
                  </div>
                  <div className="text-right">
                    <p className="font-bold text-primary-500">{formatCurrency(order.total_amount)}</p>
                    <span className={`text-xs px-2 py-1 rounded-full capitalize ${
                      order.status === 'delivered' ? 'bg-green-100 text-green-700' :
                      order.status === 'cancelled' ? 'bg-red-100 text-red-700' :
                      'bg-yellow-100 text-yellow-700'
                    }`}>
                      {order.status?.replace('_', ' ')}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
          </div>
        </div>
      </div>
    </div>
  );
}
