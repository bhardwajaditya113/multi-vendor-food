<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Order;
use App\Models\Payment;
use Illuminate\Http\Request;
use Razorpay\Api\Api;
use Illuminate\Support\Facades\Log;

class PaymentController extends Controller
{
    protected $razorpay;

    public function __construct()
    {
        $this->razorpay = new Api(
            config('services.razorpay.key'),
            config('services.razorpay.secret')
        );
    }

    /**
     * Create a Razorpay order for payment
     */
    public function createOrder(Request $request)
    {
        $request->validate([
            'amount' => 'required|numeric|min:1',
            'order_id' => 'nullable|exists:orders,id',
        ]);

        try {
            // Amount should be in paise (multiply by 100)
            $amountInPaise = (int) ($request->amount * 100);

            $razorpayOrder = $this->razorpay->order->create([
                'receipt' => 'order_' . time(),
                'amount' => $amountInPaise,
                'currency' => 'INR',
                'notes' => [
                    'order_id' => $request->order_id ?? null,
                    'user_id' => auth()->id(),
                ]
            ]);

            return response()->json([
                'success' => true,
                'data' => [
                    'razorpay_order_id' => $razorpayOrder->id,
                    'amount' => $amountInPaise,
                    'currency' => 'INR',
                    'key' => config('services.razorpay.key'),
                ]
            ]);
        } catch (\Exception $e) {
            Log::error('Razorpay order creation failed: ' . $e->getMessage());
            return response()->json([
                'success' => false,
                'message' => 'Failed to create payment order: ' . $e->getMessage()
            ], 500);
        }
    }

    /**
     * Verify Razorpay payment signature
     */
    public function verifyPayment(Request $request)
    {
        $request->validate([
            'razorpay_order_id' => 'required|string',
            'razorpay_payment_id' => 'required|string',
            'razorpay_signature' => 'required|string',
            'order_id' => 'nullable|exists:orders,id',
        ]);

        try {
            // Verify signature
            $attributes = [
                'razorpay_order_id' => $request->razorpay_order_id,
                'razorpay_payment_id' => $request->razorpay_payment_id,
                'razorpay_signature' => $request->razorpay_signature,
            ];

            $this->razorpay->utility->verifyPaymentSignature($attributes);

            // Payment verified successfully
            // Fetch payment details
            $payment = $this->razorpay->payment->fetch($request->razorpay_payment_id);

            // Save payment record
            $paymentRecord = Payment::create([
                'order_id' => $request->order_id,
                'user_id' => auth()->id(),
                'razorpay_order_id' => $request->razorpay_order_id,
                'razorpay_payment_id' => $request->razorpay_payment_id,
                'razorpay_signature' => $request->razorpay_signature,
                'amount' => $payment->amount / 100, // Convert from paise to rupees
                'currency' => $payment->currency,
                'status' => 'completed',
                'method' => $payment->method ?? 'razorpay',
                'email' => $payment->email ?? null,
                'contact' => $payment->contact ?? null,
            ]);

            // Update order payment status if order exists
            if ($request->order_id) {
                $order = Order::find($request->order_id);
                if ($order) {
                    $order->update([
                        'payment_status' => 'paid',
                        'payment_method' => 'razorpay',
                        'transaction_id' => $request->razorpay_payment_id,
                    ]);
                }
            }

            return response()->json([
                'success' => true,
                'message' => 'Payment verified successfully',
                'data' => [
                    'payment_id' => $paymentRecord->id,
                    'razorpay_payment_id' => $request->razorpay_payment_id,
                    'order_id' => $request->order_id,
                ]
            ]);
        } catch (\Razorpay\Api\Errors\SignatureVerificationError $e) {
            Log::error('Razorpay signature verification failed: ' . $e->getMessage());
            return response()->json([
                'success' => false,
                'message' => 'Payment verification failed. Invalid signature.'
            ], 400);
        } catch (\Exception $e) {
            Log::error('Razorpay payment verification error: ' . $e->getMessage());
            return response()->json([
                'success' => false,
                'message' => 'Payment verification failed: ' . $e->getMessage()
            ], 500);
        }
    }

    /**
     * Handle Razorpay webhook
     */
    public function webhook(Request $request)
    {
        $webhookSecret = config('services.razorpay.webhook_secret');
        
        // Verify webhook signature
        $webhookSignature = $request->header('X-Razorpay-Signature');
        $webhookBody = $request->getContent();

        try {
            $this->razorpay->utility->verifyWebhookSignature(
                $webhookBody,
                $webhookSignature,
                $webhookSecret
            );

            $payload = $request->all();
            $event = $payload['event'] ?? null;

            Log::info('Razorpay webhook received: ' . $event);

            switch ($event) {
                case 'payment.captured':
                    $this->handlePaymentCaptured($payload);
                    break;
                case 'payment.failed':
                    $this->handlePaymentFailed($payload);
                    break;
                case 'refund.created':
                    $this->handleRefundCreated($payload);
                    break;
            }

            return response()->json(['status' => 'ok']);
        } catch (\Exception $e) {
            Log::error('Razorpay webhook error: ' . $e->getMessage());
            return response()->json(['error' => 'Webhook verification failed'], 400);
        }
    }

    protected function handlePaymentCaptured($payload)
    {
        $paymentData = $payload['payload']['payment']['entity'] ?? null;
        if (!$paymentData) return;

        $orderId = $paymentData['notes']['order_id'] ?? null;
        
        if ($orderId) {
            Order::where('id', $orderId)->update([
                'payment_status' => 'paid',
                'transaction_id' => $paymentData['id'],
            ]);
        }
    }

    protected function handlePaymentFailed($payload)
    {
        $paymentData = $payload['payload']['payment']['entity'] ?? null;
        if (!$paymentData) return;

        $orderId = $paymentData['notes']['order_id'] ?? null;
        
        if ($orderId) {
            Order::where('id', $orderId)->update([
                'payment_status' => 'failed',
            ]);
        }

        // Log failed payment
        Payment::create([
            'order_id' => $orderId,
            'razorpay_payment_id' => $paymentData['id'],
            'amount' => $paymentData['amount'] / 100,
            'currency' => $paymentData['currency'],
            'status' => 'failed',
            'error_code' => $paymentData['error_code'] ?? null,
            'error_description' => $paymentData['error_description'] ?? null,
        ]);
    }

    protected function handleRefundCreated($payload)
    {
        $refundData = $payload['payload']['refund']['entity'] ?? null;
        if (!$refundData) return;

        // Update payment record
        Payment::where('razorpay_payment_id', $refundData['payment_id'])
            ->update([
                'status' => 'refunded',
                'refund_id' => $refundData['id'],
                'refund_amount' => $refundData['amount'] / 100,
            ]);
    }

    /**
     * Get payment config for frontend
     */
    public function getConfig()
    {
        return response()->json([
            'success' => true,
            'data' => [
                'key' => config('services.razorpay.key'),
                'currency' => 'INR',
                'name' => config('app.name', 'Food Marketplace'),
                'description' => 'Food Order Payment',
                'image' => url('/images/logo.png'),
            ]
        ]);
    }
}
