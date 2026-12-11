import { HOME_PLATES, SITE_META } from './data/lingyuanData';

export default function App() {
  return (
    <div className="h-dvh w-screen flex items-center justify-center bg-[#231B15] p-6">
      <div className="bg-paper-light p-6 text-center border border-ink/20">
        <img
          src={HOME_PLATES.afternoon.src}
          alt={SITE_META.name}
          className="h-64 w-auto mx-auto object-contain"
        />
        <p className="mt-3 font-serif text-base text-ink">{SITE_META.name}</p>
      </div>
    </div>
  );
}
