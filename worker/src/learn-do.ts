/** Durable Object holding the anonymous learning totals (one instance for the whole site). */
import { DurableObject } from "cloudflare:workers";
import { addTo, empty, publish, type SubmissionT, type Totals } from "./learn";

export class LearnStats extends DurableObject<Env> {
  async add(s: SubmissionT): Promise<void> {
    const t = addTo((await this.ctx.storage.get<Totals>("totals")) ?? empty(), s);
    await this.ctx.storage.put("totals", t);
  }
  async read() {
    return publish((await this.ctx.storage.get<Totals>("totals")) ?? empty());
  }
}
