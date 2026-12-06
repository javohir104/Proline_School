const { validationResult } = require('express-validator');

const validate = (req, res, next) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    const list = errors.array();
    return res.status(400).json({
      success: false,
      message: list[0]?.msg || 'Validation error',
      errors: list.map((e) => ({ field: e.param, message: e.msg })),
    });
  }
  next();
};

module.exports = { validate };
