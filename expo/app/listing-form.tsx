import { Image } from "expo-image";
import { Stack, useLocalSearchParams, useRouter } from "expo-router";
import { useEffect, useMemo, useState } from "react";
import { KeyboardAvoidingView, Platform, Pressable, ScrollView, TextInput, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { Chip } from "@/components/Chip";
import { PickList } from "@/components/PickList";
import { EmptyState, Stepper, Toggle } from "@/components/native";
import { Row } from "@/components/Row";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { Text } from "@/components/ui/Text";
import { useToast } from "@/components/ui/Toast";
import { reasonFor } from "@/lib/account";
import { addListingPhoto, createMyListing, listMyListings, removeListingPhoto, updateMyListing, type ListMyListingsOutput } from "@/lib/api.gen";
import { success } from "@/lib/haptics";
import { kenyaLocations } from "@/lib/kenya-locations";
import { readable } from "@/lib/layout";
import { refreshLiveHomes } from "@/lib/listings";
import { currentSpot, isInKenya, spotLabel, type Spot } from "@/lib/location";
import { photoPickerAvailable, pickPhotos, type PickedPhoto } from "@/lib/photo-picker";
import { amenitiesFor, cleanPrice, draftProblem, isSegment, priceLabel, segmentLabel, segmentsFor, serviceCategories, type Segment } from "@/lib/provider";
import { CAMPUSES, campusName } from "@/lib/rental-signals";
import { useMode } from "@/lib/role";
import { radius, space, useThemeColors } from "@/lib/theme";

type Listing = ListMyListingsOutput["listings"][number];
type Picking = "county" | "subcounty" | "campus" | "category" | null;
const MAX_PHOTOS = 12;

function Label({ children }: { children: string }) {
  return (
    <Text accessibilityRole="header" className="pt-item text-[13px] font-bold uppercase text-muted-foreground">
      {children}
    </Text>
  );
}

export default function ListingFormScreen() {
  const { id } = useLocalSearchParams<{ id?: string }>();
  const router = useRouter();
  const colors = useThemeColors();
  const insets = useSafeAreaInsets();
  const toast = useToast();
  const mode = useMode();
  const allowed = segmentsFor(mode);
  const editing = typeof id === "string" && id.length > 0;

  const [loaded, setLoaded] = useState(!editing);
  const [missing, setMissing] = useState(false);
  const [segment, setSegment] = useState<Segment>(allowed[0] ?? "rental");
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [price, setPrice] = useState("");
  const [bedrooms, setBedrooms] = useState(1);
  const [bathrooms, setBathrooms] = useState(1);
  const [county, setCounty] = useState("");
  const [subcounty, setSubcounty] = useState("");
  const [estate, setEstate] = useState("");
  const [landmark, setLandmark] = useState("");
  const [subcategory, setSubcategory] = useState<string | null>(null);
  const [amenities, setAmenities] = useState<string[]>([]);
  const [furnished, setFurnished] = useState(false);
  const [petFriendly, setPetFriendly] = useState(false);
  const [shared, setShared] = useState(false);
  const [campus, setCampus] = useState<string | null>(null);
  const [existing, setExisting] = useState<Listing["photos"]>([]);
  const [added, setAdded] = useState<PickedPhoto[]>([]);
  const [picking, setPicking] = useState<Picking>(null);
  const [progress, setProgress] = useState<string | null>(null);
  const [problem, setProblem] = useState<string | null>(null);
  const [pin, setPin] = useState<Spot | null>(null);
  const [locating, setLocating] = useState(false);
  const [pinProblem, setPinProblem] = useState<string | null>(null);

  useEffect(() => {
    if (!editing) return;
    listMyListings()
      .then(({ listings }) => {
        const l = listings.find((row) => row.id === id);
        if (!l) {
          setMissing(true);
          return;
        }
        // A kind of listing this version doesn't know can't be edited here without changing it.
        if (!isSegment(l.segment)) {
          setMissing(true);
          return;
        }
        setSegment(l.segment);
        setTitle(l.title);
        setDescription(l.description);
        setPrice(String(l.priceKes));
        setBedrooms(l.bedrooms);
        setBathrooms(l.bathrooms);
        setCounty(l.county);
        setSubcounty(l.subcounty);
        setEstate(l.estate);
        setLandmark(l.landmark ?? "");
        setPin(l.lat !== null && l.lng !== null ? { latitude: l.lat, longitude: l.lng } : null);
        setSubcategory(l.subcategory);
        setAmenities(l.amenities);
        setFurnished(l.furnished);
        setPetFriendly(l.petFriendly);
        setShared(l.shared);
        setCampus(l.campus);
        setExisting(l.photos);
      })
      .catch(() => setMissing(true))
      .finally(() => setLoaded(true));
  }, [editing, id]);

  const counties = useMemo(() => kenyaLocations.map((c) => ({ value: c.name, label: c.name })), []);
  const subcounties = useMemo(
    () => (kenyaLocations.find((c) => c.name === county)?.subcounties ?? []).map((s) => ({ value: s.name, label: s.name })),
    [county],
  );

  if (picking === "county") {
    return <PickList options={counties} selected={county} first={{ value: "", label: "Not set" }} placeholder="Search counties" onPick={(v) => { setCounty(v); setSubcounty(""); setPicking(null); }} />;
  }
  if (picking === "subcounty") {
    return <PickList options={subcounties} selected={subcounty} first={{ value: "", label: "Not set" }} placeholder="Search sub-counties" onPick={(v) => { setSubcounty(v); setPicking(null); }} />;
  }
  if (picking === "campus") {
    return <PickList options={CAMPUSES.map((c) => ({ value: c.id, label: c.name }))} selected={campus ?? ""} first={{ value: "", label: "Not near a campus" }} placeholder="Search universities and colleges" onPick={(v) => { setCampus(v || null); setPicking(null); }} />;
  }
  if (picking === "category") {
    return <PickList options={serviceCategories.map((c) => ({ value: c, label: c }))} selected={subcategory ?? ""} first={{ value: "", label: "Not set" }} placeholder="Search services" onPick={(v) => { setSubcategory(v || null); setPicking(null); }} />;
  }

  if (!editing && allowed.length === 0) {
    return (
      <View style={{ flex: 1, backgroundColor: colors.background }}>
        <EmptyState title="Switch mode to list a property" description="Choose Landlord, Agency, Host or Service under Active Mode on your profile." action={{ label: "Back", onPress: () => router.back() }} />
      </View>
    );
  }
  if (missing) {
    return (
      <View style={{ flex: 1, backgroundColor: colors.background }}>
        <EmptyState title="This listing could not be opened" description="It may have been removed, or it needs the latest version of the app." action={{ label: "Back", onPress: () => router.back() }} />
      </View>
    );
  }
  if (!loaded) {
    return (
      <View style={{ flex: 1, backgroundColor: colors.background, padding: space.margin, gap: space.item }} accessibilityLabel="Loading">
        {[0, 1, 2, 3].map((i) => (
          <View key={i} className="h-[48px] rounded-control bg-muted" />
        ))}
      </View>
    );
  }

  const service = segment === "service";
  const home = !service && segment !== "commercial";
  const photoCount = existing.length + added.length;

  const addPhotos = () => {
    pickPhotos(MAX_PHOTOS - photoCount)
      .then(({ photos, skipped }) => {
        setAdded((list) => [...list, ...photos].slice(0, MAX_PHOTOS - existing.length));
        if (skipped > 0) toast.show({ message: `${skipped} ${skipped === 1 ? "photo was" : "photos were"} too large to add` });
      })
      .catch(() => toast.show({ message: "Your photos could not be opened." }));
  };

  const removeExisting = (photo: Listing["photos"][number]) => {
    if (!editing) return;
    const before = existing;
    setExisting(before.filter((p) => p.id !== photo.id));
    removeListingPhoto({ id, photoId: photo.id }).catch((error: unknown) => {
      setExisting(before);
      toast.show({ message: reasonFor(error, "That photo could not be removed.") });
    });
  };

  const pinPhoneLocation = () => {
    setLocating(true);
    setPinProblem(null);
    void currentSpot()
      .then((result) => {
        if ("reason" in result) setPinProblem(result.reason);
        else if (!isInKenya(result.spot)) setPinProblem("That location is outside Kenya, so it can't be used as the pin.");
        else setPin(result.spot);
      })
      .finally(() => setLocating(false));
  };

  const save = async () => {
    const missingField = draftProblem({ segment, title, price, county, estate, subcategory });
    setProblem(missingField);
    if (missingField) return;
    const draft = {
      segment,
      title: title.trim(),
      description: description.trim(),
      priceKes: Number(cleanPrice(price)),
      bedrooms: service || segment === "commercial" ? 0 : bedrooms,
      bathrooms: service ? 0 : bathrooms,
      county,
      subcounty,
      estate: estate.trim(),
      landmark: landmark.trim() || null,
      subcategory: service ? subcategory : null,
      amenities,
      furnished: home && furnished,
      petFriendly: home && petFriendly,
      shared: segment === "rental" && shared,
      campus: segment === "rental" ? campus : null,
      lat: pin?.latitude ?? null,
      lng: pin?.longitude ?? null,
    };
    setProgress(editing ? "Saving…" : "Publishing…");
    try {
      const listingId = editing ? (await updateMyListing({ id, ...draft })).id : (await createMyListing(draft)).id;
      let failedPhotos = 0;
      for (let i = 0; i < added.length; i++) {
        const photo = added[i];
        if (!photo) continue;
        setProgress(`Uploading photo ${i + 1} of ${added.length}…`);
        try {
          await addListingPhoto({ id: listingId, base64: photo.base64, contentType: photo.contentType });
        } catch {
          failedPhotos += 1;
        }
      }
      success();
      void refreshLiveHomes();
      toast.show({
        message: failedPhotos > 0 ? `${editing ? "Saved" : "Published"}, but ${failedPhotos} ${failedPhotos === 1 ? "photo" : "photos"} could not be uploaded` : editing ? "Listing saved" : "Listing published",
      });
      router.back();
    } catch (error) {
      setProblem(reasonFor(error, editing ? "Your listing could not be saved. Try again." : "Your listing could not be published. Try again."));
    } finally {
      setProgress(null);
    }
  };

  return (
    <KeyboardAvoidingView style={{ flex: 1, backgroundColor: colors.background }} behavior={Platform.OS === "ios" ? "padding" : "height"}>
      <Stack.Screen options={{ title: editing ? "Edit listing" : "New listing" }} />
      <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={{ ...readable, padding: space.margin, paddingBottom: space.group, gap: space.stack }}>
        {!editing && allowed.length > 1 ? (
          <>
            <Label>What are you listing?</Label>
            <View className="flex-row flex-wrap gap-stack">
              {allowed.map((s) => (
                <Chip key={s} label={segmentLabel[s]} selected={segment === s} onPress={() => { setSegment(s); setAmenities([]); }} />
              ))}
            </View>
          </>
        ) : null}

        <Label>{service ? "Your service" : "The basics"}</Label>
        <Input value={title} onChangeText={setTitle} placeholder={service ? "Business or service name" : "Title, e.g. 2BR apartment in Kilimani"} accessibilityLabel="Title" maxLength={120} />
        {service ? <Row label="Service category" value={subcategory ?? "Choose"} onPress={() => setPicking("category")} /> : null}
        <TextInput
          value={description}
          onChangeText={setDescription}
          placeholder={service ? "What you do and what's included" : "Describe the place: rooms, finishes, what's nearby"}
          placeholderTextColor={colors.mutedForeground}
          accessibilityLabel="Description"
          multiline
          maxLength={4000}
          textAlignVertical="top"
          className="min-h-[110px] rounded-control bg-input p-item text-[17px] text-foreground"
        />
        <Input value={price} onChangeText={setPrice} placeholder={priceLabel(segment)} accessibilityLabel={priceLabel(segment)} keyboardType="number-pad" />
        {service ? null : (
          <>
            {segment === "commercial" ? null : <Stepper label="Bedrooms" value={bedrooms} min={0} max={10} onChange={setBedrooms} format={(v) => (v === 0 ? "Studio" : String(v))} />}
            <Stepper label={segment === "commercial" ? "Washrooms" : "Bathrooms"} value={bathrooms} min={0} max={10} onChange={setBathrooms} />
          </>
        )}

        <Label>{service ? "Area you serve" : "Location"}</Label>
        <Row label="County" value={county || "Choose"} onPress={() => setPicking("county")} />
        {subcounties.length > 0 ? <Row label="Sub-county" value={subcounty || "Choose"} onPress={() => setPicking("subcounty")} /> : null}
        <Input value={estate} onChangeText={setEstate} placeholder={service ? "Main area, e.g. Westlands" : "Estate or area, e.g. Kilimani"} accessibilityLabel="Estate or area" autoCorrect={false} />
        {service ? null : <Input value={landmark} onChangeText={setLandmark} placeholder="Nearest landmark (optional)" accessibilityLabel="Nearest landmark" />}

        <View className="gap-stack rounded-control bg-muted p-item">
          <Text className="text-[15px] font-semibold">{pin ? "GPS pin set" : service ? "Pin where you are based (optional)" : "Pin the exact spot (optional)"}</Text>
          <Text className="text-[13px] text-muted-foreground">
            {pin ? `${spotLabel(pin)} — shown on the map.` : `Stand at the ${service ? "place you work from" : "property"} and tap the button. It puts ${service ? "you" : "the listing"} on the map.`}
          </Text>
          <View className="flex-row gap-stack">
            <Button variant="tinted" className="flex-1" disabled={locating} onPress={pinPhoneLocation}>
              {locating ? "Finding you…" : pin ? "Update pin" : "Use my current location"}
            </Button>
            {pin ? (
              <Button variant="ghost" onPress={() => setPin(null)}>
                Remove
              </Button>
            ) : null}
          </View>
          {pinProblem ? (
            <Text accessibilityRole="alert" className="text-[13px] text-destructive">
              {pinProblem}
            </Text>
          ) : null}
        </View>

        {home ? (
          <>
            <Label>Details</Label>
            <Toggle label="Furnished" value={furnished} onChange={setFurnished} />
            <Toggle label="Pets allowed" value={petFriendly} onChange={setPetFriendly} />
            {segment === "rental" ? (
              <>
                <Toggle label="Shared house / roommates wanted" detail="Shows under Shared on Home." value={shared} onChange={setShared} />
                <Row label="Good for students near…" value={campusName(campus ?? undefined) ?? "Not set"} onPress={() => setPicking("campus")} />
              </>
            ) : null}
          </>
        ) : null}

        {amenitiesFor(segment).length > 0 ? (
          <>
            <Label>{`Amenities (${amenities.length} selected)`}</Label>
            <View className="flex-row flex-wrap gap-x-stack">
              {amenitiesFor(segment).map((a) => (
                <Chip key={a} label={a} selected={amenities.includes(a)} onPress={() => setAmenities((list) => (list.includes(a) ? list.filter((x) => x !== a) : [...list, a]))} />
              ))}
            </View>
          </>
        ) : null}

        <Label>{`Photos (${photoCount} of ${MAX_PHOTOS})`}</Label>
        <View className="flex-row flex-wrap gap-stack">
          {existing.map((photo, index) => (
            <Pressable key={photo.id} accessibilityRole="button" accessibilityLabel={`Remove photo ${index + 1}`} onPress={() => removeExisting(photo)} className="active:opacity-70">
              <Image source={{ uri: photo.url }} contentFit="cover" style={{ width: 96, height: 96, borderRadius: radius.control, backgroundColor: colors.muted }} />
              <Text className="pt-inline text-center text-[13px] text-destructive">Remove</Text>
            </Pressable>
          ))}
          {added.map((photo, index) => (
            <Pressable key={photo.uri} accessibilityRole="button" accessibilityLabel={`Remove new photo ${index + 1}`} onPress={() => setAdded((list) => list.filter((p) => p.uri !== photo.uri))} className="active:opacity-70">
              <Image source={{ uri: photo.uri }} contentFit="cover" style={{ width: 96, height: 96, borderRadius: radius.control, backgroundColor: colors.muted }} />
              <Text className="pt-inline text-center text-[13px] text-destructive">Remove</Text>
            </Pressable>
          ))}
        </View>
        {photoPickerAvailable ? (
          photoCount < MAX_PHOTOS ? (
            <Button variant="tinted" onPress={addPhotos}>
              Add photos
            </Button>
          ) : null
        ) : (
          <Text className="text-[15px] text-muted-foreground">Adding photos needs the latest version of the app. You can publish now and add photos after updating.</Text>
        )}
        <Text className="text-[13px] text-muted-foreground">Use your own photos of the real place. The first photo is the cover.</Text>
      </ScrollView>
      <View className="gap-stack bg-background px-margin pt-item" style={{ paddingBottom: insets.bottom + space.item }}>
        {problem ? (
          <Text accessibilityRole="alert" className="text-center text-[15px] text-destructive">
            {problem}
          </Text>
        ) : null}
        <Button disabled={progress !== null} onPress={() => void save()}>
          {progress ?? (editing ? "Save changes" : "Publish listing")}
        </Button>
        {editing ? null : (
          <Text className="text-center text-[13px] text-muted-foreground">KejaSure does not collect rent or deposits. Your phone number is shared only after you accept a request.</Text>
        )}
      </View>
    </KeyboardAvoidingView>
  );
}
