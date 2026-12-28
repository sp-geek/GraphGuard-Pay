const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const { z } = require('zod');
const User = require('../models/User');
const { jwtSecret } = require('../config/env');

const email = z.string().trim().toLowerCase().pipe(z.email());
const registerSchema = z.object({
  name: z.string().trim().min(2).max(60),
  email,
  password: z.string().min(8).max(72),
});
const loginSchema = z.object({ email, password: z.string().min(1).max(72) });

const signToken = (user) =>
  jwt.sign({ role: user.role }, jwtSecret, { subject: user.id, expiresIn: '1d' });

const publicUser = ({ id, name, email, role, accountId }) => ({ id, name, email, role, accountId });

exports.register = async (req, res) => {
  const { name, email, password } = registerSchema.parse(req.body);
  const passwordHash = await bcrypt.hash(password, 12);
  // role is never read from the request, so nobody can sign up as admin
  const user = await User.create({ name, email, passwordHash });
  res.status(201).json({ token: signToken(user), user: publicUser(user) });
};

exports.login = async (req, res) => {
  const { email, password } = loginSchema.parse(req.body);
  const user = await User.findOne({ email }).select('+passwordHash');
  if (!user || !(await bcrypt.compare(password, user.passwordHash))) {
    return res.status(401).json({ message: 'Wrong email or password' });
  }
  res.json({ token: signToken(user), user: publicUser(user) });
};

exports.me = async (req, res) => {
  const user = await User.findById(req.user.id);
  if (!user) return res.status(404).json({ message: 'User not found' });
  res.json({ user: publicUser(user) });
};
