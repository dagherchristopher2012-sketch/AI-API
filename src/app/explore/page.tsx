import type { Metadata } from "next";
import Link from "next/link";
import { PageIntro } from "@/components/PageIntro";
import { StressMap } from "@/components/explore/StressMap";
import { PlaceSimulator, type PlaceView } from "@/components/explore/PlaceSimulator";
import { locations, stressFor, waterStress } from "@/data/explore";

export const metadata: Metadata = {
  title: "Explore",
  description: "Why the same water use matters more in some places: a world map of water stress and a simulator comparing data-centre locations.",
};

export default function Page() {
  const places: PlaceView[] = locations.locations.map((l) => {
    const region = waterStress.regions.find((r) => r.id === l.stressRef);
    const country = waterStress.countries.find((c) => c.iso3 === l.stressRef);
    return {
      id: l.id,
      name: l.name,
      projected: l.underConstruction,
      wueOnSite: l.wueOnSite,
      ewif: l.ewif,
      pue: l.pue,
      onSiteMl: l.perRequestMl.onSite,
      offSiteMl: l.perRequestMl.offSite,
      totalMl: l.perRequestMl.total,
      stress: stressFor(l.stressRef),
      stressArea: region ? `${region.name} (state)` : country ? `${country.name} (country)` : null,
    };
  });

  return (
    <>
      <PageIntro
        eyebrow="Explore"
        title="Where the water comes from matters"
        lead="A litre taken where water is plentiful is not the same as a litre taken where people already compete for it. Explore how water stress varies, and how much the same AI work can differ between places."
      />

      <section className="container-page py-12" aria-labelledby="map-h">
        <h2 id="map-h" className="heading-2">Water stress around the world</h2>
        <p className="measure mt-3 text-ink-secondary">
          Baseline water stress compares how much water people, farms and industry demand with the renewable surface and groundwater available. WRI says
          higher values mean more competition among users. It is a regional indicator: it can’t say how one facility affects a particular community.
        </p>
        <div className="mt-6">
          <StressMap categories={waterStress.categories} countries={waterStress.countries} />
        </div>
        <details className="mt-4 max-w-[820px] text-[16px]">
          <summary className="inline-flex min-h-11 cursor-pointer items-center font-bold text-primary">Limits of this map</summary>
          <ul className="mt-2 list-disc pl-5 text-ink-secondary">
            <li>WRI notes that “the results are not” validated: water stress “cannot be measured directly”.</li>
            <li>It leaves out environmental flow needs, water quality and access to water.</li>
            <li>Country averages hide large differences between river basins, and annual values hide dry seasons.</li>
            <li>We do not mark data-centre sites: few companies publish exact locations, and nothing here can say which site handled a particular request.</li>
          </ul>
          <p className="mt-2">
            Source: <Link href="/research/#WRI-AQUEDUCT-2023">WRI Aqueduct 4.0 [WRI-AQUEDUCT-2023]</Link>, CC BY 4.0.
          </p>
        </details>
      </section>

      <section className="border-y border-border bg-surface-alt" aria-labelledby="places-h">
        <div className="container-page py-14">
          <h2 id="places-h" className="heading-2">Same request, different places</h2>
          <p className="measure mt-3 text-ink-secondary">
            Climate, cooling and the local electricity mix change how much water the same work needs. And the places that need the most water are not always
            the most water-stressed: in this study, Washington state used the most water per request, largely at power plants, but is in a low-to-medium
            stress state, while Texas used among the least but is in a high-stress state.
          </p>
          <div className="mt-8">
            <PlaceSimulator places={places} categories={waterStress.categories} />
          </div>
        </div>
      </section>

      <section className="container-page py-14" aria-labelledby="why-h">
        <h2 id="why-h" className="heading-2">Why the same litre can matter more</h2>
        <div className="mt-6 grid gap-6 md:grid-cols-3">
          {[
            ["Competition", "Where demand already takes most of the renewable supply, extra demand leaves less for farms, homes and rivers, especially in dry seasons."],
            ["Where it is used", "On-site cooling water comes from the local supply. Power-plant water is used wherever the electricity is generated, sometimes far away."],
            ["What kind of water", "Cooling towers need clean fresh water, in many cases drinking water, according to Li et al. Few companies say site by site what kind of water they use, so we cannot map it."],
          ].map(([t, d]) => (
            <div key={t} className="border-t-2 border-border-strong pt-4">
              <h3 className="heading-4">{t}</h3>
              <p className="mt-2 text-ink-secondary">{d}</p>
            </div>
          ))}
        </div>
        <p className="mt-8">
          <Link href="/solutions/#ai-companies">What AI companies can do about siting and cooling</Link>
        </p>
      </section>
    </>
  );
}
