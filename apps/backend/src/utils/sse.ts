import type { Response } from 'express';

export const openStreams = new Set<Response>();

/** Sends the headers of a server-sent event stream and leaves the response open. */
export function openSseStream(res: Response) {
  res.writeHead(200, {
    'Content-Type': 'text/event-stream',
    'Cache-Control': 'no-cache',
    Connection: 'keep-alive',
  });
  res.on('close', () => openStreams.delete(res));
  openStreams.add(res);
}

/** Writes the message to the response as one server-sent event. */
export function sendSseMessage({
  res,
  message,
}: {
  res: Response;
  message: unknown;
}) {
  if (res.writableEnded || res.destroyed) return;
  res.write(`data: ${JSON.stringify(message)}\n\n`);
}
