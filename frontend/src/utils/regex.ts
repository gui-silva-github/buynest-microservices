/** Expressões regulares compartilhadas (mesmas regras do backend). */
export const SKU_REGEX = /^[A-Za-z0-9-]+$/;
export const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
/** Senha: mín. 8 caracteres, 1 maiúscula e 1 número. */
export const STRONG_PASSWORD_REGEX = /^(?=.*[A-Z])(?=.*\d).{8,}$/;