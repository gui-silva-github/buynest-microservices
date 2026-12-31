import { z } from 'zod';
import { EMAIL_REGEX, STRONG_PASSWORD_REGEX } from '@/lib/regex';

export const requiredText = (max: number) =>
  z
    .string('Campo obrigatório.')
    .trim()
    .min(1, 'Campo obrigatório.')
    .max(max, `Máximo de ${max} caracteres.`);

const emailField = requiredText(200).regex(EMAIL_REGEX, 'E-mail inválido.').toLowerCase();

// 72 bytes é o limite do bcrypt, usado pelo Supabase Auth
const passwordField = z
  .string('Campo obrigatório.')
  .max(72, 'Máximo de 72 caracteres.')
  .regex(STRONG_PASSWORD_REGEX, 'Mínimo de 8 caracteres, com uma letra maiúscula e um número.');

export const registerSchema = z.object({
  companyName: requiredText(150),
  name: requiredText(150),
  email: emailField,
  password: passwordField,
});

export const createUserSchema = z.object({
  name: requiredText(150),
  email: emailField,
  password: passwordField,
  role: z.enum(['Admin', 'Operator'], 'Perfil inválido.'),
});
