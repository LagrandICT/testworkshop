import { useEffect, useRef } from 'react';
import { HashRouter, Route, Routes, useLocation } from 'react-router-dom';
import { BasketProvider, useBasket } from './basket-context.tsx';
import { Footer } from './components/Footer.tsx';
import { Header } from './components/Header.tsx';
import { Notice } from './components/Notice.tsx';
import { copy } from './copy.ts';
import { usePageTitle } from './page-title.ts';
import { Basket } from './pages/Basket.tsx';
import { Bank } from './pages/Bank.tsx';
import { Blog } from './pages/Blog.tsx';
import { BlogPost } from './pages/BlogPost.tsx';
import { Catalogue } from './pages/Catalogue.tsx';
import { Confirmation } from './pages/Confirmation.tsx';
import { Contact } from './pages/Contact.tsx';
import { Delivery } from './pages/Delivery.tsx';
import { Orders } from './pages/Orders.tsx';
import { ProductPage } from './pages/ProductPage.tsx';
import { Review } from './pages/Review.tsx';
import { SearchPage } from './pages/SearchPage.tsx';

function NotFound() {
  usePageTitle(copy.notFound);
  return <p>{copy.notFound}</p>;
}

function Layout() {
  const { recovered } = useBasket();
  const { pathname } = useLocation();
  const first = useRef(true);

  useEffect(() => {
    if (first.current) {
      first.current = false;
      return;
    }
    window.scrollTo(0, 0);
    document.getElementById('main')?.focus({ preventScroll: true });
  }, [pathname]);

  return (
    <>
      <button type="button" className="skip-link" onClick={() => document.getElementById('main')?.focus()}>
        {copy.skipToContent}
      </button>
      <Header />
      <main id="main" tabIndex={-1}>
        {recovered && <Notice>{copy.recovered}</Notice>}
        <Routes>
          <Route path="/" element={<Catalogue />} />
          <Route path="/product/:id" element={<ProductPage />} />
          <Route path="/zoeken" element={<SearchPage />} />
          <Route path="/mandje" element={<Basket />} />
          <Route path="/bezorging" element={<Delivery />} />
          <Route path="/betalen" element={<Review />} />
          <Route path="/bank/:orderId" element={<Bank />} />
          <Route path="/bevestiging/:orderId" element={<Confirmation />} />
          <Route path="/bestellingen" element={<Orders />} />
          <Route path="/blog" element={<Blog />} />
          <Route path="/blog/:id" element={<BlogPost />} />
          <Route path="/contact" element={<Contact />} />
          <Route path="*" element={<NotFound />} />
        </Routes>
      </main>
      <Footer />
    </>
  );
}

export function App() {
  return (
    <HashRouter>
      <BasketProvider>
        <Layout />
      </BasketProvider>
    </HashRouter>
  );
}
