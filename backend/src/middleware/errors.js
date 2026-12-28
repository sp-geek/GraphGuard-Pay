const { ZodError } = require('zod');

module.exports = (err, req, res, next) => {
  if (err instanceof ZodError) {
    return res.status(400).json({
      message: 'Invalid input',
      errors: err.issues.map((i) => ({ field: i.path.join('.'), message: i.message })),
    });
  }
  if (err.code === 11000) return res.status(409).json({ message: 'Already exists' });
  if (err.status && err.status < 500) return res.status(err.status).json({ message: 'Bad request' });
  console.error(err);
  res.status(500).json({ message: 'Server error' });
};
