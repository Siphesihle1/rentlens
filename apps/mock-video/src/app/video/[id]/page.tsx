import { redirect } from "next/navigation";
import { getVideoPost } from "@rentlens/mock-data";

export default async function VideoPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const post = getVideoPost(id);
  redirect(post ? `/?v=${encodeURIComponent(post.id)}` : "/");
}
