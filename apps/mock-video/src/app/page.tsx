import { queryVideoPosts } from "@rentlens/mock-data";
import { VideoFeed } from "@/components/video-feed";

export default function HomePage() {
  const { data } = queryVideoPosts({ page: 1, pageSize: 20 });
  return <VideoFeed initialPosts={data} />;
}
