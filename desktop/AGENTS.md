# Desktop wrapper rules

- Keep Tauri v2 as a hosted-site wrapper with its existing application identifier and storage origin; switching engines or origins can disconnect existing desktop sessions.
- Keep the minimum content width above the website desktop breakpoint; smaller desktop windows must not enter the mobile signup/purchase flow.
- Keep paid tools and phone linking in the published website, not duplicate wrapper logic; website updates and installer updates have separate release steps.
- Do not bundle private secrets or signing credentials; desktop downloads are inspectable by recipients.
