<?php
/**
 * Plugin Name: Nirvor Pay - WooCommerce Payment Gateway
 * Plugin URI: https://nirvorpaybd.com
 * Description: Automated bKash, Nagad, Rocket & Upay Personal and Merchant Payment Gateway for WooCommerce in Bangladesh.
 * Version: 1.0.0
 * Author: Nirvor Pay Team
 * Author URI: https://nirvorpaybd.com
 * Text Domain: nirvor-pay
 * Domain Path: /languages
 * Requires at least: 5.6
 * Requires PHP: 7.4
 */

if (!defined('ABSPATH')) {
    exit;
}

add_action('plugins_loaded', 'nirvor_pay_init_gateway_class');

function nirvor_pay_init_gateway_class() {
    if (!class_exists('WC_Payment_Gateway')) {
        return;
    }

    class WC_Gateway_Nirvor_Pay extends WC_Payment_Gateway {

        public function __construct() {
            $this->id                 = 'nirvor_pay';
            $this->icon               = apply_filters('woocommerce_nirvor_pay_icon', '');
            $this->has_fields         = false;
            $this->method_title       = __('নির্ভর পে (Nirvor Pay)', 'nirvor-pay');
            $this->method_description = __('বিকাশ, নগদ, রকেট ও উপায়ের মাধ্যমে সম্পূর্ণ অটোমেটেড পেমেন্ট নিন।', 'nirvor-pay');

            $this->supports = array(
                'products'
            );

            // Load settings
            $this->init_form_fields();
            $this->init_settings();

            $this->title        = $this->get_option('title');
            $this->description  = $this->get_option('description');
            $this->enabled      = $this->get_option('enabled');
            $this->app_id       = $this->get_option('app_id');
            $this->secret_key   = $this->get_option('secret_key');
            $this->api_endpoint = $this->get_option('api_endpoint', 'https://nirvor-pay.ahmadfoysal02.workers.dev');

            // Save admin options
            add_action('woocommerce_update_options_payment_gateways_' . $this->id, array($this, 'process_admin_options'));

            // Webhook Listener Hook
            add_action('woocommerce_api_nirvor_pay_webhook', array($this, 'handle_webhook_callback'));
        }

        public function init_form_fields() {
            $this->form_fields = array(
                'enabled' => array(
                    'title'   => __('Enable/Disable', 'nirvor-pay'),
                    'type'    => 'checkbox',
                    'label'   => __('নির্ভর পে গেটওয়ে চালু করুন', 'nirvor-pay'),
                    'default' => 'yes'
                ),
                'title' => array(
                    'title'       => __('Title', 'nirvor-pay'),
                    'type'        => 'text',
                    'description' => __('চেকআউট পেজে কাস্টমার যে নামটি দেখবে।', 'nirvor-pay'),
                    'default'     => __('বিকাশ / নগদ / রকেট (Nirvor Pay)', 'nirvor-pay'),
                    'desc_tip'    => true,
                ),
                'description' => array(
                    'title'       => __('Description', 'nirvor-pay'),
                    'type'        => 'textarea',
                    'description' => __('চেকআউট পেজে কাস্টমারদের জন্য বার্তা।', 'nirvor-pay'),
                    'default'     => __('আপনার বিকাশ, নগদ বা রকেট একাউন্ট থেকে নিরাপদে সরাসরি টাকা পাঠান।', 'nirvor-pay'),
                ),
                'api_endpoint' => array(
                    'title'       => __('Nirvor Pay API Endpoint', 'nirvor-pay'),
                    'type'        => 'text',
                    'description' => __('নির্ভর পে সার্ভারের URL (যেমন: https://nirvorpaybd.com বা https://nirvor-pay.ahmadfoysal02.workers.dev)', 'nirvor-pay'),
                    'default'     => 'https://nirvor-pay.ahmadfoysal02.workers.dev',
                ),
                'app_id' => array(
                    'title'       => __('Brand App ID', 'nirvor-pay'),
                    'type'        => 'text',
                    'description' => __('আপনার নির্ভর পে ড্যাশবোর্ড থেকে প্রাপ্ত App ID দিন।', 'nirvor-pay'),
                    'default'     => '',
                ),
                'secret_key' => array(
                    'title'       => __('Brand Secret Key', 'nirvor-pay'),
                    'type'        => 'password',
                    'description' => __('আপনার নির্ভর পে ড্যাশবোর্ড থেকে প্রাপ্ত Secret Key দিন।', 'nirvor-pay'),
                    'default'     => '',
                ),
            );
        }

        public function process_payment($order_id) {
            $order = wc_get_order($order_id);

            $payload = array(
                'order_id'       => (string) $order_id,
                'amount'         => (float) $order->get_total(),
                'customer_name'  => $order->get_billing_first_name() . ' ' . $order->get_billing_last_name(),
                'customer_phone' => $order->get_billing_phone(),
                'customer_email' => $order->get_billing_email(),
                'redirect_url'   => $this->get_return_url($order),
                'cancel_url'     => $order->get_cancel_order_url(),
            );

            $create_url = rtrim($this->api_endpoint, '/') . '/api/v1/checkout/create';

            $response = wp_remote_post($create_url, array(
                'headers' => array(
                    'Content-Type'  => 'application/json',
                    'x-app-id'      => $this->app_id,
                    'x-secret-key'  => $this->secret_key,
                ),
                'body'    => wp_json_encode($payload),
                'timeout' => 45,
            ));

            if (is_wp_error($response)) {
                wc_add_notice(__('পেমেন্ট গেটওয়েতে সংযোগ করা যায়নি। দয়া করে আবার চেষ্টা করুন।', 'nirvor-pay'), 'error');
                return array('result' => 'fail');
            }

            $body = json_decode(wp_remote_retrieve_body($response), true);

            if (!empty($body['success']) && !empty($body['checkout_url'])) {
                // Save payment id into order meta
                $order->update_meta_data('_nirvor_payment_id', $body['payment_id']);
                $order->save();

                return array(
                    'result'   => 'success',
                    'redirect' => $body['checkout_url'],
                );
            } else {
                $error_msg = !empty($body['message']) ? $body['message'] : __('পেমেন্ট ইনিশিয়েট করা সম্ভব হয়নি।', 'nirvor-pay');
                wc_add_notice($error_msg, 'error');
                return array('result' => 'fail');
            }
        }

        /**
         * Handle Instant Webhook Notification from Nirvor Pay
         */
        public function handle_webhook_callback() {
            $raw_body  = file_get_contents('php://input');
            $signature = isset($_SERVER['HTTP_X_NIRVOR_SIGNATURE']) ? sanitize_text_field($_SERVER['HTTP_X_NIRVOR_SIGNATURE']) : '';

            // Verify HMAC SHA256 Signature
            $expected_signature = hash_hmac('sha256', $raw_body, $this->secret_key);
            if (!hash_equals($expected_signature, $signature)) {
                wp_send_json_error(array('message' => 'Invalid signature'), 401);
            }

            $data = json_decode($raw_body, true);
            if (empty($data['order_id']) || empty($data['event'])) {
                wp_send_json_error(array('message' => 'Invalid payload'), 400);
            }

            $order = wc_get_order($data['order_id']);
            if (!$order) {
                wp_send_json_error(array('message' => 'Order not found'), 404);
            }

            if ($data['event'] === 'payment.completed') {
                $trx_id = sanitize_text_field($data['trx_id']);
                $method = sanitize_text_field($data['payment_method']);

                $order->payment_complete($trx_id);
                $order->add_order_note(sprintf(
                    __('নির্ভর পে এর মাধ্যমে সফলভাবে পেমেন্ট প্রাপ্ত হয়েছে! মাধ্যম: %s, TrxID: %s', 'nirvor-pay'),
                    strtoupper($method),
                    $trx_id
                ));

                wp_send_json_success(array('message' => 'Order marked as paid'));
            }

            wp_send_json_error(array('message' => 'Unhandled event'));
        }
    }
}

add_filter('woocommerce_payment_gateways', 'nirvor_pay_add_gateway_class');
function nirvor_pay_add_gateway_class($gateways) {
    $gateways[] = 'WC_Gateway_Nirvor_Pay';
    return $gateways;
}
