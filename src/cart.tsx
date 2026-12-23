import { api, useStore } from './store';
import type { CustomerDetails } from './store-types';
import { createContext, useContext, useEffect, useRef, useState, type FormEvent, type ReactNode, type RefObject } from 'react';
import { flushSync } from 'react-dom';
import { MessageCircle, Minus, Plus, ShoppingBag, Trash2, X } from 'lucide-react';
import { Link } from 'react-router-dom';
import { priceLabel, type Product } from './data';

type CartLine = { slug: string; variation: string; quantity: number };
const storageKey = 'coloria-cart-v1';
const maximumQuantity = 99;
const lineKey = ({ slug, variation }: CartLine) => JSON.stringify([slug, variation]);

function readCart(): CartLine[] {
  try {
    const stored: unknown = JSON.parse(localStorage.getItem(storageKey) ?? '[]');
    if (!Array.isArray(stored)) return [];
    return stored.flatMap((line: unknown) => {
      if (!line || typeof line !== 'object' || !('slug' in line) || !('quantity' in line) || !('variation' in line)) return [];
      if (typeof line.slug !== 'string' || typeof line.variation !== 'string' || typeof line.quantity !== 'number' || !Number.isInteger(line.quantity)) return [];
      if (line.quantity < 1) return [];
      return [{ slug: line.slug, variation: line.variation, quantity: Math.min(maximumQuantity, line.quantity) }];
    });
  } catch {
    return [];
  }
}

const CartContext = createContext<{
  lines: CartLine[];
  changeQuantity: (line: CartLine, change: number) => void;
  addProduct: (product: Product, variation: string) => void;
  openCart: () => void;
  openDirectOrder: (product: Product, variation: string) => void;
} | null>(null);

function useCart() {
  const cart = useContext(CartContext);
  if (!cart) throw new Error('Le panier doit être utilisé dans CartProvider.');
  return cart;
}

export function CartProvider({ children }: { children: ReactNode }) {
  const { products } = useStore();
  const catalogue = new Map(products.map(product => [product.slug, product]));
  const [cart, setCart] = useState<CartLine[] | null>(null);
  const [notice, setNotice] = useState('');
  const [directOrder, setDirectOrder] = useState<CartLine | null>(null);
  const dialog = useRef<HTMLDialogElement>(null);

  useEffect(() => { setCart(current => current ?? readCart()); }, []);
  useEffect(() => {
    if (cart === null) return;
    try { localStorage.setItem(storageKey, JSON.stringify(cart)); } catch { /* In-memory cart remains available. */ }
  }, [cart]);

  function changeQuantity(line: CartLine, change: number) {
    const key = lineKey(line);
    setNotice('');
    setCart(current => {
      const lines = current ?? readCart();
      const existing = lines.find(item => lineKey(item) === key);
      const quantity = Math.min(maximumQuantity, (existing?.quantity ?? 0) + change);
      if (quantity <= 0) return lines.filter(item => lineKey(item) !== key);
      if (existing) return lines.map(item => item === existing ? { ...item, quantity } : item);
      return [...lines, { ...line, quantity }];
    });
  }

  function addProduct(product: Product, variation: string) {
    changeQuantity({ slug: product.slug, variation, quantity: 0 }, 1);
    setNotice(`${product.name} ajouté au panier.`);
  }

  function openCart() {
    setDirectOrder(null);
    dialog.current?.showModal();
  }

  function openDirectOrder(product: Product, variation: string) {
    setDirectOrder({ slug: product.slug, variation, quantity: 1 });
    dialog.current?.showModal();
  }

  function changeDirectQuantity(change: number) {
    setDirectOrder(current => current && {
      ...current,
      quantity: Math.max(1, Math.min(maximumQuantity, current.quantity + change)),
    });
  }

  const available = (cart ?? []).filter(line => {
    const product = catalogue.get(line.slug);
    return product && (product.variations.length ? product.variations.includes(line.variation) : !line.variation);
  });

  return <CartContext.Provider value={{ lines: available, changeQuantity, addProduct, openCart, openDirectOrder }}>
    {children}
    <p className="cart-status" role="status">{notice}{notice && ` ${available.reduce((total, line) => total + line.quantity, 0)} dans le panier.`}</p>
    <CartDialog dialog={dialog} directOrder={directOrder} changeDirectQuantity={changeDirectQuantity} clearDirectOrder={() => setDirectOrder(null)} />
  </CartContext.Provider>;
}

export function ProductOrderAction({ product, variation = '' }: { product: Product; variation?: string }) {
  const { lines, addProduct, openDirectOrder } = useCart();
  if (product.category === 'packs-coloria') {
    return <button type="button" className="button button-wine add-cart" aria-label={`Acheter ${product.name}`} aria-haspopup="dialog" aria-controls="cart-dialog" onClick={() => openDirectOrder(product, variation)}>
      <ShoppingBag size={17} aria-hidden="true" /> Acheter
    </button>;
  }
  const quantity = lines.find(line => line.slug === product.slug && line.variation === variation)?.quantity ?? 0;
  return <button type="button" className="button button-wine add-cart" disabled={quantity >= maximumQuantity} onClick={() => addProduct(product, variation)}>
    <ShoppingBag size={16} aria-hidden="true" /> {quantity >= maximumQuantity ? 'Quantité maximale' : 'Ajouter au panier'}
  </button>;
}

export function CartButton() {
  const { lines, openCart } = useCart();
  const quantity = lines.reduce((total, line) => total + line.quantity, 0);
  return <button className="icon-button cart-toggle" type="button" aria-label={`Ouvrir le panier, ${quantity} article${quantity === 1 ? '' : 's'}`} aria-haspopup="dialog" aria-controls="cart-dialog" onClick={openCart}>
    <ShoppingBag size={22} aria-hidden="true" />
    {quantity > 0 && <span aria-hidden="true">{quantity}</span>}
  </button>;
}

type OrderItem = { line: CartLine; product: Product };
type DeliveryDetail = { label: string; value: string };

function deliveryDetails(form: FormData): DeliveryDetail[] {
  return [
    ['name', 'Nom'],
    ['phone', 'Téléphone'],
    ['city', 'Ville'],
    ['address', 'Adresse'],
  ].map(([field, label]) => ({ label, value: String(form.get(field) ?? '').trim() }))
    .filter(({ value }) => value);
}

const packPayment = 'Livraison gratuite. Paiement à la livraison.';

function summarizeOrder(items: OrderItem[]) {
  const packsOnly = items.length > 0 && items.every(({ product }) => product.category === 'packs-coloria');
  const subtotal = items.reduce((sum, { line, product }) => sum + (product.price ?? 0) * line.quantity, 0);
  const hasQuotedPrices = items.some(({ product }) => product.price === null);
  const hasPricedItems = items.some(({ product }) => product.price !== null);
  const articles = items.map(({ line, product }) => {
    const variation = line.variation ? ` (${line.variation})` : '';
    const price = product.price === null ? 'Prix à confirmer' : priceLabel(product.price * line.quantity);
    return {
      key: lineKey(line),
      description: `${line.quantity} × ${product.name}${variation}`,
      price: `${price}${product.demo ? ' (indicatif)' : ''}`,
    };
  });
  return {
    articles,
    subtotal: priceLabel(hasPricedItems ? subtotal : null),
    subtotalLabel: packsOnly && !hasQuotedPrices ? 'Total à payer' : hasQuotedPrices && hasPricedItems ? 'Sous-total des articles tarifés' : 'Sous-total des articles',
  };
}

type CheckoutPhase = 'details' | 'review' | 'whatsapp';

function CheckoutForm({ items, cashOnDelivery, phase, onPhaseChange }: {
  items: OrderItem[];
  cashOnDelivery: boolean;
  phase: CheckoutPhase;
  onPhaseChange: (phase: CheckoutPhase) => void;
}) {
  const { settings } = useStore();
  const [review, setReview] = useState<{
    signature: string;
    details: DeliveryDetail[];
    summary: ReturnType<typeof summarizeOrder>;
  } | null>(null);
  const [state, setState] = useState({ busy: false, error: '' });
  const requestPending = useRef(false);
  const order = useRef<{ id: string; revisionKey: string } | null>(null);
  const reviewTitle = useRef<HTMLHeadingElement>(null);
  const nameInput = useRef<HTMLInputElement>(null);
  const orderItems = items.map(({ line, product }) => ({ ...line, price: product.price }));
  const itemsSignature = JSON.stringify(orderItems);
  const summary = phase !== 'details' && review?.signature === itemsSignature ? review.summary : null;
  const isReviewing = Boolean(summary);
  const currentSignature = useRef(itemsSignature);
  useEffect(() => { currentSignature.current = itemsSignature; }, [itemsSignature]);
  useEffect(() => {
    if (phase !== 'details' && review?.signature !== itemsSignature) onPhaseChange('details');
  }, [itemsSignature, onPhaseChange, phase, review]);
  useEffect(() => {
    if (phase === 'review') reviewTitle.current?.focus();
  }, [phase]);

  async function confirmOrder(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!items.length || requestPending.current) return;

    if (summary && review && order.current) {
      const message = [
        'Bonjour COLORIA, je souhaite confirmer cette commande :',
        `Référence : ${order.current.id}`,
        '',
        ...summary.articles.map(({ description, price }) => `• ${description} — ${price}`),
        '',
        `${summary.subtotalLabel} : ${summary.subtotal}`,
        cashOnDelivery ? packPayment : 'Disponibilité, prix définitifs et livraison à confirmer.',
        '',
        ...review.details.map(({ label, value }) => `${label} : ${value}`),
      ].join('\n');
      window.open(`https://wa.me/${settings.whatsapp}?text=${encodeURIComponent(message)}`, '_blank', 'noopener,noreferrer');
      onPhaseChange('whatsapp');
      return;
    }

    const form = event.currentTarget;
    const values = new FormData(form);
    const customer = Object.fromEntries(
      ['name', 'phone', 'city', 'address'].map(key => [key, String(values.get(key) ?? '').trim()]),
    ) as Pick<CustomerDetails, 'name' | 'phone' | 'city' | 'address'>;
    order.current ??= { id: crypto.randomUUID(), revisionKey: crypto.randomUUID() };
    requestPending.current = true;
    setState({ busy: true, error: '' });
    try {
      await api('/api/orders', { method: 'POST', body: { ...order.current, customer, items: orderItems, cashOnDelivery } });
      if (form.isConnected && currentSignature.current === itemsSignature) {
        setReview({ signature: itemsSignature, details: deliveryDetails(values), summary: summarizeOrder(items) });
        onPhaseChange('review');
      }
      setState({ busy: false, error: '' });
    } catch (error) {
      setState({ busy: false, error: (error as Error).message });
    } finally {
      requestPending.current = false;
    }
  }

  function editDetails() {
    setState({ busy: false, error: '' });
    flushSync(() => onPhaseChange('details'));
    nameInput.current?.focus();
  }

  return <form className="cart-form" onSubmit={confirmOrder}>
    <fieldset className="checkout-fields" hidden={isReviewing} disabled={state.busy}>
      <h3>Coordonnées de livraison</h3>
      <label>Nom complet<input ref={nameInput} name="name" autoComplete="name" required maxLength={100} pattern=".*\S.*" /></label>
      <label>Téléphone<input name="phone" type="tel" autoComplete="tel" required minLength={8} maxLength={25} pattern="\+?[0-9](?:[ .\-]*[0-9]){7,14}" title="Saisissez un numéro de 8 à 15 chiffres." /></label>
      <label>Ville<input name="city" autoComplete="address-level2" required maxLength={80} pattern=".*\S.*" /></label>
      <label>Adresse de livraison<textarea name="address" autoComplete="street-address" required maxLength={250} rows={2} onInput={event => {
        const input = event.currentTarget;
        input.setCustomValidity(input.value.trim() ? '' : 'Indiquez votre adresse de livraison.');
      }} /></label>
    </fieldset>
    {summary && review && <section className="checkout-review" aria-label="Récapitulatif de la commande">
      <h3 ref={reviewTitle} tabIndex={-1}>Récapitulatif de la commande</h3>
      <ul className="checkout-review-items">
        {summary.articles.map(article => <li key={article.key}>
          <span>{article.description}</span><strong>{article.price}</strong>
        </li>)}
      </ul>
      <div className="cart-total"><span>{summary.subtotalLabel}</span><strong>{summary.subtotal}</strong></div>
      {cashOnDelivery && <p className="demo-note">{packPayment}</p>}
      <dl className="checkout-review-details">
        {review.details.map(({ label, value }) => <div key={label}><dt>{label}</dt><dd>{value}</dd></div>)}
      </dl>
      <button type="button" className="text-link" disabled={state.busy} onClick={editDetails}>Modifier mes coordonnées</button>
    </section>}
    <button type="submit" className="button button-wine cart-confirm" disabled={state.busy}>
      {state.busy ? 'Enregistrement…' : isReviewing ? <><MessageCircle size={18} aria-hidden="true" /> Confirmer sur WhatsApp</> : 'Confirmer la commande'}
    </button>
    {state.error && <p role="alert">{state.error}</p>}
    <p className="demo-note" role="status">{phase === 'whatsapp'
      ? 'Vérifiez le message dans WhatsApp, puis envoyez-le à COLORIA.'
      : isReviewing
        ? 'Commande enregistrée. Vérifiez le récapitulatif avant de continuer sur WhatsApp.'
        : 'Renseignez vos coordonnées pour confirmer la commande.'}</p>
  </form>;

}

export function PackCheckout({ product, variation }: { product: Product; variation: string }) {
  const [quantity, setQuantity] = useState(1);
  const [phase, setPhase] = useState<CheckoutPhase>('details');
  const items = [{ line: { slug: product.slug, variation, quantity }, product }];

  function changeQuantity(change: number) {
    setQuantity(value => Math.max(1, Math.min(maximumQuantity, value + change)));
    setPhase('details');
  }

  return <section id="confirmation-cod" className="pack-checkout" aria-label="Commande du pack" tabIndex={-1}>
    <div className="pack-checkout-summary">
      <p className="demo-note">{packPayment}</p>
      <div className="cart-quantity">
        <span>Quantité</span>
        <button type="button" aria-label="Diminuer la quantité du pack" disabled={quantity === 1} onClick={() => changeQuantity(-1)}><Minus size={15} /></button>
        <output aria-live="polite">{quantity}</output>
        <button type="button" aria-label="Augmenter la quantité du pack" disabled={quantity === maximumQuantity} onClick={() => changeQuantity(1)}><Plus size={15} /></button>
      </div>
      <div className="cart-total"><span>Total à payer</span><strong>{priceLabel(product.price === null ? null : product.price * quantity)}</strong></div>
    </div>
    <CheckoutForm items={items} cashOnDelivery phase={phase} onPhaseChange={setPhase} />
  </section>;
}

function CartDialog({ dialog, directOrder, changeDirectQuantity, clearDirectOrder }: {
  dialog: RefObject<HTMLDialogElement | null>;
  directOrder: CartLine | null;
  changeDirectQuantity: (change: number) => void;
  clearDirectOrder: () => void;
}) {
  const { lines, changeQuantity } = useCart();
  const [checkoutSession, setCheckoutSession] = useState(0);
  const { products } = useStore();
  const catalogue = new Map(products.map(product => [product.slug, product]));
  const [phase, setPhase] = useState<CheckoutPhase>('details');
  const items = (directOrder ? [directOrder] : lines).flatMap(line => {
    const product = catalogue.get(line.slug);
    return product ? [{ line, product }] : [];
  });
  const { subtotal, subtotalLabel } = summarizeOrder(items);
  const needsQuote = items.some(({ product }) => product.price === null);
  const hasDemo = items.some(({ product }) => product.demo);

  function changeLineQuantity(line: CartLine, change: number) {
    if (directOrder) changeDirectQuantity(change);
    else changeQuantity(line, change);
    setPhase('details');
  }

  return <dialog ref={dialog} id="cart-dialog" className="cart-dialog" aria-labelledby={directOrder ? undefined : "cart-title"} aria-label={directOrder ? "Commande du pack" : undefined} onClose={() => { setCheckoutSession(value => value + 1); setPhase('details'); clearDirectOrder(); }} onClick={event => {
    if (event.target === event.currentTarget) dialog.current?.close();
  }}>
    <div className="cart-panel">
      <div className="cart-heading">
        {!directOrder && <h2 id="cart-title">Votre panier</h2>}
        <button className="icon-button" type="button" aria-label={directOrder ? "Fermer la commande" : "Fermer le panier"} onClick={() => dialog.current?.close()} autoFocus><X size={23} /></button>
      </div>
      {items.length === 0 ? <div className="cart-empty">
        <ShoppingBag size={34} aria-hidden="true" />
        <p>Votre panier est vide.</p>
        <Link className="button button-wine" to="/boutique" onClick={() => dialog.current?.close()}>Découvrir la boutique</Link>
      </div> : <>
        <ul className="cart-lines">
          {items.map(({ line, product }) => {
            const label = line.variation ? `${product.name} (${line.variation})` : product.name;
            return <li className="cart-line" key={lineKey(line)}>
              <img src={product.images[0].src} alt="" width="68" height="68" />
              <div className="cart-line-info">
                <p className="cart-name">{product.name}</p>
                {line.variation && <p className="demo-note">{line.variation}</p>}
                <p>{priceLabel(product.price === null ? null : product.price * line.quantity)}</p>
                <div className="cart-quantity">
                  <button type="button" aria-label={`Diminuer la quantité : ${label}`} disabled={line.quantity === 1} onClick={() => changeLineQuantity(line, -1)}><Minus size={15} /></button>
                  <span aria-label="Quantité">{line.quantity}</span>
                  <button type="button" aria-label={`Augmenter la quantité : ${label}`} disabled={line.quantity >= maximumQuantity} onClick={() => changeLineQuantity(line, 1)}><Plus size={15} /></button>
                  {!directOrder && <button type="button" aria-label={`Retirer ${label}`} onClick={() => changeLineQuantity(line, -line.quantity)}><Trash2 size={16} /></button>}
                </div>
              </div>
            </li>;
          })}
        </ul>
        <div className="cart-total"><span>{directOrder || needsQuote ? subtotalLabel : 'Sous-total'}</span><strong>{subtotal}</strong></div>
        <p className="demo-note">{directOrder ? packPayment : 'Livraison et disponibilité à confirmer sur WhatsApp.'}{needsQuote && ' Les articles sur demande sont exclus du sous-total.'}{hasDemo && ' Les références de démonstration sont soumises à confirmation.'}</p>
        <CheckoutForm key={`${directOrder?.slug ?? "cart"}:${checkoutSession}`} items={items} cashOnDelivery={directOrder !== null} phase={phase} onPhaseChange={setPhase} />
      </>}
    </div>
  </dialog>;
}
