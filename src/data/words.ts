import { WordItem, WordCategory } from '../types';

/**
 * Word Database & Custom Word list management helper
 */

// A rich, pre-built collection of baseline words across each requested category.
export const INITIAL_WORD_DATABASE: WordItem[] = [
  // Animals
  { id: 'a1', word: 'Lion', category: 'Animals', difficulty: 'easy', description: 'The king of the jungle with a majestic mane.' },
  { id: 'a2', word: 'Elephant', category: 'Animals', difficulty: 'easy', description: 'A massive gray animal with a long trunk and floppy ears.' },
  { id: 'a3', word: 'Dolphin', category: 'Animals', difficulty: 'medium', description: 'Interactive and highly intelligent marine mammal.' },
  { id: 'a4', word: 'Kangaroo', category: 'Animals', difficulty: 'medium', description: 'Australian hopping marsupial with a baby pouch.' },
  { id: 'a5', word: 'Chameleon', category: 'Animals', difficulty: 'hard', description: 'A lizard that changes colors to blend into its surroundings.' },
  { id: 'a6', word: 'Penguin', category: 'Animals', difficulty: 'easy', description: 'Flightless bird wearing a natural tuxedo on ice.' },
  { id: 'a7', word: 'Giraffe', category: 'Animals', difficulty: 'easy', description: 'Extremely tall animal with a long neck and spotted skin.' },
  { id: 'a8', word: 'Octopus', category: 'Animals', difficulty: 'medium', description: 'Eight-armed underwater creature that releases ink.' },
  { id: 'a9', word: 'Platypus', category: 'Animals', difficulty: 'hard', description: 'Semiaquatic mammal with a duck bill and beaver tail.' },
  { id: 'a10', word: 'Cheetah', category: 'Animals', difficulty: 'easy', description: 'The fastest land animal with elegant spots.' },

  // Nature
  { id: 'n1', word: 'Volcano', category: 'Nature', difficulty: 'easy', description: 'A mountain that erupts with hot flowing lava.' },
  { id: 'n2', word: 'Waterfall', category: 'Nature', difficulty: 'easy', description: 'Water cascading beautifully over a rocky ledge.' },
  { id: 'n3', word: 'Rainforest', category: 'Nature', difficulty: 'medium', description: 'Dense tropical woods with high biodiverse rainfall.' },
  { id: 'n4', word: 'Hurricane', category: 'Nature', difficulty: 'medium', description: 'A huge spinning storm with a central peaceful eye.' },
  { id: 'n5', word: 'Aurora', category: 'Nature', difficulty: 'hard', description: 'Beautiful solar-charged lights dancing in polar skies.' },
  { id: 'n6', word: 'Canyon', category: 'Nature', difficulty: 'medium', description: 'Deep cleft between cliffs carved by rivers over eons.' },
  { id: 'n7', word: 'Avalanche', category: 'Nature', difficulty: 'medium', description: 'A rapid, overwhelming slide of snow down a mountain.' },
  { id: 'n8', word: 'Earthquake', category: 'Nature', difficulty: 'hard', description: 'Violent shaking of the earth’s crust from tectonic shifts.' },
  { id: 'n9', word: 'Eclipse', category: 'Nature', difficulty: 'hard', description: 'Alignment of celestial bodies blocking sunlight.' },
  { id: 'n10', word: 'Desert', category: 'Nature', difficulty: 'easy', description: 'A vast, dry sandy expanse with cacti and heat waves.' },

  // Kitchen
  { id: 'k1', word: 'Toaster', category: 'Kitchen', difficulty: 'easy', description: 'Heats sliced bread to make it brown and crunchy.' },
  { id: 'k2', word: 'Blender', category: 'Kitchen', difficulty: 'easy', description: 'Rotating blades that pulverize fruit into smoothies.' },
  { id: 'k3', word: 'Spatula', category: 'Kitchen', difficulty: 'easy', description: 'Flat utensil useful for flipping pancakes or burgers.' },
  { id: 'k4', word: 'Refrigerator', category: 'Kitchen', difficulty: 'easy', description: 'Keeps household food cold, fresh, and preserved.' },
  { id: 'k5', word: 'Microwave', category: 'Kitchen', difficulty: 'easy', description: 'Uses electromagnetic radiation to reheat dishes.' },
  { id: 'k6', word: 'Whisk', category: 'Kitchen', difficulty: 'easy', description: 'Wire loop utensil useful for beating eggs or cream.' },
  { id: 'k7', word: 'Corkscrew', category: 'Kitchen', difficulty: 'medium', description: 'Spiral device used to pull wooden plugs out of bottles.' },
  { id: 'k8', word: 'Garlic Press', category: 'Kitchen', difficulty: 'hard', description: 'Squeezes spicy garlic cloves into small fibers.' },
  { id: 'k9', word: 'Percolator', category: 'Kitchen', difficulty: 'hard', description: 'Classic method for heating water up through ground coffee.' },
  { id: 'k10', word: 'Colander', category: 'Kitchen', difficulty: 'medium', description: 'Bowl with multiple holes to strain cooked pasta.' },

  // Office
  { id: 'o1', word: 'Stapler', category: 'Office', difficulty: 'easy', description: 'Binds multiple pieces of paper together with wire.' },
  { id: 'o2', word: 'Whiteboard', category: 'Office', difficulty: 'easy', description: 'Large slick panel used for quick erasable markers.' },
  { id: 'o3', word: 'Paperclip', category: 'Office', difficulty: 'easy', description: 'Curved wire clip holding loose spreadsheets temporarily.' },
  { id: 'o4', word: 'Computer', category: 'Office', difficulty: 'easy', description: 'Electronic CPU system for typing and spreadsheets.' },
  { id: 'o5', word: 'Keyboard', category: 'Office', difficulty: 'easy', description: 'An arrangement of keys used for modern text command input.' },
  { id: 'o6', word: 'Projector', category: 'Office', difficulty: 'medium', description: 'Beams graphic records from computer to full screen wall.' },
  { id: 'o7', word: 'Paper Shredder', category: 'Office', difficulty: 'medium', description: 'Destroys critical secret files into thin paper strips.' },
  { id: 'o8', word: 'Filing Cabinet', category: 'Office', difficulty: 'easy', description: 'Metal chest with deep pull drawers to stack letters.' },
  { id: 'o9', word: 'Highlighter', category: 'Office', difficulty: 'easy', description: 'Semi-transparent glowing ink pen to highlight items.' },
  { id: 'o10', word: 'Rolodex', category: 'Office', difficulty: 'hard', description: 'Historic cylinder wheel containing corporate contact cards.' },

  // School
  { id: 's1', word: 'Backpack', category: 'School', difficulty: 'easy', description: 'Shoulder bag used to transport schoolbooks.' },
  { id: 's2', word: 'Microscope', category: 'School', difficulty: 'medium', description: 'Uses lenses to view invisible microbes or particles.' },
  { id: 's3', word: 'Protractor', category: 'School', difficulty: 'medium', description: 'D-shaped plastic ruler to compute degrees of angles.' },
  { id: 's4', word: 'Chalkboard', category: 'School', difficulty: 'easy', description: 'Slate slate or board written on with white brittle chalk.' },
  { id: 's5', word: 'Calculator', category: 'School', difficulty: 'easy', description: 'Add, subtract, and multiply math puzzles easily.' },
  { id: 's6', word: 'Paintbrush', category: 'School', difficulty: 'easy', description: 'Device containing bristles for coloring artwork.' },
  { id: 's7', word: 'Gymnasium', category: 'School', difficulty: 'medium', description: 'Large school hall filled with hoops for basketball.' },
  { id: 's8', word: 'Diploma', category: 'School', difficulty: 'medium', description: 'Certifies completion of dynamic academic requirements.' },
  { id: 's9', word: 'Cafeteria', category: 'School', difficulty: 'easy', description: 'Lively hall where students meet up for daily lunch trays.' },
  { id: 's10', word: 'Globe', category: 'School', difficulty: 'easy', description: 'Mini spherical map model showing our planet earth.' },

  // Food
  { id: 'f1', word: 'Pizza', category: 'Food', difficulty: 'easy', description: 'Flat dough baked with melted cheese and red sauce.' },
  { id: 'f2', word: 'Hamburger', category: 'Food', difficulty: 'easy', description: 'Meat patty served inside a split soft seed bun.' },
  { id: 'f3', word: 'Spaghetti', category: 'Food', difficulty: 'easy', description: 'Strand pasta twirled together with meatballs.' },
  { id: 'f4', word: 'Sushi', category: 'Food', difficulty: 'medium', description: 'Rolled seaweed wrapper locking seasoned rice and raw fish.' },
  { id: 'f5', word: 'Pineapple', category: 'Food', difficulty: 'easy', description: 'Prickly fruit housing a sweet golden inside.' },
  { id: 'f6', word: 'Croissant', category: 'Food', difficulty: 'hard', description: 'Crescent-shaped flaky buttery French pastry bread.' },
  { id: 'f7', word: 'Avocado', category: 'Food', difficulty: 'easy', description: 'Green pear-shaped fruit housing a giant stone seed.' },
  { id: 'f8', word: 'Broccoli', category: 'Food', difficulty: 'easy', description: 'Looks like micro green trees to eat with dip.' },
  { id: 'f9', word: 'Marshmallow', category: 'Food', difficulty: 'medium', description: 'Fluffy sugar cloud perfect for roasting on campfires.' },
  { id: 'f10', word: 'Pomegranate', category: 'Food', difficulty: 'hard', description: 'Thick red skin packing sweet, tart ruby seed capsules.' },

  // Vehicles
  { id: 'v1', word: 'Helicopter', category: 'Vehicles', difficulty: 'easy', description: 'Flying aircraft driven by quick spinning top propellers.' },
  { id: 'v2', word: 'Submarine', category: 'Vehicles', difficulty: 'medium', description: 'Navigates heavy oceans deep below water surfaces.' },
  { id: 'v3', word: 'Motorcycle', category: 'Vehicles', difficulty: 'easy', description: 'Two-wheeled roaring gasoline commuter cycle.' },
  { id: 'v4', word: 'Spaceship', category: 'Vehicles', difficulty: 'medium', description: 'Rocketing vehicles transporting explorers to space.' },
  { id: 'v5', word: 'Tractor', category: 'Vehicles', difficulty: 'easy', description: 'Lugged machinery perfect for hauling items in farms.' },
  { id: 'v6', word: 'Hot Air Balloon', category: 'Vehicles', difficulty: 'easy', description: 'Large lightweight nylon bag floating with gas flame.' },
  { id: 'v7', word: 'Segway', category: 'Vehicles', difficulty: 'medium', description: 'Two-wheeled self-balancing upright commuter cart.' },
  { id: 'v8', word: 'Zeppelin', category: 'Vehicles', difficulty: 'hard', description: 'Giant rigid airship cruising via internal helium gases.' },
  { id: 'v9', word: 'Bobsled', category: 'Vehicles', difficulty: 'hard', description: 'Sleek gravity cart hurtling down steep ice tubes.' },
  { id: 'v10', word: 'Ambulance', category: 'Vehicles', difficulty: 'easy', description: 'Siren van transporting patients to medical clinics.' },

  // Sports
  { id: 'sp1', word: 'Badminton', category: 'Sports', difficulty: 'medium', description: 'Racket sport hitting a feathery shuttlecock.' },
  { id: 'sp2', word: 'Snowboard', category: 'Sports', difficulty: 'easy', description: 'Glides swiftly down cold snow slopes on one board.' },
  { id: 'sp3', word: 'Trampoline', category: 'Sports', difficulty: 'easy', description: 'Flexible fabric sheet on springs to jump into the air.' },
  { id: 'sp4', word: 'Climbing Wall', category: 'Sports', difficulty: 'medium', description: 'Vertical panel fit with safe plastic hand grips.' },
  { id: 'sp5', word: 'Skateboard', category: 'Sports', difficulty: 'easy', description: 'Four-wheeled kick board for doing street tricks.' },
  { id: 'sp6', word: 'Archery', category: 'Sports', difficulty: 'medium', description: 'Fires sharp wood arrows at targets with dynamic bows.' },
  { id: 'sp7', word: 'Windsurfing', category: 'Sports', difficulty: 'hard', description: 'Surfing board paired with a flexible sail setup.' },
  { id: 'sp8', word: 'Dumbbell', category: 'Sports', difficulty: 'easy', description: 'Heavy cast iron core useful for regular workout sweeps.' },
  { id: 'sp9', word: 'Frisbee Golf', category: 'Sports', difficulty: 'medium', description: 'Throwing flying plates directly into chained net posts.' },
  { id: 'sp10', word: 'Gymnastics', category: 'Sports', difficulty: 'hard', description: 'Athletic balances on wood parallel bars or rings.' },

  // Technology
  { id: 't1', word: 'Smartphone', category: 'Technology', difficulty: 'easy', description: 'Pocket digital touch computer used for phone calls.' },
  { id: 't2', word: 'Microchip', category: 'Technology', difficulty: 'hard', description: 'Small crystalline silicon slice with logic gates.' },
  { id: 't3', word: 'Virtual Reality', category: 'Technology', difficulty: 'medium', description: 'Wearable goggles projecting user into full 3D setups.' },
  { id: 't4', word: 'Floppy Disk', category: 'Technology', difficulty: 'medium', description: 'Retro square storage card preserving small data files.' },
  { id: 't5', word: 'Server Rack', category: 'Technology', difficulty: 'medium', description: 'Tall metal cases stocking heavy networking servers.' },
  { id: 't6', word: '3D Printer', category: 'Technology', difficulty: 'medium', description: 'Melts plastic filaments layer by layer to form models.' },
  { id: 't7', word: 'Fiber Optic', category: 'Technology', difficulty: 'hard', description: 'Glass fibers guiding laser light signals for web data.' },
  { id: 't8', word: 'Smart Watch', category: 'Technology', difficulty: 'easy', description: 'Digital bracelet capturing fitness loops and time.' },
  { id: 't9', word: 'Solar Panel', category: 'Technology', difficulty: 'easy', description: 'Silicate cells collecting solar rays for power grids.' },
  { id: 't10', word: 'Robot Dog', category: 'Technology', difficulty: 'medium', description: 'Four-legged steel robotic companion with optical eyes.' }
];

// Localstorage state helpers
const LOCAL_STORAGE_KEY = 'scribble_custom_words';

export function getWordDatabase(): WordItem[] {
  try {
    const custom = localStorage.getItem(LOCAL_STORAGE_KEY);
    if (custom) {
      const parsed = JSON.parse(custom) as WordItem[];
      return [...INITIAL_WORD_DATABASE, ...parsed];
    }
  } catch (e) {
    console.error("Failed loading from local storage, fallback to static", e);
  }
  return INITIAL_WORD_DATABASE;
}

export function saveWordItem(word: Omit<WordItem, 'id'> & { id?: string }): WordItem {
  const current = getWordDatabase();
  const id = word.id || 'custom_' + Date.now() + '_' + Math.random().toString(36).substr(2, 5);
  const newWord: WordItem = {
    id,
    word: word.word.trim(),
    category: word.category,
    difficulty: word.difficulty,
    description: word.description?.trim() || '',
    createdBy: word.createdBy || 'user'
  };

  const customs = current.filter(w => w.id.startsWith('custom_'));
  
  if (word.id) {
    // Edit action
    const idx = customs.findIndex(w => w.id === word.id);
    if (idx > -1) {
      customs[idx] = newWord;
    } else {
      customs.push(newWord);
    }
  } else {
    // Add action
    customs.push(newWord);
  }

  localStorage.setItem(LOCAL_STORAGE_KEY, JSON.stringify(customs));
  return newWord;
}

export function deleteWordItem(id: string): boolean {
  if (id.startsWith('a') || id.startsWith('n') || id.startsWith('k') || id.startsWith('o') || id.startsWith('s') || id.startsWith('f') || id.startsWith('v') || id.startsWith('sp') || id.startsWith('t')) {
    // Cannot delete system words locally
    return false;
  }
  try {
    const custom = localStorage.getItem(LOCAL_STORAGE_KEY);
    if (custom) {
      const parsed = JSON.parse(custom) as WordItem[];
      const filtered = parsed.filter(w => w.id !== id);
      localStorage.setItem(LOCAL_STORAGE_KEY, JSON.stringify(filtered));
      return true;
    }
  } catch (e) {
    console.error("Error deleting custom word", e);
  }
  return false;
}

export function getRandomWord(category: WordCategory | 'All'): WordItem {
  const words = getWordDatabase();
  const filtered = category === 'All' 
    ? words 
    : words.filter(w => w.category.toLowerCase() === category.toLowerCase());
  
  if (filtered.length === 0) {
    // Fallback to absolute list
    const randIdx = Math.floor(Math.random() * words.length);
    return words[randIdx];
  }
  const randIdx = Math.floor(Math.random() * filtered.length);
  return filtered[randIdx];
}

export function generateWordHint(word: string, revealRatio = 0.3): string {
  const letters = word.split('');
  const totalLetters = letters.filter(c => c !== ' ').length;
  const numToReveal = Math.max(1, Math.floor(totalLetters * revealRatio));
  
  // Pick indices to reveal
  const indices = Array.from({ length: letters.length }, (_, i) => i)
    .filter(i => letters[i] !== ' ');
    
  const revealSet = new Set<number>();
  while (revealSet.size < numToReveal && indices.length > 0) {
    const randIdx = Math.floor(Math.random() * indices.length);
    revealSet.add(indices[randIdx]);
    indices.splice(randIdx, 1);
  }

  return letters.map((char, index) => {
    if (char === ' ') return ' ';
    if (revealSet.has(index)) return char;
    return '_';
  }).join(' ');
}
