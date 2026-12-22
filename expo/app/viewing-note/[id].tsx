import { useLocalSearchParams, useRouter } from "expo-router";
import { useEffect, useState } from "react";
import { KeyboardAvoidingView, Platform, Pressable, ScrollView, TextInput, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { Button } from "@/components/ui/Button";
import { Text } from "@/components/ui/Text";
import { useToast } from "@/components/ui/Toast";
import { tick } from "@/lib/haptics";
import { readable } from "@/lib/layout";
import { deleteNote, readNotes, saveNote } from "@/lib/phone-notes";
import { hairline, space, useThemeColors } from "@/lib/theme";
import { isEmptyNote, markLabel, nextMark, viewingChecks, type Mark } from "@/lib/viewing-notes";
import { cn } from "@/lib/utils";

const markTone: Record<Mark, string> = { good: "bg-primary/15 text-primary", concern: "bg-destructive/15 text-destructive", unchecked: "bg-muted text-muted-foreground" };

export default function ViewingNoteScreen() {
  const { id, title, place, date } = useLocalSearchParams<{ id: string; title?: string; place?: string; date?: string }>();
  const router = useRouter();
  const colors = useThemeColors();
  const insets = useSafeAreaInsets();
  const toast = useToast();
  const [checks, setChecks] = useState<Record<string, Mark>>({});
  const [notes, setNotes] = useState("");
  const [existing, setExisting] = useState(false);

  useEffect(() => {
    void readNotes().then((all) => {
      const saved = all[id];
      if (!saved) return;
      setChecks(saved.checks);
      setNotes(saved.notes);
      setExisting(true);
    });
  }, [id]);

  const save = () => {
    const note = { id, title: title ?? "Viewing", place: place ?? "", date: date ?? "", checks, notes: notes.trim() };
    // Saving an empty notebook page removes it rather than keeping a blank one.
    const work = isEmptyNote(note) ? deleteNote(id) : saveNote(note);
    void work.then(() => {
      toast.show({ message: isEmptyNote(note) ? "Notes cleared" : "Notes saved on this phone" });
      router.back();
    });
  };

  return (
    <KeyboardAvoidingView style={{ flex: 1, backgroundColor: colors.background }} behavior={Platform.OS === "ios" ? "padding" : "height"}>
      <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={{ ...readable, padding: space.margin, paddingBottom: space.group, gap: space.item }}>
        {title ? (
          <View>
            <Text className="text-[17px] font-semibold">{title}</Text>
            {place || date ? <Text className="text-[13px] text-muted-foreground">{[place, date].filter(Boolean).join(" · ")}</Text> : null}
          </View>
        ) : null}
        <Text className="text-[13px] text-muted-foreground">Private to you. These notes stay on this phone and are never shown to the lister.</Text>

        <Text accessibilityRole="header" className="pt-stack text-[17px] font-semibold">
          What you checked
        </Text>
        <View>
          {viewingChecks.map((check, index) => {
            const mark = checks[check.id] ?? "unchecked";
            return (
              <Pressable
                key={check.id}
                accessibilityRole="button"
                accessibilityLabel={`${check.label}: ${markLabel(mark)}`}
                accessibilityHint="Changes between good, concern and not checked"
                onPress={() => {
                  tick();
                  setChecks((current) => ({ ...current, [check.id]: nextMark(current[check.id]) }));
                }}
                className="min-h-[52px] flex-row items-center gap-item active:opacity-70"
                style={{ borderBottomWidth: index === viewingChecks.length - 1 ? 0 : hairline, borderBottomColor: colors.border }}
              >
                <Text className="flex-1 text-[17px]">{check.label}</Text>
                <View className={cn("rounded-full px-item py-[4px]", markTone[mark].split(" ")[0])}>
                  <Text className={cn("text-[13px] font-semibold", markTone[mark].split(" ")[1])}>{markLabel(mark)}</Text>
                </View>
              </Pressable>
            );
          })}
        </View>

        <Text accessibilityRole="header" className="pt-stack text-[17px] font-semibold">
          Your notes
        </Text>
        <TextInput
          value={notes}
          onChangeText={setNotes}
          placeholder="What you liked, what worried you, what the caretaker said"
          placeholderTextColor={colors.mutedForeground}
          accessibilityLabel="Your notes"
          multiline
          maxLength={2000}
          textAlignVertical="top"
          className="min-h-[140px] rounded-control bg-input p-item text-[17px] text-foreground"
        />
      </ScrollView>
      <View className="gap-stack bg-background px-margin pt-item" style={{ paddingBottom: insets.bottom + space.item }}>
        <Button onPress={save}>Save notes</Button>
        {existing ? (
          <Button
            variant="ghost"
            onPress={() => {
              void deleteNote(id).then(() => {
                toast.show({ message: "Notes deleted" });
                router.back();
              });
            }}
          >
            Delete notes
          </Button>
        ) : null}
      </View>
    </KeyboardAvoidingView>
  );
}
