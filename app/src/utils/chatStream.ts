export async function readChatStream(
  body: ReadableStream<Uint8Array>, onText: (text: string) => void,
): Promise<void> {
  const reader = body.getReader();
  const decoder = new TextDecoder();
  let pending = '';
  let completed = false;
  const consume = (line: string) => {
    if (!line.startsWith('data:')) return;
    const data = JSON.parse(line.slice(5).trim());
    if (data.error) throw new Error(String(data.error));
    if (typeof data.text === 'string') onText(data.text);
    if (data.done) completed = true;
  };
  try {
    while (!completed) {
      const { value, done } = await reader.read();
      pending += decoder.decode(value, { stream: !done });
      const lines = pending.split(/\r?\n/);
      pending = lines.pop() || '';
      for (const line of lines) consume(line);
      if (done) {
        if (pending.trim()) consume(pending);
        if (!completed) throw new Error('Ответ сервера оборвался. Повторите запрос.');
        break;
      }
    }
  } finally {
    await reader.cancel().catch(() => {});
    reader.releaseLock();
  }
}
