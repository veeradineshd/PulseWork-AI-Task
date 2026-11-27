const activityUrl = 'https://jsonplaceholder.typicode.com/todos?_limit=5'

export async function fetchPublicActivity(signal) {
  const response = await fetch(activityUrl, {
    method: 'GET',
    headers: { Accept: 'application/json' },
    signal,
  })

  if (!response.ok) {
    throw new Error(`The public activity service responded with HTTP ${response.status}.`)
  }

  const data = await response.json()
  if (!Array.isArray(data) || !data.every((item) => (
    Number.isSafeInteger(item?.id)
    && typeof item.title === 'string'
    && typeof item.completed === 'boolean'
  ))) {
    throw new Error('The public activity service returned an unexpected response.')
  }

  return data.slice(0, 5).map(({ id, title, completed }) => ({
    id,
    title: title.slice(0, 200),
    completed,
  }))
}
