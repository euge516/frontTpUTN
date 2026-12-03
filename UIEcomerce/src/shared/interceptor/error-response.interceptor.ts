import { HttpErrorResponse, HttpHandlerFn, HttpInterceptorFn, HttpRequest } from '@angular/common/http';
import { catchError, throwError } from 'rxjs';

export const ErrorResponseInterceptor: HttpInterceptorFn = (
  req: HttpRequest<unknown>,
  next: HttpHandlerFn,
) => next(req).pipe(catchError(handlerErrorResponse));

/** Normaliza cualquier error HTTP a { error, message, status } (también sin respuesta del servidor). */
function handlerErrorResponse(error: HttpErrorResponse): ReturnType<typeof throwError> {
  const body = error?.error;
  const errorResponse = {
    status: error?.status ?? 0,
    error: body?.error ?? body?.code ?? null,
    message: body?.message ?? (error?.status === 0
      ? 'No pudimos conectarnos con el servidor. Revisá tu conexión e intentá de nuevo.'
      : 'Ocurrió un error inesperado'),
  };
  return throwError(() => errorResponse);
}
