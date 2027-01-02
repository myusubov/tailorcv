/** Adds the browser's idempotency key to a create request or its input. */
export type WithIdempotencyKey<T = unknown> = T & { idempotencyKey: string };
