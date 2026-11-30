import { z } from 'zod'

const fullName = z.string().trim().min(2).max(80)
const email = z.string().trim().email().max(254).transform((value) => value.toLowerCase())
const password = z.string().min(8).max(128)

export const createUserSchema = z.object({
  fullName,
  email,
  password,
}).strict()

export const updateUserSchema = z.object({
  fullName,
  email,
  password: password.optional(),
}).partial().strict()
  .refine((value) => Object.keys(value).length > 0, 'At least one user field must be provided.')
