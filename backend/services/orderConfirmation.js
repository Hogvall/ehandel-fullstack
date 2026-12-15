import pool from '../db.js';
import { sendEmail } from '../integrations/emailAdapter.js';

const HTML_ESCAPES = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };

function escapeHtml(value) {
  return String(value).replace(/[&<>"']/g, (char) => HTML_ESCAPES[char]);
}

function formatPrice(amount) {
  return `${Number(amount).toFixed(2)} kr`;
}

function shippingText(order) {
  const method = order.shipping_method === 'home' ? 'Hemleverans' : 'Hämta hos ombud';
  const price = Number(order.shipping_price) === 0 ? 'Fri frakt' : formatPrice(order.shipping_price);
  return `${method} – ${price}`;
}

export function buildOrderConfirmation(order, items) {
  const subject = `Orderbekräftelse – order ${order.id}`;
  const orderUrl = `${process.env.FRONTEND_URL}/orderbekraftelse/${order.id}`;

  const itemRows = items
    .map(
      (item) => `<tr>
        <td style="padding:4px 12px 4px 0">${escapeHtml(item.name)}</td>
        <td style="padding:4px 12px 4px 0">${item.quantity} st</td>
        <td style="padding:4px 0;text-align:right">${formatPrice(item.price_at_purchase * item.quantity)}</td>
      </tr>`
    )
    .join('');

  const html = `<div style="font-family:Arial,sans-serif;color:#222;max-width:560px">
    <h1 style="font-size:20px">Tack för din beställning, ${escapeHtml(order.delivery_name)}!</h1>
    <p>Vi har tagit emot din betalning för order <strong>${order.id}</strong>.</p>
    <table style="border-collapse:collapse;width:100%">${itemRows}</table>
    <p>Frakt: ${escapeHtml(shippingText(order))}</p>
    ${order.service_point_name ? `<p>Ombud: ${escapeHtml(order.service_point_name)}</p>` : ''}
    <p style="font-size:18px"><strong>Totalt: ${formatPrice(order.total)}</strong></p>
    <p>Leveransadress:<br>
      ${escapeHtml(order.delivery_name)}<br>
      ${escapeHtml(order.delivery_address)}<br>
      ${escapeHtml(order.delivery_postal_code)} ${escapeHtml(order.delivery_city)}
    </p>
    <p><a href="${escapeHtml(orderUrl)}">Se din order</a></p>
  </div>`;

  const text = [
    `Tack för din beställning, ${order.delivery_name}!`,
    '',
    `Vi har tagit emot din betalning för order ${order.id}.`,
    '',
    ...items.map((item) => `${item.name} × ${item.quantity}: ${formatPrice(item.price_at_purchase * item.quantity)}`),
    '',
    `Frakt: ${shippingText(order)}`,
    ...(order.service_point_name ? [`Ombud: ${order.service_point_name}`] : []),
    `Totalt: ${formatPrice(order.total)}`,
    '',
    'Leveransadress:',
    order.delivery_name,
    order.delivery_address,
    `${order.delivery_postal_code} ${order.delivery_city}`,
    '',
    `Se din order: ${orderUrl}`,
  ].join('\n');

  return { subject, html, text };
}

export async function sendOrderConfirmation(orderId) {
  const [orders] = await pool.query(
    `SELECT id, total, delivery_name, delivery_email, delivery_address, delivery_postal_code,
            delivery_city, shipping_method, shipping_price, service_point_name
     FROM orders WHERE id = ?`,
    [orderId]
  );

  const order = orders[0];
  if (!order) return null;

  const [items] = await pool.query(
    `SELECT order_items.quantity, order_items.price_at_purchase, products.name
     FROM order_items JOIN products ON products.id = order_items.product_id
     WHERE order_items.order_id = ?`,
    [orderId]
  );

  const { subject, html, text } = buildOrderConfirmation(order, items);

  return sendEmail({
    to: order.delivery_email,
    subject,
    html,
    text,
    idempotencyKey: `order-confirmation/${order.id}`,
  });
}
