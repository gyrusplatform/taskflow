import type { Metadata } from "next";
import { BoardView } from "@/components/views/board";

export const metadata: Metadata = { title: "Board" };

export default function Page() {
  return <BoardView />;
}
