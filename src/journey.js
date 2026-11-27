export const CHAPTERS = [
  {
    id: 'hutong-beginnings', name: 'Hutong Beginnings', level: 1, location: 'Beijing hutong', art: 'beijing',
    backdrop: 'place-beijing', playBackdrop: 'play-beijing',
    titles: ['Lantern Lane', 'Morning Market', 'Blue Courtyard', 'Golden Hour', 'Courtyard Windows',
      'Bicycle Alley', 'The Fabric Stall', 'A Cup of Tea', 'Corner Tailor', 'Paper Lanterns',
      'Lantern Lane', 'Morning Market', 'Blue Courtyard', 'Golden Hour', 'Courtyard Windows',
      'Market Day', 'Secondhand Row', 'Button Stall', 'Covered Market', 'Beaded Trims',
      'Old Books and Brocade', 'Sunday Bargains', 'The Shoe Repair', 'Market Closing', 'Silk and Canvas'],
  },
  {
    id: 'beijing-proper', name: 'Beijing Proper', level: 26, location: 'Modern Beijing', art: 'beijing',
    backdrop: 'play-beijing-modern', playBackdrop: 'play-beijing-modern',
    titles: ['Guomao at Dusk', 'Glass and Silk', 'First Fitting', 'The Design Studio', 'The Showroom',
      'The Evening Fitting', 'Silk on the Runway', 'The Atelier Windows', 'Polished Stone', 'City After Dark'],
  },
  {
    id: 'philadelphia', name: 'Philadelphia', level: 170, location: 'Philadelphia, PA', art: 'philadelphia',
    backdrop: 'play-philadelphia', playBackdrop: 'play-philadelphia',
    titles: ['Arrival in Philadelphia', 'Broad Street', 'Center City Lights', 'Old City Stitchworks', 'The Schuylkill',
      'Brick and Brass', 'Gallery Opening', 'City Hall at Dusk', 'Loft Fitting', 'Avenue of the Arts'],
  },
  {
    id: 'boston', name: 'Boston', level: 220, location: 'Boston, MA', art: 'boston',
    backdrop: 'play-boston', playBackdrop: 'play-boston',
    titles: ['Arrival in Boston', 'Back Bay Windows', 'Newbury Street', 'Along the Charles', 'Beacon Hill',
      'The Esplanade', 'Harbor Lights', 'Commonwealth Avenue', 'An Evening Fitting', 'River Reflections'],
  },
  {
    id: 'the-gold-coast', name: 'The Gold Coast', level: 275, location: 'Connecticut’s Gold Coast', art: 'gold-coast',
    backdrop: 'place-gold-coast', playBackdrop: 'play-gold-coast',
    titles: ['Coastal Drive', 'The Sound', 'Greenwich Avenue', 'Harbor Lights', 'Garden Terrace',
      'Open House', 'Stone Steps', 'Sunset on the Sound', 'Gold Coast Evening', 'The Estate Gardens'],
  },
  {
    id: 'new-york-nights', name: 'New York Nights', level: 335, location: 'New York City', art: 'new-york',
    backdrop: 'place-new-york', playBackdrop: 'play-new-york',
    titles: ['Arrival in New York', 'Fifth Avenue', 'Hudson at Night', 'Skyline Lights', 'West Village',
      'Gallery Opening', 'Garment District', 'Park Avenue', 'Rooftop Fitting', 'Downtown After Hours'],
  },
];

const milestoneTitles = {
  25: 'Farewell to the Lanes',
  165: 'The Studio Fitting',
  169: 'Last Night in Beijing',
  218: 'The Philadelphia Runway',
  325: 'A Place on the Sound',
  365: 'The Skyline Gala',
};

export function chapterForLevel(level) {
  return CHAPTERS.findLast(chapter => chapter.level <= level) ?? CHAPTERS[0];
}

export function levelTitle(level) {
  const { level: start, titles } = chapterForLevel(level);
  return milestoneTitles[level] ?? titles[(level - start) % titles.length];
}
