import { createFileRoute } from "@tanstack/react-router";
import LegalPage from "@/pages/LegalPage";
export const Route = createFileRoute("/delete-account")({ component: () => <LegalPage document="delete-account" /> });
