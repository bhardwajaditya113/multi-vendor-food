import { Link, useLocation } from 'react-router-dom';
import { 
  LayoutDashboard, 
  Package, 
  ShoppingBag, 
  Menu,
  Star, 
  Settings,
  LogOut,
  User
} from 'lucide-react';
import { useAuthStore } from '../../store/authStore';

export default function VendorSidebar() {
  const location = useLocation();
  const { user, logout } = useAuthStore();

  const menuItems = [
    { path: '/vendor/dashboard', icon: LayoutDashboard, label: 'Dashboard' },
    { path: '/vendor/orders', icon: ShoppingBag, label: 'Orders' },
    { path: '/vendor/products', icon: Package, label: 'Products' },
    { path: '/vendor/menus', icon: Menu, label: 'Menu Categories' },
    { path: '/vendor/reviews', icon: Star, label: 'Reviews' },
    { path: '/vendor/settings', icon: Settings, label: 'Settings' },
  ];

  const isActive = (path) => location.pathname === path;

  return (
    <div className="w-64 bg-white shadow-soft rounded-xl p-4 h-fit sticky top-24">
      {/* Vendor Info */}
      <div className="flex items-center gap-3 pb-4 mb-4 border-b">
        <div className="w-12 h-12 bg-gradient-to-r from-primary-500 to-primary-600 rounded-full flex items-center justify-center text-white font-bold text-lg">
          {user?.name?.charAt(0).toUpperCase() || 'V'}
        </div>
        <div>
          <p className="font-semibold text-gray-900">{user?.name || 'Vendor'}</p>
          <p className="text-xs text-gray-500">Restaurant Owner</p>
        </div>
      </div>

      <nav className="space-y-2">
        {menuItems.map((item) => (
          <Link
            key={item.path}
            to={item.path}
            className={`flex items-center gap-3 px-4 py-3 rounded-lg transition-colors ${
              isActive(item.path)
                ? 'bg-primary-500 text-white'
                : 'text-gray-700 hover:bg-gray-100'
            }`}
          >
            <item.icon className="w-5 h-5" />
            <span className="font-medium">{item.label}</span>
          </Link>
        ))}
        
        <div className="pt-4 mt-4 border-t">
          <Link
            to="/profile"
            className="flex items-center gap-3 px-4 py-3 rounded-lg text-gray-700 hover:bg-gray-100 transition-colors"
          >
            <User className="w-5 h-5" />
            <span className="font-medium">Profile</span>
          </Link>
          <button
            onClick={logout}
            className="w-full flex items-center gap-3 px-4 py-3 rounded-lg text-red-600 hover:bg-red-50 transition-colors"
          >
            <LogOut className="w-5 h-5" />
            <span className="font-medium">Logout</span>
          </button>
        </div>
      </nav>
    </div>
  );
}
