const mongoose = require('mongoose');
const Income = require('../models/Income');

const VALID_USER_ID = new mongoose.Types.ObjectId();

function buildIncome(overrides = {}) {
  return new Income({
    user: VALID_USER_ID,
    title: 'Monthly Salary',
    amount: 75000,
    category: 'salary',
    ...overrides
  });
}

describe('Income model validation', () => {
  describe('valid documents & defaults', () => {
    it('passes validation with valid required fields', () => {
      const income = buildIncome();
      const err = income.validateSync();
      expect(err).toBeUndefined();
    });

    it('defaults currency to INR', () => {
      const income = buildIncome();
      expect(income.currency).toBe('INR');
    });

    it('defaults paymentMethod to bank_transfer, isRecurring to false, and date to a Date', () => {
      const income = buildIncome();
      expect(income.paymentMethod).toBe('bank_transfer');
      expect(income.isRecurring).toBe(false);
      expect(income.date).toBeInstanceOf(Date);
    });

    it('trims title and notes, and uppercases currency', () => {
      const income = buildIncome({
        title: '  Freelance Project  ',
        notes: '  Client milestone 1  ',
        currency: 'usd'
      });
      const err = income.validateSync();
      expect(err).toBeUndefined();
      expect(income.title).toBe('Freelance Project');
      expect(income.notes).toBe('Client milestone 1');
      expect(income.currency).toBe('USD');
    });

    it.each([
      'salary', 'freelancing', 'business', 'investments',
      'rental', 'interest', 'dividends', 'royalties',
      'gifts', 'refunds', 'other'
    ])('accepts valid category "%s"', (category) => {
      const income = buildIncome({ category });
      const err = income.validateSync();
      expect(err).toBeUndefined();
    });
  });

  describe('amount validation', () => {
    it('rejects missing amount', () => {
      const income = buildIncome({ amount: undefined });
      const err = income.validateSync();
      expect(err.errors.amount).toBeDefined();
      expect(err.errors.amount.message).toBe('Amount is required');
    });

    it('rejects zero amount', () => {
      const income = buildIncome({ amount: 0 });
      const err = income.validateSync();
      expect(err.errors.amount).toBeDefined();
      expect(err.errors.amount.message).toBe('Amount must be positive');
    });

    it('rejects negative amount', () => {
      const income = buildIncome({ amount: -500 });
      const err = income.validateSync();
      expect(err.errors.amount).toBeDefined();
      expect(err.errors.amount.message).toBe('Amount must be positive');
    });

    it('accepts minimum positive amount (0.01)', () => {
      const income = buildIncome({ amount: 0.01 });
      const err = income.validateSync();
      expect(err).toBeUndefined();
    });
  });

  describe('category & paymentMethod validation', () => {
    it('rejects missing category', () => {
      const income = buildIncome({ category: undefined });
      const err = income.validateSync();
      expect(err.errors.category).toBeDefined();
    });

    it('rejects invalid category', () => {
      const income = buildIncome({ category: 'groceries' });
      const err = income.validateSync();
      expect(err.errors.category).toBeDefined();
    });

    it('rejects invalid paymentMethod', () => {
      const income = buildIncome({ paymentMethod: 'crypto' });
      const err = income.validateSync();
      expect(err.errors.paymentMethod).toBeDefined();
    });
  });

  describe('title, notes, and user validation', () => {
    it('rejects missing title', () => {
      const income = buildIncome({ title: undefined });
      const err = income.validateSync();
      expect(err.errors.title).toBeDefined();
      expect(err.errors.title.message).toBe('Title is required');
    });

    it('rejects whitespace-only title', () => {
      const income = buildIncome({ title: '   ' });
      const err = income.validateSync();
      expect(err.errors.title).toBeDefined();
    });

    it('rejects title longer than 200 characters', () => {
      const income = buildIncome({ title: 'a'.repeat(201) });
      const err = income.validateSync();
      expect(err.errors.title).toBeDefined();
    });

    it('rejects notes longer than 500 characters', () => {
      const income = buildIncome({ notes: 'n'.repeat(501) });
      const err = income.validateSync();
      expect(err.errors.notes).toBeDefined();
    });

    it('rejects missing user', () => {
      const income = buildIncome({ user: undefined });
      const err = income.validateSync();
      expect(err.errors.user).toBeDefined();
    });
  });
});
