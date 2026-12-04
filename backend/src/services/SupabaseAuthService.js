import { UserFactory } from '../models/User.js';
import { AppError } from '../utils/AppError.js';

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export class SupabaseAuthService {
  #adminClient;
  #anonClient;
  #storageService;

  constructor(supabaseClients, storageService) {
    this.#adminClient = supabaseClients.adminClient;
    this.#anonClient = supabaseClients.anonClient;
    this.#storageService = storageService;
  }

  validateRegistrationInput({
    name,
    fullName,
    email,
    password,
    studentId,
    department,
    requireStudentFields = false,
  }) {
    const errors = {};
    const resolvedName = fullName || name;

    if (!resolvedName || typeof resolvedName !== 'string' || resolvedName.trim().length < 2) {
      errors.name = 'Full name must be at least 2 characters long.';
    } else if (resolvedName.trim().length > 80) {
      errors.name = 'Full name cannot exceed 80 characters.';
    }

    if (requireStudentFields) {
      if (!studentId || typeof studentId !== 'string' || studentId.trim().length < 2) {
        errors.studentId = 'Student ID must be at least 2 characters long.';
      } else if (studentId.trim().length > 40) {
        errors.studentId = 'Student ID cannot exceed 40 characters.';
      }

      if (!department || typeof department !== 'string' || department.trim().length < 2) {
        errors.department = 'Department must be at least 2 characters long.';
      } else if (department.trim().length > 80) {
        errors.department = 'Department cannot exceed 80 characters.';
      }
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
      resolvedName: resolvedName ? resolvedName.trim() : '',
    };
  }

  /**
   * Public registration ALWAYS creates a 'student' account.
   * Any role supplied by the client is ignored.
   */
  async registerStudent({ name, fullName, email, password, studentId = null, phone = null, department = null }) {
    const { isValid, errors, resolvedName } = this.validateRegistrationInput({
      name,
      fullName,
      email,
      password,
      studentId,
      department,
      requireStudentFields: true,
    });
    if (!isValid) {
      throw new AppError('Validation failed. Please check your inputs.', 400, errors);
    }

    const cleanEmail = email.trim().toLowerCase();
    const cleanStudentId = studentId.trim();
    const cleanDepartment = department.trim();

    const { data: created, error: createError } = await this.#adminClient.auth.admin.createUser({
      email: cleanEmail,
      password,
      email_confirm: true,
      user_metadata: {
        full_name: resolvedName,
        student_id: cleanStudentId,
        department: cleanDepartment,
      },
    });

    if (createError) {
      const status = /already|registered|exists/i.test(createError.message) ? 409 : 400;
      throw new AppError(createError.message, status);
    }

    const userId = created.user.id;

    // Ensure profile row exists with strictly enforced 'student' role
    const { error: profileError } = await this.#adminClient.from('profiles').upsert(
      {
        id: userId,
        full_name: resolvedName,
        email: cleanEmail,
        student_id: cleanStudentId,
        phone: phone ? String(phone).trim() : null,
        department: cleanDepartment,
        role: 'student',
      },
      { onConflict: 'id' }
    );

    if (profileError) {
      throw new AppError(`Profile creation failed: ${profileError.message}`, 500);
    }

    const { data: sessionData, error: signInError } = await this.#anonClient.auth.signInWithPassword({
      email: cleanEmail,
      password,
    });

    if (signInError || !sessionData?.session) {
      throw new AppError(signInError?.message || 'Unable to initialize session.', 500);
    }

    const user = await this.getUserById(userId);
    return {
      user,
      token: sessionData.session.access_token,
      session: sessionData.session,
    };
  }

  async login({ email, password }) {
    const cleanEmail = String(email || '').trim().toLowerCase();
    if (!EMAIL_REGEX.test(cleanEmail) || !password) {
      throw new AppError('Please enter a valid email and password.', 400);
    }

    const { data, error } = await this.#anonClient.auth.signInWithPassword({
      email: cleanEmail,
      password,
    });

    if (error || !data?.user || !data?.session) {
      throw new AppError('Invalid email or password.', 401);
    }

    const user = await this.getUserById(data.user.id);
    return {
      user,
      token: data.session.access_token,
      session: data.session,
    };
  }

  async requestPasswordReset({ email, redirectTo }) {
    const cleanEmail = String(email || '').trim().toLowerCase();
    if (!EMAIL_REGEX.test(cleanEmail)) {
      throw new AppError('Please enter a valid email address.', 400);
    }

    const { error } = await this.#anonClient.auth.resetPasswordForEmail(cleanEmail, {
      redirectTo,
    });
    if (error) {
      throw new AppError(error.message, 400);
    }
    return true;
  }

  async verifyAccessToken(token) {
    const { data, error } = await this.#adminClient.auth.getUser(token);
    if (error || !data?.user) {
      throw new AppError('Your session has expired or is invalid. Please log in again.', 401);
    }
    return this.getUserById(data.user.id);
  }

  async getUserById(userId) {
    const { data, error } = await this.#adminClient
      .from('profiles')
      .select('*')
      .eq('id', userId)
      .single();

    if (error || !data) {
      throw new AppError('User profile not found.', 404);
    }

    const user = UserFactory.fromDatabaseRow(data);
    if (user.avatarUrl) {
      user.avatarUrl = await this.#storageService.createSignedUrl('profile-images', user.avatarUrl);
    }
    return user;
  }

  async updateOwnProfile(userId, { fullName, studentId, phone, department, avatarPath }) {
    const updates = {};
    if (fullName !== undefined) {
      if (String(fullName).trim().length < 2) {
        throw new AppError('Full name must be at least 2 characters.', 400);
      }
      updates.full_name = String(fullName).trim();
    }
    if (studentId !== undefined) updates.student_id = studentId ? String(studentId).trim() : null;
    if (phone !== undefined) updates.phone = phone ? String(phone).trim() : null;
    if (department !== undefined) updates.department = department ? String(department).trim() : null;
    if (avatarPath !== undefined) updates.avatar_url = avatarPath;

    const { error } = await this.#adminClient.from('profiles').update(updates).eq('id', userId);
    if (error) {
      throw new AppError(`Failed to update profile: ${error.message}`, 400);
    }
    return this.getUserById(userId);
  }

  async listUsers({ role } = {}) {
    let query = this.#adminClient
      .from('profiles')
      .select('*')
      .order('created_at', { ascending: false });

    if (role && role !== 'all') {
      query = query.eq('role', role);
    }

    const { data, error } = await query;
    if (error) {
      throw new AppError(`Failed to load users: ${error.message}`, 500);
    }
    return (data || []).map((row) => UserFactory.fromDatabaseRow(row).toSafeJSON());
  }

  async createStaffOrAdmin({ fullName, email, password, role, department = null, phone = null }) {
    if (!['staff', 'admin'].includes(role)) {
      throw new AppError('Role must be staff or admin.', 400);
    }
    const { isValid, errors, resolvedName } = this.validateRegistrationInput({
      fullName,
      email,
      password,
    });
    if (!isValid) {
      throw new AppError('Validation failed.', 400, errors);
    }

    const cleanEmail = email.trim().toLowerCase();
    const { data: created, error: createError } = await this.#adminClient.auth.admin.createUser({
      email: cleanEmail,
      password,
      email_confirm: true,
      user_metadata: { full_name: resolvedName },
    });

    if (createError) {
      throw new AppError(createError.message, 400);
    }

    const { error: profileError } = await this.#adminClient.from('profiles').upsert(
      {
        id: created.user.id,
        full_name: resolvedName,
        email: cleanEmail,
        role,
        department: department ? String(department).trim() : null,
        phone: phone ? String(phone).trim() : null,
      },
      { onConflict: 'id' }
    );

    if (profileError) {
      throw new AppError(`Failed to save staff profile: ${profileError.message}`, 500);
    }

    return (await this.getUserById(created.user.id)).toSafeJSON();
  }

  async updateUserRoleAndDepartment(targetUserId, { role, department }) {
    const updates = {};
    if (role !== undefined) {
      if (!['student', 'staff', 'admin'].includes(role)) {
        throw new AppError('Invalid role.', 400);
      }
      updates.role = role;
    }
    if (department !== undefined) {
      updates.department = department ? String(department).trim() : null;
    }

    const { error } = await this.#adminClient
      .from('profiles')
      .update(updates)
      .eq('id', targetUserId);

    if (error) {
      throw new AppError(`Failed to update user: ${error.message}`, 400);
    }

    return (await this.getUserById(targetUserId)).toSafeJSON();
  }
}