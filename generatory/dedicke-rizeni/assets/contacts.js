/* DINHE: veřejné kontakty dodavatelů, ověřeno 10. 12. 2026.
 * https://epet.cz/o-nas-3/kontakty-11
 * https://dobra-energie.eu/o-nas-3/kontakty-11
 * DE: spisová značka C 196464 ověřena také v Obchodním věstníku.
 * Neobsahuje údaje zákazníků ani přístupové údaje.
 */
(function () {
  'use strict';
  const address = 'Klimentská 1216/46, 110 00 Praha 1';
  const records = {
    epet: { name: 'epet energie, a.s.', email: 'info@epet.cz', phone: '255 707 099', hours: '8:00 do 17:00', databox: 'E5KGTT5', register: 'oddíl B, vložka 10233' },
    de: { name: 'Dobrá Energie, s. r. o.', email: 'info@dobra-energie.eu', phone: '226 284 283', hours: '8:00 do 17:00', databox: 'P5JH5H6', register: 'oddíl C, vložka 196464' }
  };
  Object.keys(records).forEach(function (key) {
    const item = records[key];
    item.address = address;
    item.postal = item.name + ', ' + address;
    item.registry = item.name + ', zapsaná v obchodním rejstříku vedeném Městským soudem v Praze, ' + item.register;
    Object.freeze(item);
  });
  Object.freeze(records);
  function currentBrand() {
    const element = document.querySelector('[name="spolecnost"]:checked') ||
      document.querySelector('select[name="spolecnost"]') ||
      document.querySelector('input[type="hidden"][name="spolecnost"]');
    return element && element.value === 'de' ? 'de' : 'epet';
  }
  function value(key) {
    const parts = key.split('.');
    const brand = parts[0] === 'current' ? currentBrand() : parts[0];
    return records[brand] && Object.prototype.hasOwnProperty.call(records[brand], parts[1]) ? records[brand][parts[1]] : null;
  }
  function format(template) {
    return String(template).replace(/\[\[(epet|de|current)\.([a-z]+)\]\]/g, function (match, brand, field) {
      const result = value(brand + '.' + field);
      return result == null ? match : result;
    });
  }
  function hydrate(root) {
    (root || document).querySelectorAll('[data-dinhe-brand-only]').forEach(function (element) {
      element.hidden = element.getAttribute('data-dinhe-brand-only') !== currentBrand();
    });
    (root || document).querySelectorAll('[data-dinhe-contact]').forEach(function (element) {
      const result = value(element.getAttribute('data-dinhe-contact'));
      if (result != null) element.textContent = result;
    });
  }
  window.DinheContacts = Object.freeze({ epet: records.epet, de: records.de, format: format, hydrate: hydrate });
  document.addEventListener('DOMContentLoaded', function () { hydrate(document); });
  document.addEventListener('change', function (event) {
    if (event.target && event.target.name === 'spolecnost') hydrate(document);
  });
})();
