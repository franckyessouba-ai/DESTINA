export interface WallpaperOption {
  id: string;
  name: string;
  type: 'solid' | 'gradient' | 'spiritual' | 'minimal';
  styleClass: string;
  textColorClass: string;
}

export const WALLPAPER_COLLECTIONS: { title: string; items: WallpaperOption[] }[] = [
  {
    title: 'Fonds unis',
    items: [
      { id: 'solid-midnight', name: 'Bleu nuit', type: 'solid', styleClass: 'bg-[#0A1633]', textColorClass: 'text-white' },
      { id: 'solid-ocean', name: 'Bleu océan', type: 'solid', styleClass: 'bg-[#143660]', textColorClass: 'text-white' },
      { id: 'solid-purple', name: 'Violet profond', type: 'solid', styleClass: 'bg-[#2A1B4E]', textColorClass: 'text-white' },
      { id: 'solid-black', name: 'Noir élégant', type: 'solid', styleClass: 'bg-[#111111]', textColorClass: 'text-white' },
      { id: 'solid-white', name: 'Blanc', type: 'solid', styleClass: 'bg-[#F8F9FA]', textColorClass: 'text-slate-900' },
      { id: 'solid-beige', name: 'Beige doux', type: 'solid', styleClass: 'bg-[#F4EFEA]', textColorClass: 'text-slate-900' },
      { id: 'solid-pink', name: 'Rose poudré', type: 'solid', styleClass: 'bg-[#F7EBE8]', textColorClass: 'text-slate-900' },
      { id: 'solid-green', name: 'Vert naturel', type: 'solid', styleClass: 'bg-[#1B3B2B]', textColorClass: 'text-white' },
      { id: 'solid-bordeaux', name: 'Bordeaux', type: 'solid', styleClass: 'bg-[#4A1525]', textColorClass: 'text-white' },
    ],
  },
  {
    title: 'Dégradés',
    items: [
      { id: 'grad-night-purple', name: 'Bleu nuit et violet', type: 'gradient', styleClass: 'bg-gradient-to-br from-[#0A1633] via-[#1B1B3A] to-[#3B1F4E]', textColorClass: 'text-white' },
      { id: 'grad-ocean-turq', name: 'Bleu océan et turquoise', type: 'gradient', styleClass: 'bg-gradient-to-br from-[#0F2847] to-[#116466]', textColorClass: 'text-white' },
      { id: 'grad-gold-beige', name: 'Or et beige', type: 'gradient', styleClass: 'bg-gradient-to-br from-[#2D2619] via-[#4A3B20] to-[#D4AF37]', textColorClass: 'text-white' },
      { id: 'grad-rose-purple', name: 'Rose et violet', type: 'gradient', styleClass: 'bg-gradient-to-br from-[#3A1735] via-[#5C234E] to-[#884EA0]', textColorClass: 'text-white' },
      { id: 'grad-night-black', name: 'Bleu nuit et noir', type: 'gradient', styleClass: 'bg-gradient-to-br from-[#060D20] to-[#0A0A0A]', textColorClass: 'text-white' },
      { id: 'grad-forest-black', name: 'Vert forêt et noir', type: 'gradient', styleClass: 'bg-gradient-to-br from-[#102A1E] to-[#080E0A]', textColorClass: 'text-white' },
    ],
  },
  {
    title: 'Fonds spirituels',
    items: [
      { id: 'spirit-stars', name: 'Ciel étoilé', type: 'spiritual', styleClass: 'bg-gradient-to-b from-[#050B14] via-[#0A1633] to-[#120F24]', textColorClass: 'text-white' },
      { id: 'spirit-ocean', name: 'Océan nocturne', type: 'spiritual', styleClass: 'bg-gradient-to-tr from-[#020817] via-[#0D2137] to-[#1C3B57]', textColorClass: 'text-white' },
      { id: 'spirit-gold', name: 'Lumière dorée', type: 'spiritual', styleClass: 'bg-gradient-to-r from-[#2C220E] via-[#523E16] to-[#D4AF37]/30', textColorClass: 'text-white' },
      { id: 'spirit-sunrise', name: 'Lever du soleil', type: 'spiritual', styleClass: 'bg-gradient-to-t from-[#3A150B] via-[#612A18] to-[#D4AF37]', textColorClass: 'text-white' },
      { id: 'spirit-clouds', name: 'Nuages lumineux', type: 'spiritual', styleClass: 'bg-gradient-to-b from-[#1C2D42] via-[#2E4867] to-[#8FA8C7]', textColorClass: 'text-white' },
      { id: 'spirit-rays', name: 'Rayons de lumière', type: 'spiritual', styleClass: 'bg-gradient-to-br from-[#121E36] via-[#22385C] to-[#C59B27]', textColorClass: 'text-white' },
    ],
  },
  {
    title: 'Fonds minimalistes',
    items: [
      { id: 'min-texture', name: 'Textures discrètes', type: 'minimal', styleClass: 'bg-[#18263E] border border-[#A9C5DC]/20', textColorClass: 'text-white' },
      { id: 'min-geo', name: 'Motifs géométriques', type: 'minimal', styleClass: 'bg-[#12223B] ring-1 ring-inset ring-[#D4AF37]/30', textColorClass: 'text-white' },
      { id: 'min-gold-border', name: 'Bordure dorée', type: 'minimal', styleClass: 'bg-[#0A1633] border-2 border-[#D4AF37]', textColorClass: 'text-white' },
      { id: 'min-stars', name: 'Fond sombre avec étoiles', type: 'minimal', styleClass: 'bg-[#080E1A] shadow-inner', textColorClass: 'text-white' },
    ],
  },
];

export function getWallpaperById(id: string): WallpaperOption {
  for (const col of WALLPAPER_COLLECTIONS) {
    const found = col.items.find((i) => i.id === id);
    if (found) return found;
  }
  return WALLPAPER_COLLECTIONS[0].items[0]; // default bleu nuit
}
