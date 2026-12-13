import { getAllPosts } from '@/lib/blog';
import HomeEntry from '@/components/Home/HomeEntry';

export default function Page() {
  const guidePosts = getAllPosts().filter((post) => post.itineraryDays > 0);
  return <HomeEntry guidePosts={guidePosts} />;
}
