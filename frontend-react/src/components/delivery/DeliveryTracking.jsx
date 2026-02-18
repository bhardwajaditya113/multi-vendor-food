import { useEffect, useState, useCallback } from 'react';
import { MapContainer, TileLayer, Marker, Popup, Polyline } from 'react-leaflet';
import 'leaflet/dist/leaflet.css';
import L from 'leaflet';
import axios from 'axios';
import { useAuthStore } from '../../store/authStore';
import { Clock, Phone, Bike, Navigation, AlertCircle } from 'lucide-react';

// Fix leaflet icon issue
delete L.Icon.Default.prototype._getIconUrl;
L.Icon.Default.mergeOptions({
  iconRetinaUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-icon-2x.png',
  iconUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-icon.png',
  shadowUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-shadow.png'
});

// Custom delivery partner icon
const deliveryIcon = new L.Icon({
  iconUrl: 'data:image/svg+xml;base64,PHN2ZyB3aWR0aD0iNDgiIGhlaWdodD0iNDgiIHZpZXdCb3g9IjAgMCA0OCA0OCIgZmlsbD0ibm9uZSIgeG1sbnM9Imh0dHA6Ly93d3cudzMub3JnLzIwMDAvc3ZnIj48Y2lyY2xlIGN4PSIyNCIgY3k9IjI0IiByPSIyMiIgZmlsbD0iI0ZGOTI4MCIgc3Ryb2tlPSIjRkY3MjAwIiBzdHJva2Utd2lkdGg9IjIiLz48dGV4dCB4PSIyNCIgeT0iMjgiIHRleHQtYW5jaG9yPSJtaWRkbGUiIGZvbnQtc2l6ZT0iMjQiPvCfkbk=</text></svg>',
  iconSize: [48, 48],
  iconAnchor: [24, 48],
  popupAnchor: [0, -40]
});

// User location icon
const userIcon = new L.Icon({
  iconUrl: 'data:image/svg+xml;base64,PHN2ZyB3aWR0aD0iNDgiIGhlaWdodD0iNDgiIHZpZXdCb3g9IjAgMCA0OCA0OCIgZmlsbD0ibm9uZSIgeG1sbnM9Imh0dHA6Ly93d3cudzMub3JnLzIwMDAvc3ZnIj48Y2lyY2xlIGN4PSIyNCIgY3k9IjI0IiByPSIyMiIgZmlsbD0iIzMzODZERiIgc3Ryb2tlPSIjMDI1M0U3IiBzdHJva2Utd2lkdGg9IjIiLz48Y2lyY2xlIGN4PSIyNCIgY3k9IjI0IiByPSI4IiBmaWxsPSIjZmZmIi8+PC9zdmc+',
  iconSize: [48, 48],
  iconAnchor: [24, 48],
  popupAnchor: [0, -40]
});

const DeliveryTracking = ({ orderId, isPublic = false, publicToken = null }) => {
  const { token } = useAuthStore();
  const [order, setOrder] = useState(null);
  const [deliveryPartner, setDeliveryPartner] = useState(null);
  const [userLocation, setUserLocation] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [routePath, setRoutePath] = useState([]);
  const [eta, setEta] = useState(null);

  // Fetch order details and delivery partner info
  const fetchOrderDetails = useCallback(async () => {
    try {
      if (isPublic && publicToken) {
        // Public mode: fetch from public endpoint
        const response = await axios.get(`http://localhost:8001/api/public/track/${publicToken}`);
        if (response.data.success) {
          const orderData = response.data.data.order;
          setOrder(orderData);
          
          // If order has a delivery partner assigned, set partner data
          if (orderData.delivery_partner_id && orderData.delivery_partner) {
            const partner = orderData.delivery_partner;
            setDeliveryPartner({
              id: partner.id,
              name: partner.name,
              phone: partner.phone,
              vehicle_type: partner.vehicle_type,
              vehicle_number: partner.vehicle_number,
              rating: partner.rating,
              location: {
                lat: parseFloat(partner.current_lat),
                lng: parseFloat(partner.current_lng)
              }
            });
          }
        }
      } else {
        // Authenticated mode: fetch with token
        const response = await axios.get(`http://localhost:8001/api/orders/${orderId}`, {
          headers: { Authorization: `Bearer ${token}` }
        });
        
        if (response.data.success) {
          setOrder(response.data.data);
          
          // If order has a delivery partner assigned, fetch their location
          if (response.data.data.delivery_partner_id) {
            fetchDeliveryPartnerLocation(response.data.data.delivery_partner_id);
          }
        }
      }
    } catch (err) {
      console.error('Error fetching order:', err);
      setError('Failed to load order details');
    }
  }, [orderId, token, isPublic, publicToken]);

  // Fetch delivery partner location
  const fetchDeliveryPartnerLocation = useCallback(async (partnerId) => {
    try {
      const response = await axios.get(
        `http://localhost:8001/api/delivery-partners/${partnerId}/location`,
        { headers: { Authorization: `Bearer ${token}` } }
      );
      
      if (response.data.success) {
        const data = response.data.data;
        setDeliveryPartner({
          id: partnerId,
          name: data.name,
          phone: data.phone,
          vehicle_type: data.vehicle_type,
          vehicle_number: data.vehicle_number,
          rating: data.rating,
          location: {
            lat: parseFloat(data.current_lat),
            lng: parseFloat(data.current_lng)
          }
        });

        // Calculate route using OSRM for accurate path and ETA
        if (userLocation && data.current_lat && data.current_lng) {
          const partnerLat = parseFloat(data.current_lat);
          const partnerLng = parseFloat(data.current_lng);
          fetchRoute({ lat: partnerLat, lng: partnerLng }, userLocation);
        }
      }
    } catch (err) {
      console.error('Error fetching delivery partner location:', err);
    }
  }, [token, userLocation]);

  // Fetch route and ETA from OSRM via backend proxy
  const fetchRoute = async (partnerLoc, userLoc) => {
    try {
      // OSRM expects lon,lat pairs
      const coords = `${partnerLoc.lng},${partnerLoc.lat};${userLoc.lng},${userLoc.lat}`;
      const url = `http://localhost:8001/api/osrm/route?coords=${coords}`;
      const res = await axios.get(url);
      if (res.data.success && res.data.data && res.data.data.routes && res.data.data.routes.length) {
        const route = res.data.data.routes[0];
        const geometry = route.geometry; // geojson { coordinates: [ [lng,lat], ... ] }
        const path = geometry.coordinates.map((c) => [c[1], c[0]]); // convert to [lat,lng]
        setRoutePath(path);

        // Duration is in seconds
        const minutes = Math.max(0, Math.round(route.duration / 60));
        setEta(minutes);
      } else {
        // Fallback to simple straight-line route
        setRoutePath([[userLoc.lat, userLoc.lng], [partnerLoc.lat, partnerLoc.lng]]);
        const distance = calculateDistance(userLoc.lat, userLoc.lng, partnerLoc.lat, partnerLoc.lng);
        const minutes = Math.round((distance / 40) * 60); // assume avg 40 km/h
        setEta(minutes);
      }
    } catch (e) {
      console.error('OSRM route fetch failed:', e);
      // fallback
      setRoutePath([[userLoc.lat, userLoc.lng], [partnerLoc.lat, partnerLoc.lng]]);
      const distance = calculateDistance(userLoc.lat, userLoc.lng, partnerLoc.lat, partnerLoc.lng);
      const minutes = Math.round((distance / 40) * 60);
      setEta(minutes);
    }
  };

  // Calculate distance between two coordinates (Haversine formula)
  const calculateDistance = (lat1, lng1, lat2, lng2) => {
    const R = 6371; // Earth's radius in km
    const dLat = (lat2 - lat1) * (Math.PI / 180);
    const dLng = (lng2 - lng1) * (Math.PI / 180);
    const a =
      Math.sin(dLat / 2) * Math.sin(dLat / 2) +
      Math.cos(lat1 * (Math.PI / 180)) *
        Math.cos(lat2 * (Math.PI / 180)) *
        Math.sin(dLng / 2) *
        Math.sin(dLng / 2);
    const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
    return R * c;
  };

  // Get user location on mount
  useEffect(() => {
    if (navigator.geolocation) {
      navigator.geolocation.getCurrentPosition(
        (position) => {
          setUserLocation({
            lat: position.coords.latitude,
            lng: position.coords.longitude
          });
        },
        (error) => {
          console.warn('Error getting location:', error);
          // Default to Delhi if geolocation fails
          setUserLocation({ lat: 28.6139, lng: 77.2090 });
        }
      );
    } else {
      // Default to Delhi
      setUserLocation({ lat: 28.6139, lng: 77.2090 });
    }
  }, []);

  // Fetch order and start polling
  useEffect(() => {
    if (isPublic) {
      // Public mode: wait for user location before fetching
      if (!userLocation) return;
      setLoading(false);
      fetchOrderDetails();
    } else if (!token || !userLocation) {
      return;
    } else {
      // Authenticated mode
      setLoading(false);
      fetchOrderDetails();
    }

    // Poll for location updates every 10 seconds (only in authenticated mode)
    if (!isPublic) {
      const interval = setInterval(fetchOrderDetails, 10000);
      return () => clearInterval(interval);
    }
  }, [token, userLocation, fetchOrderDetails, isPublic]);

  if (loading) {
    return (
      <div className="flex justify-center items-center h-96">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-orange-500"></div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="bg-red-50 border border-red-200 rounded-lg p-4 flex items-start gap-3">
        <AlertCircle className="w-5 h-5 text-red-600 mt-0.5" />
        <div>
          <h3 className="font-semibold text-red-900">Error</h3>
          <p className="text-red-700 text-sm">{error}</p>
        </div>
      </div>
    );
  }

  if (!order || !userLocation) {
    return <div className="text-center py-8 text-gray-500">Loading delivery information...</div>;
  }

  return (
    <div className="space-y-4">
      {/* Map Container */}
      <div className="rounded-lg overflow-hidden border border-gray-200 shadow-sm">
        <MapContainer
          center={userLocation}
          zoom={14}
          style={{ height: '400px', width: '100%' }}
        >
          <TileLayer
            url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
            attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
          />

          {/* User Location */}
          {userLocation && (
            <Marker position={[userLocation.lat, userLocation.lng]} icon={userIcon}>
              <Popup>Your Location</Popup>
            </Marker>
          )}

          {/* Delivery Partner Location */}
          {deliveryPartner && deliveryPartner.location.lat && (
            <Marker
              position={[deliveryPartner.location.lat, deliveryPartner.location.lng]}
              icon={deliveryIcon}
            >
              <Popup>
                <div className="text-sm">
                  <p className="font-semibold">{deliveryPartner.name}</p>
                  <p className="text-gray-600">{deliveryPartner.vehicle_type}</p>
                </div>
              </Popup>
            </Marker>
          )}

          {/* Route Path */}
          {routePath.length === 2 && (
            <Polyline positions={routePath} color="orange" weight={3} opacity={0.7} />
          )}
        </MapContainer>
      </div>

      {/* Delivery Status Card */}
      {deliveryPartner && (
        <div className="bg-white rounded-lg border border-gray-200 p-4 space-y-4">
          {/* Driver Info */}
          <div className="flex items-center justify-between">
            <div>
              <h3 className="font-semibold text-gray-900">{deliveryPartner.name}</h3>
              <p className="text-sm text-gray-600">
                {deliveryPartner.vehicle_type.charAt(0).toUpperCase() +
                  deliveryPartner.vehicle_type.slice(1)} •{' '}
                {deliveryPartner.vehicle_number}
              </p>
            </div>
            <div className="flex gap-2">
              <button 
                onClick={() => window.open(`tel:${deliveryPartner.phone}`, '_self')}
                className="flex items-center gap-2 px-4 py-2 bg-orange-100 text-orange-700 rounded-lg hover:bg-orange-200 transition-colors"
              >
                <Phone className="w-4 h-4" />
                Call
              </button>
            </div>
          </div>

          {/* ETA */}
          {eta !== null && (
            <div className="flex items-center gap-3 bg-blue-50 rounded-lg p-3">
              <Navigation className="w-5 h-5 text-blue-600" />
              <div>
                <p className="text-xs text-blue-600 uppercase font-semibold">Estimated Arrival</p>
                <p className="text-lg font-bold text-blue-900">
                  {eta < 1 ? 'arriving now' : `${eta} min`}
                </p>
              </div>
            </div>
          )}

          {/* Rating */}
          <div className="flex items-center justify-between text-sm">
            <span className="text-gray-600">Delivery Rating</span>
            <div className="flex items-center gap-1">
              <span className="text-yellow-500">★</span>
              <span className="font-semibold">{parseFloat(deliveryPartner.rating).toFixed(1)}</span>
            </div>
          </div>
        </div>
      )}

      {/* Order Status */}
      <div className="bg-white rounded-lg border border-gray-200 p-4">
        <h3 className="font-semibold text-gray-900 mb-3">Order Status</h3>
        <div className="space-y-2">
          <div className="flex items-center justify-between">
            <span className="text-gray-600">Status</span>
            <span className="font-semibold capitalize">
              <span
                className={`px-2.5 py-0.5 rounded-full text-xs font-medium ${
                  order.status === 'out_for_delivery'
                    ? 'bg-blue-100 text-blue-800'
                    : order.status === 'delivered'
                      ? 'bg-green-100 text-green-800'
                      : 'bg-yellow-100 text-yellow-800'
                }`}
              >
                {order.status.replace(/_/g, ' ')}
              </span>
            </span>
          </div>
          <div className="flex items-center justify-between">
            <span className="text-gray-600">Order ID</span>
            <span className="font-mono text-sm">{order.id}</span>
          </div>
          <div className="flex items-center justify-between">
            <span className="text-gray-600">Total Amount</span>
            <span className="font-semibold">₹{order.total_amount}</span>
          </div>
        </div>
      </div>
    </div>
  );
};

export default DeliveryTracking;
