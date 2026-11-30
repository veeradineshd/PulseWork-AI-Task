export function validate(schema) {
  return (request, _response, next) => {
    const result = schema.safeParse(request.body)

    if (!result.success) {
      const error = new Error('Request validation failed.')
      error.status = 400
      error.details = result.error.flatten().fieldErrors
      next(error)
      return
    }

    request.validatedBody = result.data
    next()
  }
}
