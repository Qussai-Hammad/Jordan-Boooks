/* global paypal */
(() => {
  const container = document.getElementById('paypal-buttons');
  const errorBox = document.getElementById('payment-error');

  function showError(message) {
    errorBox.textContent = message;
    errorBox.hidden = false;
  }

  async function post(url) {
    const response = await fetch(url, {
      method: 'POST',
      headers: { Accept: 'application/json', 'X-CSRF-Token': container.dataset.csrfToken },
    });
    const data = await response.json();
    if (!response.ok) throw new Error(data.error);
    return data;
  }

  if (!window.paypal) {
    showError('PayPal could not be loaded. Please reload the page.');
    return;
  }

  // The first message is the useful one; PayPal then reports the same failure again.
  let failure = null;
  const remember = (error) => {
    failure = error.message;
    throw error;
  };

  paypal
    .Buttons({
      onClick() {
        failure = null;
        errorBox.hidden = true;
      },
      createOrder: () =>
        post('/checkout/paypal')
          .then(({ id }) => id)
          .catch(remember),
      onApprove: ({ orderID }) =>
        post(`/checkout/paypal/${encodeURIComponent(orderID)}/capture`)
          .then(({ redirect }) => window.location.assign(redirect))
          .catch(remember),
      onError: () => showError(failure || 'The payment did not go through. Please try again.'),
    })
    .render(container);
})();
