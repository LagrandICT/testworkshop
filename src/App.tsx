import { HashRouter, Route, Routes } from 'react-router-dom';
import { BasketProvider, useBasket } from './basket-context.tsx';
import { Footer } from './components/Footer.tsx';
import { Header } from './components/Header.tsx';
import { Notice } from './components/Notice.tsx';
import { copy } from './copy.ts';
import { Basket } from './pages/Basket.tsx';
import { Catalogue } from './pages/Catalogue.tsx';
import { ProductPage } from './pages/ProductPage.tsx';
import { SearchPage } from './pages/SearchPage.tsx';

function Layout() {
  const { recovered } = useBasket();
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
          <Route path="/bezorging" element={<p>{copy.deliveryComing}</p>} />
          <Route path="*" element={<p>{copy.notFound}</p>} />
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
