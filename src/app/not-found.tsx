import Link from "next/link";
import { Empty } from "@/components/page";

export default function NotFound() {
  return (
    <Empty icon="search" title="This page does not exist">
      <p>The address may be mistyped.</p>
      <Link href="/" className="btn mt-4">
        Go to Today
      </Link>
    </Empty>
  );
}
