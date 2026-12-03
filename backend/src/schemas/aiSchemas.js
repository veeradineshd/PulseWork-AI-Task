import { z } from 'zod'

export const summarizeTaskSchema = z.object({
  title: z.string().trim().min(3).max(60),
  description: z.string().trim().min(10).max(500),
}).strict()
