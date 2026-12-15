// Modelo de la funcionalidad "users": tipos y validaciones Zod compartidos por API y frontend.
import { z } from 'zod';

/** Roles permitidos para los usuarios registrados (coincide con el CHECK de PostgreSQL). */
export const UserRole = z.enum(['player', 'admin']);
export type UserRole = z.infer<typeof UserRole>;

/** Datos que envía el cliente para registrar un usuario. */
export const CreateUserInput = z.object({
  username: z
    .string()
    .trim()
    .min(3, 'El nombre de usuario debe tener al menos 3 caracteres')
    .max(40, 'El nombre de usuario no puede superar 40 caracteres'),
  email: z
    .string()
    .trim()
    .transform((value) => value.toLowerCase())
    .pipe(z.email('El correo electrónico no es válido')),
  password: z
    .string()
    .min(8, 'La contraseña debe tener al menos 8 caracteres')
    .max(128, 'La contraseña no puede superar 128 caracteres'),
  role: UserRole.default('player'),
});

export type CreateUserInput = z.infer<typeof CreateUserInput>;

/** Representación pública de un usuario devuelta por la API (nunca incluye password_hash). */
export type User = {
  id: number;
  username: string;
  email: string;
  role: UserRole;
  createdAt: string;
};
