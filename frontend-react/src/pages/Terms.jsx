import { Link } from 'react-router-dom';
import { FileText, ArrowLeft } from 'lucide-react';

export default function Terms() {
  return (
    <div className="min-h-screen bg-gray-50 py-12">
      <div className="max-w-4xl mx-auto px-4">
        {/* Header */}
        <div className="mb-8">
          <Link to="/" className="inline-flex items-center gap-2 text-gray-600 hover:text-gray-900 mb-4">
            <ArrowLeft className="w-4 h-4" />
            Back to Home
          </Link>
          <div className="flex items-center gap-3">
            <div className="w-12 h-12 bg-orange-100 rounded-lg flex items-center justify-center">
              <FileText className="w-6 h-6 text-orange-500" />
            </div>
            <div>
              <h1 className="text-3xl font-bold text-gray-900">Terms & Conditions</h1>
              <p className="text-gray-600">Last updated: January 2, 2026</p>
            </div>
          </div>
        </div>

        {/* Content */}
        <div className="bg-white rounded-xl shadow-lg p-8 space-y-8">
          <section>
            <h2 className="text-xl font-semibold text-gray-900 mb-4">1. Introduction</h2>
            <p className="text-gray-600 leading-relaxed">
              Welcome to FoodHub. These Terms and Conditions govern your use of our website and services. 
              By accessing or using FoodHub, you agree to be bound by these terms. If you disagree with 
              any part of these terms, please do not use our services.
            </p>
          </section>

          <section>
            <h2 className="text-xl font-semibold text-gray-900 mb-4">2. Definitions</h2>
            <ul className="list-disc list-inside text-gray-600 space-y-2">
              <li><strong>"Platform"</strong> refers to the FoodHub website and mobile applications.</li>
              <li><strong>"User"</strong> refers to anyone who accesses or uses our Platform.</li>
              <li><strong>"Partner"</strong> refers to restaurants and food vendors registered on our Platform.</li>
              <li><strong>"Delivery Partner"</strong> refers to individuals who deliver orders.</li>
              <li><strong>"Order"</strong> refers to any food order placed through our Platform.</li>
            </ul>
          </section>

          <section>
            <h2 className="text-xl font-semibold text-gray-900 mb-4">3. User Accounts</h2>
            <p className="text-gray-600 leading-relaxed mb-4">
              To use certain features of our Platform, you must create an account. You are responsible for:
            </p>
            <ul className="list-disc list-inside text-gray-600 space-y-2">
              <li>Maintaining the confidentiality of your account credentials</li>
              <li>All activities that occur under your account</li>
              <li>Providing accurate and complete information</li>
              <li>Notifying us immediately of any unauthorized use</li>
            </ul>
          </section>

          <section>
            <h2 className="text-xl font-semibold text-gray-900 mb-4">4. Orders and Payments</h2>
            <p className="text-gray-600 leading-relaxed mb-4">
              When placing an order through FoodHub:
            </p>
            <ul className="list-disc list-inside text-gray-600 space-y-2">
              <li>All prices are inclusive of applicable taxes unless stated otherwise</li>
              <li>Delivery fees may apply based on your location and order value</li>
              <li>Payment must be made at the time of order placement</li>
              <li>We accept various payment methods including cards and digital wallets</li>
              <li>Orders once placed cannot be modified; cancellation policies apply</li>
            </ul>
          </section>

          <section>
            <h2 className="text-xl font-semibold text-gray-900 mb-4">5. Partner Terms</h2>
            <p className="text-gray-600 leading-relaxed mb-4">
              Restaurant partners agree to:
            </p>
            <ul className="list-disc list-inside text-gray-600 space-y-2">
              <li>Maintain accurate menu information and pricing</li>
              <li>Prepare orders according to specified quality standards</li>
              <li>Accept and fulfill orders in a timely manner</li>
              <li>Comply with all food safety and hygiene regulations</li>
              <li>Pay applicable commission fees as per the partnership agreement</li>
            </ul>
          </section>

          <section>
            <h2 className="text-xl font-semibold text-gray-900 mb-4">6. Cancellation and Refunds</h2>
            <p className="text-gray-600 leading-relaxed mb-4">
              Our cancellation and refund policy:
            </p>
            <ul className="list-disc list-inside text-gray-600 space-y-2">
              <li>Orders can be cancelled before the restaurant confirms the order</li>
              <li>Refunds for cancelled orders will be processed within 5-7 business days</li>
              <li>Partial refunds may be issued for missing or incorrect items</li>
              <li>No refunds for orders rejected due to unavailability after confirmation</li>
            </ul>
          </section>

          <section>
            <h2 className="text-xl font-semibold text-gray-900 mb-4">7. Limitation of Liability</h2>
            <p className="text-gray-600 leading-relaxed">
              FoodHub acts as an intermediary platform connecting users with restaurant partners. 
              We are not responsible for the quality, safety, or legality of food items. Our liability 
              is limited to the order value and we are not liable for any indirect, incidental, or 
              consequential damages arising from the use of our services.
            </p>
          </section>

          <section>
            <h2 className="text-xl font-semibold text-gray-900 mb-4">8. Privacy</h2>
            <p className="text-gray-600 leading-relaxed">
              Your privacy is important to us. Please review our{' '}
              <Link to="/privacy" className="text-orange-500 hover:underline">Privacy Policy</Link>{' '}
              to understand how we collect, use, and protect your personal information.
            </p>
          </section>

          <section>
            <h2 className="text-xl font-semibold text-gray-900 mb-4">9. Changes to Terms</h2>
            <p className="text-gray-600 leading-relaxed">
              We reserve the right to modify these terms at any time. Changes will be effective 
              immediately upon posting to the Platform. Your continued use of FoodHub after any 
              changes constitutes acceptance of the new terms.
            </p>
          </section>

          <section>
            <h2 className="text-xl font-semibold text-gray-900 mb-4">10. Contact Us</h2>
            <p className="text-gray-600 leading-relaxed">
              If you have any questions about these Terms & Conditions, please contact us at:
            </p>
            <div className="mt-4 p-4 bg-gray-50 rounded-lg">
              <p className="text-gray-700">
                <strong>Email:</strong> legal@foodhub.com<br />
                <strong>Phone:</strong> +1 (555) 123-4567<br />
                <strong>Address:</strong> 123 Food Street, City, State 12345
              </p>
            </div>
          </section>
        </div>

        {/* Footer */}
        <div className="mt-8 text-center text-gray-500 text-sm">
          © {new Date().getFullYear()} FoodHub. All rights reserved.
        </div>
      </div>
    </div>
  );
}
