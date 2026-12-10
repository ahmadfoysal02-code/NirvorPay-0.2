(function () {
  var registry = window.wc && window.wc.wcBlocksRegistry;
  var settingsApi = window.wc && window.wc.wcSettings;
  var element = window.wp && window.wp.element;
  var htmlEntities = window.wp && window.wp.htmlEntities;

  if (!registry || !settingsApi || !element) {
    return;
  }

  var settings = settingsApi.getSetting('nirvor_pay_data', {});
  var decode = htmlEntities && htmlEntities.decodeEntities
    ? htmlEntities.decodeEntities
    : function (str) { return str || ''; };

  var label = decode(settings.title) || 'বিকাশ / নগদ / রকেট (Nirvor Pay)';
  var descriptionText = decode(settings.description) || 'আপনার বিকাশ, নগদ, রকেট বা উপায় একাউন্ট থেকে পেমেন্ট সম্পন্ন করুন।';

  var Content = function () {
    return element.createElement('div', { style: { fontSize: '14px', lineHeight: '1.6' } }, descriptionText);
  };

  var Label = function (props) {
    var PaymentMethodLabel = props.components && props.components.PaymentMethodLabel;
    if (PaymentMethodLabel) {
      return element.createElement(PaymentMethodLabel, { text: label });
    }
    return element.createElement('span', null, label);
  };

  registry.registerPaymentMethod({
    name: 'nirvor_pay',
    label: element.createElement(Label, null),
    content: element.createElement(Content, null),
    edit: element.createElement(Content, null),
    canMakePayment: function () { return true; },
    ariaLabel: label,
    supports: {
      features: settings.supports || ['products']
    }
  });
})();
