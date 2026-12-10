import { useEffect, useState, type FormEvent } from 'react';
import { Star } from 'lucide-react';
import { api } from './store';
import type { Review } from './store-types';

export function CustomerReviews() {
  const [reviews, setReviews] = useState<Review[]>();
  const [loadError, setLoadError] = useState(false);
  const [rating, setRating] = useState(0);
  const [busy, setBusy] = useState(false);
  const [sent, setSent] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;
    api<{ reviews: Review[] }>('/api/reviews')
      .then(data => { if (active) setReviews(data.reviews); })
      .catch(() => { if (active) setLoadError(true); });
    return () => { active = false; };
  }, []);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busy) return;
    setBusy(true);
    setError('');
    const fields = new FormData(event.currentTarget);
    try {
      await api('/api/reviews', { method: 'POST', body: { name: fields.get('name'), comment: fields.get('comment'), rating } });
      setSent(true);
    } catch (error) {
      setError(error instanceof Error ? error.message : 'Impossible d’envoyer votre avis.');
    } finally {
      setBusy(false);
    }
  }

  return <section className="reviews section" id="avis" aria-labelledby="reviews-title">
    <div className="wrap">
      <h2 id="reviews-title">Avis <em>clients.</em></h2>
      <div className="reviews-layout">
        <div>
          {reviews?.length ? <ul className="reviews-list">{reviews.map(review => <li key={review.id}>
            <p className="review-stars" aria-label={`Note : ${review.rating} sur 5`}>
              {Array.from({ length: 5 }, (_, index) => <Star key={index} size={16} fill={index < review.rating ? 'currentColor' : 'none'} aria-hidden="true" />)}
            </p>
            <blockquote className="review-comment">{review.comment}</blockquote>
            <strong>{review.name}</strong>
          </li>)}</ul> : <p>{loadError ? 'Les avis sont momentanément indisponibles.' : reviews ? 'Soyez parmi les premiers à partager votre expérience.' : 'Chargement des avis…'}</p>}
        </div>
        <div className="review-form-panel">
          <h3>Donner mon avis</h3>
          {sent ? <p role="status">Merci pour votre avis. Il sera visible après modération.</p> : <form className="review-form" onSubmit={submit}>
            <fieldset>
              <legend>Votre note</legend>
              <div className="review-rating">
                {[1, 2, 3, 4, 5].map(value => <label key={value} title={`${value}/5`}>
                  <input type="radio" name="rating" value={value} required checked={rating === value} onChange={() => setRating(value)} aria-label={`${value} sur 5`} />
                  <Star size={23} fill={value <= rating ? 'currentColor' : 'none'} aria-hidden="true" />
                </label>)}
              </div>
            </fieldset>
            <label>Prénom affiché<input name="name" autoComplete="given-name" maxLength={45} required /></label>
            <label>Votre avis<textarea name="comment" rows={4} maxLength={500} required /></label>
            {error && <p role="alert">{error}</p>}
            <button type="submit" className="button button-wine" disabled={busy}>{busy ? 'Envoi…' : 'Envoyer mon avis'}</button>
          </form>}
        </div>
      </div>
    </div>
  </section>;
}
