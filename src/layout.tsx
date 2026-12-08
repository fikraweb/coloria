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
  const navigate = useNavigate();
  const location = useLocation();
  useEffect(() => { setMenu(false); setSearch(false); }, [location]);
  useEffect(() => { if (search) searchInput.current?.focus(); }, [search]);

  return <header className="site-header" onKeyDown={event => {
    if (event.key !== 'Escape') return;
    if (search) { setSearch(false); searchButton.current?.focus(); }
    if (menu) { setMenu(false); menuButton.current?.focus(); }
  }}>
    <div className="announcement">{brand.announcement}</div>
    <div className="masthead wrap">
      <button ref={menuButton} className="icon-button menu-toggle" type="button" onClick={() => { setMenu(!menu); setSearch(false); }} aria-expanded={menu} aria-controls="main-navigation" aria-label={menu ? 'Fermer le menu' : 'Ouvrir le menu'}>{menu ? <X size={23} /> : <Menu size={23} />}</button>
      <Link className="masthead-shop small-label" to="/boutique">La boutique <ArrowUpRight size={13} /></Link>
      <Link className="wordmark" to="/" aria-label="COLORIA, accueil">COLORIA<span>.</span></Link>
      <div className="header-actions">
        <button ref={searchButton} className="icon-button" type="button" aria-label="Rechercher" aria-expanded={search} aria-controls="header-search" onClick={() => { setSearch(!search); setMenu(false); }}>{search ? <X size={21} /> : <Search size={20} />}</button>
        <WhatsApp icon />
      </div>
    </div>
    <nav id="main-navigation" className={`main-nav ${menu ? 'is-open' : ''}`} aria-label="Navigation principale">
      <div className="wrap">
        <NavLink className="mobile-shop" to="/boutique">La boutique</NavLink>
        {categories.map(category => <NavLink to={categoryUrl(category.slug)} key={category.slug}>{category.name}</NavLink>)}
      </div>
    </nav>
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
      <div><Link className="footer-brand" to="/" aria-label="COLORIA, accueil"><img src="/images/logo-coloria.webp" alt="Logo COLORIA" width="360" height="340" loading="lazy" /></Link><p>Matériel de dessin et de peinture. Une boutique marocaine pour celles et ceux qui créent.</p></div>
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
