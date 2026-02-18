import { useEffect, useState } from 'react';
import { useParams } from 'react-router-dom';
import { Star, Clock, MapPin, Phone, Mail, Heart, ShoppingCart, Plus, Minus } from 'lucide-react';
import api from '../services/api';
import { useAuthStore } from '../store/authStore';
import { useCartStore } from '../store/cartStore';
import { getImageUrl, formatCurrency } from '../utils/helpers';

export default function RestaurantDetail() {
  const { id } = useParams();
  const [restaurant, setRestaurant] = useState(null);
  const [menus, setMenus] = useState([]);
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selectedMenu, setSelectedMenu] = useState('all');

  const { user } = useAuthStore();
  const { addItem, items } = useCartStore();

  useEffect(() => {
    fetchRestaurant();
  }, [id]);

  const fetchRestaurant = async () => {
    try {
      setLoading(true);
      const response = await api.get(`/restaurants/${id}`);
      if (response.success) {
        // API returns restaurant directly in data, with products nested
        setRestaurant(response.data);
        setMenus(response.data.menus || []);
        setProducts(response.data.products || []);
      }
    } catch (error) {
      console.error('Failed to fetch restaurant:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleAddToCart = (product) => {
    addItem({
      id: product.id,
      name: product.name,
      price: parseFloat(product.price),
      image: product.photos?.[0] || '',
      restaurant_id: restaurant.id,
      restaurant_name: restaurant.name,
    });
  };

  const getItemQuantity = (productId) => {
    const item = items.find((item) => item.id === productId);
    return item?.quantity || 0;
  };

  const filteredProducts = selectedMenu === 'all' 
    ? products 
    : products.filter((p) => p.menu_id === parseInt(selectedMenu));

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary-500"></div>
      </div>
    );
  }

  if (!restaurant) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="text-center">
          <h2 className="text-2xl font-bold text-gray-900 mb-2">Restaurant not found</h2>
          <p className="text-gray-600">The restaurant you're looking for doesn't exist.</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Hero Section */}
      <div className="relative h-80 bg-gradient-to-r from-primary-500 to-primary-600">
        <img
          src={getImageUrl(restaurant.cover)}
          alt={restaurant.name}
          className="w-full h-full object-cover opacity-50"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-black/60 to-transparent"></div>
        <div className="absolute bottom-0 left-0 right-0 p-8">
          <div className="max-w-7xl mx-auto">
            <div className="flex items-end gap-6">
              {/* Logo */}
              <div className="w-32 h-32 rounded-xl overflow-hidden border-4 border-white shadow-xl bg-white">
                <img
                  src={getImageUrl(restaurant.logo)}
                  alt={restaurant.name}
                  className="w-full h-full object-cover"
                />
              </div>

              {/* Info */}
              <div className="flex-1 text-white pb-2">
                <h1 className="text-4xl font-heading font-bold mb-2">{restaurant.name}</h1>
                <div className="flex items-center gap-4 text-white/90">
                  <div className="flex items-center gap-1">
                    <Star className="w-5 h-5 fill-yellow-400 text-yellow-400" />
                    <span className="font-semibold">{restaurant.rating || '4.5'}</span>
                    <span className="text-sm">({restaurant.reviews_count || 120} reviews)</span>
                  </div>
                  <div className="flex items-center gap-1">
                    <Clock className="w-5 h-5" />
                    <span>30-40 min</span>
                  </div>
                </div>
              </div>

              {/* Actions */}
              <div className="flex gap-3 pb-2">
                <button className="w-12 h-12 bg-white text-primary-500 rounded-full flex items-center justify-center hover:bg-gray-100 transition-colors shadow-lg">
                  <Heart className="w-6 h-6" />
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Content */}
      <div className="max-w-7xl mx-auto px-4 py-8">
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          {/* Main Content */}
          <div className="lg:col-span-2">
            {/* About */}
            <div className="bg-white rounded-xl shadow-soft p-6 mb-6">
              <h2 className="text-2xl font-heading font-bold mb-4">About</h2>
              <p className="text-gray-600 leading-relaxed">
                {restaurant.description || 'Welcome to our restaurant! We serve delicious food made with fresh ingredients.'}
              </p>
            </div>

            {/* Menu Tabs */}
            <div className="bg-white rounded-xl shadow-soft p-6 mb-6">
              <h2 className="text-2xl font-heading font-bold mb-4">Menu</h2>
              <div className="flex gap-2 overflow-x-auto pb-2">
                <button
                  onClick={() => setSelectedMenu('all')}
                  className={`px-6 py-2 rounded-full font-medium whitespace-nowrap transition-colors ${
                    selectedMenu === 'all'
                      ? 'bg-primary-500 text-white'
                      : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
                  }`}
                >
                  All Items
                </button>
                {menus.map((menu) => (
                  <button
                    key={menu.id}
                    onClick={() => setSelectedMenu(menu.id.toString())}
                    className={`px-6 py-2 rounded-full font-medium whitespace-nowrap transition-colors ${
                      selectedMenu === menu.id.toString()
                        ? 'bg-primary-500 text-white'
                        : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
                    }`}
                  >
                    {menu.name}
                  </button>
                ))}
              </div>
            </div>

            {/* Products Grid */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {filteredProducts.map((product) => {
                const quantity = getItemQuantity(product.id);
                return (
                  <div key={product.id} className="bg-white rounded-xl shadow-soft overflow-hidden group">
                    <div className="relative h-48 overflow-hidden">
                      <img
                        src={getImageUrl(product.photos?.[0])}
                        alt={product.name}
                        className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                      />
                    </div>
                    <div className="p-5">
                      <h3 className="text-lg font-heading font-bold text-gray-900 mb-2">
                        {product.name}
                      </h3>
                      <p className="text-sm text-gray-600 mb-4 line-clamp-2">
                        {product.description || 'Delicious food item'}
                      </p>
                      <div className="flex items-center justify-between">
                        <span className="text-2xl font-bold text-primary-500">
                          {formatCurrency(product.price)}
                        </span>
                        {quantity > 0 ? (
                          <div className="flex items-center gap-3 bg-primary-500 text-white rounded-lg px-4 py-2">
                            <button
                              onClick={() => {
                                const item = items.find((i) => i.id === product.id);
                                if (item && quantity > 1) {
                                  addItem({ ...item, quantity: -1 });
                                }
                              }}
                              className="hover:scale-110 transition-transform"
                            >
                              <Minus className="w-4 h-4" />
                            </button>
                            <span className="font-bold w-6 text-center">{quantity}</span>
                            <button
                              onClick={() => handleAddToCart(product)}
                              className="hover:scale-110 transition-transform"
                            >
                              <Plus className="w-4 h-4" />
                            </button>
                          </div>
                        ) : (
                          <button
                            onClick={() => handleAddToCart(product)}
                            className="bg-primary-500 text-white px-6 py-2 rounded-lg font-semibold hover:bg-primary-600 transition-colors flex items-center gap-2"
                          >
                            <ShoppingCart className="w-4 h-4" />
                            Add
                          </button>
                        )}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>

            {filteredProducts.length === 0 && (
              <div className="text-center py-16 bg-white rounded-xl shadow-soft">
                <div className="text-gray-400 mb-4">
                  <ShoppingCart className="w-16 h-16 mx-auto" />
                </div>
                <h3 className="text-xl font-semibold text-gray-900 mb-2">No items found</h3>
                <p className="text-gray-600">This menu doesn't have any items yet.</p>
              </div>
            )}
          </div>

          {/* Sidebar */}
          <div className="lg:col-span-1">
            {/* Contact Info */}
            <div className="bg-white rounded-xl shadow-soft p-6 mb-6 sticky top-4">
              <h3 className="text-xl font-heading font-bold mb-4">Contact Information</h3>
              <div className="space-y-4">
                <div className="flex items-start gap-3">
                  <MapPin className="w-5 h-5 text-primary-500 mt-1" />
                  <div>
                    <p className="font-medium text-gray-900">Address</p>
                    <p className="text-sm text-gray-600">{restaurant.address || 'Not specified'}</p>
                  </div>
                </div>
                <div className="flex items-start gap-3">
                  <Phone className="w-5 h-5 text-primary-500 mt-1" />
                  <div>
                    <p className="font-medium text-gray-900">Phone</p>
                    <p className="text-sm text-gray-600">{restaurant.phone || 'Not specified'}</p>
                  </div>
                </div>
                <div className="flex items-start gap-3">
                  <Mail className="w-5 h-5 text-primary-500 mt-1" />
                  <div>
                    <p className="font-medium text-gray-900">Email</p>
                    <p className="text-sm text-gray-600">{restaurant.email || 'Not specified'}</p>
                  </div>
                </div>
                <div className="flex items-start gap-3">
                  <Clock className="w-5 h-5 text-primary-500 mt-1" />
                  <div>
                    <p className="font-medium text-gray-900">Hours</p>
                    <p className="text-sm text-gray-600">Mon-Sun: 9:00 AM - 11:00 PM</p>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
