import { Link } from 'react-router-dom';
import { posts } from '../blog.ts';
import { copy } from '../copy.ts';
import { usePageTitle } from '../page-title.ts';

export function Blog() {
  usePageTitle(copy.blogTitle);
  return (
    <section>
      <h1>{copy.blogTitle}</h1>
      {posts.map((post) => (
        <article key={post.id}>
          <h2>
            <Link to={`/blog/${post.id}`}>{post.title}</Link>
          </h2>
          <p>{post.intro}</p>
        </article>
      ))}
    </section>
  );
}
