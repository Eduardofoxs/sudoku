// Repositorio de usuarios: SQL escrito a mano y parametrizado sobre la tabla `users`.
import type { Pool } from '../shared/db.ts';
import type { User, UserRole } from './user.model.ts';

type UserRow = {
  id: number;
  username: string;
  email: string;
  role: UserRole;
  created_at: Date;
};

export type NewUserRecord = {
  username: string;
  email: string;
  passwordHash: string;
  role: UserRole;
};

const PUBLIC_COLUMNS = 'id, username, email, role, created_at';

function toUser(row: UserRow): User {
  return {
    id: row.id,
    username: row.username,
    email: row.email,
    role: row.role,
    createdAt: row.created_at.toISOString(),
  };
}

export function createUserRepository(pool: Pool) {
  return {
    async list(): Promise<User[]> {
      const { rows } = await pool.query<UserRow>(
        `SELECT ${PUBLIC_COLUMNS} FROM users ORDER BY created_at DESC, id DESC LIMIT 100`,
      );
      return rows.map(toUser);
    },

    async findById(id: number): Promise<User | null> {
      const { rows } = await pool.query<UserRow>(
        `SELECT ${PUBLIC_COLUMNS} FROM users WHERE id = $1`,
        [id],
      );
      const row = rows[0];
      return row ? toUser(row) : null;
    },

    async create(record: NewUserRecord): Promise<User> {
      const { rows } = await pool.query<UserRow>(
        `INSERT INTO users (username, email, password_hash, role)
         VALUES ($1, $2, $3, $4)
         RETURNING ${PUBLIC_COLUMNS}`,
        [record.username, record.email, record.passwordHash, record.role],
      );
      return toUser(rows[0]!);
    },
  };
}

export type UserRepository = ReturnType<typeof createUserRepository>;
