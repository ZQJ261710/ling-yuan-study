import { SITE_META } from './data/lingyuanData';

export default function App() {
  return (
    <div className="min-h-screen paper-grain px-6 py-16 flex items-center justify-center">
      <div className="study-card max-w-xl w-full rounded-book p-8 text-center space-y-4">
        <img
          src={SITE_META.avatarMain}
          alt={SITE_META.name}
          className="w-24 h-24 rounded-full mx-auto object-cover border-2 border-paper-edge shadow-paper"
        />
        <h1 className="font-serif text-3xl font-bold text-cardigan">
          {SITE_META.name}的暖阳书房
        </h1>
        <p className="text-cardigan-soft text-sm">{SITE_META.tagline}</p>
      </div>
    </div>
  );
}
