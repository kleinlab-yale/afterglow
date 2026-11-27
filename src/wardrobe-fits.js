const footwearFits = {
  'new-laces': ['patched', 'market', 'starter'],
  'resoled-sneakers': ['cotton', 'starter'],
  'market-flats': ['market', 'starter'],
  'street-trainers': ['workwear', 'starter'],
  'work-boots': ['workwear', 'starter'],
  'city-loafers': ['linen', 'starter'],
  'ankle-boots': ['wool', 'starter'],
  'patent-pumps': ['runway', 'starter'],
  'pearl-heels': ['luxury', 'starter'],
};

export function footwearPortrait(lookArt, shoeId) {
  if (!footwearFits[shoeId]?.includes(lookArt)) return null;
  const suffix = shoeId === 'new-laces' ? 'laces' : shoeId;
  return `mei-${lookArt}-${suffix}`;
}
