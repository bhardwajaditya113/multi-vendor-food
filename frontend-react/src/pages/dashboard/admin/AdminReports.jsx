import { useEffect, useState, useCallback } from 'react';
import { Link } from 'react-router-dom';
import { DollarSign, TrendingUp, Users, Store, ShoppingBag, Package, ArrowLeft, RefreshCw, BarChart3 } from 'lucide-react';
import api from '../../../services/api';
import { formatCurrency } from '../../../utils/helpers';
import AdminSidebar from '../../../components/layout/AdminSidebar';
import { useRealTimeData, formatLastUpdated } from '../../../hooks/useRealTimeData';

export default function AdminReports() {
  const [revenue, setRevenue] = useState(null);
  const [metrics, setMetrics] = useState(null);
  const [loading, setLoading] = useState(true);
  const [period, setPeriod] = useState('month');

  const fetchData = useCallback(async () => {
    try {
      const [revenueRes, metricsRes] = await Promise.all([
        api.get('/admin/reports/revenue', { params: { period } }),
        api.get('/admin/reports/performance')
      ]);
      
      if (revenueRes.success) {
        setRevenue(revenueRes.data);
      }
      
      if (metricsRes.success) {
        setMetrics(metricsRes.data);
      }
    } catch (error) {
      console.error('Failed to fetch reports:', error);
    } finally {
      setLoading(false);
    }
  }, [period]);

  // Real-time polling every 30 seconds for reports
  const { lastUpdated, isPolling, refetch } = useRealTimeData(fetchData, {
    interval: 30000,
    enabled: true,
    deps: [period]
  });

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary-500"></div>
      </div>
    );
  }

  const calculateGrowth = (current, previous) => {
    if (!previous || previous === 0) return 0;
    return ((current - previous) / previous * 100).toFixed(1);
  };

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
                <h1 className="text-3xl font-heading font-bold text-gray-900">Reports & Analytics</h1>
                <p className="text-gray-600 mt-1">Platform performance insights</p>
              </div>
            </div>
            <div className="flex items-center gap-3">
              <button
                onClick={refetch}
                className={`p-2 rounded-lg hover:bg-gray-100 transition-colors ${isPolling ? 'animate-spin' : ''}`}
                title="Refresh reports"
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
            {/* Period Filter */}
            <div className="bg-white rounded-xl shadow-soft p-4 mb-6">
              <div className="flex items-center gap-4">
                <span className="text-gray-600 font-medium">Period:</span>
                <div className="flex gap-2">
                  {['day', 'week', 'month', 'year'].map((p) => (
                    <button
                      key={p}
                      onClick={() => setPeriod(p)}
                      className={`px-4 py-2 rounded-lg font-medium transition-colors ${
                        period === p
                          ? 'bg-primary-500 text-white'
                          : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
                      }`}
                    >
                      {p.charAt(0).toUpperCase() + p.slice(1)}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            {/* Revenue Stats */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
              <div className="bg-gradient-to-r from-green-500 to-green-600 rounded-xl p-6 text-white">
                <div className="flex items-center gap-3 mb-4">
                  <DollarSign className="w-8 h-8" />
                  <span className="text-lg font-medium">Total Revenue</span>
                </div>
                <p className="text-4xl font-bold mb-2">{formatCurrency(revenue?.total_revenue || 0)}</p>
                <p className="text-green-100">For selected period</p>
              </div>

              <div className="bg-gradient-to-r from-blue-500 to-blue-600 rounded-xl p-6 text-white">
                <div className="flex items-center gap-3 mb-4">
                  <ShoppingBag className="w-8 h-8" />
                  <span className="text-lg font-medium">Total Orders</span>
                </div>
                <p className="text-4xl font-bold mb-2">{revenue?.total_orders || 0}</p>
                <p className="text-blue-100">Completed orders</p>
              </div>

              <div className="bg-gradient-to-r from-purple-500 to-purple-600 rounded-xl p-6 text-white">
                <div className="flex items-center gap-3 mb-4">
                  <BarChart3 className="w-8 h-8" />
                  <span className="text-lg font-medium">Avg Order Value</span>
                </div>
                <p className="text-4xl font-bold mb-2">{formatCurrency(revenue?.average_order_value || 0)}</p>
                <p className="text-purple-100">Per order average</p>
              </div>
            </div>

            {/* Performance Metrics */}
            <div className="bg-white rounded-xl shadow-soft p-6 mb-8">
              <h2 className="text-xl font-heading font-bold mb-6">Platform Metrics</h2>
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
                <div className="border rounded-lg p-4">
                  <div className="flex items-center gap-3 mb-3">
                    <div className="w-10 h-10 bg-blue-100 rounded-lg flex items-center justify-center">
                      <Users className="w-5 h-5 text-blue-600" />
                    </div>
                    <span className="font-medium text-gray-700">Users</span>
                  </div>
                  <p className="text-2xl font-bold text-gray-900 mb-1">{metrics?.total_users || 0}</p>
                  <p className="text-sm text-gray-500">
                    {metrics?.active_users || 0} active
                  </p>
                </div>

                <div className="border rounded-lg p-4">
                  <div className="flex items-center gap-3 mb-3">
                    <div className="w-10 h-10 bg-purple-100 rounded-lg flex items-center justify-center">
                      <Store className="w-5 h-5 text-purple-600" />
                    </div>
                    <span className="font-medium text-gray-700">Vendors</span>
                  </div>
                  <p className="text-2xl font-bold text-gray-900 mb-1">{metrics?.total_vendors || 0}</p>
                  <p className="text-sm text-gray-500">
                    {metrics?.active_vendors || 0} active
                  </p>
                </div>

                <div className="border rounded-lg p-4">
                  <div className="flex items-center gap-3 mb-3">
                    <div className="w-10 h-10 bg-green-100 rounded-lg flex items-center justify-center">
                      <Package className="w-5 h-5 text-green-600" />
                    </div>
                    <span className="font-medium text-gray-700">Products</span>
                  </div>
                  <p className="text-2xl font-bold text-gray-900 mb-1">{metrics?.total_products || 0}</p>
                  <p className="text-sm text-gray-500">
                    {metrics?.active_products || 0} active
                  </p>
                </div>

                <div className="border rounded-lg p-4">
                  <div className="flex items-center gap-3 mb-3">
                    <div className="w-10 h-10 bg-orange-100 rounded-lg flex items-center justify-center">
                      <TrendingUp className="w-5 h-5 text-orange-600" />
                    </div>
                    <span className="font-medium text-gray-700">Completion Rate</span>
                  </div>
                  <p className="text-2xl font-bold text-gray-900 mb-1">{(metrics?.completion_rate || 0).toFixed(1)}%</p>
                  <p className="text-sm text-gray-500">
                    {metrics?.completed_orders || 0} / {metrics?.total_orders || 0} orders
                  </p>
                </div>
              </div>
            </div>

            {/* Growth Metrics */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-8">
              <div className="bg-white rounded-xl shadow-soft p-6">
                <h3 className="text-lg font-heading font-bold mb-4">User Growth</h3>
                <div className="flex items-end gap-4">
                  <div>
                    <p className="text-sm text-gray-500">This Month</p>
                    <p className="text-3xl font-bold text-gray-900">{metrics?.user_growth?.current_month || 0}</p>
                  </div>
                  <div>
                    <p className="text-sm text-gray-500">Last Month</p>
                    <p className="text-xl font-semibold text-gray-600">{metrics?.user_growth?.last_month || 0}</p>
                  </div>
                  <div className={`ml-auto px-3 py-1 rounded-full text-sm font-semibold ${
                    calculateGrowth(metrics?.user_growth?.current_month, metrics?.user_growth?.last_month) >= 0
                      ? 'bg-green-100 text-green-700'
                      : 'bg-red-100 text-red-700'
                  }`}>
                    {calculateGrowth(metrics?.user_growth?.current_month, metrics?.user_growth?.last_month) >= 0 ? '+' : ''}
                    {calculateGrowth(metrics?.user_growth?.current_month, metrics?.user_growth?.last_month)}%
                  </div>
                </div>
              </div>

              <div className="bg-white rounded-xl shadow-soft p-6">
                <h3 className="text-lg font-heading font-bold mb-4">Order Growth</h3>
                <div className="flex items-end gap-4">
                  <div>
                    <p className="text-sm text-gray-500">This Month</p>
                    <p className="text-3xl font-bold text-gray-900">{metrics?.order_growth?.current_month || 0}</p>
                  </div>
                  <div>
                    <p className="text-sm text-gray-500">Last Month</p>
                    <p className="text-xl font-semibold text-gray-600">{metrics?.order_growth?.last_month || 0}</p>
                  </div>
                  <div className={`ml-auto px-3 py-1 rounded-full text-sm font-semibold ${
                    calculateGrowth(metrics?.order_growth?.current_month, metrics?.order_growth?.last_month) >= 0
                      ? 'bg-green-100 text-green-700'
                      : 'bg-red-100 text-red-700'
                  }`}>
                    {calculateGrowth(metrics?.order_growth?.current_month, metrics?.order_growth?.last_month) >= 0 ? '+' : ''}
                    {calculateGrowth(metrics?.order_growth?.current_month, metrics?.order_growth?.last_month)}%
                  </div>
                </div>
              </div>
            </div>

            {/* Daily Breakdown */}
            {revenue?.daily_breakdown && revenue.daily_breakdown.length > 0 && (
              <div className="bg-white rounded-xl shadow-soft p-6">
                <h2 className="text-xl font-heading font-bold mb-6">Daily Revenue (Last 30 Days)</h2>
                <div className="overflow-x-auto">
                  <table className="w-full">
                    <thead className="bg-gray-50 border-b">
                      <tr>
                        <th className="px-4 py-3 text-left text-xs font-semibold text-gray-600 uppercase">Date</th>
                        <th className="px-4 py-3 text-left text-xs font-semibold text-gray-600 uppercase">Orders</th>
                        <th className="px-4 py-3 text-left text-xs font-semibold text-gray-600 uppercase">Revenue</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-gray-200">
                      {revenue.daily_breakdown.slice(0, 10).map((day, index) => (
                        <tr key={index} className="hover:bg-gray-50">
                          <td className="px-4 py-3 font-medium text-gray-900">
                            {new Date(day.date).toLocaleDateString()}
                          </td>
                          <td className="px-4 py-3 text-gray-600">{day.orders}</td>
                          <td className="px-4 py-3 font-semibold text-primary-500">
                            {formatCurrency(day.revenue)}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
