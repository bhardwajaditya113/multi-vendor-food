import { useState, useEffect, useRef } from 'react';
import { Link } from 'react-router-dom';
import { Search, MapPin, Star, Clock, TrendingUp, Users, ShoppingBag, Navigation, Loader } from 'lucide-react';
import { motion } from 'framer-motion';
import { MapContainer, TileLayer, Marker, Popup, useMapEvents } from 'react-leaflet';
import 'leaflet/dist/leaflet.css';
import L from 'leaflet';
import api from '../services/api';

// Fix leaflet icon issue
delete L.Icon.Default.prototype._getIconUrl;
L.Icon.Default.mergeOptions({
  iconRetinaUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-icon-2x.png',
  iconUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-icon.png',
  shadowUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-shadow.png'
});

// Custom location marker
const locationIcon = new L.Icon({
  iconUrl: 'data:image/svg+xml;base64,PHN2ZyB3aWR0aD0iNDgiIGhlaWdodD0iNDgiIHZpZXdCb3g9IjAgMCA0OCA0OCIgZmlsbD0ibm9uZSIgeG1sbnM9Imh0dHA6Ly93d3cudzMub3JnLzIwMDAvc3ZnIj48Y2lyY2xlIGN4PSIyNCIgY3k9IjI0IiByPSIyMiIgZmlsbD0iIzMzODZERiIgc3Ryb2tlPSIjMDI1M0U3IiBzdHJva2Utd2lkdGg9IjIiLz48Y2lyY2xlIGN4PSIyNCIgY3k9IjI0IiByPSI4IiBmaWxsPSIjZmZmIi8+PC9zdmc+',
  iconSize: [48, 48],
  iconAnchor: [24, 48],
  popupAnchor: [0, -40]
});

// Location Map Component
function LocationMap({ coordinates, onLocationSelect }) {
  const [selectedLocation, setSelectedLocation] = useState(coordinates || { lat: 28.6139, lng: 77.2090 });
  const [address, setAddress] = useState('');

  // Component to handle map clicks
  function LocationMarker() {
    useMapEvents({
      click: async (e) => {
        const { lat, lng } = e.latlng;
        setSelectedLocation({ lat, lng });
        
        // Reverse geocode the clicked location
        try {
          const response = await fetch(
            `https://api.bigdatacloud.net/data/reverse-geocode-client?latitude=${lat}&longitude=${lng}&localityLanguage=en`
          );
          const data = await response.json();
          const fullAddress = `${data.city}, ${data.principalSubdivision}, ${data.countryName}`;
          setAddress(fullAddress);
        } catch (error) {
          console.error('Reverse geocoding failed:', error);
          setAddress(`${lat.toFixed(4)}, ${lng.toFixed(4)}`);
        }
      },
    });
    return null;
  }

  const handleConfirmLocation = () => {
    onLocationSelect(selectedLocation, address);
  };

  return (
    <div className="relative h-full">
      <MapContainer
        center={[selectedLocation.lat, selectedLocation.lng]}
        zoom={13}
        style={{ height: '100%', width: '100%' }}
      >
        <TileLayer
          url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
          attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
        />
        <LocationMarker />
        <Marker position={[selectedLocation.lat, selectedLocation.lng]} icon={locationIcon}>
          <Popup>
            <div className="text-sm">
              <p className="font-semibold">Selected Location</p>
              <p>{address || 'Getting address...'}</p>
            </div>
          </Popup>
        </Marker>
      </MapContainer>
      
      <div className="absolute bottom-4 left-4 right-4 bg-white rounded-lg p-4 shadow-lg">
        <div className="flex items-center justify-between">
          <div>
            <p className="text-sm text-gray-600">Selected Location:</p>
            <p className="font-medium">{address || 'Click on the map to select location'}</p>
          </div>
          <button
            onClick={handleConfirmLocation}
            disabled={!address}
            className="bg-primary-500 text-white px-4 py-2 rounded-lg font-medium hover:bg-primary-600 disabled:opacity-50 disabled:cursor-not-allowed"
          >
            Confirm Location
          </button>
        </div>
      </div>
    </div>
  );
}

export default function Home() {
  const [location, setLocation] = useState('');
  const [coordinates, setCoordinates] = useState(null);
  const [restaurants, setRestaurants] = useState([]);
  const [loading, setLoading] = useState(true);
  const [locationLoading, setLocationLoading] = useState(false);
  const [showSuggestions, setShowSuggestions] = useState(false);
  const [suggestions, setSuggestions] = useState([]);
  const [showMap, setShowMap] = useState(false);
  const inputRef = useRef(null);
  const mapRef = useRef(null);

  useEffect(() => {
    fetchFeaturedRestaurants();
  }, []);

  const fetchFeaturedRestaurants = async () => {
    try {
      const response = await api.get('/restaurants/featured');
      if (response.success) {
        setRestaurants(response.data || []);
      }
    } catch (error) {
      console.error('Failed to fetch featured restaurants:', error);
    } finally {
      setLoading(false);
    }
  };

  // Get current location
  const getCurrentLocation = () => {
    setLocationLoading(true);
    if (navigator.geolocation) {
      navigator.geolocation.getCurrentPosition(
        async (position) => {
          const { latitude, longitude } = position.coords;
          setCoordinates({ lat: latitude, lng: longitude });
          
          // Reverse geocode to get address
          try {
            const response = await fetch(
              `https://api.bigdatacloud.net/data/reverse-geocode-client?latitude=${latitude}&longitude=${longitude}&localityLanguage=en`
            );
            const data = await response.json();
            const address = `${data.city}, ${data.principalSubdivision}, ${data.countryName}`;
            setLocation(address);
          } catch (error) {
            console.error('Reverse geocoding failed:', error);
            setLocation(`${latitude.toFixed(4)}, ${longitude.toFixed(4)}`);
          }
          
          setLocationLoading(false);
        },
        (error) => {
          console.error('Geolocation error:', error);
          alert('Unable to get your location. Please enter your address manually.');
          setLocationLoading(false);
        }
      );
    } else {
      alert('Geolocation is not supported by this browser.');
      setLocationLoading(false);
    }
  };

  // Address autocomplete
  const searchAddresses = async (query) => {
    if (query.length < 3) {
      setSuggestions([]);
      return;
    }

    try {
      // Using Nominatim API for free geocoding (OpenStreetMap)
      const response = await fetch(
        `https://nominatim.openstreetmap.org/search?format=json&q=${encodeURIComponent(query)}&limit=5&countrycodes=IN`
      );
      const data = await response.json();
      setSuggestions(data);
    } catch (error) {
      console.error('Address search failed:', error);
      setSuggestions([]);
    }
  };

  // Handle address selection
  const selectAddress = (address) => {
    setLocation(address.display_name);
    setCoordinates({ lat: parseFloat(address.lat), lng: parseFloat(address.lon) });
    setShowSuggestions(false);
    setShowMap(false);
  };

  // Handle location input change
  const handleLocationChange = (e) => {
    const value = e.target.value;
    setLocation(value);
    searchAddresses(value);
    setShowSuggestions(true);
  };

  // Toggle map visibility
  const toggleMap = () => {
    setShowMap(!showMap);
  };

  // Handle search
  const handleSearch = () => {
    if (location && coordinates) {
      // Navigate to restaurants page with location parameters
      window.location.href = `/restaurants?lat=${coordinates.lat}&lng=${coordinates.lng}&address=${encodeURIComponent(location)}`;
    } else {
      alert('Please enter or select a delivery address first.');
    }
  };

  const stats = [
    { number: '500+', label: 'Restaurants', icon: ShoppingBag },
    { number: '50K+', label: 'Happy Customers', icon: Users },
    { number: '4.8★', label: 'Average Rating', icon: TrendingUp },
  ];

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Hero Section */}
      <section className="relative bg-gradient-to-br from-primary-500 via-primary-600 to-secondary-500 overflow-hidden">
        {/* Decorative elements */}
        <div className="absolute inset-0 opacity-10">
          <div className="absolute top-20 left-10 w-72 h-72 bg-white rounded-full blur-3xl"></div>
          <div className="absolute bottom-20 right-10 w-96 h-96 bg-accent-500 rounded-full blur-3xl"></div>
        </div>
        
        <div className="relative max-w-7xl mx-auto px-4 py-24 lg:py-32">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6 }}
            className="text-center text-white"
          >
            <h1 className="text-5xl lg:text-7xl font-heading font-bold mb-6">
              Craving something
              <br />
              <span className="text-accent-500">delicious?</span> 🍕
            </h1>
            
            <p className="text-xl lg:text-2xl mb-12 text-white/90 max-w-2xl mx-auto">
              Your favorite food, delivered in 30 minutes or less
            </p>

            {/* Location Search */}
            <div className="max-w-2xl mx-auto relative">
              <div className="bg-white rounded-2xl shadow-2xl p-3 flex items-center gap-3">
                <MapPin className="w-6 h-6 text-gray-400 ml-3 flex-shrink-0" />
                <input
                  ref={inputRef}
                  type="text"
                  placeholder="Enter your delivery address"
                  value={location}
                  onChange={handleLocationChange}
                  onFocus={() => setShowSuggestions(true)}
                  onBlur={() => setTimeout(() => setShowSuggestions(false), 200)}
                  className="flex-1 px-4 py-3 text-lg text-gray-900 outline-none bg-transparent"
                />
                <button
                  onClick={getCurrentLocation}
                  disabled={locationLoading}
                  className="p-2 rounded-lg hover:bg-gray-100 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                  title="Get current location"
                >
                  {locationLoading ? (
                    <Loader className="w-5 h-5 text-gray-600 animate-spin" />
                  ) : (
                    <Navigation className="w-5 h-5 text-gray-600" />
                  )}
                </button>
                <button
                  onClick={toggleMap}
                  className="p-2 rounded-lg hover:bg-gray-100 transition-colors"
                  title="Select location on map"
                >
                  <MapPin className="w-5 h-5 text-gray-600" />
                </button>
                <button 
                  onClick={handleSearch}
                  className="bg-primary-500 text-white px-8 py-3 rounded-lg font-semibold hover:bg-primary-600 transition-colors flex items-center gap-2 flex-shrink-0"
                >
                  <Search className="w-5 h-5" />
                  <span className="hidden sm:inline">Find Food</span>
                </button>
              </div>

              {/* Autocomplete Suggestions */}
              {showSuggestions && suggestions.length > 0 && (
                <div className="absolute top-full left-0 right-0 bg-white rounded-lg shadow-xl mt-2 z-50 max-h-60 overflow-y-auto">
                  {suggestions.map((suggestion, index) => (
                    <button
                      key={index}
                      onClick={() => selectAddress(suggestion)}
                      className="w-full text-left px-4 py-3 hover:bg-gray-50 border-b border-gray-100 last:border-b-0 flex items-start gap-3"
                    >
                      <MapPin className="w-4 h-4 text-gray-400 mt-1 flex-shrink-0" />
                      <div>
                        <div className="font-medium text-gray-900">{suggestion.display_name.split(',')[0]}</div>
                        <div className="text-sm text-gray-600">{suggestion.display_name}</div>
                      </div>
                    </button>
                  ))}
                </div>
              )}

              {/* Map Modal */}
              {showMap && (
                <div className="fixed inset-0 bg-black bg-opacity-50 z-50 flex items-center justify-center p-4">
                  <div className="bg-white rounded-2xl max-w-4xl w-full max-h-[80vh] overflow-hidden">
                    <div className="p-4 border-b border-gray-200 flex items-center justify-between">
                      <h3 className="text-lg font-semibold">Select Your Location</h3>
                      <button
                        onClick={() => setShowMap(false)}
                        className="p-2 hover:bg-gray-100 rounded-lg"
                      >
                        ✕
                      </button>
                    </div>
                    <div className="h-96" ref={mapRef}>
                      <LocationMap
                        coordinates={coordinates}
                        onLocationSelect={(coords, address) => {
                          setCoordinates(coords);
                          setLocation(address);
                          setShowMap(false);
                        }}
                      />
                    </div>
                  </div>
                </div>
              )}
            </div>

            {/* Trust Indicators */}
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.6, delay: 0.2 }}
              className="mt-16 grid grid-cols-1 md:grid-cols-3 gap-8"
            >
              {stats.map((stat, index) => (
                <div key={index} className="text-white">
                  <div className="flex items-center justify-center gap-2 mb-2">
                    <stat.icon className="w-8 h-8" />
                    <div className="text-4xl font-bold">{stat.number}</div>
                  </div>
                  <div className="text-lg text-white/80">{stat.label}</div>
                </div>
              ))}
            </motion.div>
          </motion.div>
        </div>
      </section>

      {/* Featured Restaurants */}
      <section className="max-w-7xl mx-auto px-4 py-16">
        <div className="flex items-center justify-between mb-8">
          <h2 className="text-4xl font-heading font-bold text-gray-900">
            Popular near you
          </h2>
          <Link to="/restaurants" className="text-primary-500 font-semibold hover:text-primary-600 transition-colors">
            View All →
          </Link>
        </div>

        {loading ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {[1, 2, 3, 4].map((i) => (
              <div key={i} className="bg-white rounded-2xl shadow-soft overflow-hidden animate-pulse">
                <div className="h-48 bg-gray-200"></div>
                <div className="p-5">
                  <div className="h-6 bg-gray-200 rounded mb-2"></div>
                  <div className="h-4 bg-gray-200 rounded w-2/3"></div>
                </div>
              </div>
            ))}
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {restaurants.map((restaurant, index) => (
              <motion.div
                key={restaurant.id}
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.4, delay: index * 0.1 }}
                whileHover={{ y: -8, transition: { duration: 0.2 } }}
                className="group cursor-pointer"
              >
                <Link to={`/restaurants/${restaurant.id}`}>
                  <div className="bg-white rounded-2xl shadow-soft overflow-hidden transition-shadow hover:shadow-xl">
                    {/* Image Container */}
                    <div className="relative h-48 bg-gradient-to-br from-primary-100 to-secondary-100 flex items-center justify-center">
                      {restaurant.photo ? (
                        <img src={restaurant.photo} alt={restaurant.name} className="w-full h-full object-cover" />
                      ) : (
                        <div className="text-6xl">🍽️</div>
                      )}
                      
                      {/* Products Badge */}
                      {restaurant.products_count > 0 && (
                        <div className="absolute top-4 left-4 bg-accent-500 text-gray-900 px-3 py-1 rounded-lg font-semibold text-sm">
                          {restaurant.products_count} Items
                        </div>
                      )}
                    </div>

                    {/* Content */}
                    <div className="p-5">
                      <h3 className="font-heading text-lg font-semibold text-gray-900 mb-2 truncate">
                        {restaurant.name}
                      </h3>
                      
                      <div className="flex items-center gap-2 mb-3">
                        <div className="flex items-center gap-1 bg-green-50 px-2 py-1 rounded">
                          <Star className="w-4 h-4 text-green-600 fill-current" />
                          <span className="text-sm font-semibold text-green-700">
                            {restaurant.rating || '4.5'}
                          </span>
                        </div>
                        <span className="text-sm text-gray-500 truncate">
                          {restaurant.address || 'Restaurant'}
                        </span>
                      </div>
                      
                      <div className="flex items-center gap-2 text-gray-600">
                        <Clock className="w-4 h-4" />
                        <span className="text-sm">{restaurant.delivery_time || '30'} mins</span>
                      </div>
                    </div>
                  </div>
                </Link>
              </motion.div>
            ))}
          </div>
        )}
      </section>

      {/* Features Section */}
      <section className="bg-white py-16">
        <div className="max-w-7xl mx-auto px-4">
          <h2 className="text-4xl font-heading font-bold text-center mb-12">
            Why choose us?
          </h2>
          
          <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
            <div className="text-center">
              <div className="w-16 h-16 bg-primary-100 rounded-full flex items-center justify-center mx-auto mb-4">
                <Clock className="w-8 h-8 text-primary-500" />
              </div>
              <h3 className="text-xl font-heading font-semibold mb-2">Fast Delivery</h3>
              <p className="text-gray-600">Get your food delivered in 30 minutes or less</p>
            </div>
            
            <div className="text-center">
              <div className="w-16 h-16 bg-secondary-100 rounded-full flex items-center justify-center mx-auto mb-4">
                <ShoppingBag className="w-8 h-8 text-secondary-500" />
              </div>
              <h3 className="text-xl font-heading font-semibold mb-2">Wide Selection</h3>
              <p className="text-gray-600">Choose from 500+ restaurants and cuisines</p>
            </div>
            
            <div className="text-center">
              <div className="w-16 h-16 bg-accent-100 rounded-full flex items-center justify-center mx-auto mb-4">
                <Star className="w-8 h-8 text-accent-600" />
              </div>
              <h3 className="text-xl font-heading font-semibold mb-2">Top Rated</h3>
              <p className="text-gray-600">4.8 average rating from 50K+ happy customers</p>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
