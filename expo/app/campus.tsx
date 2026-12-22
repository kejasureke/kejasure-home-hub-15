import { useRouter } from "expo-router";

import { PickList } from "@/components/PickList";
import { setHome, useHome } from "@/lib/home-state";
import { CAMPUSES } from "@/lib/rental-signals";

const options = CAMPUSES.map((c) => ({ value: c.id, label: c.name }));

export default function CampusScreen() {
  const router = useRouter();
  const { campus } = useHome();
  return (
    <PickList
      options={options}
      selected={campus}
      first={{ value: "", label: "Near any campus" }}
      placeholder="Search universities and colleges"
      onPick={(value) => {
        setHome({ campus: value });
        if (router.canGoBack()) router.back();
        else router.replace("/");
      }}
    />
  );
}
