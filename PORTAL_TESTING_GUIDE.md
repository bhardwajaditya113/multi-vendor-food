# Multi-Vendor Food Marketplace - Portal Testing Guide

## 🚀 Quick Start

### Prerequisites
Make sure both servers are running:
- **Frontend**: http://localhost:5175 (React + Vite)
- **Backend API**: http://127.0.0.1:8001 (Laravel)

### Test Credentials

| Role | Email | Password |
|------|-------|----------|
| **Customer** | jane.smith@example.com | password123 |
| **Vendor** | vendor@example.com | password123 |
| **Vendor** | pizza@example.com | password123 |
| **Admin** | admin@example.com | password123 |

---

## 📱 Portals Overview

### 1. Customer Portal (Public)
**URL**: http://localhost:5175

| Page | URL | Description |
|------|-----|-------------|
| Home | `/` | Landing page with featured restaurants |
| Restaurants | `/restaurants` | Browse all restaurants with filters |
| Restaurant Detail | `/restaurants/:id` | View restaurant menu and add to cart |
| Cart | `/cart` | View/manage shopping cart |
| Checkout | `/checkout` | Complete order with delivery address |
| Login | `/login` | Customer login |
| Register | `/register` | New customer registration |

**Testing Flow:**
1. Visit http://localhost:5175
2. Browse restaurants (see 2 restaurants: "Delicious Foods Restaurant" and "Pizza Palace")
3. Click on a restaurant to view menu
4. Add items to cart
5. Go to cart and proceed to checkout
6. Register/Login to place order

---

### 2. Customer Dashboard Portal
**URL**: http://localhost:5175/dashboard (requires login)

| Page | URL | Description |
|------|-----|-------------|
| Dashboard | `/dashboard` | Order stats and recent activity |
| My Orders | `/orders` | View all orders |
| Order Detail | `/orders/:id` | View specific order details |
| Order Tracking | `/orders/:id/track` | Live order tracking |
| Wishlist | `/wishlist` | Saved favorite restaurants |
| My Reviews | `/reviews` | Reviews you've written |
| Profile | `/profile` | Edit account settings |

**Testing Flow:**
1. Login as: jane.smith@example.com / password123
2. Visit http://localhost:5175/dashboard
3. Navigate through all dashboard sections

---

### 3. Vendor Portal
**URL**: http://localhost:5175/vendor/dashboard (requires vendor login)

| Page | URL | Description |
|------|-----|-------------|
| Vendor Dashboard | `/vendor/dashboard` | Sales stats, pending orders |
| Vendor Orders | `/vendor/orders` | Manage incoming orders |
| Products | `/vendor/products` | Manage menu items |
| Menus | `/vendor/menus` | Manage menu categories |

**Testing Flow:**
1. Login as: vendor@example.com / password123
2. Visit http://localhost:5175/vendor/dashboard
3. View order stats and recent orders
4. Manage products (add/edit/delete menu items)
5. Create menu categories

---

### 4. Admin Portal
**URL**: http://localhost:5175/admin/dashboard (requires admin login)

| Page | URL | Description |
|------|-----|-------------|
| Admin Dashboard | `/admin/dashboard` | Platform-wide statistics |
| Users | `/admin/users` | Manage all customers |
| Vendors | `/admin/vendors` | Manage all vendors |
| Orders | `/admin/orders` | View all platform orders |

**Testing Flow:**
1. Login as: admin@example.com / password123
2. Visit http://localhost:5175/admin/dashboard
3. View platform statistics
4. Manage users and vendors

---

## 🧪 API Testing (Direct)

### Public Endpoints (No Auth Required)
```bash
# Get all restaurants
curl http://127.0.0.1:8001/api/restaurants

# Get featured restaurants
curl http://127.0.0.1:8001/api/restaurants/featured

# Get restaurant details with products
curl http://127.0.0.1:8001/api/restaurants/6

# Register new user
curl -X POST http://127.0.0.1:8001/api/register \
  -H "Content-Type: application/json" \
  -d '{"name":"Test User","email":"test@example.com","password":"password123","password_confirmation":"password123","phone":"1234567890"}'

# Login
curl -X POST http://127.0.0.1:8001/api/login \
  -H "Content-Type: application/json" \
  -d '{"email":"jane.smith@example.com","password":"password123"}'
```

### Authenticated Endpoints
First, get a token:
```bash
TOKEN=$(curl -s -X POST http://127.0.0.1:8001/api/login \
  -H "Content-Type: application/json" \
  -d '{"email":"jane.smith@example.com","password":"password123"}' | jq -r '.data.token')
```

Then use it:
```bash
# User Dashboard
curl http://127.0.0.1:8001/api/user/dashboard \
  -H "Authorization: Bearer $TOKEN"

# My Orders
curl http://127.0.0.1:8001/api/orders \
  -H "Authorization: Bearer $TOKEN"

# Create Order
curl -X POST http://127.0.0.1:8001/api/orders \
  -H "Authorization: Bearer $TOKEN" \
  -H "Content-Type: application/json" \
  -d '{"delivery_address":"123 Main St","city":"New York","phone":"1234567890","payment_method":"cash","items":[{"product_id":1,"quantity":2,"price":9.99}]}'
```

---

## 💳 Payment Gateway Status

### Current Implementation
The checkout page supports 3 payment methods:
- **Cash on Delivery** ✅ Fully functional
- **Credit/Debit Card** ⚠️ UI only (no payment processor integrated)
- **Digital Wallet (PayPal/Apple Pay)** ⚠️ UI only (no payment processor integrated)

### What's Implemented
- Payment method selection UI
- Card input form (card number, expiry, CVV)
- Order placement with payment_method field saved to database

### What's NOT Implemented (Future Integration)
- Stripe integration for card processing
- PayPal SDK integration
- Apple Pay / Google Pay
- Payment verification and webhooks
- Refund processing

### To Add Real Payment Processing
1. Install Stripe package: `composer require stripe/stripe-php`
2. Add Stripe credentials to `.env`
3. Create PaymentController with Stripe integration
4. Add Stripe.js to frontend for secure card tokenization
5. Implement webhooks for payment confirmation

---

## 🍽️ Test Data Available

### Restaurants
| ID | Name | Products |
|----|------|----------|
| 6 | Delicious Foods Restaurant | 6 items |
| 7 | Pizza Palace | 6 items |

### Sample Products
- Margherita Pizza - $12.99
- Pepperoni Pizza - $14.99
- Garlic Bread - $5.99
- Caesar Salad - $8.99
- Tiramisu - $6.99
- And more...

---

## ✅ Testing Checklist

### Customer Flow
- [ ] Visit home page and see featured restaurants
- [ ] Browse all restaurants
- [ ] Click restaurant and view menu
- [ ] Add items to cart
- [ ] View cart and modify quantities
- [ ] Register new account
- [ ] Login with existing account
- [ ] Complete checkout (Cash on Delivery)
- [ ] View order in dashboard
- [ ] Track order status

### Vendor Flow
- [ ] Login as vendor
- [ ] View dashboard statistics
- [ ] View incoming orders
- [ ] Add new product
- [ ] Edit existing product
- [ ] Delete product
- [ ] Create menu category

### Admin Flow
- [ ] Login as admin
- [ ] View platform statistics
- [ ] View all users
- [ ] View all vendors
- [ ] View all orders

---

## 🐛 Troubleshooting

### "Restaurants not showing"
1. Check API: `curl http://127.0.0.1:8001/api/restaurants`
2. Check CORS: Response should have `Access-Control-Allow-Origin: *`
3. Check browser console for errors

### "Login not working"
1. Check API: `curl -X POST http://127.0.0.1:8001/api/login ...`
2. Verify token is saved to localStorage
3. Check network tab for 401 errors

### "Orders failing"
1. Must be logged in (authenticated)
2. Check required fields: delivery_address, city, phone, items
3. Items must have valid product_id, quantity, price

---

## 📊 Server Status Check
```bash
# Quick health check
curl -s http://localhost:5175 >/dev/null && echo "✅ Frontend OK" || echo "❌ Frontend DOWN"
curl -s http://127.0.0.1:8001/api/restaurants >/dev/null && echo "✅ Backend OK" || echo "❌ Backend DOWN"
```
