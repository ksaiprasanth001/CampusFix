import bcrypt from 'bcryptjs';
import { env } from './config/env.js';
import { Database } from './config/database.js';

/**
 * Seeds the SQLite database with sample student, staff, and campus issue records.
 * Run with: npm run seed
 */
async function seed() {
  const db = new Database(env.dbPath);

  const existingUsers = db.prepare('SELECT COUNT(*) AS count FROM users').get();
  if (existingUsers.count > 0) {
    console.log('Database already contains users. Skipping seed to avoid duplicates.');
    db.close();
    return;
  }

  const defaultStudentPassword = process.env.SEED_STUDENT_PASSWORD || 'Student@123';
  const defaultStaffPassword = process.env.SEED_STAFF_PASSWORD || 'Staff@123';

  const studentHash = await bcrypt.hash(defaultStudentPassword, 10);
  const staffHash = await bcrypt.hash(defaultStaffPassword, 10);

  const insertUser = db.prepare(
    'INSERT INTO users (name, email, password, role) VALUES (?, ?, ?, ?)'
  );

  const student1 = insertUser.run(
    'Aarav Sharma',
    'aarav.student@campusfix.edu',
    studentHash,
    'student'
  );
  const student2 = insertUser.run(
    'Priya Patel',
    'priya.student@campusfix.edu',
    studentHash,
    'student'
  );
  insertUser.run(
    'Maintenance Admin',
    'staff@campusfix.edu',
    staffHash,
    'staff'
  );

  const insertIssue = db.prepare(
    `INSERT INTO issues (
      user_id, title, category, building, location, description, status, priority, resolution_notes, created_at, updated_at
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, datetime('now', ?), datetime('now', ?))`
  );

  const sampleIssues = [
    [
      student1.lastInsertRowid,
      'Ceiling fan wobbling and making loud noise',
      'Electrical',
      'Block A',
      'Room 204',
      'The front-left ceiling fan vibrates heavily when set above speed 2, making it hard to hear lectures.',
      'Open',
      'medium',
      null,
      '-2 days',
      '-2 days',
    ],
    [
      student1.lastInsertRowid,
      'Projector HDMI port not detecting laptops',
      'Classroom Equipment',
      'Science Block',
      'Lecture Hall 1',
      'Tried two different HDMI cables and laptops during morning lab; projector displays "No Signal".',
      'In Progress',
      'high',
      'AV technician inspected the wall plate and ordered a replacement HDMI coupler.',
      '-4 days',
      '-1 days',
    ],
    [
      student1.lastInsertRowid,
      'Slow Wi-Fi and frequent disconnects in reading room',
      'Internet / Wi-Fi',
      'Central Library',
      '2nd Floor East Wing',
      'Campus Wi-Fi drops every 10 minutes near the east study tables, preventing online quiz submissions.',
      'Resolved',
      'medium',
      'IT team rebooted access point AP-LIB-04 and updated channel interference settings.',
      '-6 days',
      '-3 days',
    ],
    [
      student2.lastInsertRowid,
      'Water dripping from corridor pipe near washroom',
      'Plumbing',
      'Block B',
      'Ground Floor Corridor',
      'Continuous water leak from the overhead pipe joint is creating a slippery puddle outside Room 102.',
      'In Progress',
      'high',
      'Plumbing team shut off the branch valve and is replacing the damaged gasket.',
      '-1 days',
      '-12 hours',
    ],
    [
      student2.lastInsertRowid,
      'Three broken desk armrests in seminar room',
      'Furniture',
      'Engineering Block',
      'Room 308',
      'Three student chairs in the third row have detached writing tablets and loose bolts.',
      'Open',
      'low',
      null,
      '-3 hours',
      '-3 hours',
    ],
    [
      student2.lastInsertRowid,
      'Overflowing dustbins after afternoon lab',
      'Cleanliness',
      'Computer Center',
      'Lab 3',
      'Trash bins near the printer station are full and need sanitization before tomorrow morning.',
      'Resolved',
      'low',
      'Housekeeping cleared all bins and sanitized the lab floor.',
      '-5 days',
      '-4 days',
    ],
  ];

  for (const issue of sampleIssues) {
    insertIssue.run(...issue);
  }

  console.log('CampusFix database seeded successfully!');
  console.log('Sample Student -> aarav.student@campusfix.edu / Student@123');
  console.log('Sample Staff   -> staff@campusfix.edu / Staff@123');
  db.close();
}

seed().catch((err) => {
  console.error('Seed failed:', err);
  process.exit(1);
});