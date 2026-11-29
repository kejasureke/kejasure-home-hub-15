export type WorkspaceSection = "listings" | "inbox" | "calendar" | "performance";
export const workspaceSections = [
  { id: "workspace-listings", section: "listings", label: "Listings" },
  { id: "workspace-inbox", section: "inbox", label: "Inbox" },
  { id: "workspace-calendar", section: "calendar", label: "Calendar" },
  { id: "workspace-reports", section: "performance", label: "Reports" },
] as const;
export const isWorkspaceTab = (tab: string) => tab === "dashboard" || workspaceSections.some(s => s.id === tab);
export const workspaceSection = (tab: string): WorkspaceSection => workspaceSections.find(s => s.id === tab)?.section ?? "listings";
export const workspaceTab = (section: WorkspaceSection) => workspaceSections.find(s => s.section === section)?.id ?? "workspace-listings";