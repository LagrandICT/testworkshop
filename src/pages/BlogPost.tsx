import type { ReactNode } from 'react';
import { Link, useParams } from 'react-router-dom';
import { posts, type BlogPart } from '../blog.ts';
import { copy } from '../copy.ts';
import { usePageTitle } from '../page-title.ts';

function paragraphs(body: BlogPart[]): ReactNode[][] {
  const result: ReactNode[][] = [[]];
  body.forEach((part, i) => {
    if (part.kind === 'break') result.push([]);
    else if (part.kind === 'text') result[result.length - 1].push(part.text);
    else result[result.length - 1].push(<Link key={i} to={`/product/${part.productId}`}>{part.text}</Link>);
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
      </p>
    </article>
  );
}
