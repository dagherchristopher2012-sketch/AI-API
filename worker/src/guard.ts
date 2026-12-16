/**
 * Daily usage limits, shared by every Worker instance: one Durable Object per UTC day.
 * Stores only counts and one-way hashed visitor keys, and deletes itself two days later.
 */
import { DurableObject } from "cloudflare:workers";

export interface Decision {
  ok: boolean;
  reason?: "daily-cap" | "visitor-cap";
}

export class UsageGuard extends DurableObject<Env> {
  /** Count one AI request if both limits allow it. Storage calls here run as one transaction. */
  async take(visitor: string, dailyCap: number, visitorCap: number): Promise<Decision> {
    const total = (await this.ctx.storage.get<number>("total")) ?? 0;
    if (total >= dailyCap) return { ok: false, reason: "daily-cap" };
    const key = `v:${visitor}`;
    const mine = (await this.ctx.storage.get<number>(key)) ?? 0;
    if (mine >= visitorCap) return { ok: false, reason: "visitor-cap" };
    await this.ctx.storage.put({ total: total + 1, [key]: mine + 1 });
    if (!(await this.ctx.storage.getAlarm())) await this.ctx.storage.setAlarm(Date.now() + 2 * 24 * 3600 * 1000);
    return { ok: true };
  }

  /** Count one learning-result submission per visitor, up to cap a day (separate from AI checks). */
  async takeLearn(visitor: string, cap: number): Promise<boolean> {
    const key = `l:${visitor}`;
    const mine = (await this.ctx.storage.get<number>(key)) ?? 0;
    if (mine >= cap) return false;
    await this.ctx.storage.put(key, mine + 1);
    if (!(await this.ctx.storage.getAlarm())) await this.ctx.storage.setAlarm(Date.now() + 2 * 24 * 3600 * 1000);
    return true;
  }

  /** Count one impact event per visitor, up to cap a day. */
  async takeImpact(visitor: string, cap: number): Promise<boolean> {
    const key = `i:${visitor}`;
    const mine = (await this.ctx.storage.get<number>(key)) ?? 0;
    if (mine >= cap) return false;
    await this.ctx.storage.put(key, mine + 1);
    if (!(await this.ctx.storage.getAlarm())) await this.ctx.storage.setAlarm(Date.now() + 2 * 24 * 3600 * 1000);
    return true;
  }

  /** Token usage, for the daily log line. */
  async addTokens(input: number, cached: number, output: number): Promise<void> {
    const t = (await this.ctx.storage.get<number[]>("tokens")) ?? [0, 0, 0];
    await this.ctx.storage.put("tokens", [t[0]! + input, t[1]! + cached, t[2]! + output]);
  }

  async alarm(): Promise<void> {
    await this.ctx.storage.deleteAll();
  }
}
