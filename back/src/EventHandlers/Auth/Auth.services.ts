import bcrypt from 'bcryptjs';
import { v4 as uuidv4 } from 'uuid';
import { getDb } from '../../database/db';

type User = {
  id: string;
  email: string;
  password: string;
  isActive: boolean;
};

export const findUserByEmail = (email: string): User | undefined => {
  const db = getDb();
  return db
    .prepare('SELECT id, email, password, isActive FROM users WHERE email = ?')
    .get(email) as User | undefined;
};

export async function createUser(
  firstname: string,
  lastname: string,
  email: string,
) {
  const db = getDb();
  const stmt = db.prepare(`
      INSERT INTO users (firstname, lastname, email, creation_date)
      VALUES (?, ?, ?, ?)
    `);

  stmt.run(firstname, lastname, email, new Date().toISOString());
}

export const requestPasswordReset = (email: string): string | null => {
  const db = getDb();

  const user = db.prepare('SELECT id FROM users WHERE email = ?').get(email);
  if (!user) return null;

  const token = uuidv4();
  const expiresAt = new Date(Date.now() + 15 * 60 * 1000).toISOString(); // 15 min

  db.prepare(
    `
    INSERT INTO password_resets (email, token, expires_at)
    VALUES (?, ?, ?)
  `,
  ).run(email, token, expiresAt);

  return token;
};

export const resetPasswordWithToken = async (
  token: string,
  newPassword: string,
): Promise<boolean> => {
  const db = getDb();

  const entry = db
    .prepare('SELECT email, expires_at FROM password_resets WHERE token = ?')
    .get(token) as { email: string; expires_at: string } | undefined;

  if (!entry) return false;

  const now = new Date();
  const expiration = new Date(entry.expires_at);

  if (now > expiration) {
    db.prepare('DELETE FROM password_resets WHERE token = ?').run(token);
    return false;
  }

  const hashedPassword = await bcrypt.hash(newPassword, 10);

  // Mise à jour du mot de passe dans la table users
  db.prepare('UPDATE users SET password = ?, isActive = 1 WHERE email = ?').run(
    hashedPassword,
    entry.email,
  );

  db.prepare('DELETE FROM password_resets WHERE token = ?').run(token);

  return true;
};

export function deleteUserByEmailTest(email: string) {
  const db = getDb();
  const stmt = db.prepare(`DELETE FROM users WHERE email = ?`);
  const result = stmt.run(email);
  console.log('result of delete user : ', result);
}

export function selectUserByEmailTest(email: string) {
  const db = getDb();
  const stmt = db.prepare(`SELECT * FROM users WHERE email = ?`);
  const result = stmt.get(email);
  console.log('result select user:', result);
}
