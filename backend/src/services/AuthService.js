import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { UserFactory } from '../models/User.js';
import { AppError } from '../utils/AppError.js';

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

/**
 * AuthService (OOP Service Layer)
 * Encapsulates registration, authentication, password hashing, and JWT signing.
 */
export class AuthService {
  #db;
  #jwtSecret;
  #jwtExpiresIn;

  constructor(database, { jwtSecret, jwtExpiresIn }) {
    this.#db = database;
    this.#jwtSecret = jwtSecret;
    this.#jwtExpiresIn = jwtExpiresIn;
  }

  validateRegistrationInput({ name, email, password }) {
    const errors = {};

    if (!name || typeof name !== 'string' || name.trim().length < 2) {
      errors.name = 'Full name must be at least 2 characters long.';
    } else if (name.trim().length > 80) {
      errors.name = 'Full name cannot exceed 80 characters.';
    }

    if (!email || typeof email !== 'string' || !EMAIL_REGEX.test(email.trim().toLowerCase())) {
      errors.email = 'Please enter a valid email address.';
    }

    if (!password || typeof password !== 'string' || password.length < 6) {
      errors.password = 'Password must be at least 6 characters long.';
    } else if (password.length > 100) {
      errors.password = 'Password cannot exceed 100 characters.';
    }

    return {
      isValid: Object.keys(errors).length === 0,
      errors,
    };
  }

  async registerStudent({ name, email, password }) {
    const { isValid, errors } = this.validateRegistrationInput({ name, email, password });
    if (!isValid) {
      throw new AppError('Validation failed. Please check your inputs.', 400, errors);
    }

    const cleanName = name.trim();
    const cleanEmail = email.trim().toLowerCase();

    const existing = this.#db
      .prepare('SELECT id FROM users WHERE email = ?')
      .get(cleanEmail);

    if (existing) {
      throw new AppError('An account with this email already exists.', 409, {
        email: 'This email is already registered.',
      });
    }

    const passwordHash = await bcrypt.hash(password, 10);

    const result = this.#db
      .prepare('INSERT INTO users (name, email, password, role) VALUES (?, ?, ?, ?)')
      .run(cleanName, cleanEmail, passwordHash, 'student');

    const createdRow = this.#db
      .prepare('SELECT id, name, email, password, role, created_at FROM users WHERE id = ?')
      .get(result.lastInsertRowid);

    const user = UserFactory.fromDatabaseRow(createdRow);
    const token = this.generateToken(user);

    return { user, token };
  }

  async login({ email, password }) {
    const errors = {};
    if (!email || typeof email !== 'string' || !EMAIL_REGEX.test(email.trim().toLowerCase())) {
      errors.email = 'Please enter a valid email address.';
    }
    if (!password || typeof password !== 'string') {
      errors.password = 'Please enter your password.';
    }
    if (Object.keys(errors).length > 0) {
      throw new AppError('Validation failed. Please check your credentials.', 400, errors);
    }

    const cleanEmail = email.trim().toLowerCase();
    const row = this.#db
      .prepare('SELECT id, name, email, password, role, created_at FROM users WHERE email = ?')
      .get(cleanEmail);

    if (!row) {
      throw new AppError('Invalid email or password.', 401);
    }

    const user = UserFactory.fromDatabaseRow(row);
    const isPasswordValid = await bcrypt.compare(password, user.getPasswordHash());

    if (!isPasswordValid) {
      throw new AppError('Invalid email or password.', 401);
    }

    const token = this.generateToken(user);
    return { user, token };
  }

  getUserById(userId) {
    const row = this.#db
      .prepare('SELECT id, name, email, password, role, created_at FROM users WHERE id = ?')
      .get(userId);

    if (!row) {
      throw new AppError('User not found.', 404);
    }

    return UserFactory.fromDatabaseRow(row);
  }

  generateToken(user) {
    return jwt.sign(
      {
        sub: user.id,
        role: user.role,
        email: user.email,
      },
      this.#jwtSecret,
      { expiresIn: this.#jwtExpiresIn }
    );
  }

  verifyToken(token) {
    try {
      return jwt.verify(token, this.#jwtSecret);
    } catch {
      throw new AppError('Your session has expired or is invalid. Please log in again.', 401);
    }
  }
}
