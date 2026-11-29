import { ArrowLeft } from "lucide-react";
import { Button } from "@/components/ui/button";
import { DESKTOP_PLAN_NOTICE } from "@/lib/desktopMode";
import { translate, useLanguage } from "@/lib/language";

export default function DesktopPlanNotice({ onClose }: { onClose?: () => void }) {
  useLanguage();
  return <div className="bg-background px-6 pt-safe pb-8">
    {onClose && <Button variant="ghost" size="icon" aria-label={translate("Back")} onClick={onClose}><ArrowLeft /></Button>}
    <p className="text-sm text-muted-foreground mt-4">{translate(DESKTOP_PLAN_NOTICE)}</p>
  </div>;
}