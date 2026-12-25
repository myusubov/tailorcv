import { describe, expect, it } from 'vitest';
import { z } from 'zod';

import { registerSchema } from './auth';

const validRegisterInput = {
  email: 'new-user@example.com',
  password: 'Passw0rd',
  terms: true,
};

describe('registerSchema', () => {
  it('accepts a password of exactly 8 characters', () => {
    const result = registerSchema.safeParse(validRegisterInput);

    expect(result.success).toBe(true);
  });

  it('rejects a password of 7 characters with the length message on the password field', () => {
    const result = registerSchema.safeParse({
      ...validRegisterInput,
      password: 'Passw0r',
    });

    expect(result.success).toBe(false);
    if (!result.success) {
      const tree = z.treeifyError(result.error);

      expect(tree.properties?.password?.errors).toEqual([
        'Password must be at least 8 characters',
      ]);
    }
  });
});
