/** Durable Object holding the site-wide impact counts (one instance for the whole site). */
import { DurableObject } from "cloudflare:workers";
import { addImpact, emptyImpact, publishImpact, type ImpactEventT, type ImpactTotals } from "./impact";

export class ImpactStats extends DurableObject<Env> {
  async add(e: ImpactEventT): Promise<void> {
    const t = addImpact((await this.ctx.storage.get<ImpactTotals>("totals")) ?? emptyImpact(), e);
    await this.ctx.storage.put("totals", t);
  }
  async read() {
    return publishImpact((await this.ctx.storage.get<ImpactTotals>("totals")) ?? emptyImpact());
  }
}
