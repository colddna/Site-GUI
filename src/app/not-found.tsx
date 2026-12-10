import Link from "next/link";
import { EmptyState } from "@/components/viewer/EmptyState";

export default function NotFound() {
  return (
    <EmptyState title="Document not found">
      It may have been renamed or removed. <Link href="/">Go to the first document</Link>.
    </EmptyState>
  );
}
