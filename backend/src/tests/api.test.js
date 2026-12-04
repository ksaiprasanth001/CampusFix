import { describe, it, before, after } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import bcrypt from 'bcryptjs';
import { createApp } from '../app.js';
import { parseClientUrls } from '../config/env.js';
import { Student, Staff, Admin, User, UserFactory } from '../models/User.js';

describe('CampusFix REST API & OOP Models', () => {
  let server;
  let baseUrl;
  let database;
  let tempUploadsDir;
  let studentToken;
  let otherStudentToken;
  let staffToken;
  let createdIssueId;

  before(async () => {
    tempUploadsDir = fs.mkdtempSync(path.join(os.tmpdir(), 'campusfix-test-uploads-'));

    const instance = createApp({
      port: 0,
      nodeEnv: 'test',
      jwtSecret: 'test_jwt_secret_123456',
      jwtExpiresIn: '1h',
      dbPath: ':memory:',
      clientUrls: parseClientUrls('http://localhost:5173,https://campus-fix-rho-jade.vercel.app/'),
      uploadsDir: tempUploadsDir,
    });

    database = instance.database;

    // Seed an authorized staff account directly in the test DB
    const staffHash = await bcrypt.hash('StaffPass123!', 10);
    database
      .prepare('INSERT INTO users (name, email, password, role) VALUES (?, ?, ?, ?)')
      .run('Campus Staff', 'staff.test@campusfix.edu', staffHash, 'staff');

    await new Promise((resolve) => {
      server = instance.app.listen(0, () => {
        const address = server.address();
        baseUrl = `http://127.0.0.1:${address.port}`;
        resolve();
      });
    });
  });

  after(async () => {
    await new Promise((resolve) => server.close(resolve));
    database.close();
    fs.rmSync(tempUploadsDir, { recursive: true, force: true });
  });

  it('OOP: enforces User abstraction, inheritance, and private password encapsulation', () => {
    assert.throws(() => {
      new User({
        id: 1,
        name: 'Abstract',
        email: 'a@b.com',
        passwordHash: 'hash',
        role: 'student',
      });
    }, /abstract base class/i);

    const student = new Student({
      id: 2,
      name: 'Student One',
      email: 's1@campusfix.edu',
      passwordHash: 'secret_hash',
    });
    const staff = new Staff({
      id: 3,
      name: 'Staff One',
      email: 'staff@campusfix.edu',
      passwordHash: 'secret_hash',
    });

    assert.equal(student.canManageAllIssues(), false);
    assert.equal(staff.canManageAllIssues(), true);
    assert.equal('passwordHash' in student.toSafeJSON(), false);
    assert.equal(student.canDeleteIssue({ userId: 2, status: 'Open' }), true);
    assert.equal(student.canDeleteIssue({ userId: 2, status: 'In Progress' }), false);
    assert.equal(staff.canDeleteIssue({ userId: 2, status: 'In Progress' }), false);
  });

  it('GET /api/health returns OK', async () => {
    const res = await fetch(`${baseUrl}/api/health`);
    const body = await res.json();
    assert.equal(res.status, 200);
    assert.equal(body.success, true);
  });

  it('POST /api/auth/register rejects invalid input and registers a student', async () => {
    const badRes = await fetch(`${baseUrl}/api/auth/register`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name: 'A', email: 'not-an-email', password: '123' }),
    });
    assert.equal(badRes.status, 400);
    const badBody = await badRes.json();
    assert.ok(badBody.errors.name);
    assert.ok(badBody.errors.email);
    assert.ok(badBody.errors.password);

    const okRes = await fetch(`${baseUrl}/api/auth/register`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        name: 'Rohan Mehta',
        email: 'rohan@campusfix.edu',
        password: 'Password123',
      }),
    });
    assert.equal(okRes.status, 201);
    const okBody = await okRes.json();
    assert.equal(okBody.data.user.role, 'student');
    assert.equal(okBody.data.user.password, undefined);
    assert.ok(okBody.data.token);
    studentToken = okBody.data.token;

    // Register a second student for isolation tests
    const secondRes = await fetch(`${baseUrl}/api/auth/register`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        name: 'Neha Verma',
        email: 'neha@campusfix.edu',
        password: 'Password123',
      }),
    });
    const secondBody = await secondRes.json();
    otherStudentToken = secondBody.data.token;
  });

  it('POST /api/auth/login authenticates student and staff accounts', async () => {
    const failRes = await fetch(`${baseUrl}/api/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: 'rohan@campusfix.edu', password: 'WrongPassword' }),
    });
    assert.equal(failRes.status, 401);

    const staffRes = await fetch(`${baseUrl}/api/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: 'staff.test@campusfix.edu', password: 'StaffPass123!' }),
    });
    assert.equal(staffRes.status, 200);
    const staffBody = await staffRes.json();
    assert.equal(staffBody.data.user.role, 'staff');
    staffToken = staffBody.data.token;
  });

  it('POST /api/issues creates complaint with validation and stores in SQLite', async () => {
    const badRes = await fetch(`${baseUrl}/api/issues`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${studentToken}`,
      },
      body: JSON.stringify({
        title: 'Hi',
        category: 'InvalidCategory',
        location: '',
        description: 'short',
      }),
    });
    assert.equal(badRes.status, 400);

    const okRes = await fetch(`${baseUrl}/api/issues`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${studentToken}`,
      },
      body: JSON.stringify({
        title: 'Broken AC unit in Lab 2',
        category: 'Fans & Lights',
        building: 'Block C',
        location: 'Room 105',
        description: 'Air conditioner is blowing warm air and leaking water on the floor.',
      }),
    });
    assert.equal(okRes.status, 201);
    const okBody = await okRes.json();
    assert.equal(okBody.data.status, 'Open');
    assert.equal(okBody.data.building, 'Block C');
    assert.equal(okBody.data.priority, 'medium');
    createdIssueId = okBody.data.id;
  });

  it('Role-based access: students see only their own issues; staff sees and updates all', async () => {
    // Student cannot list all issues endpoint
    const forbiddenRes = await fetch(`${baseUrl}/api/issues`, {
      headers: { Authorization: `Bearer ${studentToken}` },
    });
    assert.equal(forbiddenRes.status, 403);

    // Other student cannot view first student's issue
    const otherDetailRes = await fetch(`${baseUrl}/api/issues/${createdIssueId}`, {
      headers: { Authorization: `Bearer ${otherStudentToken}` },
    });
    assert.equal(otherDetailRes.status, 403);

    // First student sees it in /api/issues/my
    const myRes = await fetch(`${baseUrl}/api/issues/my`, {
      headers: { Authorization: `Bearer ${studentToken}` },
    });
    const myBody = await myRes.json();
    assert.equal(myRes.status, 200);
    assert.equal(myBody.data.length, 1);

    // Student cannot update status
    const studentPatchRes = await fetch(`${baseUrl}/api/issues/${createdIssueId}/status`, {
      method: 'PATCH',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${studentToken}`,
      },
      body: JSON.stringify({ status: 'Resolved' }),
    });
    assert.equal(studentPatchRes.status, 403);

    // Staff searches and filters
    const staffListRes = await fetch(
      `${baseUrl}/api/issues?search=Room&status=Open&category=${encodeURIComponent('Fans & Lights')}`,
      { headers: { Authorization: `Bearer ${staffToken}` } }
    );
    const staffListBody = await staffListRes.json();
    assert.equal(staffListRes.status, 200);
    assert.equal(staffListBody.data.length, 1);

    // Staff updates status Open -> In Progress -> Resolved
    const inProgressRes = await fetch(`${baseUrl}/api/issues/${createdIssueId}/status`, {
      method: 'PATCH',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${staffToken}`,
      },
      body: JSON.stringify({
        status: 'In Progress',
        priority: 'high',
        resolutionNotes: 'Technician dispatched to inspect compressor.',
      }),
    });
    assert.equal(inProgressRes.status, 200);
    const inProgressBody = await inProgressRes.json();
    assert.equal(inProgressBody.data.priority, 'high');

    // Student cannot delete complaint once In Progress
    const studentDeleteRes = await fetch(`${baseUrl}/api/issues/${createdIssueId}`, {
      method: 'DELETE',
      headers: { Authorization: `Bearer ${studentToken}` },
    });
    assert.equal(studentDeleteRes.status, 403);

    const resolvedRes = await fetch(`${baseUrl}/api/issues/${createdIssueId}/status`, {
      method: 'PATCH',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${staffToken}`,
      },
      body: JSON.stringify({
        status: 'Resolved',
        resolutionNotes: 'Replaced capacitor and cleaned drainage pipe.',
      }),
    });
    const resolvedBody = await resolvedRes.json();
    assert.equal(resolvedRes.status, 200);
    assert.equal(resolvedBody.data.status, 'Resolved');
    assert.match(resolvedBody.data.resolutionNotes, /capacitor/);
  });

  it('Supports multipart image upload, dashboard stats, and safe Open-issue deletion', async () => {
    const form = new FormData();
    form.append('title', 'Leaking pipe near auditorium');
    form.append('category', 'Water Leakage');
    form.append('location', 'Main Auditorium - East Gate');
    form.append('description', 'Water is dripping continuously near the electrical panel.');

    // Tiny valid 1x1 PNG header bytes
    const pngBytes = new Uint8Array([
      0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0x00, 0x00, 0x00, 0x0d,
    ]);
    form.append('image', new Blob([pngBytes], { type: 'image/png' }), 'leak.png');

    const uploadRes = await fetch(`${baseUrl}/api/issues`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${studentToken}` },
      body: form,
    });
    assert.equal(uploadRes.status, 201);
    const uploadBody = await uploadRes.json();
    assert.ok(uploadBody.data.imageUrl.startsWith('/uploads/'));

    // Uploaded image should be served statically
    const imgRes = await fetch(`${baseUrl}${uploadBody.data.imageUrl}`);
    assert.equal(imgRes.status, 200);

    // Stats check for student
    const statsRes = await fetch(`${baseUrl}/api/issues/stats`, {
      headers: { Authorization: `Bearer ${studentToken}` },
    });
    const statsBody = await statsRes.json();
    assert.equal(statsBody.data.total, 2);
    assert.equal(statsBody.data.open, 1);
    assert.equal(statsBody.data.resolved, 1);

    // Student can delete their own Open issue
    const delRes = await fetch(`${baseUrl}/api/issues/${uploadBody.data.id}`, {
      method: 'DELETE',
      headers: { Authorization: `Bearer ${studentToken}` },
    });
    assert.equal(delRes.status, 200);
  });

  it('Upload validation: rejects GIF and >5 MB uploads; OOP Admin permissions & role-escalation protection', async () => {
    // Reject GIF
    const gifForm = new FormData();
    gifForm.append('title', 'GIF image test');
    gifForm.append('category', 'Other');
    gifForm.append('location', 'Hall 1');
    gifForm.append('description', 'Testing that GIF images are rejected by upload middleware.');
    gifForm.append('image', new Blob([new Uint8Array([0x47, 0x49, 0x46])], { type: 'image/gif' }), 'anim.gif');

    const gifRes = await fetch(`${baseUrl}/api/issues`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${studentToken}` },
      body: gifForm,
    });
    assert.equal(gifRes.status, 400);

    // Reject >5 MB upload
    const bigForm = new FormData();
    bigForm.append('title', 'Oversized image test');
    bigForm.append('category', 'Other');
    bigForm.append('location', 'Hall 1');
    bigForm.append('description', 'Testing that >5MB PNG images are rejected.');
    bigForm.append('image', new Blob([new Uint8Array(5 * 1024 * 1024 + 512)], { type: 'image/png' }), 'big.png');

    const bigRes = await fetch(`${baseUrl}/api/issues`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${studentToken}` },
      body: bigForm,
    });
    assert.equal(bigRes.status, 400);

    // Public registration ignores role escalation
    const escRes = await fetch(`${baseUrl}/api/auth/register`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        name: 'Escalation Test',
        email: 'escalation@campusfix.edu',
        password: 'Password123',
        role: 'admin',
      }),
    });
    assert.equal(escRes.status, 201);
    const escBody = await escRes.json();
    assert.equal(escBody.data.user.role, 'student');

    // Admin OOP model & UserFactory
    const admin = UserFactory.fromDatabaseRow({
      id: 'adm-1',
      full_name: 'Admin User',
      email: 'admin@campusfix.edu',
      role: 'admin',
    });
    assert.ok(admin instanceof Admin);
    assert.equal(admin.canAssignIssues(), true);
    assert.equal(admin.canManageStaff(), true);
    assert.equal(admin.canManageAllIssues(), true);
  });

  it('CORS: allows Vercel & localhost origins on OPTIONS preflight and blocks untrusted origins', async () => {
    const parsed = parseClientUrls('https://campus-fix-rho-jade.vercel.app/, *');
    assert.deepEqual(parsed, ['http://localhost:5173', 'https://campus-fix-rho-jade.vercel.app']);

    // Production Vercel OPTIONS preflight
    const vercelPreflight = await fetch(`${baseUrl}/api/issues`, {
      method: 'OPTIONS',
      headers: {
        Origin: 'https://campus-fix-rho-jade.vercel.app',
        'Access-Control-Request-Method': 'POST',
        'Access-Control-Request-Headers': 'Authorization,Content-Type',
      },
    });
    assert.equal(vercelPreflight.status, 204);
    assert.equal(
      vercelPreflight.headers.get('access-control-allow-origin'),
      'https://campus-fix-rho-jade.vercel.app'
    );
    assert.equal(vercelPreflight.headers.get('access-control-allow-credentials'), 'true');

    // Localhost dev OPTIONS preflight
    const localPreflight = await fetch(`${baseUrl}/api/auth/login`, {
      method: 'OPTIONS',
      headers: {
        Origin: 'http://localhost:5173',
        'Access-Control-Request-Method': 'POST',
      },
    });
    assert.equal(localPreflight.status, 204);
    assert.equal(localPreflight.headers.get('access-control-allow-origin'), 'http://localhost:5173');

    // Untrusted origin rejected
    const evilRes = await fetch(`${baseUrl}/api/health`, {
      headers: { Origin: 'https://evil.example.com' },
    });
    assert.equal(evilRes.status, 403);
    assert.equal(evilRes.headers.get('access-control-allow-origin'), null);
  });
});
