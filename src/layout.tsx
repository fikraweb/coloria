import { useEffect, useRef, useState } from 'react';
import { ArrowUpRight, Instagram, Menu, MessageCircle, Search, X } from 'lucide-react';
import { Link, NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom';
import { brand, categories, whatsappLink } from './data';

export const categoryUrl = (slug: string) => `/collection/${slug}`;
export const productUrl = (slug: string) => `/produit/${slug}`;

export function WhatsApp({ product, variation, icon = false }: { product?: string; variation?: string; icon?: boolean }) {
  return <a className={icon ? 'icon-button' : 'button button-wine'} href={whatsappLink(product, variation)} target="_blank" rel="noopener noreferrer" aria-label={icon ? 'Contacter COLORIA sur WhatsApp' : undefined}>
    <MessageCircle size={icon ? 20 : 18} />{!icon && (product ? 'Se renseigner sur WhatsApp' : 'Nous contacter sur WhatsApp')}
  </a>;
}

function Header() {
  const [menu, setMenu] = useState(false);
  const [search, setSearch] = useState(false);
  const [query, setQuery] = useState('');
  const searchInput = useRef<HTMLInputElement>(null);
  const searchButton = useRef<HTMLButtonElement>(null);
  const menuButton = useRef<HTMLButtonElement>(null);
  const categoryMenu = useRef<HTMLDialogElement>(null);
  const navigate = useNavigate();
  const location = useLocation();
  useEffect(() => { categoryMenu.current?.close(); setSearch(false); }, [location]);
  useEffect(() => { if (search) searchInput.current?.focus(); }, [search]);

  return <header className="site-header" onKeyDown={event => {
    if (event.key !== 'Escape') return;
    if (search) { setSearch(false); searchButton.current?.focus(); }
  }}>
    <div className="announcement">{brand.announcement}</div>
    <div className="masthead wrap">
      <button ref={menuButton} className="icon-button menu-toggle" type="button" onClick={() => {
        setSearch(false);
        categoryMenu.current?.showModal();
        setMenu(true);
      }} aria-expanded={menu} aria-haspopup="dialog" aria-controls="category-menu" aria-label="Ouvrir le menu"><Menu size={23} /><span>Catégories</span></button>
      <Link className="wordmark" to="/" aria-label="COLORIA, accueil">COLORIA<span>.</span></Link>
      <div className="header-actions">
        <button ref={searchButton} className="icon-button" type="button" aria-label="Rechercher" aria-expanded={search} aria-controls="header-search" onClick={() => { setSearch(!search); }}>{search ? <X size={21} /> : <Search size={20} />}</button>
        <WhatsApp icon />
      </div>
    </div>
    <dialog ref={categoryMenu} id="category-menu" className="category-menu" aria-labelledby="category-menu-title" onClose={() => {
      setMenu(false);
      menuButton.current?.focus({ preventScroll: true });
    }} onClick={event => {
      if (event.target === event.currentTarget) categoryMenu.current?.close();
    }}>
      <div className="category-menu-panel">
        <div className="category-menu-heading">
          <h2 id="category-menu-title">Les collections</h2>
          <button className="icon-button" type="button" onClick={() => categoryMenu.current?.close()} aria-label="Fermer le menu" autoFocus><X size={23} /></button>
        </div>
        <nav id="main-navigation" aria-label="Navigation principale">
          {categories.map(category => <NavLink to={categoryUrl(category.slug)} key={category.slug}>{category.name}<ArrowUpRight size={16} aria-hidden="true" /></NavLink>)}
        </nav>
        <Link className="button button-wine" to="/boutique">Voir toute la boutique <ArrowUpRight size={17} /></Link>
      </div>
    </dialog>
    <div id="header-search" className="search-panel" hidden={!search}>
      <form className="wrap" role="search" onSubmit={event => {
        event.preventDefault();
        const term = query.trim();
        navigate(term ? `/boutique?q=${encodeURIComponent(term)}` : '/boutique');
        setSearch(false);
      }}>
        <label htmlFor="site-search">Rechercher dans la boutique</label>
        <div className="search-row"><input ref={searchInput} id="site-search" type="search" value={query} placeholder="Aquarelle, pinceaux, graphite…" onChange={event => setQuery(event.target.value)} /><button className="button button-wine">Rechercher</button></div>
      </form>
    </div>
  </header>;
}

function Footer() {
  return <footer className="site-footer">
    <div className="wrap footer-grid">
      <div><Link className="footer-brand" to="/" aria-label="COLORIA, accueil"><img src="/images/logo-coloria.webp" alt="Logo COLORIA" width="360" height="340" loading="lazy" /></Link><p>Matériel de dessin et de peinture à Tanger. Livraison partout au Maroc.</p></div>
      <div><h2 className="small-label">Les collections</h2><ul className="footer-categories">{categories.map(category => <li key={category.slug}><Link to={categoryUrl(category.slug)}>{category.name}</Link></li>)}</ul></div>
      <div><h2 className="small-label">Contact</h2><p>{brand.location}</p><a href={whatsappLink()} target="_blank" rel="noopener noreferrer"><MessageCircle size={16} /> WhatsApp</a><a href={brand.instagram} target="_blank" rel="noopener noreferrer"><Instagram size={16} /> Instagram</a>{brand.contactPlaceholder && <p className="contact-note">Coordonnées de démonstration</p>}</div>
    </div>
    <div className="wrap footer-bottom"><span>© {new Date().getFullYear()} COLORIA</span><Link to="/mentions-legales">Mentions légales</Link><Link to="/confidentialite">Confidentialité</Link></div>
  </footer>;
}

export function Layout() {
  const { pathname, hash } = useLocation();
  useEffect(() => {
    if (hash) document.getElementById(hash.slice(1))?.scrollIntoView();
    else window.scrollTo({ top: 0, behavior: 'instant' });
  }, [pathname, hash]);
  return <><a href="#contenu" className="skip-link">Aller au contenu</a><Header /><main id="contenu" tabIndex={-1}><Outlet /></main><Footer /></>;
}

export function PageMeta({ title, description, image, type = 'website' }: { title: string; description: string; image?: string; type?: string }) {
  const { pathname } = useLocation();
  useEffect(() => {
    document.title = title;
    document.querySelector('meta[name="description"]')?.setAttribute('content', description);
    for (const [key, value] of Object.entries({ title, description, type, image: new URL(image ?? '/images/hero.webp', location.origin).href, url: new URL(pathname, location.origin).href })) {
      let element = document.querySelector(`meta[property="og:${key}"]`);
      if (!element) { element = document.createElement('meta'); element.setAttribute('property', `og:${key}`); document.head.append(element); }
      element.setAttribute('content', value);
    }
  }, [title, description, image, pathname, type]);
  return null;
}
