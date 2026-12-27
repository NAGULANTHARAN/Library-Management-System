const { normalizeIsbn, normalizeText } = require('../../../utils/isbnDeduplication');
const { sanitizeProviderUrl, TARGET_CATEGORIES, verifyCopyrightCompliance } = require('./book-validation.service');

const STORYTELLING_CATEGORY_RULES = [
  {
    category: 'Unrequited Love',
    patterns: [
      /unrequited love/i, /unrequited/i, /cyrano de bergerac/i, /white nights/i,
      /the sorrows of young werther/i, /sorrows of young werther/i, /nightingale and the rose/i,
      /one-sided love/i, /unreturned love/i, /hopeless love/i
    ]
  },
  {
    category: 'First Love',
    patterns: [
      /first love/i, /young love/i, /youthful romance/i, /spring torrents/i,
      /a room with a view/i, /romeo and juliet/i, /paul and virginia/i,
      /adolescent love/i, /early romance/i
    ]
  },
  {
    category: 'Second Chance Romance',
    patterns: [
      /second chance/i, /persuasion/i, /reconciliation/i, /lost and found love/i,
      /rekindled/i, /former lovers/i, /lady of the lake/i
    ]
  },
  {
    category: 'Long-Distance Relationships',
    patterns: [
      /long-distance/i, /epistolary romance/i, /letters to a lover/i, /separation.*love/i,
      /far away.*love/i, /lovers parted/i, /evelina/i, /love letters/i, /absent lover/i
    ]
  },
  {
    category: 'Tragic Romance',
    patterns: [
      /tragic romance/i, /wuthering heights/i, /anna karenina/i, /ethan frome/i,
      /tess of the d'urbervilles/i, /tess of the durbervilles/i, /madame bovary/i,
      /camille/i, /lady of the camellias/i, /tristan and iseult/i, /doomed love/i,
      /the awakening/i, /return of the native/i, /house of mirth/i
    ]
  },
  {
    category: 'Lost Love',
    patterns: [
      /lost love/i, /the great gatsby/i, /beautiful and damned/i, /age of innocence/i,
      /eugenie grandet/i, /evangeline/i, /forlorn/i, /lost bride/i, /widowed/i
    ]
  },
  {
    category: 'Heartbreak & Breakup',
    patterns: [
      /heartbreak/i, /breakup/i, /broken heart/i, /jude the obscure/i, /lady with the dog/i,
      /story of an hour/i, /the necklace/i, /divorce/i, /infidelity/i, /betrayal.*love/i,
      /jilted/i, /mayor of casterbridge/i, /heartbroken/i, /sorrow/i
    ]
  },
  {
    category: 'Classic Romantic Novels',
    patterns: [
      /pride and prejudice/i, /sense and sensibility/i, /emma\b/i, /mansfield park/i,
      /jane eyre/i, /north and south/i, /wives and daughters/i, /scarlet pimpernel/i,
      /enchanted april/i, /blue castle/i, /far from the madding crowd/i, /agnes grey/i,
      /tenant of wildfell hall/i, /villette/i, /middlemarch/i
    ]
  },
  {
    category: 'Love & Romance',
    patterns: [
      /romance/i, /love stories/i, /love story/i, /courtship/i, /marriage/i,
      /man-woman relationships/i, /bride/i, /wedding/i, /romantic/i, /sweetheart/i,
      /howards end/i, /little women/i, /good wives/i
    ]
  },
  {
    category: 'Philosophical Fiction',
    patterns: [
      /philosophical/i, /siddhartha/i, /death of ivan ilyich/i, /dream of a ridiculous man/i,
      /brothers karamazov/i, /candide/i, /the idiot/i, /picture of dorian gray/i,
      /the man who was thursday/i, /napoleon of notting hill/i, /time machine/i,
      /island of doctor moreau/i, /rasselas/i, /utopia/i, /existential/i, /meaning of life/i
    ]
  },
  {
    category: 'Psychological Fiction',
    patterns: [
      /psychological/i, /notes from underground/i, /crime and punishment/i,
      /yellow wallpaper/i, /dr jekyll and mr hyde/i, /turn of the screw/i,
      /heart of darkness/i, /scarlet letter/i, /tell-tale heart/i, /metamorphosis/i,
      /portrait of the artist/i, /invisible man/i, /conscience/i, /inner conflict/i
    ]
  },
  {
    category: 'Loneliness & Isolation',
    patterns: [
      /loneliness/i, /isolation/i, /solitude/i, /bartleby/i, /the overcoat/i,
      /castaway/i, /robinson crusoe/i, /hermit/i, /alienation/i, /outcast/i, /silas marner/i
    ]
  },
  {
    category: 'Friendship',
    patterns: [
      /friendship/i, /devoted friend/i, /friends/i, /comrades/i, /companionship/i,
      /wind in the willows/i, /three musketeers/i, /damon and pythias/i, /anne of avonlea/i,
      /fellowship/i
    ]
  },
  {
    category: 'Sacrifice & Humanity',
    patterns: [
      /sacrifice/i, /humanity/i, /gift of the magi/i, /happy prince/i, /selfish giant/i,
      /tale of two cities/i, /les miserables/i, /les misérables/i, /what men live by/i,
      /compassion/i, /redemption/i, /charity/i, /altruism/i
    ]
  },
  {
    category: 'Healing & Hope',
    patterns: [
      /healing/i, /hope/i, /secret garden/i, /pollyanna/i, /christmas carol/i,
      /last leaf/i, /heidi/i, /black beauty/i, /resilience/i, /renewal/i, /recovery/i
    ]
  },
  {
    category: 'Self-Discovery Stories',
    patterns: [
      /self-discovery/i, /self discovery/i, /three questions/i, /how much land does a man need/i,
      /as a man thinketh/i, /awakening/i, /pilgrim's progress/i, /journey of self/i,
      /spiritual awakening/i
    ]
  },
  {
    category: 'Coming-of-Age Stories',
    patterns: [
      /bildungsroman/i, /coming-of-age/i, /coming of age/i, /anne of green gables/i,
      /great expectations/i, /david copperfield/i, /oliver twist/i, /little princess/i,
      /little men/i, /tom sawyer/i, /huckleberry finn/i, /growing up/i, /youth/i
    ]
  },
  {
    category: 'Family & Relationships',
    patterns: [
      /family/i, /families/i, /domestic fiction/i, /mothers and daughters/i,
      /fathers and sons/i, /siblings/i, /sisters/i, /parents/i, /household/i,
      /swiss family robinson/i, /railway children/i, /cranford/i
    ]
  },
  {
    category: 'Meaningful Short Stories',
    patterns: [
      /short stories/i, /short story/i, /the bet/i, /the darling/i, /the kiss/i,
      /cop and the anthem/i, /just so stories/i, /fables/i, /aesop/i, /parables/i,
      /tales/i, /sketches/i
    ]
  },
  {
    category: 'Inspirational Fiction',
    patterns: [
      /inspirational/i, /uplifting/i, /moral/i, /conduct of life/i, /courage/i,
      /virtue/i, /perseverance/i, /ben-hur/i, /quo vadis/i
    ]
  },
  {
    category: 'Life Stories',
    patterns: [
      /autobiography/i, /biography/i, /memoir/i, /my life/i, /story of my life/i,
      /life story/i, /confessions/i, /diary/i, /narrative of the life/i, /up from slavery/i
    ]
  },
  {
    category: 'Mystery & Thriller',
    patterns: [
      /mystery/i, /mysteries/i, /detective/i, /thriller/i, /suspense/i,
      /sherlock holmes/i, /hound of the baskervilles/i, /study in scarlet/i,
      /sign of the four/i, /moonstone/i, /woman in white/i, /thirty-nine steps/i,
      /phantom of the opera/i, /dracula/i, /frankenstein/i, /horror/i, /ghost stories/i
    ]
  },
  {
    category: 'Adventure Fiction',
    patterns: [
      /adventure/i, /treasure island/i, /kidnapped/i, /monte cristo/i, /sea stories/i,
      /call of the wild/i, /white fang/i, /around the world in eighty days/i,
      /journey to the center/i, /twenty thousand leagues/i, /mysterious island/i,
      /lost world/i, /king solomon/i, /prisoner of zenda/i, /jungle book/i
    ]
  },
  {
    category: 'Fantasy Fiction',
    patterns: [
      /fantasy/i, /fairy tale/i, /fairy tales/i, /wonderland/i, /looking-glass/i,
      /wizard of oz/i, /peter pan/i, /mythology/i, /arabian nights/i, /blue fairy/i,
      /legends/i, /folklore/i, /magic/i
    ]
  },
  {
    category: 'Contemporary Fiction',
    patterns: [
      /contemporary fiction/i, /modern life/i, /modern society/i
    ]
  },
  {
    category: 'Emotional Fiction',
    patterns: [
      /emotional/i, /melancholy/i, /passion/i, /grief/i, /yearning/i, /compassion/i,
      /human condition/i, /drama/i, /fiction/i, /novel/i, /stories/i, /literature/i
    ]
  }
];

const EMOTIONAL_THEME_RULES = [
  { theme: 'Love & Devotion', pattern: /love|romance|courtship|marriage|devot|affection|heart/i },
  { theme: 'Heartbreak & Longing', pattern: /heartbreak|unrequited|lost love|sorrow|grief|betrayal|separation|longing/i },
  { theme: 'Philosophy & Meaning', pattern: /philosoph|existential|soul|meaning|truth|moral|enlightenment|conscience/i },
  { theme: 'Human Psychology', pattern: /psycholog|mind|madness|guilt|obsession|alienation|solitude|loneliness/i },
  { theme: 'Hope & Healing', pattern: /hope|healing|resilience|redeem|grace|compassion|kindness|forgiveness/i },
  { theme: 'Friendship & Loyalty', pattern: /friend|companion|loyal|brotherhood|sisterhood|fellowship|camaraderie/i },
  { theme: 'Family & Bonds', pattern: /family|mother|father|sister|brother|daughter|son|home|domestic/i },
  { theme: 'Youth & Coming of Age', pattern: /coming of age|youth|childhood|growing up|awakening|innocence/i }
];

/**
 * Normalizes a language code strictly. Unknown or missing codes return 'unknown'
 * so they are held/rejected instead of blindly treated as English.
 */
const normalizeLanguageCode = (lang) => {
  if (!lang || typeof lang !== 'string') return 'unknown';
  const l = lang.toLowerCase().trim();
  if (!l || l === 'und' || l === 'mul' || l === 'unknown') return 'unknown';
  if (l === 'en' || l === 'eng' || l === 'english' || l.startsWith('en-') || l.startsWith('en_')) return 'en';
  if (l === 'ta' || l === 'tam' || l === 'tamil' || l.startsWith('ta-') || l.startsWith('ta_')) return 'ta';
  return l.slice(0, 8);
};

const normalizeAuthorName = (name) => {
  if (!name || typeof name !== 'string') return '';
  let cleaned = name.trim();
  if (/^[^,]+,\s*[^,]+$/.test(cleaned)) {
    const parts = cleaned.split(',').map((p) => p.trim());
    if (parts.length === 2 && !/\b(jr|sr|ii|iii|iv)\b/i.test(parts[1])) {
      cleaned = `${parts[1]} ${parts[0]}`.trim();
    }
  }
  return cleaned;
};

const mapToCanonicalCategories = (rawSubjects = [], rawBookshelves = [], title = '', description = '') => {
  const titleHay = `${title}`;
  const fullHay = `${title} ${rawSubjects.join(' ')} ${rawBookshelves.join(' ')} ${description.slice(0, 600)}`;
  const matched = new Set();

  // First pass: match specific title & subject rules strongly
  for (const rule of STORYTELLING_CATEGORY_RULES) {
    if (rule.patterns.some((rx) => rx.test(titleHay) || rx.test(fullHay))) {
      matched.add(rule.category);
    }
  }

  if (matched.size === 0) {
    matched.add('Emotional Fiction');
  }

  const list = Array.from(matched).filter((c) => TARGET_CATEGORIES.includes(c));
  // Prefer high-signal emotional/theme categories over fallback 'Emotional Fiction'
  const specific = list.find((c) => c !== 'Emotional Fiction' && c !== 'Contemporary Fiction');
  const primaryCategory = specific || list[0] || 'Emotional Fiction';

  const emotionalThemes = EMOTIONAL_THEME_RULES
    .filter((r) => r.pattern.test(fullHay))
    .map((r) => r.theme);

  const storyTags = Array.from(new Set([...list, ...emotionalThemes])).slice(0, 12);

  return {
    primaryCategory,
    categories: list.length > 0 ? list.slice(0, 6) : [primaryCategory],
    emotionalThemes: emotionalThemes.slice(0, 6),
    storyTags
  };
};

/**
 * Normalizes any provider output into the canonical Book schema payload.
 */
const normalizeBookPayload = (raw) => {
  const rawLang = raw.language || (Array.isArray(raw.languages) && raw.languages[0]) || '';
  const language = normalizeLanguageCode(rawLang);
  const languages = Array.isArray(raw.languages) && raw.languages.length > 0
    ? Array.from(new Set(raw.languages.map(normalizeLanguageCode)))
    : [language];

  const rawAuthors = Array.isArray(raw.authors) && raw.authors.length > 0
    ? raw.authors
    : [raw.author || 'Unknown Author'];

  const authors = rawAuthors.map(normalizeAuthorName).filter(Boolean);
  const author = authors.join(', ') || 'Unknown Author';

  const authorDetails = Array.isArray(raw.authorDetails) && raw.authorDetails.length > 0
    ? raw.authorDetails.map((a) => ({
        name: normalizeAuthorName(a.name || ''),
        birthYear: typeof a.birthYear === 'number' ? a.birthYear : null,
        deathYear: typeof a.deathYear === 'number' ? a.deathYear : null
      }))
    : authors.map((name) => ({ name, birthYear: null, deathYear: null }));

  const { isbn10, isbn13, primaryIsbn } = normalizeIsbn(raw.isbn || raw.isbn13 || raw.isbn10 || '');
  const subjects = Array.isArray(raw.subjects) ? raw.subjects.slice(0, 15) : [];
  const tags = Array.isArray(raw.tags) ? raw.tags.slice(0, 15) : [];
  const description = (raw.description || '').trim();
  const { primaryCategory, categories, emotionalThemes, storyTags } = mapToCanonicalCategories(
    subjects,
    [...(raw.categories || []), ...tags],
    raw.title || '',
    description
  );

  const formats = (Array.isArray(raw.formats) ? raw.formats : [])
    .map((f) => ({
      type: (f.type || '').toLowerCase(),
      mimeType: f.mimeType || '',
      url: sanitizeProviderUrl(f.url),
      fileSize: Number(f.fileSize) || 0,
      canRead: Boolean(f.canRead),
      canDownload: Boolean(f.canDownload),
      lastVerifiedAt: f.lastVerifiedAt || new Date()
    }))
    .filter((f) => f.url);

  const preferredReadFormat =
    formats.find((f) => f.canRead && f.type === 'epub') ||
    formats.find((f) => f.canRead && f.type === 'html') ||
    formats.find((f) => f.canRead && f.type === 'txt') ||
    formats.find((f) => f.canRead && f.type === 'pdf');

  const readUrl = sanitizeProviderUrl(raw.readUrl) || (preferredReadFormat ? preferredReadFormat.url : '');
  const previewUrl = sanitizeProviderUrl(raw.previewUrl || raw.previewLink || raw.sourceUrl);
  const coverImage = sanitizeProviderUrl(raw.coverImage) || '';
  const thumbnail = sanitizeProviderUrl(raw.thumbnail || raw.thumbnailImage) || coverImage;

  const yearMatch = String(raw.publishedDate || raw.publicationYear || '').match(/\b(1[0-9]{3}|20[0-9]{2})\b/);
  const publicationYear = raw.publicationYear || (yearMatch ? parseInt(yearMatch[1], 10) : null);

  const rights = verifyCopyrightCompliance({
    ...raw,
    authorDetails,
    publicationYear,
    formats,
    readUrl
  });

  const isDownloadable = rights.isDownloadable && formats.some((f) => f.canDownload);
  const isReadable = rights.isReadable && (Boolean(readUrl) || formats.some((f) => f.canRead));

  const provider = raw.source || 'manual';
  const externalId = String(raw.sourceId || raw.externalId || '');
  const sourceUrl = sanitizeProviderUrl(raw.sourceUrl) || previewUrl;

  const identifiers = {
    gutenbergId: raw.identifiers?.gutenbergId || (provider === 'gutendex' || provider === 'gutenberg' ? externalId : ''),
    openLibraryId: raw.identifiers?.openLibraryId || raw.openLibraryWorkId || (provider === 'open_library' ? externalId : ''),
    googleBooksId: raw.identifiers?.googleBooksId || (provider === 'google_books' ? externalId : ''),
    internetArchiveId: raw.identifiers?.internetArchiveId || (provider === 'internet_archive' ? externalId : ''),
    standardEbooksId: raw.identifiers?.standardEbooksId || (provider === 'standard_ebooks' ? externalId : ''),
    wikisourceId: raw.identifiers?.wikisourceId || (provider === 'wikisource' ? externalId : '')
  };

  return {
    title: (raw.title || 'Untitled').trim(),
    subtitle: (raw.subtitle || '').trim(),
    normalizedTitle: normalizeText(raw.title || ''),
    author,
    authors,
    normalizedAuthors: authors.map((a) => normalizeText(a)).filter(Boolean),
    authorDetails,
    description,
    categoryName: raw.categoryName && TARGET_CATEGORIES.includes(raw.categoryName) ? raw.categoryName : primaryCategory,
    categories: categories.length > 0 ? categories : [primaryCategory],
    subjects,
    tags: Array.from(new Set([...tags, ...storyTags])).slice(0, 15),
    emotionalThemes,
    storyTags,
    language,
    languages,
    isbn10,
    isbn13,
    isbn: primaryIsbn || '',
    publisher: (raw.publisher || '').trim(),
    publishedDate: (raw.publishedDate || (publicationYear ? String(publicationYear) : '')).trim(),
    publicationYear,
    pageCount: Number(raw.pageCount || raw.numberOfPages) || 0,
    numberOfPages: Number(raw.numberOfPages || raw.pageCount) || 0,
    coverImage,
    thumbnail,
    thumbnailImage: thumbnail,
    source: provider,
    sourceId: externalId,
    sourceUrl,
    sources: externalId
      ? [{ provider, externalId, sourceUrl, lastSyncedAt: new Date() }]
      : [],
    identifiers,
    formats,
    readUrl,
    previewUrl,
    previewLink: previewUrl,
    accessType: rights.accessType,
    copyrightStatus: rights.copyrightStatus,
    license: raw.license || '',
    licenseUrl: raw.licenseUrl || '',
    rightsEvidenceUrl: raw.rightsEvidenceUrl || sourceUrl || raw.licenseUrl || '',
    permittedTerritories: rights.permittedTerritories,
    rightsVerifiedAt: rights.rightsVerifiedAt,
    isFree: rights.isFree,
    isReadable,
    isDownloadable,
    isPublished: language === 'en',
    sourceDownloadCount: Number(raw.sourceDownloadCount) || 0,
    importStatus: language !== 'en' ? 'needs_review' : (isReadable ? 'verified' : 'imported'),
    openLibraryWorkId: identifiers.openLibraryId || raw.openLibraryWorkId || '',
    openLibraryEditionIds: raw.openLibraryEditionIds || [],
    googleBooksVolumeIds: identifiers.googleBooksId ? [identifiers.googleBooksId] : (raw.googleBooksVolumeIds || []),
    sourceProviders: [provider],
    externalDataSource: provider,
    externalBookId: externalId,
    externalLinks: {
      preview: previewUrl || readUrl,
      purchase: raw.buyLink || raw.externalPurchaseLink || '',
      info: sourceUrl
    },
    lastSyncedAt: new Date()
  };
};

module.exports = {
  normalizeLanguageCode,
  normalizeAuthorName,
  mapToCanonicalCategories,
  normalizeBookPayload
};
