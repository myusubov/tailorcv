import { z } from 'zod';

/** The key the browser sends so a repeated create does not make a second row. */
export const idempotencyKeyShape = { idempotencyKey: z.uuid() };
