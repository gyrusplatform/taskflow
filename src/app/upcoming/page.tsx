import type { Metadata } from "next";
import { UpcomingView } from "@/components/views/upcoming";

export const metadata: Metadata = { title: "Upcoming" };

export default function Page() {
  return <UpcomingView />;
}
