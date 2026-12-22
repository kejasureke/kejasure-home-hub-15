import AsyncStorage from "@react-native-async-storage/async-storage";

import type { ViewingNote } from "./viewing-notes";

// Small private records kept on this phone only: viewing notes and move-in checklists.
const NOTES = "kejasure.viewing-notes";
const MOVE_IN = "kejasure.move-in";

async function read<T>(key: string, fallback: T): Promise<T> {
  try {
    const raw = await AsyncStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : fallback;
  } catch {
    return fallback;
  }
}

export const readNotes = () => read<Record<string, ViewingNote>>(NOTES, {});

export async function saveNote(note: ViewingNote): Promise<void> {
  const all = await readNotes();
  await AsyncStorage.setItem(NOTES, JSON.stringify({ ...all, [note.id]: note }));
}

export async function deleteNote(id: string): Promise<void> {
  const all = await readNotes();
  delete all[id];
  await AsyncStorage.setItem(NOTES, JSON.stringify(all));
}

export async function readMoveIn(id: string): Promise<string[]> {
  const all = await read<Record<string, string[]>>(MOVE_IN, {});
  return Array.isArray(all[id]) ? all[id] : [];
}

export async function saveMoveIn(id: string, done: string[]): Promise<void> {
  const all = await read<Record<string, string[]>>(MOVE_IN, {});
  await AsyncStorage.setItem(MOVE_IN, JSON.stringify({ ...all, [id]: done }));
}
