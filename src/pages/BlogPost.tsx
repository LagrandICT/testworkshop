import type { ReactNode } from 'react';
import { Link, useParams } from 'react-router-dom';
import { posts, type BlogPart } from '../blog.ts';
import { copy } from '../copy.ts';
import { usePageTitle } from '../page-title.ts';

function paragraphs(body: BlogPart[]): ReactNode[][] {
  const result: ReactNode[][] = [[]];
  body.forEach((part, i) => {
    if (part.kind === 'product') {
      result[result.length - 1].push(<Link key={i} to={`/product/${part.productId}`}>{part.text}</Link>);
      return;
    }
    part.text.split('\n\n').forEach((piece, j) => {
      if (j > 0) result.push([]);
      if (piece) result[result.length - 1].push(piece);
    });
  });
  return result;
}

export function BlogPost() {
  const { id = '' } = useParams();
  const post = posts.find((p) => p.id === id);
  usePageTitle(post ? post.title : copy.notFound);
  if (!post) return <p>{copy.notFound}</p>;
  return (
    <article>
      <h1>{post.title}</h1>
      <p>{post.intro}</p>
      <div data-testid="blog-body">
        {paragraphs(post.body).map((content, i) => (
          <p key={i}>{content}</p>
        ))}
      </div>
      <p>
        <Link to="/blog">{copy.backToBlog}</Link>
        <span aria-hidden="true"> | </span>
        <Link to="/">{copy.blogToShop}</Link>
      </p>
    </article>
  );
}
