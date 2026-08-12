import { WebSocket } from 'ws';

/**
 * Minimal Home Assistant WebSocket API client — used for admin commands that
 * have no REST equivalent (auth user management, core config update).
 */
export class WsClient {
  private ws: WebSocket | null = null;
  private nextId = 1;
  private readonly pending = new Map<
    number,
    { resolve: (v: unknown) => void; reject: (e: Error) => void }
  >();

  constructor(
    private readonly url: string,
    private readonly token: string,
  ) {}

  async connect(): Promise<void> {
    const ws = new WebSocket(this.url);
    this.ws = ws;
    await new Promise<void>((resolve, reject) => {
      ws.on('message', (data) => {
        const msg = JSON.parse(data.toString()) as {
          type: string;
          id?: number;
          success?: boolean;
          result?: unknown;
          error?: { message?: string };
        };
        if (msg.type === 'auth_required') {
          ws.send(JSON.stringify({ type: 'auth', access_token: this.token }));
        } else if (msg.type === 'auth_ok') {
          resolve();
        } else if (msg.type === 'auth_invalid') {
          reject(new Error('WebSocket auth invalid'));
        } else if (msg.type === 'result' && typeof msg.id === 'number') {
          const p = this.pending.get(msg.id);
          if (!p) return;
          this.pending.delete(msg.id);
          if (msg.success) p.resolve(msg.result);
          else p.reject(new Error(msg.error?.message ?? 'WS command failed'));
        }
      });
      ws.on('error', reject);
      ws.on('close', () => {
        for (const p of this.pending.values()) p.reject(new Error('WS closed'));
        this.pending.clear();
      });
    });
  }

  command<T = unknown>(payload: Record<string, unknown>): Promise<T> {
    if (!this.ws) throw new Error('WS not connected');
    const id = this.nextId++;
    return new Promise<T>((resolve, reject) => {
      this.pending.set(id, { resolve: resolve as (v: unknown) => void, reject });
      this.ws!.send(JSON.stringify({ id, ...payload }));
    });
  }

  close(): void {
    this.ws?.close();
    this.ws = null;
  }
}
