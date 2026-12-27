/** Adds up { price, quantity } lines in whole cents to avoid 0.1 + 0.2 errors. */
function sumLines(lines) {
  const cents = lines.reduce(
    (total, { price, quantity }) => total + Math.round(price * 100) * quantity,
    0,
  );
  return cents / 100;
}

const formatPrice = (amount) => `$${amount.toFixed(2)}`;

module.exports = { sumLines, formatPrice };
