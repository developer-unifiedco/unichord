"use client";
import Image from "next/image";
import {
  ChevronDown,
  CircleHelp,
  Command,
  LayoutGrid,
  ListFilter,
  Search,
} from "./icons";
import type { ReactNode } from "react";
export type WorkspaceSection = {
  id: string;
  label: string;
  icon: typeof LayoutGrid;
};
export function WorkspaceChrome({
  schoolName,
  person,
  role,
  profileLabel,
  workspace,
  active,
  sections,
  themeButtons,
  extraTool,
  search,
  help,
  profile,
}: {
  schoolName: string;
  person: string;
  role: string;
  profileLabel: string;
  workspace: string;
  active: string;
  sections: readonly WorkspaceSection[];
  themeButtons: ReactNode;
  extraTool?: ReactNode;
  search: () => void;
  help: () => void;
  profile: () => void;
}) {
  return (
    <>
      <a
        className="skip"
        href="#workspace"
        onClick={(e) => {
          e.preventDefault();
          document.getElementById("workspace")?.focus();
        }}
      >
        Skip to content
      </a>
      <header>
        <a href="#overview" className="brand">
          <Image src="/unichord.svg" width={42} height={42} alt="" />
          <b>UniChord</b>
        </a>
        <span className="campus-school">{schoolName}</span>
        <div className="header-right">
          <div className="tools">
            <button
              aria-label={"Search " + workspace.toLowerCase()}
              onClick={search}
            >
              <span className="desktop-search">
                <Search />
              </span>
              <span className="mobile-menu">
                <ListFilter />
              </span>
            </button>
            {extraTool}
            <button aria-label={workspace + " information"} onClick={help}>
              <CircleHelp />
            </button>
          </div>
          <button
            className="profile"
            aria-label={profileLabel}
            onClick={profile}
          >
            <i className="campus-avatar">
              {person
                .split(/\s+/)
                .map((n) => n[0])
                .slice(0, 2)
                .join("")}
            </i>
            <span>
              <b>{person}</b>
              <small>{role}</small>
            </span>
            <ChevronDown size={14} />
          </button>
        </div>
      </header>
      <aside className="rail" aria-label="Workspace tools">
        <div className="rail-group themes">{themeButtons}</div>
        <nav className="rail-group rail-nav" aria-label={workspace}>
          {sections.map(({ id, label, icon: Icon }) => (
            <a
              key={id}
              href={"#" + id}
              title={label}
              aria-label={label}
              aria-current={id === active ? "page" : undefined}
            >
              <Icon size={18} />
            </a>
          ))}
        </nav>
        <div className="rail-group">
          <button
            title="Command search"
            aria-label="Open command search"
            onClick={search}
          >
            <Command size={17} />
          </button>
        </div>
      </aside>
    </>
  );
}
