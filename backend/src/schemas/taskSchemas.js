import { z } from 'zod'

const taskFields = {
  title: z.string().trim().min(3).max(60),
  description: z.string().trim().min(10).max(500),
  project: z.enum(['Website Redesign', 'Mobile App', 'Internal Tools', 'Growth Campaign']),
  priority: z.enum(['Low', 'Medium', 'High']),
  status: z.enum(['To do', 'In progress', 'Completed']),
  dueDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).refine((value) => {
    const parsedDate = new Date(`${value}T00:00:00.000Z`)
    return !Number.isNaN(parsedDate.valueOf()) && parsedDate.toISOString().slice(0, 10) === value
  }, 'Enter a valid calendar date.'),
  assignee: z.string().regex(/^[a-f\d]{24}$/i).nullable(),
}

export const createTaskSchema = z.object({
  title: taskFields.title,
  description: taskFields.description,
  project: taskFields.project,
  priority: taskFields.priority,
  dueDate: taskFields.dueDate,
  status: taskFields.status.optional(),
  assignee: taskFields.assignee.optional(),
}).strict()

export const updateTaskSchema = z.object(taskFields).partial().strict()
  .refine((value) => Object.keys(value).length > 0, 'At least one task field must be provided.')
