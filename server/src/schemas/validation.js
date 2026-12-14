const { z } = require('zod');
const { ALLOWED_UNITS } = require('../db/database');

const VALID_STATUSES = ['Available', 'Limited Stock', 'Sold Out'];
const VALID_CATEGORIES = [
  'Vegetables',
  'Fruits',
  'Grains & Pulses',
  'Coffee & Plantation',
  'Leafy Greens',
  'Spices & Herbs',
];

function formatZodError(err) {
  const issue = err.issues && err.issues[0];
  if (!issue) {
    return 'Invalid request input.';
  }
  if (issue.code === 'unrecognized_keys' && Array.isArray(issue.keys)) {
    return `Unknown field(s): ${issue.keys.join(', ')}.`;
  }
  const pathStr = issue.path && issue.path.length > 0 ? `${issue.path.join('.')}: ` : '';
  return `${pathStr}${issue.message}`;
}

function validateBody(schema, { mapError } = {}) {
  return (req, res, next) => {
    const raw = req.body === undefined ? {} : req.body;
    if (raw === null || typeof raw !== 'object' || Array.isArray(raw)) {
      return res.status(400).json({
        error: 'Request body must be a JSON object.',
        code: 'VALIDATION_ERROR',
      });
    }
    const result = schema.safeParse(raw);
    if (!result.success) {
      const mapped = mapError ? mapError(result.error, raw) : null;
      if (mapped) {
        return res.status(mapped.status || 400).json({ error: mapped.error, code: mapped.code });
      }
      return res.status(400).json({
        error: formatZodError(result.error),
        code: 'VALIDATION_ERROR',
      });
    }
    req.validatedBody = result.data;
    return next();
  };
}

function validateQuery(schema) {
  return (req, res, next) => {
    const result = schema.safeParse(req.query || {});
    if (!result.success) {
      return res.status(400).json({
        error: formatZodError(result.error),
        code: 'VALIDATION_ERROR',
      });
    }
    req.validatedQuery = result.data;
    return next();
  };
}

const registerSchema = z
  .object({
    full_name: z.string().trim().min(1, 'All registration fields are required.').max(80),
    phone: z.string().trim().min(1, 'All registration fields are required.').max(25),
    market_location: z.string().trim().min(1, 'All registration fields are required.').max(80),
    stall_timings: z.string().trim().min(1, 'All registration fields are required.').max(40),
    password: z.string().min(1, 'All registration fields are required.').max(200),
  })
  .strict();

const loginSchema = z
  .object({
    phone: z.string().trim().min(1, 'Phone number and password are required.').max(25),
    password: z.string().min(1, 'Phone number and password are required.').max(200),
  })
  .strict();

const profileUpdateSchema = z
  .object({
    full_name: z.string().trim().min(1).max(80).optional(),
    phone: z.string().trim().min(1).max(25).optional(),
    market_location: z.string().trim().min(1).max(80).optional(),
    stall_timings: z.string().trim().min(1).max(40).optional(),
  })
  .strict();

const passwordUpdateSchema = z
  .object({
    current_password: z.string().min(1, 'Current password and new password are required.').max(200),
    new_password: z.string().min(1, 'Current password and new password are required.').max(200),
  })
  .strict();

const cropsQuerySchema = z
  .object({
    search: z.string().max(100).optional(),
    category: z.enum(['All', ...VALID_CATEGORIES]).optional(),
    location: z.string().max(80).optional(),
    inStockOnly: z.enum(['true', 'false']).optional(),
    sort: z.enum(['newest', 'price_asc', 'price_desc']).optional(),
    includeStale: z.enum(['true', 'false']).optional(),
  })
  .strict();

const marketRatesQuerySchema = z
  .object({
    category: z.enum(['All', ...VALID_CATEGORIES]).optional(),
    market: z.string().max(80).optional(),
    includeStale: z.enum(['true', 'false']).optional(),
  })
  .strict();

const cropDetailQuerySchema = z
  .object({
    includeStale: z.enum(['true', 'false']).optional(),
  })
  .strict();

const createCropSchema = z
  .object({
    catalog_key: z.string().trim().max(80).nullable().optional(),
    crop_name: z.string().trim().max(60).optional(),
    category: z.string().trim().max(60).optional(),
    unit: z.enum(ALLOWED_UNITS).optional(),
    price: z.number().finite().min(0.01).max(1000000),
    quantity: z.number().finite().min(0).max(1000000),
    status: z.enum(VALID_STATUSES).optional(),
    harvest_date: z.string().trim().max(20).optional(),
    market_location: z.string().trim().max(80).optional(),
    market_is_other: z.boolean().optional(),
    other_market: z.boolean().optional(),
    is_other_market: z.boolean().optional(),
    description: z.string().trim().max(300).optional(),
    confirm_price: z.boolean().optional(),
  })
  .strict();

const updateCropSchema = z
  .object({
    catalog_key: z.string().trim().max(80).nullable().optional(),
    crop_name: z.string().trim().max(60).optional(),
    category: z.string().trim().max(60).optional(),
    unit: z.enum(ALLOWED_UNITS).optional(),
    price: z.number().finite().min(0.01).max(1000000).optional(),
    quantity: z.number().finite().min(0).max(1000000).optional(),
    status: z.enum(VALID_STATUSES).optional(),
    harvest_date: z.string().trim().max(20).optional(),
    market_location: z.string().trim().max(80).optional(),
    market_is_other: z.boolean().optional(),
    other_market: z.boolean().optional(),
    is_other_market: z.boolean().optional(),
    description: z.string().trim().max(300).optional(),
    confirm_price: z.boolean().optional(),
  })
  .strict();

const quickUpdateCropSchema = z
  .object({
    price: z.number().finite().min(0.01).max(1000000).optional(),
    quantity: z.number().finite().min(0).max(1000000).optional(),
    sold_out: z.boolean().optional(),
    confirm_price: z.boolean().optional(),
  })
  .strict()
  .refine(
    (data) => data.price !== undefined || data.quantity !== undefined || data.sold_out !== undefined,
    { message: 'Provide at least one of price, quantity, or sold_out.' }
  );

const confirmCropSchema = z.object({}).strict();

const priceTrendsQuerySchema = z
  .object({
    crop: z.string().trim().min(1, 'Query parameter "crop" is required.').max(80),
    market: z.string().trim().max(80).optional(),
    days: z.enum(['7', '14', '30']).optional(),
  })
  .strict();

module.exports = {
  VALID_STATUSES,
  VALID_CATEGORIES,
  validateBody,
  validateQuery,
  registerSchema,
  loginSchema,
  profileUpdateSchema,
  passwordUpdateSchema,
  cropsQuerySchema,
  marketRatesQuerySchema,
  cropDetailQuerySchema,
  createCropSchema,
  updateCropSchema,
  quickUpdateCropSchema,
  confirmCropSchema,
  priceTrendsQuerySchema,
};
