import { useEffect, useState } from "react";
import { Ban } from "lucide-react";
import { myBlocks, unblockUser } from "@/lib/blocks";
import { translate } from "@/lib/language";

const BlockedUsersList = () => {
  const [list, setList] = useState<{ blocked_id: string; created_at: string }[]>([]);
  useEffect(() => { void myBlocks().then(setList); }, []);
  if (!list.length) return <p className="p-4 text-[11px] text-muted-foreground">{translate("You haven't blocked anyone.")}</p>;
  return (
    <>
      {list.map((b, i) => (
        <div key={b.blocked_id} className="flex items-center gap-3 p-4">
          <Ban className="w-4 h-4 text-destructive" />
          <div className="flex-1"><p className="text-sm font-semibold">{translate("Blocked user")} {i + 1}</p>
            <p className="text-[11px] text-muted-foreground">{new Date(b.created_at).toLocaleDateString()}</p></div>
          <button onClick={async () => { await unblockUser(b.blocked_id); setList((l) => l.filter((x) => x.blocked_id !== b.blocked_id)); }} className="text-xs font-semibold text-primary">{translate("Unblock")}</button>
        </div>
      ))}
    </>
  );
};
export default BlockedUsersList;
