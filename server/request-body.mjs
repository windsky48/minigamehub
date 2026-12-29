export async function readLimitedText(request, limit) {
  if (Number(request.headers.get('content-length')) > limit) return null;
  const body = request.body;
  // Some cloud function runtimes expose text() without a Web ReadableStream.
  if (typeof body?.getReader !== 'function') {
    const text = await request.text();
    return Buffer.byteLength(text, 'utf8') > limit ? null : text;
  }
  const reader = body.getReader();
  const decoder = new TextDecoder();
  let size = 0;
  let text = '';
  try {
    while (true) {
      const {done, value} = await reader.read();
      if (done) return text + decoder.decode();
      size += value.byteLength;
      if (size > limit) {
        void reader.cancel().catch(() => {});
        return null;
      }
      text += decoder.decode(value, {stream:true});
    }
  } finally {
    reader.releaseLock();
  }
}
