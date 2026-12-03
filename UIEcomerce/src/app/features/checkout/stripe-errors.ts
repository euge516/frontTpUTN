/** Traduce errores de Stripe a mensajes accionables en español (sin exponer detalles técnicos). */
export function mapStripeError(error: { type?: string; code?: string; decline_code?: string; message?: string }): string {
  switch (error.code) {
    case 'card_declined':
      return error.decline_code === 'insufficient_funds'
        ? 'Tu tarjeta no tiene fondos suficientes; intentá con otro medio de pago.'
        : 'Tu tarjeta fue rechazada; intentá con otro medio de pago.';
    case 'expired_card':
      return 'Tu tarjeta está vencida; usá otra tarjeta.';
    case 'incorrect_cvc':
    case 'invalid_cvc':
      return 'El código de seguridad (CVC) es incorrecto; revisalo e intentá de nuevo.';
    case 'incorrect_number':
    case 'invalid_number':
      return 'El número de tarjeta no es válido; revisalo e intentá de nuevo.';
    case 'processing_error':
      return 'Hubo un problema procesando la tarjeta; intentá de nuevo en unos segundos.';
    case 'authentication_required':
    case 'payment_intent_authentication_failure':
      return 'No pudimos verificar tu identidad con el banco; intentá de nuevo o usá otra tarjeta.';
  }
  if (error.type === 'validation_error') return error.message ?? 'Revisá los datos ingresados.';
  return 'No pudimos procesar el pago. No se realizó ningún cargo; intentá de nuevo o usá otro medio.';
}
