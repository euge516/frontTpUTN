export const environment = {
    apiURL: 'https://fakestoreapi.com',
    apiURLlocal: 'http://localhost:3000/api/v1/',
    stripeApiKey:'pk_test_ystNiSIyKYOF0Nm6pgLjXXEW00Ym2IQmtV',
    serverURL:'http://localhost:4242',
    // Debe coincidir con TAX_RATE / SHIPPING_FLAT / FREE_SHIPPING_THRESHOLD del backend
    pricing: { taxRate: 0.21, shippingFlat: 1500, freeShippingThreshold: 50000 },
    currency: 'ARS'
};
