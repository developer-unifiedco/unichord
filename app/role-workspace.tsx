"use client";
import { useSyncExternalStore } from "react";
import { readSchools, seedSchools, subscribeSchools } from "./school-data";
import {
  baseCampus,
  readCampus,
  subscribeCampus,
} from "./school-admin/records";
import { Moon, Sun } from "./icons";
import { switchWorkspaceTheme } from "./workspace-theme";

const noop = () => () => {},
  ready = () => true,
  notReady = () => false,
  serverSchools = () => seedSchools;
export function useCampusWorkspace(schoolId: string) {
  const schools = useSyncExternalStore(
    subscribeSchools,
    readSchools,
    serverSchools,
  );
  const campus = useSyncExternalStore(
    subscribeCampus,
    () => readCampus(schoolId),
    () => baseCampus(schoolId),
  );
  const mounted = useSyncExternalStore(noop, ready, notReady);
  return { school: schools.find((s) => s.id === schoolId), campus, mounted };
}
const listenHash = (cb: () => void) => {
  window.addEventListener("hashchange", cb);
  return () => window.removeEventListener("hashchange", cb);
};
export const useWorkspaceRoute = () =>
  useSyncExternalStore(
    listenHash,
    () => location.hash.slice(1) || "overview",
    () => "overview",
  );
export function AppearanceButtons({
  theme,
  setTheme,
  notify,
}: {
  theme: string;
  setTheme: (s: string) => void;
  notify: (s: string) => void;
}) {
  return [
    { v: "light", Icon: Sun },
    { v: "dark", Icon: Moon },
  ].map(({ v, Icon }) => (
    <button
      key={v}
      title={v === "light" ? "Light mode" : "Dark mode"}
      aria-label={v === "light" ? "Light mode" : "Dark mode"}
      aria-pressed={theme === v}
      onClick={(e) => switchWorkspaceTheme(v, e, setTheme, notify)}
    >
      <Icon size={19} />
    </button>
  ));
}
