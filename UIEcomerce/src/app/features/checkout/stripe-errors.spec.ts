import { mapStripeError } from './stripe-errors';

describe('mapStripeError', () => {
  it('tarjeta rechazada pide otro medio de pago', () => {
    expect(mapStripeError({ code: 'card_declined' })).toBe('Tu tarjeta fue rechazada; intentá con otro medio de pago.');
  });
  it('fondos insuficientes', () => {
    expect(mapStripeError({ code: 'card_declined', decline_code: 'insufficient_funds' })).toContain('fondos');
  });
  it('error desconocido no expone detalles técnicos y aclara que no hubo cargo', () => {
    expect(mapStripeError({ message: 'Internal secret detail' })).not.toContain('secret');
    expect(mapStripeError({})).toContain('No se realizó ningún cargo');
  });
});
