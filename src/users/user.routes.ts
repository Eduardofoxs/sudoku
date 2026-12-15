// Rutas HTTP base de la funcionalidad "users".
//
//   GET  /api/users       200 lista de usuarios (sin password_hash)
//   GET  /api/users/:id   200 un usuario · 404 si no existe
//   POST /api/users       201 usuario creado · 400 si los datos no son válidos · 409 si ya existe
import { randomBytes, scryptSync } from 'node:crypto';
import { Router } from 'express';
import { z } from 'zod';
import { CreateUserInput } from './user.model.ts';
import type { UserRepository } from './user.repository.ts';

const IdParam = z.coerce.number().int().positive();

/** Genera un hash derivado con sal aleatoria para no guardar contraseñas en texto plano (base para H11.1). */
function hashPassword(password: string): string {
  const salt = randomBytes(16).toString('hex');
  const derived = scryptSync(password, salt, 64).toString('hex');
  return `scrypt:${salt}:${derived}`;
}

export function createUserRouter(users: UserRepository): Router {
  const router = Router();

  router.get('/', async (_req, res) => {
    res.json(await users.list());
  });

  router.get('/:id', async (req, res) => {
    const user = await users.findById(IdParam.parse(req.params.id));
    if (!user) {
      res.status(404).json({ error: 'Usuario no encontrado' });
      return;
    }
    res.json(user);
  });

  router.post('/', async (req, res) => {
    const input = CreateUserInput.parse(req.body);
    const created = await users.create({
      username: input.username,
      email: input.email,
      passwordHash: hashPassword(input.password),
      role: input.role,
    });
    res.status(201).json(created);
  });

  return router;
}
