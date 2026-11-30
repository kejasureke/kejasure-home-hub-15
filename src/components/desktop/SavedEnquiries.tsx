import type { WorkspaceRequest } from "@/hooks/useDesktopWorkspace";
import { translate } from "@/lib/language";

export default function SavedEnquiries({ requests }: { requests: WorkspaceRequest[] }) {
  return <section className="mt-6"><h2 className="font-semibold mb-3">{translate("Enquiries")}</h2>
    {!requests.length ? <p className="text-sm text-muted-foreground">{translate("No enquiries saved on this computer.")}</p> :
      <div className="divide-y divide-border">{requests.map(request => <article key={request.id} className="py-4 grid gap-2 sm:grid-cols-2">
        <div><p className="font-medium break-words">{request.listing_title}</p><p className="text-sm text-muted-foreground">{request.guest_name}</p></div>
        <div className="text-sm sm:text-right"><p>{translate(request.status)}</p><time dateTime={request.created_at} className="text-muted-foreground">{new Date(request.created_at).toLocaleString("en-KE")}</time></div>
      </article>)}</div>}
  </section>;
}