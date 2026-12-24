export async function streamHearing({ mode, charge, token, onEvent, fetchImpl = fetch }) {
  const response = await fetchImpl('/api/run', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Accept': 'application/x-ndjson',
      ...token && { 'x-tribunal-token': token }
    },
    body: JSON.stringify({ mode, charge })
  });

  if (!response.ok || !response.headers.get('content-type')?.startsWith('application/x-ndjson')) {
    return response.json();
  }

  const reader = response.body.getReader();
  const decoder = new TextDecoder();
  let buffer = '';

  try {
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;

      buffer += decoder.decode(value, { stream: true });
      const lines = buffer.split('\n');
      buffer = lines.pop();

      for (const line of lines) {
        if (!line.trim()) continue;
        const event = JSON.parse(line);
        if (event.type === 'result') return event.result;
        onEvent(event);
      }
    }
  } finally {
    reader.releaseLock();
  }

  throw new Error('No terminal event received');
}
