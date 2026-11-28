const express = require('express');
const { body, query, validationResult } = require('express-validator');
const Income = require('../models/Income');
const Activity = require('../models/Activity');
const { protect } = require('../middleware/auth');
const { invalidateUserCache } = require('../middleware/cache');

const router = express.Router();
router.use(protect);

// Build shared filter from query params
function buildFilter(userId, q) {
  const filter = { user: userId };
  if (q.category) filter.category = q.category;
  if (q.startDate || q.endDate) {
    filter.date = {};
    if (q.startDate) filter.date.$gte = new Date(q.startDate);
    if (q.endDate) filter.date.$lte = new Date(q.endDate);
  }
  if (q.search) filter.title = { $regex: q.search, $options: 'i' };
  return filter;
}

// GET /api/income — paginated, filterable, sortable
router.get('/', [
  query('page').optional().isInt({ min: 1 }),
  query('limit').optional().isInt({ min: 1, max: 100 }),
  query('category').optional().isString(),
  query('startDate').optional().isISO8601(),
  query('endDate').optional().isISO8601(),
  query('sort').optional().isString()
], async (req, res) => {
  try {
    const page = parseInt(req.query.page) || 1;
    const limit = parseInt(req.query.limit) || 20;
    const skip = (page - 1) * limit;
    const filter = buildFilter(req.user._id, req.query);

    const sortField = req.query.sort || '-date';
    const sort = sortField.startsWith('-')
      ? { [sortField.slice(1)]: -1 }
      : { [sortField]: 1 };

    const [incomes, total] = await Promise.all([
      Income.find(filter).sort(sort).skip(skip).limit(limit).lean(),
      Income.countDocuments(filter)
    ]);

    res.json({
      incomes,
      pagination: { page, limit, total, pages: Math.ceil(total / limit) }
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// GET /api/income/summary — monthly income summary
router.get('/summary', async (req, res) => {
  try {
    const userId = req.user._id;
    const now = new Date();
    const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1);
    const startOfLastMonth = new Date(now.getFullYear(), now.getMonth() - 1, 1);
    const endOfLastMonth = new Date(now.getFullYear(), now.getMonth(), 0);

    const [[currentMonth], [lastMonth]] = await Promise.all([
      Income.aggregate([
        { $match: { user: userId, date: { $gte: startOfMonth } } },
        { $group: { _id: null, total: { $sum: '$amount' }, count: { $sum: 1 } } }
      ]),
      Income.aggregate([
        { $match: { user: userId, date: { $gte: startOfLastMonth, $lte: endOfLastMonth } } },
        { $group: { _id: null, total: { $sum: '$amount' }, count: { $sum: 1 } } }
      ])
    ]);

    const currentTotal = currentMonth?.total || 0;
    const lastTotal = lastMonth?.total || 0;
    const monthOverMonthChange = lastTotal > 0
      ? (((currentTotal - lastTotal) / lastTotal) * 100).toFixed(1)
      : 0;

    res.json({
      currentMonth: { total: currentTotal, count: currentMonth?.count || 0 },
      lastMonth: { total: lastTotal, count: lastMonth?.count || 0 },
      monthOverMonthChange: +monthOverMonthChange
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// GET /api/income/by-category — income breakdown by category
router.get('/by-category', async (req, res) => {
  try {
    const userId = req.user._id;
    const months = parseInt(req.query.months) || 1;
    const startDate = new Date();
    startDate.setMonth(startDate.getMonth() - months);

    const breakdown = await Income.aggregate([
      { $match: { user: userId, date: { $gte: startDate } } },
      { $group: { _id: '$category', total: { $sum: '$amount' }, count: { $sum: 1 } } },
      { $sort: { total: -1 } },
      { $project: { category: '$_id', total: { $round: ['$total', 2] }, count: 1, _id: 0 } }
    ]);

    const grandTotal = breakdown.reduce((sum, b) => sum + b.total, 0);
    const withPercentage = breakdown.map(b => ({
      ...b,
      percentage: grandTotal > 0 ? +((b.total / grandTotal) * 100).toFixed(1) : 0
    }));

    res.json({ breakdown: withPercentage, total: +grandTotal.toFixed(2) });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// GET /api/income/monthly — monthly income for a year
router.get('/monthly', async (req, res) => {
  try {
    const userId = req.user._id;
    const year = parseInt(req.query.year) || new Date().getFullYear();
    const startDate = new Date(year, 0, 1);
    const endDate = new Date(year + 1, 0, 1);

    const monthly = await Income.aggregate([
      { $match: { user: userId, date: { $gte: startDate, $lt: endDate } } },
      { $group: { _id: { $month: '$date' }, total: { $sum: '$amount' }, count: { $sum: 1 } } },
      { $sort: { '_id': 1 } },
      { $project: { month: '$_id', total: { $round: ['$total', 2] }, count: 1, _id: 0 } }
    ]);

    res.json({ monthly, year });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// GET /api/income/:id
router.get('/:id', async (req, res) => {
  try {
    const income = await Income.findOne({ _id: req.params.id, user: req.user._id });
    if (!income) return res.status(404).json({ error: 'Income not found' });
    res.json(income);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// POST /api/income
router.post('/', [
  body('amount').isFloat({ min: 0.01 }).withMessage('Amount must be positive'),
  body('title').trim().notEmpty().withMessage('Title is required'),
  body('category').isIn([
    'salary', 'freelancing', 'business', 'investments',
    'rental', 'interest', 'dividends', 'royalties',
    'gifts', 'refunds', 'other'
  ]).withMessage('Valid category required'),
  body('date').optional().isISO8601()
], async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) return res.status(400).json({ errors: errors.array() });

    const incomeData = {
      ...req.body,
      user: req.user._id,
      amount: parseFloat(req.body.amount),
      currency: (req.body.currency || 'INR').toUpperCase()
    };

    const income = await Income.create(incomeData);

    // Invalidate analytics cache
    invalidateUserCache(req.user._id.toString()).catch(() => {});

    Activity.create({
      user: req.user._id,
      action: 'income_created',
      entityType: 'income',
      entityId: income._id,
      metadata: { amount: income.amount, title: income.title, category: income.category }
    }).catch(() => {});

    res.status(201).json(income);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// PUT /api/income/:id
router.put('/:id', async (req, res) => {
  try {
    const updateData = { ...req.body };
    if (req.body.amount !== undefined) {
      updateData.amount = parseFloat(req.body.amount);
    }

    const income = await Income.findOneAndUpdate(
      { _id: req.params.id, user: req.user._id },
      updateData,
      { new: true, runValidators: true }
    );
    if (!income) return res.status(404).json({ error: 'Income not found' });

    invalidateUserCache(req.user._id.toString()).catch(() => {});

    Activity.create({
      user: req.user._id,
      action: 'income_updated',
      entityType: 'income',
      entityId: income._id,
      metadata: { amount: income.amount, title: income.title, category: income.category }
    }).catch(() => {});

    res.json(income);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// DELETE /api/income/:id
router.delete('/:id', async (req, res) => {
  try {
    const income = await Income.findOneAndDelete({ _id: req.params.id, user: req.user._id });
    if (!income) return res.status(404).json({ error: 'Income not found' });

    invalidateUserCache(req.user._id.toString()).catch(() => {});

    Activity.create({
      user: req.user._id,
      action: 'income_deleted',
      entityType: 'income',
      entityId: income._id,
      metadata: { amount: income.amount, title: income.title, category: income.category }
    }).catch(() => {});

    res.json({ message: 'Income deleted' });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

module.exports = router;
