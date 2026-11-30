export function errorHandler(error, _request, response, _next) {
  let status = error.status || 500
  let message = error.message || 'Internal server error'

  if (error.name === 'ValidationError' || error.name === 'CastError') {
    status = 400
    message = error.message
  } else if (error.code === 11000) {
    status = 409
    message = 'A record with that unique value already exists.'
  } else if (error.message === 'Origin is not allowed by CORS') {
    status = 403
    message = 'Origin is not allowed.'
  }

  if (status >= 500) {
    console.error(error)
    message = 'Internal server error'
  }

  response.status(status).json({
    error: {
      message,
      ...(error.details ? { details: error.details } : {}),
    },
  })
}
