import { Route, Routes } from 'react-router-dom';
import { Layout } from './layout';
import { AdminPage } from './admin';
import { Home } from './home';
import { Catalogue, LegalPage, NotFound, ProductPage } from './shop';

export function StoreRoutes() {
  return <Routes><Route path="admin" element={<AdminPage />} /><Route element={<Layout />}>
    <Route index element={<Home />} />
    <Route path="boutique" element={<Catalogue />} />
    <Route path="collection/:category" element={<Catalogue />} />
    <Route path="produit/:slug" element={<ProductPage />} />
    <Route path="mentions-legales" element={<LegalPage />} />
    <Route path="confidentialite" element={<LegalPage privacy />} />
    <Route path="*" element={<NotFound />} />
  </Route></Routes>;
}
