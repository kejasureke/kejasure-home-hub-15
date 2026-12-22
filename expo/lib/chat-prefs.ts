import AsyncStorage from "@react-native-async-storage/async-storage";
import { useSyncExternalStore } from "react";

/** Chats set aside or marked unread on this phone; neither changes anything for the other person. */
export interface ChatPrefs {
  archived: readonly string[];
  unread: readonly string[];
}

const KEY = "kejasure.chat-prefs";
let prefs: ChatPrefs = { archived: [], unread: [] };
let loaded = false;
const listeners = new Set<() => void>();

function load() {
  if (loaded) return;
  loaded = true;
  AsyncStorage.getItem(KEY)
    .then((raw) => {
      if (!raw) return;
      const saved = JSON.parse(raw) as Partial<ChatPrefs>;
      prefs = { archived: Array.isArray(saved.archived) ? saved.archived : [], unread: Array.isArray(saved.unread) ? saved.unread : [] };
      listeners.forEach((listener) => listener());
    })
    .catch(() => undefined);
}

function write(next: ChatPrefs) {
  prefs = next;
  listeners.forEach((listener) => listener());
  void AsyncStorage.setItem(KEY, JSON.stringify(next));
}

const toggled = (list: readonly string[], id: string, on: boolean) => (on ? [id, ...list.filter((x) => x !== id)] : list.filter((x) => x !== id));

export function setArchived(id: string, on: boolean) {
  write({ ...prefs, archived: toggled(prefs.archived, id, on) });
}

export function setMarkedUnread(id: string, on: boolean) {
  write({ ...prefs, unread: toggled(prefs.unread, id, on) });
}

export function useChatPrefs(): ChatPrefs {
  return useSyncExternalStore(
    (listener) => {
      load();
      listeners.add(listener);
      return () => {
        listeners.delete(listener);
      };
    },
    () => prefs,
    () => prefs,
  );
}
