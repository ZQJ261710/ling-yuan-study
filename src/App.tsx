import { SITE_META, WHITELIST_ASSETS } from './data/lingyuanData';

export default function App() {
  return (
    <div className="paper-surface h-screen w-screen flex items-center justify-center p-6">
      <div className="hairline-frame bg-paper-light p-6 text-center">
        <img
          src={WHITELIST_ASSETS.avatar}
          alt={SITE_META.name}
          className="h-16 w-16 mx-auto border border-ink/25 object-cover"
        />
        <p className="mt-3 font-serif text-lg text-ink">{SITE_META.name}</p>
      </div>
    </div>
  );
}
