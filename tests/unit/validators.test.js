const { validateEmail, validatePhone, validateGraduationYear } = require('../../backend/utils/validators');

describe('Validators', () => {
  describe('validateEmail', () => {
    test('accepts valid email', () => expect(validateEmail('user@example.com')).toBe(true));
    test('rejects missing @', () => expect(validateEmail('userexample.com')).toBe(false));
    test('rejects empty string', () => expect(validateEmail('')).toBe(false));
  });

  describe('validatePhone', () => {
    test('accepts +66 format', () => expect(validatePhone('+66812345678')).toBe(true));
    test('rejects local format', () => expect(validatePhone('0812345678')).toBe(false));
    test('rejects too short', () => expect(validatePhone('+6681234')).toBe(false));
  });

  describe('validateGraduationYear', () => {
    test('accepts valid year', () => expect(validateGraduationYear(2020)).toBe(true));
    test('rejects too old', () => expect(validateGraduationYear(1959)).toBe(false));
    test('rejects future', () => expect(validateGraduationYear(2100)).toBe(false));
  });
});
