const stripe = require('../config/stripe');


async function createCheckoutSession({ user, startDate, endDate, rooms, createdBookings, totalPrice }) {
    const bookingIds = createdBookings.map((b) => b.id);
    const clientUrl = process.env.CLIENT_URL;

    const session = await stripe.checkout.sessions.create({
        line_items: [
            {
                price_data: {
                    currency: 'usd',
                    product_data: {
                        name: `Hotel Booking (${startDate} to ${endDate})`,
                        description: `Reservation for ${rooms.map((r) => `${r.quantity}x ${r.room_type}`).join(', ')}`
                    },
                    unit_amount: Math.round(totalPrice * 100) 
                },
                quantity: 1
            }
        ],
        expires_at: Math.floor(Date.now() / 1000) + 3600, 
        mode: 'payment',
        success_url: `${clientUrl}/success?session_id={CHECKOUT_SESSION_ID}`,
        cancel_url: `${clientUrl}/cancel`,
        metadata: {
            startDate,
            endDate,
            rooms: JSON.stringify(rooms),
            booking_ids: JSON.stringify(bookingIds)
        }
    });

    return session;
}


function constructWebhookEvent(rawBody, signature) {
    const secret = process.env.STRIPE_WEBHOOK_SECRET;
    if (!secret) {
        throw new Error('STRIPE_WEBHOOK_SECRET is not configured');
    }
    return stripe.webhooks.constructEvent(rawBody, signature, secret);
}

module.exports = {
    createCheckoutSession,
    constructWebhookEvent
};
