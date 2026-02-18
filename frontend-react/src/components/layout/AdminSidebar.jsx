import { Link, useLocation } from 'react-router-dom';
import { 
  LayoutDashboard, 
  Users, 
  Store, 
  ShoppingBag, 
  Package, 
  BarChart3, 
  Settings, 
  FileText,
  CheckCircle,
  Truck
} from 'lucide-react';

const menuItems = [
  { icon: LayoutDashboard, label: 'Dashboard', path: '/admin/dashboard' },
  { icon: Users, label: 'Users', path: '/admin/users' },
  { icon: Store, label: 'Restaurants', path: '/admin/restaurants' },
  { icon: Truck, label: 'Delivery Partners', path: '/admin/delivery-partners' },
  { icon: ShoppingBag, label: 'Orders', path: '/admin/orders' },
  { icon: Package, label: 'Products', path: '/admin/products' },
  { icon: CheckCircle, label: 'Approvals', path: '/admin/approvals' },
  { icon: BarChart3, label: 'Reports', path: '/admin/reports' },
  { icon: FileText, label: 'Categories', path: '/admin/categories' },
  { icon: Settings, label: 'Settings', path: '/admin/settings' },
];

export default function AdminSidebar() {
  const location = useLocation();

  return (
    <div className="w-64 bg-white rounded-xl shadow-soft p-4 h-fit sticky top-4">
      <div className="mb-4 px-4 py-2 bg-gradient-to-r from-red-500 to-red-600 rounded-lg">
        <h3 className="text-white font-bold text-sm">Admin Panel</h3>
        <p className="text-red-100 text-xs">Platform Management</p>
      </div>
      
      <nav className="space-y-1">
        {menuItems.map((item) => {
          const isActive = location.pathname === item.path || 
            (item.path !== '/admin/dashboard' && location.pathname.startsWith(item.path));
          
          return (
            <Link
              key={item.path}
              to={item.path}
              className={`flex items-center gap-3 px-4 py-3 rounded-lg transition-colors ${
                isActive
                  ? 'bg-red-50 text-red-600 font-semibold'
                  : 'text-gray-600 hover:bg-gray-100 hover:text-gray-900'
              }`}
            >
              <item.icon className="w-5 h-5" />
              <span>{item.label}</span>
            </Link>
          );
        })}
      </nav>
    </div>
  );
}
