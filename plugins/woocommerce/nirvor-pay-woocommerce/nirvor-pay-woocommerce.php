<?php
/**
 * Plugin Name: Nirvor Pay - WooCommerce Payment Gateway
 * Plugin URI: https://nirvorpay.xyz
 * Description: Automated bKash, Nagad, Rocket & Upay Personal and Merchant Payment Gateway for WooCommerce in Bangladesh (Classic + Blocks + HPOS Compatible).
 * Version: 1.1.0
 * Author: Nirvor Pay Team
 * Author URI: https://nirvorpay.xyz
 * Text Domain: nirvor-pay
 * Domain Path: /languages
 * Requires at least: 5.8
 * Tested up to: 6.7
 * Requires PHP: 7.4
 * WC requires at least: 6.0
 * WC tested up to: 9.6
 */

if (!defined('ABSPATH')) {
    exit;
}

define('NIRVOR_PAY_VERSION', '1.1.0');
define('NIRVOR_PAY_PLUGIN_FILE', __FILE__);
define('NIRVOR_PAY_PLUGIN_DIR', plugin_dir_path(__FILE__));
define('NIRVOR_PAY_PLUGIN_URL', plugin_dir_url(__FILE__));

/**
 * Declare compatibility with WooCommerce HPOS & Cart/Checkout Blocks
 */
add_action('before_woocommerce_init', function () {
    if (class_exists('\Automattic\WooCommerce\Utilities\FeaturesUtil')) {
        \Automattic\WooCommerce\Utilities\FeaturesUtil::declare_compatibility('custom_order_tables', __FILE__, true);
        \Automattic\WooCommerce\Utilities\FeaturesUtil::declare_compatibility('cart_checkout_blocks', __FILE__, true);
    }
});

add_action('plugins_loaded', 'nirvor_pay_init_gateway_class');

function nirvor_pay_init_gateway_class() {
    if (!class_exists('WC_Payment_Gateway')) {
        return;
    }

    class WC_Gateway_Nirvor_Pay extends WC_Payment_Gateway {

        /** @var string */
        public $app_id = '';
        /** @var string */
        public $secret_key = '';
        /** @var string */
        public $api_endpoint = 'https://nirvorpay.xyz';

        public function __construct() {
            $this->id                 = 'nirvor_pay';
            $this->icon               = apply_filters('woocommerce_nirvor_pay_icon', '');
            $this->has_fields         = false;
            $this->method_title       = __('নির্ভর পে (Nirvor Pay)', 'nirvor-pay');
            $this->method_description = sprintf(
                __('বিকাশ, নগদ, রকেট ও উপায়ের মাধ্যমে অটোমেটেড পেমেন্ট নিন। আপনার Webhook URL: <code>%s</code>', 'nirvor-pay'),
                esc_url(add_query_arg('wc-api', 'nirvor_pay_webhook', home_url('/')))
            );

            $this->supports = array(
                'products',
            );

            $this->init_form_fields();
            $this->init_settings();

            $this->title        = $this->get_option('title');
            $this->description  = $this->get_option('description');
            $this->enabled      = $this->get_option('enabled');
            $this->app_id       = trim((string) $this->get_option('app_id', ''));
            $this->secret_key   = trim((string) $this->get_option('secret_key', ''));
            $this->api_endpoint = rtrim((string) $this->get_option('api_endpoint', 'https://nirvorpay.xyz'), '/');

            add_action('woocommerce_update_options_payment_gateways_' . $this->id, array($this, 'process_admin_options'));
            add_action('woocommerce_api_nirvor_pay_webhook', array($this, 'handle_webhook_callback'));
            add_action('woocommerce_thankyou_' . $this->id, array($this, 'verify_order_on_thankyou'));
        }

        public function init_form_fields() {
            $webhook_url = add_query_arg('wc-api', 'nirvor_pay_webhook', home_url('/'));

            $this->form_fields = array(
                'enabled' => array(
                    'title'   => __('Enable/Disable', 'nirvor-pay'),
                    'type'    => 'checkbox',
                    'label'   => __('নির্ভর পে গেটওয়ে চালু করুন', 'nirvor-pay'),
                    'default' => 'yes',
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
                    'default'     => __('আপনার বিকাশ, নগদ, রকেট বা উপায় একাউন্ট থেকে নিরাপদে পেমেন্ট সম্পন্ন করুন।', 'nirvor-pay'),
                ),
                'api_endpoint' => array(
                    'title'       => __('Nirvor Pay API Endpoint', 'nirvor-pay'),
                    'type'        => 'text',
                    'description' => __('নির্ভর পে সার্ভারের URL (ডিফল্ট: https://nirvorpay.xyz)', 'nirvor-pay'),
                    'default'     => 'https://nirvorpay.xyz',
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
                    'description' => sprintf(
                        __('আপনার নির্ভর পে ড্যাশবোর্ড থেকে প্রাপ্ত Secret Key দিন। Webhook URL হিসেবে ব্র্যান্ড সেটিংসে বসান: <code>%s</code>', 'nirvor-pay'),
                        esc_html($webhook_url)
                    ),
                    'default'     => '',
                ),
            );
        }

        public function is_available() {
            if ('yes' !== $this->enabled) {
                return false;
            }
            if (empty($this->app_id) || empty($this->secret_key)) {
                return false;
            }
            return parent::is_available();
        }

        public function process_payment($order_id) {
            $order = wc_get_order($order_id);
            if (!$order) {
                wc_add_notice(__('অর্ডার পাওয়া যায়নি।', 'nirvor-pay'), 'error');
                return array('result' => 'fail');
            }

            if (empty($this->app_id) || empty($this->secret_key)) {
                wc_add_notice(__('পেমেন্ট গেটওয়ে সঠিকভাবে কনফিগার করা হয়নি। অনুগ্রহ করে সাইট অ্যাডমিনের সাথে যোগাযোগ করুন।', 'nirvor-pay'), 'error');
                return array('result' => 'fail');
            }

            $customer_name = trim($order->get_billing_first_name() . ' ' . $order->get_billing_last_name());

            $payload = array(
                'order_id'       => (string) $order->get_id(),
                'amount'         => (float) $order->get_total(),
                'customer_name'  => $customer_name !== '' ? $customer_name : 'Customer',
                'customer_phone' => (string) $order->get_billing_phone(),
                'customer_email' => (string) $order->get_billing_email(),
                'redirect_url'   => $this->get_return_url($order),
                'cancel_url'     => $order->get_cancel_order_url_raw(),
            );

            $create_url = $this->api_endpoint . '/api/v1/checkout/create';

            $response = wp_remote_post($create_url, array(
                'headers' => array(
                    'Content-Type' => 'application/json',
                    'x-app-id'     => $this->app_id,
                    'x-secret-key' => $this->secret_key,
                ),
                'body'    => wp_json_encode($payload),
                'timeout' => 30,
            ));

            if (is_wp_error($response)) {
                wc_add_notice(__('পেমেন্ট গেটওয়েতে সংযোগ করা যায়নি। দয়া করে আবার চেষ্টা করুন।', 'nirvor-pay'), 'error');
                return array('result' => 'fail');
            }

            $body = json_decode(wp_remote_retrieve_body($response), true);

            if (!empty($body['success']) && !empty($body['checkout_url'])) {
                $order->update_meta_data('_nirvor_payment_id', sanitize_text_field((string) ($body['payment_id'] ?? '')));
                $order->save();

                return array(
                    'result'   => 'success',
                    'redirect' => esc_url_raw($body['checkout_url']),
                );
            }

            $error_msg = !empty($body['message']) ? sanitize_text_field($body['message']) : __('পেমেন্ট ইনিশিয়েট করা সম্ভব হয়নি।', 'nirvor-pay');
            wc_add_notice($error_msg, 'error');
            return array('result' => 'fail');
        }

        /**
         * Shared idempotent order completion after validating amount & payment status.
         */
        protected function mark_order_completed($order, $trx_id, $method, $amount, $source = 'Webhook') {
            if (!$order || $order->is_paid()) {
                return true;
            }

            $expected_total = (float) $order->get_total();
            if ((float) $amount + 0.01 < $expected_total) {
                $order->add_order_note(sprintf(
                    __('নির্ভর পে সতর্কতা (%s): প্রদত্ত টাকার পরিমাণ অর্ডারের চেয়ে কম (প্রাপ্ত: %s, প্রয়োজন: %s)।', 'nirvor-pay'),
                    sanitize_text_field($source),
                    $amount,
                    $expected_total
                ));
                $order->save();
                return false;
            }

            $clean_trx    = sanitize_text_field((string) $trx_id);
            $clean_method = strtoupper(sanitize_text_field((string) ($method ?: 'MOBILE_BANKING')));

            $order->update_meta_data('_nirvor_trx_id', $clean_trx);
            $order->update_meta_data('_nirvor_payment_method', $clean_method);
            $order->payment_complete($clean_trx);
            $order->add_order_note(sprintf(
                __('নির্ভর পে (%s) এর মাধ্যমে পেমেন্ট সফলভাবে সম্পন্ন হয়েছে! মাধ্যম: %s, TrxID: %s', 'nirvor-pay'),
                sanitize_text_field($source),
                $clean_method,
                $clean_trx
            ));
            $order->save();

            return true;
        }

        /**
         * Fallback verification on Order Received (thankyou) page for plans without webhook
         * or if customer redirects faster than background webhook delivery.
         */
        public function verify_order_on_thankyou($order_id) {
            $order = wc_get_order($order_id);
            if (!$order || $order->is_paid()) {
                return;
            }

            $payment_id = trim((string) $order->get_meta('_nirvor_payment_id'));
            if ($payment_id === '') {
                return;
            }

            $check_url = $this->api_endpoint . '/api/v1/checkout/' . rawurlencode($payment_id);
            $res = wp_remote_get($check_url, array('timeout' => 15));
            if (is_wp_error($res)) {
                return;
            }

            $json = json_decode(wp_remote_retrieve_body($res), true);
            if (!empty($json['success']) && !empty($json['payment'])) {
                $p = $json['payment'];
                if (isset($p['status']) && strtoupper($p['status']) === 'COMPLETED') {
                    $this->mark_order_completed(
                        $order,
                        $p['trx_id'] ?? '',
                        $p['payment_method'] ?? '',
                        (float) ($p['amount'] ?? 0),
                        'Return Check'
                    );
                }
            }
        }

        /**
         * Handle Instant HMAC-SHA256 Signed Webhook Notification from Nirvor Pay
         */
        public function handle_webhook_callback() {
            $raw_body  = file_get_contents('php://input');
            $signature = isset($_SERVER['HTTP_X_NIRVOR_SIGNATURE'])
                ? sanitize_text_field(wp_unslash($_SERVER['HTTP_X_NIRVOR_SIGNATURE']))
                : '';

            if (empty($this->secret_key) || empty($signature)) {
                wp_send_json_error(array('message' => 'Missing webhook signature or secret key'), 401);
            }

            $expected_signature = hash_hmac('sha256', (string) $raw_body, $this->secret_key);
            if (!hash_equals($expected_signature, $signature)) {
                wp_send_json_error(array('message' => 'Invalid signature'), 401);
            }

            $data = json_decode((string) $raw_body, true);
            if (!is_array($data) || empty($data['order_id']) || empty($data['event'])) {
                wp_send_json_error(array('message' => 'Invalid payload'), 400);
            }

            $order = wc_get_order($data['order_id']);
            if (!$order) {
                wp_send_json_error(array('message' => 'Order not found'), 404);
            }

            // Ensure payment_id matches the initiated checkout when stored
            $stored_payment_id = trim((string) $order->get_meta('_nirvor_payment_id'));
            $incoming_payment_id = sanitize_text_field((string) ($data['payment_id'] ?? ''));
            if ($stored_payment_id !== '' && $incoming_payment_id !== '' && $stored_payment_id !== $incoming_payment_id) {
                wp_send_json_error(array('message' => 'Payment ID mismatch'), 400);
            }

            if ($data['event'] === 'payment.completed') {
                if ($order->is_paid()) {
                    wp_send_json_success(array('message' => 'Order already paid'));
                }

                $ok = $this->mark_order_completed(
                    $order,
                    $data['trx_id'] ?? '',
                    $data['payment_method'] ?? '',
                    (float) ($data['amount'] ?? 0),
                    'Webhook'
                );

                if (!$ok) {
                    wp_send_json_error(array('message' => 'Amount mismatch'), 400);
                }

                wp_send_json_success(array('message' => 'Order marked as paid'));
            }

            wp_send_json_error(array('message' => 'Unhandled event'), 400);
        }
    }
}

add_filter('woocommerce_payment_gateways', 'nirvor_pay_add_gateway_class');
function nirvor_pay_add_gateway_class($gateways) {
    $gateways[] = 'WC_Gateway_Nirvor_Pay';
    return $gateways;
}

/**
 * Add direct Settings link on WordPress Plugins list page
 */
add_filter('plugin_action_links_' . plugin_basename(__FILE__), function ($links) {
    $settings_url = admin_url('admin.php?page=wc-settings&tab=checkout&section=nirvor_pay');
    array_unshift(
        $links,
        '<a href="' . esc_url($settings_url) . '">' . esc_html__('Settings', 'nirvor-pay') . '</a>'
    );
    return $links;
});

/**
 * Register WooCommerce Checkout Blocks Payment Method Integration
 */
add_action('woocommerce_blocks_loaded', function () {
    if (!class_exists('Automattic\WooCommerce\Blocks\Payments\Integrations\AbstractPaymentMethodType')) {
        return;
    }

    require_once NIRVOR_PAY_PLUGIN_DIR . 'includes/class-wc-nirvor-pay-blocks.php';

    add_action(
        'woocommerce_blocks_payment_method_type_registration',
        function (\Automattic\WooCommerce\Blocks\Payments\PaymentMethodRegistry $payment_method_registry) {
            $payment_method_registry->register(new WC_Nirvor_Pay_Blocks());
        }
    );
});
