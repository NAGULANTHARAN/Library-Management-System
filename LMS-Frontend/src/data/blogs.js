export const BLOG_POSTS = [
  {
    slug: 'why-stories-stay-with-us',
    category: 'Reflections',
    title: 'Why Stories Stay With Us',
    excerpt:
      'Long after the final page is turned, certain characters, quiet conversations, and emotional turning points remain part of how we understand our own lives.',
    readingTime: '4 min read',
    publishedDate: 'April 2026',
    accent: 'emerald',
    coverTheme: {
      bg: '#F3F7F4',
      border: '#DCE7E0',
      tagBg: '#E6F1EC',
      tagText: '#143D30'
    },
    content: [
      'Most of what we read online disappears from memory within an hour. Headlines blur together, quick updates replace one another, and our attention moves on before an idea ever has time to settle. Yet a well-told story behaves differently: a scene from a novel read years ago can still surface in the middle of an ordinary afternoon.',
      'Psychologists and literary scholars often point to the quiet intimacy of fiction. When we step into a story about love, heartbreak, longing, or resilience, we are not simply observing events from a distance. We are inhabiting another person’s inner life—feeling the hesitation before an honest conversation, or the ache of a missed chance.',
      'Stories stay with us because they give language to experiences we sometimes struggle to articulate ourselves. A single chapter in a classic romantic novel or a short philosophical tale can mirror a season of change, a friendship that faded, or the courage required to begin again.',
      'At Readsify, our digital catalog focuses on literature that rewards unhurried attention—works that invite you to pause, reflect, and return whenever you need perspective.'
    ]
  },
  {
    slug: 'finding-comfort-in-books',
    category: 'Reading Life',
    title: 'Finding Comfort in Books',
    excerpt:
      'Why returning to familiar pages, gentle human stories, and quiet reading rituals offers genuine stillness in a noisy digital world.',
    readingTime: '5 min read',
    publishedDate: 'April 2026',
    accent: 'amber',
    coverTheme: {
      bg: '#FBF8F1',
      border: '#EFE6D2',
      tagBg: '#F6EBD2',
      tagText: '#6B4A12'
    },
    content: [
      'There is a specific kind of relief that comes from opening a book at the end of a long day. Unlike feeds designed to keep you scrolling indefinitely, a book has clear edges: a beginning, a pace set by the reader, and space to breathe between paragraphs.',
      'Comfort reading is not about avoiding depth. Often, the most reassuring books are honest about loneliness, grief, heartbreak, and personal growth. Seeing characters navigate uncertainty with grace reminds us that difficult chapters are universal—and temporary.',
      'A thoughtful digital reading environment should protect that sense of calm. Adjustable typography, warm paper-inspired reading themes, and distraction-free full-screen pages help recreate the quiet focus of sitting with a physical book.',
      'Whether you read ten pages before sleep or lose an entire Sunday afternoon inside a novel, a reliable shelf of meaningful stories is one of the simplest comforts you can keep close.'
    ]
  },
  {
    slug: 'the-beauty-of-reading-slowly',
    category: 'Mindful Reading',
    title: 'The Beauty of Reading Slowly',
    excerpt:
      'Trading speed-skimming for deliberate page turns lets every sentence breathe and turns reading back into a personal conversation.',
    readingTime: '4 min read',
    publishedDate: 'April 2026',
    accent: 'forest',
    coverTheme: {
      bg: '#F4F6F8',
      border: '#DFE5EA',
      tagBg: '#E7EEF2',
      tagText: '#1D3549'
    },
    content: [
      'Modern digital habits train us to skim. We scan emails, jump through summaries, and measure reading by how quickly we can clear a list. When we bring that same urgency to literature, we miss the very texture that makes a book worth opening.',
      'Reading slowly means noticing rhythm—the cadence of a sentence, the unspoken tension in a dialogue, and the quiet details that reveal who a character truly is. When you slow down, a short story of twenty pages can hold as much weight as a multi-volume epic.',
      'Keeping bookmarks, saving quotes in your thoughts, and picking up smoothly from your exact last page allow reading to unfold over days or weeks without losing the thread. Progress becomes less about finishing fast and more about being present with each page.',
      'Take your time. The right story does not ask you to rush—it simply waits for you to turn the next page.'
    ]
  }
];

export const getBlogBySlug = (slug) => BLOG_POSTS.find((post) => post.slug === slug);
