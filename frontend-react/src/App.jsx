import { BrowserRouter, Routes, Route, useLocation } from 'react-router-dom';
import Header from './components/layout/Header';
import Footer from './components/layout/Footer';
import Home from './pages/Home';
import Login from './pages/Login';
import Register from './pages/Register';
import Restaurants from './pages/Restaurants';
import RestaurantDetail from './pages/RestaurantDetail';
import Cart from './pages/Cart';
import Checkout from './pages/Checkout';
import Orders from './pages/Orders';
import OrderTracking from './pages/OrderTracking';
import Wishlist from './pages/Wishlist';
import Profile from './pages/Profile';
import UserDashboard from './pages/dashboard/user/UserDashboard';
import VendorDashboard from './pages/dashboard/vendor/VendorDashboard';
import VendorOrders from './pages/dashboard/vendor/VendorOrders';
import VendorProducts from './pages/dashboard/vendor/VendorProducts';
import VendorMenus from './pages/dashboard/vendor/VendorMenus';
import VendorReviews from './pages/dashboard/vendor/VendorReviews';
import VendorSettings from './pages/dashboard/vendor/VendorSettings';
import VendorProductForm from './pages/dashboard/vendor/VendorProductForm';
import AdminDashboard from './pages/dashboard/admin/AdminDashboard';
import AdminUsers from './pages/dashboard/admin/AdminUsers';
import AdminVendors from './pages/dashboard/admin/AdminVendors';
import AdminOrders from './pages/dashboard/admin/AdminOrders';
import AdminProducts from './pages/dashboard/admin/AdminProducts';
import AdminReports from './pages/dashboard/admin/AdminReports';
import AdminCategories from './pages/admin/AdminCategories';
import AdminSettings from './pages/admin/AdminSettings';
import AdminDeliveryPartners from './pages/admin/AdminDeliveryPartners';
import VendorRegister from './pages/VendorRegister';
import VendorLogin from './pages/VendorLogin';
import DeliveryRegister from './pages/DeliveryRegister';
import DeliveryLogin from './pages/DeliveryLogin';
import DeliveryDashboard from './pages/dashboard/delivery/DeliveryDashboard';
import Terms from './pages/Terms';
import Reviews from './pages/Reviews';
import PublicTracking from './pages/PublicTracking';

function Layout({ children }) {
  const location = useLocation();
  const noLayoutPaths = ['/login', '/register', '/vendor/login', '/vendor/register', '/delivery/login', '/delivery/register', '/delivery/dashboard'];
  const showLayout = !noLayoutPaths.includes(location.pathname);

  return (
    <>
      {showLayout && <Header />}
      <main className="min-h-screen">{children}</main>
      {showLayout && <Footer />}
    </>
  );
}

function App() {
  return (
    <BrowserRouter>
      <Layout>
        <Routes>
          {/* Public Routes */}
          <Route path="/" element={<Home />} />
          <Route path="/login" element={<Login />} />
          <Route path="/register" element={<Register />} />
          <Route path="/restaurants" element={<Restaurants />} />
          <Route path="/restaurants/:id" element={<RestaurantDetail />} />
          <Route path="/cart" element={<Cart />} />
          <Route path="/checkout" element={<Checkout />} />
          <Route path="/terms" element={<Terms />} />
          
          {/* Partner Routes */}
          <Route path="/vendor/register" element={<VendorRegister />} />
          <Route path="/vendor/login" element={<VendorLogin />} />
          
          {/* Delivery Partner Routes */}
          <Route path="/delivery/register" element={<DeliveryRegister />} />
          <Route path="/delivery/login" element={<DeliveryLogin />} />
          <Route path="/delivery/dashboard" element={<DeliveryDashboard />} />
          
          {/* User Routes */}
          <Route path="/dashboard" element={<UserDashboard />} />
          <Route path="/orders" element={<Orders />} />
          <Route path="/orders/:id" element={<OrderTracking />} />
          <Route path="/tracking/:token" element={<PublicTracking />} />
          <Route path="/wishlist" element={<Wishlist />} />
          <Route path="/profile" element={<Profile />} />
          <Route path="/reviews" element={<Reviews />} />
          
          {/* Vendor Routes */}
          <Route path="/vendor/dashboard" element={<VendorDashboard />} />
          <Route path="/vendor/orders" element={<VendorOrders />} />
          <Route path="/vendor/products" element={<VendorProducts />} />
          <Route path="/vendor/products/new" element={<VendorProductForm />} />
          <Route path="/vendor/products/:id/edit" element={<VendorProductForm />} />
          <Route path="/vendor/menus" element={<VendorMenus />} />
          <Route path="/vendor/reviews" element={<VendorReviews />} />
          <Route path="/vendor/settings" element={<VendorSettings />} />
          
          {/* Admin Routes */}
          <Route path="/admin/dashboard" element={<AdminDashboard />} />
          <Route path="/admin/users" element={<AdminUsers />} />
          <Route path="/admin/vendors" element={<AdminVendors />} />
          <Route path="/admin/delivery-partners" element={<AdminDeliveryPartners />} />
          <Route path="/admin/restaurants" element={<AdminVendors />} />
          <Route path="/admin/approvals" element={<AdminVendors />} />
          <Route path="/admin/orders" element={<AdminOrders />} />
          <Route path="/admin/products" element={<AdminProducts />} />
          <Route path="/admin/categories" element={<AdminCategories />} />
          <Route path="/admin/settings" element={<AdminSettings />} />
          <Route path="/admin/reports" element={<AdminReports />} />
          <Route path="/admin/reports/revenue" element={<AdminReports />} />
          <Route path="/admin/reports/performance" element={<AdminReports />} />
        </Routes>
      </Layout>
    </BrowserRouter>
  );
}

export default App;
