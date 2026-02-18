import { useState, useEffect, useCallback } from 'react';
import { Link } from 'react-router-dom';
import { 
  Bike, Package, DollarSign, Star, MapPin, Clock, 
  CheckCircle, Navigation, Power, RefreshCw, Phone 
} from 'lucide-react';
import { useAuthStore } from '../../../store/authStore';
import api from '../../../services/api';
import { formatCurrency } from '../../../utils/helpers';

export default function DeliveryDashboard() {
  const { user, token, logout } = useAuthStore();
  const [loading, setLoading] = useState(true);
  const [dashboard, setDashboard] = useState(null);
  const [availableOrders, setAvailableOrders] = useState([]);
  const [myOrders, setMyOrders] = useState([]);
  const [activeTab, setActiveTab] = useState('available');
  const [isAvailable, setIsAvailable] = useState(false);

  const fetchDashboard = useCallback(async () => {
    try {
      const response = await api.get('/delivery/dashboard');
      if (response.success) {
        setDashboard(response.data);
        setIsAvailable(response.data.partner?.is_available || false);
      }
    } catch (error) {
      console.error('Failed to fetch dashboard:', error);
    }
  }, []);

  const fetchAvailableOrders = useCallback(async () => {
    try {
      const response = await api.get('/delivery/available-orders');
      if (response.success) {
        setAvailableOrders(response.data);
      }
    } catch (error) {
      console.error('Failed to fetch available orders:', error);
    }
  }, []);

  const fetchMyOrders = useCallback(async () => {
    try {
      const response = await api.get('/delivery/my-orders');
      if (response.success) {
        setMyOrders(response.data.data || response.data);
      }
    } catch (error) {
      console.error('Failed to fetch my orders:', error);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchDashboard();
    fetchAvailableOrders();
    fetchMyOrders();
    
    // Poll every 30 seconds
    const interval = setInterval(() => {
      fetchDashboard();
      fetchAvailableOrders();
      fetchMyOrders();
    }, 30000);

    return () => clearInterval(interval);
  }, [fetchDashboard, fetchAvailableOrders, fetchMyOrders]);

  // Auto-upload delivery partner location using Geolocation API
  useEffect(() => {
    if (!('geolocation' in navigator)) return;

    let watcherId = null;
    const onPosition = async (pos) => {
      const lat = pos.coords.latitude;
      const lng = pos.coords.longitude;
      try {
        await api.post('/delivery/update-location', { lat, lng });
      } catch (err) {
        console.error('Failed to send location:', err);
      }
    };

    const onError = (err) => {
      console.warn('Geolocation error:', err);
    };

    // Start watching position when dashboard mounts
    watcherId = navigator.geolocation.watchPosition(onPosition, onError, {
      enableHighAccuracy: true,
      maximumAge: 5000,
      timeout: 10000,
    });

    return () => {
      if (watcherId !== null) navigator.geolocation.clearWatch(watcherId);
    };
  }, []);

  const toggleAvailability = async () => {
    try {
      const response = await api.post('/delivery/toggle-availability');
      if (response.success) {
        setIsAvailable(response.is_available);
      }
    } catch (error) {
      console.error('Failed to toggle availability:', error);
    }
  };

  const acceptOrder = async (orderId) => {
    try {
      const response = await api.post(`/delivery/orders/${orderId}/accept`);
      if (response.success) {
        alert('Order accepted!');
        fetchAvailableOrders();
        fetchMyOrders();
        fetchDashboard();
      }
    } catch (error) {
      alert(error.message || 'Failed to accept order');
    }
  };

  const deliverOrder = async (orderId) => {
    try {
      const response = await api.post(`/delivery/orders/${orderId}/deliver`);
      if (response.success) {
        alert('Order marked as delivered!');
        fetchMyOrders();
        fetchDashboard();
      }
    } catch (error) {
      alert(error.message || 'Failed to mark as delivered');
    }
  };

  const refresh = () => {
    fetchDashboard();
    fetchAvailableOrders();
    fetchMyOrders();
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-100 flex items-center justify-center">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-green-500"></div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-100">
      {/* Header */}
      <div className="bg-gradient-to-r from-green-500 to-teal-500 text-white">
        <div className="max-w-7xl mx-auto px-4 py-6">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-4">
              <div className="w-12 h-12 bg-white/20 rounded-full flex items-center justify-center">
                <Bike className="w-6 h-6" />
              </div>
              <div>
                <h1 className="text-2xl font-bold">Delivery Dashboard</h1>
                <p className="text-green-100">Welcome, {dashboard?.partner?.name}</p>
              </div>
            </div>
            <div className="flex items-center gap-4">
              <button
                onClick={refresh}
                className="p-2 bg-white/20 rounded-lg hover:bg-white/30 transition"
              >
                <RefreshCw className="w-5 h-5" />
              </button>
              <button
                onClick={toggleAvailability}
                className={`flex items-center gap-2 px-4 py-2 rounded-lg font-medium transition ${
                  isAvailable 
                    ? 'bg-green-600 hover:bg-green-700' 
                    : 'bg-gray-600 hover:bg-gray-700'
                }`}
              >
                <Power className="w-5 h-5" />
                {isAvailable ? 'Online' : 'Offline'}
              </button>
              <button
                onClick={logout}
                className="px-4 py-2 bg-white/20 rounded-lg hover:bg-white/30 transition"
              >
                Logout
              </button>
            </div>
          </div>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-4 py-8">
        {/* Stats */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-6 mb-8">
          <div className="bg-white rounded-xl shadow-md p-6">
            <div className="flex items-center gap-4">
              <div className="w-12 h-12 bg-green-100 rounded-lg flex items-center justify-center">
                <Package className="w-6 h-6 text-green-600" />
              </div>
              <div>
                <p className="text-sm text-gray-600">Today's Deliveries</p>
                <p className="text-2xl font-bold text-gray-900">{dashboard?.today_orders || 0}</p>
              </div>
            </div>
          </div>

          <div className="bg-white rounded-xl shadow-md p-6">
            <div className="flex items-center gap-4">
              <div className="w-12 h-12 bg-blue-100 rounded-lg flex items-center justify-center">
                <DollarSign className="w-6 h-6 text-blue-600" />
              </div>
              <div>
                <p className="text-sm text-gray-600">Today's Earnings</p>
                <p className="text-2xl font-bold text-gray-900">{formatCurrency(dashboard?.today_earnings || 0)}</p>
              </div>
            </div>
          </div>

          <div className="bg-white rounded-xl shadow-md p-6">
            <div className="flex items-center gap-4">
              <div className="w-12 h-12 bg-purple-100 rounded-lg flex items-center justify-center">
                <CheckCircle className="w-6 h-6 text-purple-600" />
              </div>
              <div>
                <p className="text-sm text-gray-600">Total Deliveries</p>
                <p className="text-2xl font-bold text-gray-900">{dashboard?.total_deliveries || 0}</p>
              </div>
            </div>
          </div>

          <div className="bg-white rounded-xl shadow-md p-6">
            <div className="flex items-center gap-4">
              <div className="w-12 h-12 bg-yellow-100 rounded-lg flex items-center justify-center">
                <Star className="w-6 h-6 text-yellow-600" />
              </div>
              <div>
                <p className="text-sm text-gray-600">Rating</p>
                <p className="text-2xl font-bold text-gray-900">{dashboard?.rating || '0.0'} ⭐</p>
              </div>
            </div>
          </div>
        </div>

        {/* Tabs */}
        <div className="flex gap-4 mb-6">
          <button
            onClick={() => setActiveTab('available')}
            className={`px-6 py-3 rounded-lg font-medium transition ${
              activeTab === 'available'
                ? 'bg-green-500 text-white'
                : 'bg-white text-gray-700 hover:bg-gray-50'
            }`}
          >
            Available Orders ({availableOrders.length})
          </button>
          <button
            onClick={() => setActiveTab('my-orders')}
            className={`px-6 py-3 rounded-lg font-medium transition ${
              activeTab === 'my-orders'
                ? 'bg-green-500 text-white'
                : 'bg-white text-gray-700 hover:bg-gray-50'
            }`}
          >
            My Orders ({myOrders.filter(o => o.status === 'on_the_way').length})
          </button>
          <button
            onClick={() => setActiveTab('history')}
            className={`px-6 py-3 rounded-lg font-medium transition ${
              activeTab === 'history'
                ? 'bg-green-500 text-white'
                : 'bg-white text-gray-700 hover:bg-gray-50'
            }`}
          >
            Delivery History
          </button>
        </div>

        {/* Orders */}
        <div className="space-y-4">
          {activeTab === 'available' && (
            <>
              {!isAvailable && (
                <div className="bg-yellow-50 border border-yellow-200 rounded-xl p-4 text-yellow-800">
                  <p className="font-medium">You are currently offline</p>
                  <p className="text-sm">Go online to accept new delivery orders</p>
                </div>
              )}
              {availableOrders.length === 0 ? (
                <div className="bg-white rounded-xl shadow-md p-12 text-center">
                  <Package className="w-16 h-16 text-gray-300 mx-auto mb-4" />
                  <h3 className="text-xl font-semibold text-gray-900 mb-2">No orders available</h3>
                  <p className="text-gray-600">New orders will appear here when restaurants mark them ready</p>
                </div>
              ) : (
                availableOrders.map((order) => (
                  <div key={order.id} className="bg-white rounded-xl shadow-md p-6">
                    <div className="flex items-start justify-between">
                      <div className="flex-1">
                        <div className="flex items-center gap-3 mb-3">
                          <span className="font-bold text-gray-900">#{order.order_number}</span>
                          <span className="px-2 py-1 bg-green-100 text-green-700 rounded text-xs font-medium">
                            Ready for Pickup
                          </span>
                        </div>
                        
                        <div className="space-y-2 text-sm text-gray-600">
                          <div className="flex items-start gap-2">
                            <MapPin className="w-4 h-4 text-orange-500 mt-0.5" />
                            <div>
                              <p className="font-medium text-gray-900">Pickup</p>
                              <p>{order.order_items?.[0]?.product?.client?.name}</p>
                              <p>{order.order_items?.[0]?.product?.client?.address}</p>
                            </div>
                          </div>
                          <div className="flex items-start gap-2">
                            <Navigation className="w-4 h-4 text-green-500 mt-0.5" />
                            <div>
                              <p className="font-medium text-gray-900">Deliver to</p>
                              <p>{order.name}</p>
                              <p>{order.address}</p>
                            </div>
                          </div>
                          <div className="flex items-center gap-2">
                            <Phone className="w-4 h-4 text-blue-500" />
                            <p>{order.phone}</p>
                          </div>
                        </div>

                        <div className="mt-4 flex items-center gap-4">
                          <span className="text-lg font-bold text-gray-900">
                            {formatCurrency(order.total_amount)}
                          </span>
                          <span className="text-sm text-gray-600">
                            {order.order_items?.length} item(s)
                          </span>
                        </div>
                      </div>

                      <button
                        onClick={() => acceptOrder(order.id)}
                        disabled={!isAvailable}
                        className="px-6 py-3 bg-green-500 text-white font-medium rounded-lg hover:bg-green-600 transition disabled:opacity-50 disabled:cursor-not-allowed"
                      >
                        Accept
                      </button>
                    </div>
                  </div>
                ))
              )}
            </>
          )}

          {activeTab === 'my-orders' && (
            <>
              {myOrders.filter(o => o.status === 'on_the_way').length === 0 ? (
                <div className="bg-white rounded-xl shadow-md p-12 text-center">
                  <Bike className="w-16 h-16 text-gray-300 mx-auto mb-4" />
                  <h3 className="text-xl font-semibold text-gray-900 mb-2">No active deliveries</h3>
                  <p className="text-gray-600">Accept an order to start delivering</p>
                </div>
              ) : (
                myOrders.filter(o => o.status === 'on_the_way').map((order) => (
                  <div key={order.id} className="bg-white rounded-xl shadow-md p-6 border-l-4 border-blue-500">
                    <div className="flex items-start justify-between">
                      <div className="flex-1">
                        <div className="flex items-center gap-3 mb-3">
                          <span className="font-bold text-gray-900">#{order.order_number}</span>
                          <span className="px-2 py-1 bg-blue-100 text-blue-700 rounded text-xs font-medium">
                            On the Way
                          </span>
                        </div>
                        
                        <div className="space-y-2 text-sm text-gray-600">
                          <div className="flex items-start gap-2">
                            <Navigation className="w-4 h-4 text-green-500 mt-0.5" />
                            <div>
                              <p className="font-medium text-gray-900">Deliver to</p>
                              <p>{order.name}</p>
                              <p>{order.address}</p>
                            </div>
                          </div>
                          <div className="flex items-center gap-2">
                            <Phone className="w-4 h-4 text-blue-500" />
                            <a href={`tel:${order.phone}`} className="text-blue-600 hover:underline">{order.phone}</a>
                          </div>
                        </div>

                        <div className="mt-4">
                          <span className="text-lg font-bold text-gray-900">
                            {formatCurrency(order.total_amount)}
                          </span>
                        </div>
                      </div>

                      <button
                        onClick={() => deliverOrder(order.id)}
                        className="px-6 py-3 bg-green-500 text-white font-medium rounded-lg hover:bg-green-600 transition"
                      >
                        Mark Delivered
                      </button>
                    </div>
                  </div>
                ))
              )}
            </>
          )}

          {activeTab === 'history' && (
            <>
              {myOrders.filter(o => o.status === 'delivered').length === 0 ? (
                <div className="bg-white rounded-xl shadow-md p-12 text-center">
                  <Clock className="w-16 h-16 text-gray-300 mx-auto mb-4" />
                  <h3 className="text-xl font-semibold text-gray-900 mb-2">No delivery history</h3>
                  <p className="text-gray-600">Your completed deliveries will appear here</p>
                </div>
              ) : (
                myOrders.filter(o => o.status === 'delivered').map((order) => (
                  <div key={order.id} className="bg-white rounded-xl shadow-md p-6">
                    <div className="flex items-center justify-between">
                      <div>
                        <div className="flex items-center gap-3 mb-2">
                          <span className="font-bold text-gray-900">#{order.order_number}</span>
                          <span className="px-2 py-1 bg-green-100 text-green-700 rounded text-xs font-medium">
                            Delivered
                          </span>
                        </div>
                        <p className="text-sm text-gray-600">{order.name}</p>
                        <p className="text-sm text-gray-500">
                          {new Date(order.updated_at).toLocaleDateString()}
                        </p>
                      </div>
                      <div className="text-right">
                        <p className="text-lg font-bold text-gray-900">{formatCurrency(order.total_amount)}</p>
                        <p className="text-sm text-green-600">+₹30 earned</p>
                      </div>
                    </div>
                  </div>
                ))
              )}
            </>
          )}
        </div>
      </div>
    </div>
  );
}
