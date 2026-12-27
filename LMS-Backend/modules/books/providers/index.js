const gutendexProvider = require('./gutendex.provider');
const gutenbergProvider = require('./gutenberg.provider');
const openlibraryProvider = require('./openlibrary.provider');
const googlebooksProvider = require('./googlebooks.provider');
const standardebooksProvider = require('./standardebooks.provider');
const internetarchiveProvider = require('./internetarchive.provider');
const wikisourceProvider = require('./wikisource.provider');

/**
 * Evaluated External Literary Sources (Compliance & API Audit):
 * - Global Grey Ebooks (globalgreyebooks.com): Static HTML/file download site with no official API or OPDS feed; prohibits hosting/mirroring their formatted compilations with Global Grey branding. Skipped to comply with source terms.
 * - Project Madurai (projectmadurai.org): Tamil-only archive without official API/OPDS; excluded under English-only storytelling policy.
 * - ManyBooks (manybooks.net): Mixes public domain and modern promotional titles; PD works originate from Project Gutenberg. Skipped.
 * - Feedbooks (feedbooks.com): Permanently shut down on March 15, 2024. Skipped.
 * - Smashwords (smashwords.com): Commercial platform prohibiting bulk harvesting. Skipped.
 * - Project Gutenberg Australia (gutenberg.org.au): Australian-only copyright rules differing from global public-domain compliance. Skipped.
 */
const EVALUATED_EXTERNAL_SOURCES = [
  { name: 'Global Grey Ebooks', url: 'https://www.globalgreyebooks.com/', integrated: false, reason: 'No public API or OPDS feed; terms prohibit re-hosting formatted packages with site branding.' },
  { name: 'Project Madurai', url: 'https://www.projectmadurai.org/', integrated: false, reason: 'Tamil-only repository without official API/OPDS; excluded by English-only policy.' },
  { name: 'ManyBooks', url: 'https://manybooks.net/', integrated: false, reason: 'Mixed public domain and copyrighted promotional content.' },
  { name: 'Feedbooks', url: 'https://www.feedbooks.com/', integrated: false, reason: 'Service shut down in March 2024.' },
  { name: 'Smashwords', url: 'https://www.smashwords.com/', integrated: false, reason: 'Commercial terms prohibit bulk automated catalog harvesting.' },
  { name: 'Project Gutenberg Australia', url: 'https://www.gutenberg.org.au/', integrated: false, reason: 'Australian-only copyright scope; ceased updates Jan 2025.' }
];

module.exports = {
  gutendex: gutendexProvider,
  gutenberg: gutenbergProvider,
  open_library: openlibraryProvider,
  google_books: googlebooksProvider,
  standard_ebooks: standardebooksProvider,
  internet_archive: internetarchiveProvider,
  wikisource: wikisourceProvider,
  EVALUATED_EXTERNAL_SOURCES
};
