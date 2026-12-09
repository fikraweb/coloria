import { StoreProvider, useStore } from './store';
import { useEffect, useRef, useState } from 'react';
import { ArrowUpRight, ChevronDown, Instagram, Menu, MessageCircle, Search, Sparkles, X } from 'lucide-react';
import { Link, NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom';
import { categories, whatsappLink } from './data';
import { CartButton, CartProvider } from './cart';

export const categoryUrl = (slug: string) => `/collection/${slug}`;
export const productUrl = (slug: string) => `/produit/${slug}`;

export function WhatsApp({ product, variation, icon = false }: { product?: string; variation?: string; icon?: boolean }) {
  const { settings } = useStore();
  return <a className={icon ? 'icon-button' : 'button button-wine'} href={whatsappLink(settings.whatsapp, product, variation)} target="_blank" rel="noopener noreferrer" aria-label={icon ? 'Contacter COLORIA sur WhatsApp' : undefined}>
    <MessageCircle size={icon ? 20 : 18} />{!icon && (product ? 'Se renseigner sur WhatsApp' : 'Nous contacter sur WhatsApp')}
  </a>;
}

function Header() {
  const { settings } = useStore();
  const [menu, setMenu] = useState(false);
  const [search, setSearch] = useState(false);
  const [query, setQuery] = useState('');
  const searchInput = useRef<HTMLInputElement>(null);
  const searchButton = useRef<HTMLButtonElement>(null);
  const menuTrigger = useRef<HTMLButtonElement | null>(null);
  const categoryMenu = useRef<HTMLDialogElement>(null);
  const navigate = useNavigate();
  const location = useLocation();
  useEffect(() => { categoryMenu.current?.close(); setSearch(false); }, [location]);
  useEffect(() => { if (search) searchInput.current?.focus(); }, [search]);

  function openCategories(trigger: HTMLButtonElement) {
    menuTrigger.current = trigger;
    setSearch(false);
    categoryMenu.current?.showModal();
    setMenu(true);
  }

  return <header className="site-header" onKeyDown={event => {
    if (event.key !== 'Escape') return;
    if (search) { setSearch(false); searchButton.current?.focus(); }
  }}>
    <div className="announcement">
      <span><Sparkles size={15} aria-hidden="true" /> {settings.announcement} <span aria-label="Maroc">🇲🇦</span></span>
      <a href={settings.instagram} className="announcement-social" target="_blank" rel="noopener noreferrer" aria-label="Instagram"><Instagram size={17} /></a>
    </div>
    <div className="masthead wrap">
      <button className="icon-button menu-toggle" type="button" onClick={event => openCategories(event.currentTarget)} aria-expanded={menu} aria-haspopup="dialog" aria-controls="category-menu" aria-label="Ouvrir le menu"><Menu size={23} /></button>
      <Link className="header-brand" to="/" aria-label="COLORIA, accueil">
        <img src="/images/logo-mark.webp" alt="" width="52" height="73" />
        <span><strong>COLORIA</strong><small>Vente de matériel de Beaux-Arts</small></span>
      </Link>
      <nav className="header-nav" aria-label="Liens du site">
        <NavLink to="/" end>Accueil</NavLink>
        <button type="button" onClick={event => openCategories(event.currentTarget)} aria-expanded={menu} aria-haspopup="dialog" aria-controls="category-menu">Boutique <ChevronDown size={14} /></button>
        <Link to={categoryUrl('packs-coloria')}>Nos Packs</Link>
        <Link to="/#a-propos">À propos</Link>
        <Link to="/#inspirations">Blog & Inspirations</Link>
        <Link to="/#contact">Contact</Link>
      </nav>
      <div className="header-actions">
        <button ref={searchButton} className="icon-button" type="button" aria-label="Rechercher" aria-expanded={search} aria-controls="header-search" onClick={() => setSearch(!search)}>{search ? <X size={21} /> : <Search size={22} />}</button>
        <a className="header-contact" href={whatsappLink(settings.whatsapp)} target="_blank" rel="noopener noreferrer" aria-label="Contact WhatsApp"><MessageCircle size={18} /><span>Contact WhatsApp</span></a>
        <CartButton />
      </div>
    </div>
    <dialog ref={categoryMenu} id="category-menu" className="category-menu" aria-labelledby="category-menu-title" onClose={() => {
      setMenu(false);
      menuTrigger.current?.focus({ preventScroll: true });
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
  const { settings } = useStore();
  return <footer className="site-footer" id="contact">
    <div className="wrap footer-grid">
      <div><Link className="footer-brand" to="/" aria-label="COLORIA, accueil"><img src="/images/logo-coloria-footer.webp" alt="" width="360" height="360" loading="lazy" /><small>Vente de matériel de Beaux-Arts</small></Link><p>Matériel de dessin et de peinture à Tanger. Livraison partout au Maroc.</p></div>
      <div><h2 className="small-label">Les collections</h2><ul className="footer-categories">{categories.map(category => <li key={category.slug}><Link to={categoryUrl(category.slug)}>{category.name}</Link></li>)}</ul></div>
      <div><h2 className="small-label">Contact</h2><p>{settings.location}</p><a href={whatsappLink(settings.whatsapp)} target="_blank" rel="noopener noreferrer"><MessageCircle size={16} /> WhatsApp</a><a href={settings.instagram} target="_blank" rel="noopener noreferrer"><Instagram size={16} /> Instagram</a></div>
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
  return <StoreProvider><CartProvider><a href="#contenu" className="skip-link">Aller au contenu</a><Header /><main id="contenu" tabIndex={-1}><Outlet /></main><Footer /></CartProvider></StoreProvider>;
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
