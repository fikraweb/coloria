import { useEffect, useRef, useState, type FormEvent } from 'react';
import { createPortal, flushSync } from 'react-dom';
import { ArrowUpRight, Boxes, ClipboardList, Image as ImageIcon, LogOut, Menu, MapPin, Phone, MessageSquare, Package, PencilLine, Plus, Printer, RefreshCw, Settings, Shield, Tag, X } from 'lucide-react';
import qrcode from 'qrcode-generator';
import { Link } from 'react-router-dom';
import { brand, categories, categoryFor, priceLabel, type Product } from './data';
import { api } from './store';
import { maxImageBytes, maxProductImages, orderStatuses, type AdminReview, type OrderStatus, type StoreData, type StoreOrder, type StoreSettings } from './store-types';

const tabs = [
  { id: 'commandes', label: 'Commandes', icon: ClipboardList },
  { id: 'produits', label: 'Produits', icon: Boxes },
  { id: 'packs', label: 'Packs COLORIA', icon: Package },
  { id: 'avis', label: 'Avis clients', icon: MessageSquare },
  { id: 'parametres', label: 'Paramètres du site', icon: Settings },
] as const;

type Tab = typeof tabs[number]['id'];
const orderDate = new Intl.DateTimeFormat('fr-MA', { dateStyle: 'short', timeStyle: 'short', timeZone: 'Africa/Casablanca' });

const titleCase = (value: string) => value.slice(0, 1).toUpperCase() + value.slice(1);
const price = (value: number | null) => value === null ? 'Sur demande' : priceLabel(value);
const message = (error: unknown) => error instanceof Error ? error.message : 'Une erreur est survenue.';

export function AdminPage() {
  const [authenticated, setAuthenticated] = useState<boolean | null>(null);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    document.title = 'Administration — COLORIA';
    api<{ authenticated: boolean }>('/api/admin/session')
      .then(data => setAuthenticated(data.authenticated))
      .catch(() => setAuthenticated(false));
  }, []);

  async function login(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    const password = new FormData(form).get('password');
    setBusy(true);
    setError('');
    try {
      await api('/api/admin/login', { method: 'POST', body: { password } });
      form.reset();
      setAuthenticated(true);
    } catch (error) {
      setError(message(error));
    } finally {
      setBusy(false);
    }
  }

  async function logout() {
    try {
      await api('/api/admin/logout', { method: 'POST' });
      setAuthenticated(false);
    } catch (error) {
      setError(message(error));
    }
  }

  if (authenticated) return <Dashboard logout={logout} sessionError={error} />;
  return <main className="admin-login">
    <form className="admin-login-card" onSubmit={login}>
      <Link className="admin-wordmark" to="/">COLORIA.</Link>
      <h1><Shield size={24} aria-hidden="true" /> Administration</h1>
      <label>Mot de passe<input type="password" name="password" autoComplete="current-password" maxLength={250} required /></label>
      {error && <p className="admin-error" role="alert">{error}</p>}
      <button type="submit" className="button button-wine" disabled={busy || authenticated === null}>{busy ? 'Connexion…' : 'Se connecter'}</button>
      <Link className="text-link" to="/">Retour au site</Link>
    </form>
  </main>;
}

function Dashboard({ logout, sessionError }: { logout: () => Promise<void>; sessionError: string }) {
  const [tab, setTab] = useState<Tab>('commandes');
  const [menu, setMenu] = useState(false);
  const title = tabs.find(item => item.id === tab)!.label;

  return <div className="admin-shell">
    <button type="button" className="icon-button admin-menu-toggle" aria-label={menu ? 'Fermer le menu' : 'Ouvrir le menu'} aria-controls="admin-sidebar" aria-expanded={menu} onClick={() => setMenu(!menu)}>{menu ? <X /> : <Menu />}</button>
    <aside id="admin-sidebar" className={`admin-sidebar ${menu ? 'is-open' : ''}`}>
      <Link className="admin-wordmark" to="/">COLORIA.</Link>
      <nav aria-label="Administration">
        {tabs.map(({ id, label, icon: Icon }) => <button key={id} type="button" aria-current={tab === id ? 'page' : undefined} onClick={() => { setTab(id); setMenu(false); }}><Icon size={19} aria-hidden="true" />{label}</button>)}
      </nav>
      <div className="admin-sidebar-footer">
        <Link to="/"><ArrowUpRight size={17} /> Voir le site</Link>
        <button type="button" onClick={logout}><LogOut size={17} /> Se déconnecter</button>
      </div>
    </aside>
    <main className="admin-main">
      <h1>{title}</h1>
      {sessionError && <p className="admin-error" role="alert">{sessionError}</p>}
      {tab === 'commandes' && <Orders />}
      {(tab === 'produits' || tab === 'packs') && <Products key={tab} packs={tab === 'packs'} />}
      {tab === 'avis' && <AdminReviews />}
      {tab === 'parametres' && <SettingsForm />}
    </main>
  </div>;
}

function OrderCard({ order, onStatus, onPrint }: {
  order: StoreOrder;
  onStatus: (status: OrderStatus) => void;
  onPrint: () => void;
}) {
  const { customer, items, status } = order;
  const priced = items.filter(item => item.price !== null).length;
  const initials = customer.name.trim().split(/\s+/).slice(0, 2).map(word => word[0]).join('');
  return <article className="admin-order" aria-label={`Commande de ${customer.name}`}>
    <header>
      <span className="order-avatar" aria-hidden="true">{initials}</span>
      <div><strong dir="auto">{customer.name}</strong><small>{orderDate.format(new Date(order.createdAt))}</small></div>
      <select aria-label={`Statut de la commande de ${customer.name}`} data-status={status} value={status}
        onChange={event => onStatus(event.target.value as OrderStatus)}>
        {orderStatuses.map(value => <option key={value} value={value}>{titleCase(value)}</option>)}
      </select>
    </header>
    <div className="order-body">
      <div>
        <h3>Produits</h3>
        <ul>{items.map((item, index) => <li key={index}>
          <span className="order-photo">
            <Package size={22} aria-hidden="true" />
            {item.image && <img loading="lazy" src={item.image} alt="" onError={event => event.currentTarget.style.display = 'none'} />}
          </span>
          <div><strong>{item.name}</strong>{item.variation && <small>{item.variation}</small>}
            <small>{item.quantity} × {price(item.price)}</small>
          </div>
          <strong>{price(item.price === null ? null : item.quantity * item.price)}</strong>
        </li>)}</ul>
      </div>
      <div className="order-contact">
        <h3>Coordonnées de livraison</h3>
        <a href={`tel:${customer.phone}`}><Phone size={16} aria-hidden="true" />{customer.phone}</a>
        <p><MapPin size={16} aria-hidden="true" /><span><strong dir="auto">{customer.city}</strong><br /><bdi>{customer.address}</bdi></span></p>
        {customer.note && <p><MessageSquare size={16} aria-hidden="true" /><bdi>{customer.note}</bdi></p>}
      </div>
    </div>
    <footer>
      <div><small>{priced && priced < items.length ? 'Sous-total des articles tarifés' : 'Total'}{order.cashOnDelivery && ' · Paiement à la livraison'}</small>
        <strong>{priced ? priceLabel(order.subtotal) : 'Sur demande'}</strong>
      </div>
      <button type="button" className="button button-wine" onClick={onPrint}><Printer size={16} aria-hidden="true" /> Imprimer le ticket</button>
    </footer>
  </article>;
}

function Orders() {
  const [orders, setOrders] = useState<StoreOrder[]>([]);
  const [offset, setOffset] = useState(0);
  const [more, setMore] = useState(false);
  const [revision, setRevision] = useState(0);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);
  const [ticket, setTicket] = useState<StoreOrder | null>(null);

  useEffect(() => {
    const clearTicket = () => setTicket(null);
    window.addEventListener('afterprint', clearTicket);
    return () => window.removeEventListener('afterprint', clearTicket);
  }, []);

  function printTicket(order: StoreOrder) {
    flushSync(() => setTicket(order));
    window.print();
  }

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError('');
    api<{ orders: StoreOrder[]; more: boolean }>(`/api/admin/orders?offset=${offset}`)
      .then(result => { if (active) { setOrders(result.orders); setMore(result.more); } })
      .catch(error => { if (active) setError(message(error)); })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [revision, offset]);

  async function setStatus(order: StoreOrder, status: OrderStatus) {
    try {
      await api(`/api/admin/orders/${order.id}`, { method: 'PATCH', body: { status } });
      setOrders(current => current.map(item => item.id === order.id ? { ...item, status } : item));
    } catch (error) {
      setError(message(error));
    }
  }

  return <section className="admin-stack">
    <button type="button" className="button button-wine admin-fit" onClick={() => setRevision(revision + 1)}><RefreshCw size={16} /> Actualiser</button>
    <p className="demo-note">Une demande est enregistrée dès la confirmation de la commande, même sans message WhatsApp. Le statut reste à vérifier avec le client.</p>
    {error && <p className="admin-error" role="alert">{error}</p>}
    {loading ? <p role="status">Chargement des commandes…</p> : !orders.length ? <p>Aucune commande sur cette page.</p> : orders.map(order =>
      <OrderCard key={order.id} order={order} onStatus={status => void setStatus(order, status)} onPrint={() => printTicket(order)} />)}
    {!loading && (offset > 0 || more) && <div className="admin-actions">
      <button type="button" className="button" disabled={!offset} onClick={() => setOffset(offset - 50)}>Page précédente</button>
      <button type="button" className="button" disabled={!more} onClick={() => setOffset(offset + 50)}>Page suivante</button>
    </div>}
    {ticket && createPortal(<OrderTicket order={ticket} />, document.body)}
  </section>;
}

function OrderTicket({ order }: { order: StoreOrder }) {
  const hasUnpricedItems = order.items.some(item => item.price === null);
  const hasPricedItems = order.items.some(item => item.price !== null);

  const reference = order.id.slice(0, 8).toUpperCase();
  const qr = qrcode(0, 'M');
  qr.addData(order.id);
  qr.make();

  return <article className="order-ticket" aria-label="Ticket de commande">
    <header className="order-ticket-header">
      <div><h1>COLORIA</h1><p>Matériel beaux-arts</p></div>
      <img src={qr.createDataURL(4)} alt={`QR de la commande ${reference}`} />
      <div className="order-ticket-reference">
        <p><strong>CL-{reference}</strong></p>
        <p>{orderDate.format(new Date(order.createdAt))}</p>
      </div>
    </header>
    <div className="order-ticket-body">
      <section className="order-ticket-client">
        <h2>Client / <span lang="ar">الزبون</span></h2>
        <address>
          <strong>{order.customer.name}</strong>
          <p className="order-ticket-phone">{order.customer.phone}</p>
          <p>{order.customer.city}</p>
          <p>{order.customer.address}</p>
        </address>
        <p className="order-ticket-location">COLORIA · {brand.location}</p>
      </section>
      <section className="order-ticket-articles">
        <h2>Articles / <span lang="ar">المنتجات</span></h2>
        <ul>
          {order.items.map((item, index) => <li key={index}>
            <strong>{item.name}</strong>
            <div>
              <span>{item.variation && `${item.variation} · `}Qté : {item.quantity}</span>
              <span>{item.price === null ? 'Sur demande' : priceLabel(item.price * item.quantity)}</span>
            </div>
          </li>)}
        </ul>
        <footer>
          <p>{hasUnpricedItems && hasPricedItems ? 'Sous-total des articles tarifés' : order.cashOnDelivery && hasPricedItems ? 'À encaisser · paiement à la livraison' : 'Sous-total'}</p>
          <strong>{hasPricedItems ? priceLabel(order.subtotal) : 'Sur demande'}</strong>
          {order.cashOnDelivery && (hasUnpricedItems || !hasPricedItems) && <p>Paiement à la livraison</p>}
        </footer>
      </section>
    </div>
  </article>;
}

function AdminReviews() {
  const [data, setData] = useState<{ reviews: AdminReview[]; more: boolean }>();
  const [offset, setOffset] = useState(0);
  const [revision, setRevision] = useState(0);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    let active = true;
    setData(undefined);
    api<{ reviews: AdminReview[]; more: boolean }>(`/api/admin/reviews?offset=${offset}`)
      .then(next => { if (active) setData(next); })
      .catch(error => { if (active) setError(message(error)); });
    return () => { active = false; };
  }, [offset, revision]);

  async function moderate(review: AdminReview, remove = false) {
    if (remove && !window.confirm('Supprimer définitivement cet avis ?')) return;
    setBusy(true);
    setError('');
    try {
      await api(`/api/admin/reviews/${review.id}`, remove
        ? { method: 'DELETE' }
        : { method: 'PATCH', body: { published: !review.published } });
      setOffset(0);
      setRevision(current => current + 1);
    } catch (error) {
      setError(message(error));
    } finally {
      setBusy(false);
    }
  }

  return <section className="admin-stack">
    <button type="button" className="button admin-fit" disabled={busy} onClick={() => { setError(''); setRevision(current => current + 1); }}>Actualiser</button>
    {error && <p className="admin-error" role="alert">{error}</p>}
    {data?.reviews.map(review => <article key={review.id} className="admin-panel admin-stack">
      <div><strong>{review.name} · {review.rating}/5</strong><p>{review.published ? 'Publié' : 'En attente'} · {orderDate.format(new Date(review.createdAt))}</p></div>
      <p className="review-comment">{review.comment}</p>
      <div className="admin-actions">
        <button type="button" className="button button-wine" disabled={busy} onClick={() => moderate(review)}>{review.published ? 'Masquer' : 'Publier'}</button>
        <button type="button" className="button admin-error" disabled={busy} onClick={() => moderate(review, true)}>Supprimer</button>
      </div>
    </article>)}
    {data && !data.reviews.length && <p>Aucun avis à afficher.</p>}
    {!data && !error && <p role="status">Chargement des avis…</p>}
    {data && (offset > 0 || data.more) && <div className="admin-actions">
      <button type="button" className="button" disabled={busy || !offset} onClick={() => setOffset(offset - 50)}>Page précédente</button>
      <button type="button" className="button" disabled={busy || !data.more} onClick={() => setOffset(offset + 50)}>Page suivante</button>
    </div>}
  </section>;
}

function SettingsForm() {
  const [settings, setSettings] = useState<StoreSettings>();
  const [error, setError] = useState('');
  const [saved, setSaved] = useState(false);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    api<StoreData>('/api/admin/store').then(data => setSettings(data.settings)).catch(error => setError(message(error)));
  }, []);

  async function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true);
    setSaved(false);
    setError('');
    try {
      setSettings(await api<StoreSettings>('/api/admin/settings', { method: 'PUT', body: Object.fromEntries(new FormData(event.currentTarget)) }));
      setSaved(true);
    } catch (error) {
      setError(message(error));
    } finally {
      setBusy(false);
    }
  }

  return <section className="admin-stack">
    {error && <p className="admin-error" role="alert">{error}</p>}
    {settings && <form className="admin-panel admin-fields" onSubmit={save}>
      <label>Bandeau d’annonce<input name="announcement" defaultValue={settings.announcement} maxLength={180} required /></label>
      <label>WhatsApp <small>Format international sans +</small><input name="whatsapp" type="tel" defaultValue={settings.whatsapp} maxLength={15} required /></label>
      <label>Profil Instagram<input name="instagram" type="url" defaultValue={settings.instagram} required /></label>
      <label>Localisation<input name="location" defaultValue={settings.location} maxLength={100} required /></label>
      <button type="submit" className="button button-wine admin-fit" disabled={busy}>Enregistrer</button>
      {saved && <p role="status">Paramètres enregistrés.</p>}
    </form>}
  </section>;
}

type EditableProduct = Product & { create?: boolean };

function emptyProduct(packs: boolean): EditableProduct {
  return {
    id: 0, slug: '', name: '', category: packs ? 'packs-coloria' : 'dessin-au-crayon', price: null, description: '',
    images: [{ src: '', alt: '' }], featured: false, variations: [], specifications: {}, create: true,
  };
}

const maxSourceImageMiB = 25;

async function prepareProductPhoto(file: File): Promise<Blob> {
  if (file.size > maxSourceImageMiB * maxImageBytes) {
    throw new Error(`Choisissez une image de ${maxSourceImageMiB} Mo maximum.`);
  }
  if (file.size <= maxImageBytes) return file;

  const url = URL.createObjectURL(file);
  const image = new Image();
  try {
    image.src = url;
    try {
      await image.decode();
    } catch {
      throw new Error('Impossible de lire cette photo. Utilisez un fichier JPG, PNG ou WebP valide.');
    }
    const canvas = document.createElement('canvas');
    const context = canvas.getContext('2d');
    if (!context) throw new Error('Impossible d’optimiser cette photo dans ce navigateur.');

    const longestSide = Math.max(image.naturalWidth, image.naturalHeight);
    for (const size of [1800, 1440, 1080, 720, 480]) {
      const scale = Math.min(size / longestSide, 1);
      canvas.width = Math.max(1, Math.round(image.naturalWidth * scale));
      canvas.height = Math.max(1, Math.round(image.naturalHeight * scale));
      context.drawImage(image, 0, 0, canvas.width, canvas.height);
      const blob = await new Promise<Blob | null>(resolve => canvas.toBlob(resolve, 'image/webp', 0.86));
      if (blob && blob.size <= maxImageBytes) return blob;
    }
    throw new Error('Impossible d’optimiser cette photo. Essayez avec une image moins grande.');
  } finally {
    URL.revokeObjectURL(url);
  }
}

function ProductImages({ images, onUpload }: { images: Product['images']; onUpload: (active: boolean) => void }) {
  const [rows, setRows] = useState(() => images.map((image, id) => ({ id, ...image })));
  const nextId = useRef(images.length);
  const [selected, setSelected] = useState(0);
  const [uploading, setUploading] = useState<number | null>(null);
  const [error, setError] = useState('');

  function change(id: number, field: 'src' | 'alt', value: string) {
    setRows(current => current.map(row => row.id === id ? { ...row, [field]: value } : row));
  }

  async function upload(id: number, file?: File) {
    if (!file || uploading !== null) return;
    setError('');
    setUploading(id);
    onUpload(true);
    try {
      const photo = await prepareProductPhoto(file);
      const response = await fetch('/api/admin/images', { method: 'POST', body: photo });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error);
      change(id, 'src', data.src);
    } catch (error) {
      setError(message(error));
    } finally {
      setUploading(null);
      onUpload(false);
    }
  }

  return <fieldset className="admin-image-fields">
    <legend>Images du produit</legend>
    <p className="demo-note">La première image sert de couverture. Jusqu’à {maxProductImages} photos. JPG, PNG ou WebP jusqu’à {maxSourceImageMiB} Mo par fichier. Les grandes photos sont optimisées automatiquement. Vous pouvez aussi coller une URL HTTPS ou un chemin /images/.</p>
    <div className="admin-image-options" role="group" aria-label="Choisir une image à modifier">
      {rows.map((row, index) => <button type="button" key={row.id} aria-label={index === 0 ? 'Modifier la couverture' : `Modifier l’image ${index + 1}`}
        aria-pressed={selected === row.id} onClick={() => setSelected(row.id)}>
        {/^(https:\/\/|\/images\/|\/api\/images\/)/.test(row.src) ? <img src={row.src} alt="" loading="lazy" /> : <ImageIcon size={23} aria-hidden="true" />}
        <span>{index === 0 ? 'Couverture' : `Image ${index + 1}`}</span>
      </button>)}
    </div>
    {rows.map((row, index) => <div className="admin-image-row" key={row.id} hidden={selected !== row.id}>
      <label>Image {index + 1}{index === 0 ? ' · Couverture' : ''}<input name="imageSrc" maxLength={500} value={row.src} onChange={event => change(row.id, 'src', event.target.value)} /></label>
      <label>Texte alternatif (facultatif)<input name="imageAlt" maxLength={180} value={row.alt} onChange={event => change(row.id, 'alt', event.target.value)} /></label>
      <div className="admin-actions">
        <label>Importer la photo {index + 1}<input type="file" accept="image/jpeg,image/png,image/webp" disabled={uploading !== null} onChange={event => { const file = event.target.files?.[0]; event.target.value = ''; void upload(row.id, file); }} /></label>
        {index > 0 && <button type="button" className="button" disabled={uploading !== null} onClick={() => setRows(current => [row, ...current.filter(image => image.id !== row.id)])}>Choisir comme couverture</button>}
        {rows.length > 1 && <button type="button" className="button" disabled={uploading !== null} onClick={() => {
          const next = rows.filter(image => image.id !== row.id);
          setRows(next);
          setSelected(next[Math.min(index, next.length - 1)].id);
        }}>Retirer l’image {index + 1}</button>}
      </div>
    </div>)}
    {error && <p className="admin-error" role="alert">{error}</p>}
    {uploading !== null && <p role="status">Préparation et import de la photo…</p>}
    <button type="button" className="button admin-fit" disabled={rows.length >= maxProductImages || uploading !== null} onClick={() => {
      const id = nextId.current++;
      setRows(current => [...current, { id, src: '', alt: '' }]);
      setSelected(id);
    }}><Plus size={16} /> Ajouter une image</button>
  </fieldset>;
}

const quickProductActions = [
  { field: 'images', label: 'Photos', icon: ImageIcon },
  { field: 'name', label: 'Nom', icon: PencilLine },
  { field: 'price', label: 'Prix', icon: Tag },
] as const;
type QuickProductField = typeof quickProductActions[number]['field'];

function productImagesFromForm(data: FormData, name: string) {
  const alts = data.getAll('imageAlt');
  return data.getAll('imageSrc').map((src, index) => ({
    src: String(src).trim(),
    alt: String(alts[index] ?? '').trim() || name,
  }));
}

function Products({ packs }: { packs: boolean }) {
  const [products, setProducts] = useState<Product[]>([]);
  const [draft, setDraft] = useState<EditableProduct | null>(null);
  const [quick, setQuick] = useState<{ slug: string; field: QuickProductField } | null>(null);
  const [error, setError] = useState('');
  const [saved, setSaved] = useState('');
  const [busy, setBusy] = useState(false);
  const [uploading, setUploading] = useState(false);
  const form = useRef<HTMLFormElement>(null);
  const quickForm = useRef<HTMLFormElement>(null);
  const list = products.filter(product => (product.category === 'packs-coloria') === packs);

  useEffect(() => {
    api<StoreData>('/api/admin/store').then(data => setProducts(data.products)).catch(error => setError(message(error)));
  }, []);

  useEffect(() => { if (draft) form.current?.scrollIntoView({ block: 'start' }); }, [draft]);
  useEffect(() => {
    if (!quick) return;
    quickForm.current?.scrollIntoView({ block: 'nearest' });
    quickForm.current?.querySelector<HTMLInputElement>('input:not([type="file"])')?.focus({ preventScroll: true });
  }, [quick]);

  function edit(product: EditableProduct) {
    if (uploading || busy) return;
    setQuick(null);
    setDraft(product);
    setError('');
    setSaved('');
  }

  function openQuick(product: Product, field: QuickProductField) {
    setDraft(null);
    setSaved('');
    setError('');
    setQuick(current => current?.slug === product.slug && current.field === field ? null : { slug: product.slug, field });
  }

  async function persist(slug: string, method: 'PUT' | 'PATCH', values: Partial<EditableProduct>) {
    setBusy(true);
    setError('');
    try {
      const product = await api<Product>(`/api/admin/products/${encodeURIComponent(slug)}`, { method, body: values });
      setProducts(current => current.some(item => item.slug === product.slug)
        ? current.map(item => item.slug === product.slug ? product : item)
        : [...current, product]);
      setDraft(null);
      setQuick(null);
      setSaved('Article enregistré.');
    } catch (error) {
      setError(message(error));
    } finally {
      setBusy(false);
    }
  }

  async function saveQuick(event: FormEvent<HTMLFormElement>, product: Product, field: QuickProductField) {
    event.preventDefault();
    if (uploading || busy) return;
    const data = new FormData(event.currentTarget);
    const priceValue = String(data.get('price') ?? '');
    const values = field === 'images' ? { images: productImagesFromForm(data, product.name) }
      : field === 'name' ? { name: String(data.get('name') ?? '').trim() }
      : { price: priceValue ? Number(priceValue) : null };
    await persist(product.slug, 'PATCH', values);
  }

  async function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!draft || uploading || busy) return;
    const data = new FormData(event.currentTarget);
    const read = (key: string) => String(data.get(key) ?? '').trim();
    const slug = read('slug');
    const lines = (key: string) => read(key).split('\n').map(line => line.trim()).filter(Boolean);
    const values = {
      ...draft, name: read('name'), category: categoryFor(read('category'))?.slug ?? draft.category, price: read('price') ? Number(read('price')) : null,
      priceUnit: read('priceUnit'), description: read('description'), badge: read('badge'),
      featured: data.has('featured'), demo: data.has('demo'), variations: lines('variations'),
      images: productImagesFromForm(data, read('name')),
      specifications: Object.fromEntries(lines('specifications').map(line => {
        const [key, ...rest] = line.split(':');
        return [key.trim(), rest.join(':').trim()];
      })),
    };
    await persist(slug, 'PUT', values);
  }

  async function remove(product: Product) {
    if (!window.confirm(`Retirer « ${product.name} » du catalogue ?`)) return;
    try {
      await api(`/api/admin/products/${product.slug}`, { method: 'DELETE' });
      setProducts(current => current.filter(item => item.slug !== product.slug));
      setDraft(null);
      setSaved('Article retiré du catalogue.');
      setError('');
    } catch (error) {
      setError(message(error));
    }
  }

  return <section className="admin-stack">
    <button type="button" className="button button-wine admin-fit" onClick={() => edit(emptyProduct(packs))}><Plus size={17} /> {packs ? 'Ajouter un pack' : 'Ajouter un produit'}</button>
    {error && !quick && <p className="admin-error" role="alert">{error}</p>}
    {saved && <p role="status">{saved}</p>}
    {draft && <form ref={form} key={draft.slug || 'new'} className="admin-panel admin-fields" onSubmit={save}>
      <h2>{draft.create ? 'Nouvel article' : 'Modifier l’article'}</h2>
      <label>Nom<input name="name" defaultValue={draft.name} maxLength={140} required /></label>
      <label>Identifiant URL <small>Minuscules et tirets, par exemple pack-dessin</small><input name="slug" defaultValue={draft.slug} readOnly={!draft.create} pattern="[a-z0-9]+(?:-[a-z0-9]+)*" required /></label>
      <label>Catégorie<select name="category" defaultValue={draft.category}>{categories.map(item => <option key={item.slug} value={item.slug}>{item.name}</option>)}</select></label>
      <div className="admin-field-pair">
        <label>Prix en MAD <small>Vide = sur demande</small><input name="price" type="number" min="0" max="100000" step=".01" defaultValue={draft.price ?? ''} /></label>
        <label>Unité de vente<input name="priceUnit" defaultValue={draft.priceUnit} placeholder="tube, pièce…" maxLength={25} /></label>
      </div>
      <label>Description<textarea name="description" rows={3} defaultValue={draft.description} maxLength={4000} required /></label>
      <ProductImages images={draft.images} onUpload={setUploading} />
      <label>Badge<input name="badge" defaultValue={draft.badge} maxLength={45} /></label>
      <label>Variantes <small>Une par ligne</small><textarea name="variations" rows={2} defaultValue={draft.variations.join('\n')} /></label>
      <label>Caractéristiques <small>Une par ligne, au format Nom : valeur</small><textarea name="specifications" rows={3} defaultValue={Object.entries(draft.specifications).map(([key, value]) => `${key} : ${value}`).join('\n')} /></label>
      <label className="admin-checkbox"><input name="featured" type="checkbox" defaultChecked={draft.featured} /> Mettre en avant</label>
      <label className="admin-checkbox"><input name="demo" type="checkbox" defaultChecked={draft.demo} /> Produit de démonstration (masqué en boutique)</label>
      <div className="admin-actions">
        <button type="submit" className="button button-wine" disabled={busy || uploading}>Enregistrer</button>
        <button type="button" className="button" disabled={busy || uploading} onClick={() => setDraft(null)}>Annuler</button>
        {!draft.create && <button type="button" className="button admin-error" disabled={busy || uploading} onClick={() => remove(draft)}>Retirer du catalogue</button>}
      </div>
    </form>}
    <ul className="admin-products">
      {list.map(product => <li className="admin-panel" key={product.slug}>
        <img src={product.images[0].src} alt="" loading="lazy" />
        <span><strong>{product.name}</strong><small>{categoryFor(product.category)?.name} · {price(product.price)}</small></span>
        <div className="admin-product-actions">
          {quickProductActions.map(({ field, label, icon: Icon }) => <button key={field} type="button" className="button"
            disabled={busy || uploading} aria-label={`Modifier ${label.toLowerCase()} : ${product.name}`}
            aria-expanded={quick?.slug === product.slug && quick.field === field} onClick={() => openQuick(product, field)}>
            <Icon size={16} aria-hidden="true" />{label}
          </button>)}
          <button type="button" className="text-link" disabled={busy || uploading} aria-label={`Modifier ${product.name}`} onClick={() => edit(product)}>Fiche complète</button>
        </div>
        {quick?.slug === product.slug && <form ref={quickForm} key={quick.field} className="admin-fields admin-quick-editor" onSubmit={event => saveQuick(event, product, quick.field)}>
          {quick.field === 'name' && <label>Nom<input name="name" defaultValue={product.name} maxLength={140} required /></label>}
          {quick.field === 'price' && <label>Prix en MAD <small>Vide = sur demande</small><input name="price" type="number" min="0" max="100000" step=".01" defaultValue={product.price ?? ''} /></label>}
          {quick.field === 'images' && <ProductImages images={product.images} onUpload={setUploading} />}
          {error && <p className="admin-error" role="alert">{error}</p>}
          <div className="admin-actions">
            <button type="submit" className="button button-wine" disabled={busy || uploading}>Enregistrer</button>
            <button type="button" className="button" disabled={busy || uploading} onClick={() => { setQuick(null); setError(''); }}>Annuler</button>
          </div>
        </form>}
      </li>)}
    </ul>
  </section>;
}
