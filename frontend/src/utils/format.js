const priceFormat = new Intl.NumberFormat('sv-SE', { style: 'currency', currency: 'SEK' });

export function formatPrice(value) {
  return priceFormat.format(Number(value));
}
