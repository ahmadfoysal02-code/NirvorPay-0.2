<?php
use Automattic\WooCommerce\Blocks\Payments\Integrations\AbstractPaymentMethodType;

if (!defined('ABSPATH')) {
    exit;
}

final class WC_Nirvor_Pay_Blocks extends AbstractPaymentMethodType {

    /**
     * @var WC_Gateway_Nirvor_Pay|null
     */
    private $gateway = null;

    /**
     * @var string
     */
    protected $name = 'nirvor_pay';

    public function initialize() {
        $this->settings = get_option('woocommerce_nirvor_pay_settings', array());
        if (function_exists('WC') && WC()->payment_gateways()) {
            $gateways = WC()->payment_gateways()->payment_gateways();
            if (isset($gateways['nirvor_pay'])) {
                $this->gateway = $gateways['nirvor_pay'];
            }
        }
    }

    public function is_active() {
        if ($this->gateway) {
            return $this->gateway->is_available();
        }
        $enabled    = isset($this->settings['enabled']) && 'yes' === $this->settings['enabled'];
        $app_id     = !empty($this->settings['app_id']);
        $secret_key = !empty($this->settings['secret_key']);
        return $enabled && $app_id && $secret_key;
    }

    public function get_payment_method_script_handles() {
        wp_register_script(
            'wc-nirvor-pay-blocks-integration',
            NIRVOR_PAY_PLUGIN_URL . 'assets/nirvor-pay-blocks.js',
            array(
                'wc-blocks-registry',
                'wc-settings',
                'wp-element',
                'wp-html-entities',
                'wp-i18n',
            ),
            NIRVOR_PAY_VERSION,
            true
        );

        return array('wc-nirvor-pay-blocks-integration');
    }

    public function get_payment_method_data() {
        return array(
            'title'       => $this->get_setting('title', __('বিকাশ / নগদ / রকেট (Nirvor Pay)', 'nirvor-pay')),
            'description' => $this->get_setting('description', __('আপনার বিকাশ, নগদ, রকেট বা উপায় একাউন্ট থেকে নিরাপদে পেমেন্ট সম্পন্ন করুন।', 'nirvor-pay')),
            'supports'    => array('products'),
        );
    }
}
