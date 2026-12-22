import { createFileRoute } from "@tanstack/react-router";
import Index from "@/pages/Index";
export const Route = createFileRoute("/listing/$id")({ ssr: false, component: Index });
