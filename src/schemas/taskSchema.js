import { z } from 'zod'
import { getLocalDateString } from '../utils/date.js'

const projects = ['Website Redesign', 'Mobile App', 'Internal Tools', 'Growth Campaign']
const priorities = ['Low', 'Medium', 'High']

export const taskSchema = z.object({
  title: z.string().trim().min(3, 'Task name must be at least 3 characters.').max(60, 'Task name must be 60 characters or fewer.'),
  description: z.string().trim().min(10, 'Description must be at least 10 characters.').max(500, 'Description must be 500 characters or fewer.'),
  project: z.enum(projects, { error: 'Choose a valid project.' }),
  priority: z.enum(priorities, { error: 'Choose a valid priority.' }),
  dueDate: z.string().date('Enter a valid due date.').refine((date) => date >= getLocalDateString(), {
    message: 'Due date cannot be in the past.',
  }),
}).strict()
