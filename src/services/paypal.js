const config = require('../config');
const HttpError = require('../utils/HttpError');

const TIMEOUT_MS = 20_000;

const isConfigured = () => Boolean(config.paypal.clientId && config.paypal.clientSecret);

async function getAccessToken() {
  const { clientId, clientSecret, baseUrl } = config.paypal;
  const response = await fetch(`${baseUrl}/v1/oauth2/token`, {
    method: 'POST',
    headers: {
      Authorization: `Basic ${Buffer.from(`${clientId}:${clientSecret}`).toString('base64')}`,
      'Content-Type': 'application/x-www-form-urlencoded',
    },
    body: 'grant_type=client_credentials',
    signal: AbortSignal.timeout(TIMEOUT_MS),
  });
  if (!response.ok) throw new Error(`PayPal login failed with status ${response.status}`);
  return (await response.json()).access_token;
}

async function post(path, { token, requestId, body }) {
  const response = await fetch(`${config.paypal.baseUrl}${path}`, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${token}`,
      'Content-Type': 'application/json',
      // Makes PayPal treat a repeated request as the same one.
      'PayPal-Request-Id': requestId,
    },
    body: body && JSON.stringify(body),
    signal: AbortSignal.timeout(TIMEOUT_MS),
  });
  return { status: response.status, ok: response.ok, data: await response.json() };
}

/** Registers an order with PayPal and returns PayPal's id for it. */
async function createOrder(order) {
  const { ok, status, data } = await post('/v2/checkout/orders', {
    token: await getAccessToken(),
    requestId: `create-${order._id}`,
    body: {
      intent: 'CAPTURE',
      purchase_units: [
        {
          custom_id: String(order._id),
          amount: { currency_code: 'USD', value: order.total.toFixed(2) },
        },
      ],
    },
  });
  if (!ok) throw new Error(`PayPal refused the order: ${status} ${data.name}`);
  return data.id;
}

function outcomeUnknown(cause) {
  const error = new HttpError(
    502,
    'We could not confirm your payment. Please do not pay again; contact us to check your order.',
    { cause },
  );
  error.outcomeUnknown = true;
  return error;
}

/** Takes the money for an approved order. Follows the completeOrder() contract. */
async function captureOrder(paypalOrderId) {
  const token = await getAccessToken();

  let result;
  try {
    result = await post(`/v2/checkout/orders/${encodeURIComponent(paypalOrderId)}/capture`, {
      token,
      requestId: `capture-${paypalOrderId}`,
    });
  } catch (error) {
    throw outcomeUnknown(error);
  }

  const { ok, status, data } = result;
  if (ok) {
    const capture = data.purchase_units?.[0]?.payments?.captures?.[0];
    if (capture?.status === 'COMPLETED') return;
    if (['DECLINED', 'FAILED'].includes(capture?.status)) {
      throw new HttpError(402, 'PayPal declined the payment. You have not been charged.');
    }
    throw outcomeUnknown(new Error(`PayPal capture status: ${capture?.status}`));
  }

  const alreadyCaptured = data.details?.some(({ issue }) => issue === 'ORDER_ALREADY_CAPTURED');
  if (status >= 500 || alreadyCaptured) {
    throw outcomeUnknown(new Error(`PayPal capture failed: ${status} ${data.name}`));
  }
  throw new HttpError(402, 'PayPal declined the payment. You have not been charged.');
}

module.exports = { isConfigured, createOrder, captureOrder };
