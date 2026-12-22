import { Stack, useRouter } from "expo-router";
import { useState } from "react";

import { PickList } from "@/components/PickList";
import { setHome, useHome } from "@/lib/home-state";
import { kenyaLocations } from "@/lib/kenya-locations";

const counties = kenyaLocations.map((c) => ({ value: c.name, label: c.name }));

export default function LocationScreen() {
  const router = useRouter();
  const home = useHome();
  // County first, then an estate in it; choosing "All Kenya" or "Anywhere in…" finishes early.
  const [county, setCounty] = useState<string | null>(null);
  const done = () => (router.canGoBack() ? router.back() : router.replace("/"));

  if (county === null) {
    return (
      <PickList
        key="county"
        options={counties}
        selected={home.county}
        first={{ value: "", label: "All Kenya" }}
        placeholder="Search counties"
        onPick={(value) => {
          if (!value) {
            setHome({ county: "", estate: "" });
            done();
          } else setCounty(value);
        }}
      />
    );
  }

  const estates = [...new Set(kenyaLocations.find((c) => c.name === county)?.estates ?? [])].map((e) => ({ value: e, label: e }));
  return (
    <>
      <Stack.Screen options={{ title: county }} />
      <PickList
        key={county}
        options={estates}
        selected={home.county === county ? home.estate : ""}
        first={{ value: "", label: `Anywhere in ${county}` }}
        placeholder="Search estates"
        onPick={(value) => {
          setHome({ county, estate: value });
          done();
        }}
      />
    </>
  );
}
