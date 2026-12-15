import { readdirSync, readFileSync } from 'node:fs'
import { join, relative } from 'node:path'

const DIST = 'dist'
const INDEX_PAGES: Record<string, string> = {
  'categories.html': 'Categories',
  'tags.html': 'Tags',
  'archives.html': 'Archives',
  'projects.html': 'Projects',
}
// Exact-title anchors: proof that display names survive the lossy slug.
const ANCHORS: Record<string, string> = {
  'categories/macos.html': 'Category: macOS',
  'categories/thong-bao.html': 'Category: Thông báo',
  'projects-by-tech/c-sharp.html': 'Projects: C#',
  'tags/ssh.html': 'Tag: SSH',
  'tags/makefile.html': 'Tag: Makefile',
}
// One badge per term on the index pages, whatever the frontmatter spellings are.
const INDEX_TERM_LINKS: Record<string, string[]> = {
  'tags.html': ['/tags/ssh', '/tags/makefile'],
  'categories.html': ['/categories/thong-bao'],
}
// Pre-existing duplicate titles outside this issue's boundary (product landing
// pages vs project pages). Recorded so the check cannot silently grow.
const KNOWN_DUPLICATE_TITLES = new Set(['Resume CLI', 'skill-manager-cli'])

const failures: string[] = []
const fail = (message: string) => failures.push(message)

const walk = (dir: string): string[] =>
  readdirSync(dir, { withFileTypes: true }).flatMap((entry) =>
    entry.isDirectory() ? walk(join(dir, entry.name)) : entry.name.endsWith('.html') ? [join(dir, entry.name)] : [],
  )

const read = (file: string) => readFileSync(file, 'utf-8')

const headOf = (html: string): string => {
  const start = html.indexOf('<head>')
  const end = html.indexOf('</head>')
  return start >= 0 && end > start ? html.slice(start, end) : ''
}

const docTitle = (html: string): string => {
  const match = headOf(html).match(/<title>([^<]*)<\/title>/)
  return match ? match[1] : ''
}

const metaContent = (html: string, key: string, value: string): string => {
  const match = headOf(html).match(new RegExp(`<meta ${key}="${value}" content="([^"]*)"`))
  return match ? match[1] : ''
}

const h1Text = (html: string): string => {
  const match = html.match(/<h1[^>]*>([\s\S]*?)<\/h1>/)
  return match ? match[1].replace(/<[^>]*>/g, '').trim() : ''
}

const suffixOf = (titles: string[]): string => {
  const sample = titles.find((title) => title.includes(' | '))
  return sample ? sample.slice(sample.indexOf(' | ')) : ''
}

const LISTING_GROUP = /^(categories|tags|archives|projects-by-tech)\/([^/]+)\.html$/
const PREFIX: Record<string, string> = {
  categories: 'Category: ',
  tags: 'Tag: ',
  'projects-by-tech': 'Projects: ',
  archives: 'Archives: ',
}

const files = walk(DIST).sort()
const pages = files.map((file) => {
  const html = read(file)
  return { path: relative(DIST, file), title: docTitle(html), html }
})
const siteTitle =
  pages.map((page) => metaContent(page.html, 'property', 'og:site_name')).find((value) => value !== '') ?? ''
const suffix = suffixOf(pages.map((page) => page.title))
const stem = (title: string) => (suffix && title.endsWith(suffix) ? title.slice(0, -suffix.length) : title)

const listingPages = pages.filter((page) => page.path in INDEX_PAGES || LISTING_GROUP.test(page.path))
const otherPages = pages.filter((page) => !listingPages.includes(page))

if (!siteTitle) fail('could not read og:site_name, cannot judge the site-title fallback')
if (!suffix) fail('could not derive the site-title suffix, cannot verify title composition')

// 1-3: each listing page names itself; index pages use their group name; dynamic ones their prefix + display name.
for (const page of listingPages) {
  const indexName = INDEX_PAGES[page.path]
  const dynamic = page.path.match(LISTING_GROUP)
  if (!page.title) {
    fail(`${page.path}: empty <title>`)
    continue
  }
  if (stem(page.title) === siteTitle) {
    fail(`${page.path}: title is the bare site title`)
    continue
  }
  if (indexName) {
    const expected = indexName + suffix
    if (page.title !== expected)
      fail(`${page.path}: title ${JSON.stringify(page.title)} !== ${JSON.stringify(expected)}`)
    continue
  }
  const group = dynamic?.[1] ?? ''
  const slug = dynamic?.[2] ?? ''
  if (!stem(page.title).startsWith(PREFIX[group])) {
    fail(`${page.path}: title missing prefix ${JSON.stringify(PREFIX[group])}`)
    continue
  }
  const name = stem(page.title).slice(PREFIX[group].length)
  if (!name) fail(`${page.path}: title carries no display name`)
  if (group === 'archives' && name !== slug)
    fail(`${page.path}: archive title ${JSON.stringify(name)} !== year ${slug}`)
  if (page.title.length > 60) fail(`${page.path}: title is ${page.title.length} chars (> 60)`)
}

// Anchors: authored spellings must survive where the slug is lossy.
for (const [path, expected] of Object.entries(ANCHORS)) {
  const page = pages.find((candidate) => candidate.path === path)
  if (!page) {
    fail(`${path}: expected listing page was not generated`)
    continue
  }
  if (page.title !== expected + suffix)
    fail(`${path}: title ${JSON.stringify(page.title)} !== ${JSON.stringify(expected + suffix)}`)
}

// 5 muting: one title per listing page, and no listing page reuses another page's title.
const listingTitles = new Map<string, string>()
for (const page of listingPages) {
  const previous = listingTitles.get(page.title)
  if (previous) fail(`duplicate listing title ${JSON.stringify(page.title)}: ${previous} and ${page.path}`)
  listingTitles.set(page.title, page.path)
  const collision = otherPages.find((other) => other.title === page.title)
  if (collision) fail(`${page.path}: title collides with non-listing page ${collision.path}`)
}

// 4: social metadata mirrors the document title, and descriptions identify the page.
const seenDescriptions = new Map<string, string>()
for (const page of listingPages) {
  const ogTitle = metaContent(page.html, 'property', 'og:title')
  const twitterTitle = metaContent(page.html, 'name', 'twitter:title')
  if (ogTitle !== page.title)
    fail(`${page.path}: og:title ${JSON.stringify(ogTitle)} !== title ${JSON.stringify(page.title)}`)
  if (twitterTitle !== page.title) fail(`${page.path}: twitter:title ${JSON.stringify(twitterTitle)} !== title`)
  const description = metaContent(page.html, 'property', 'og:description')
  if (!description) {
    fail(`${page.path}: missing og:description`)
    continue
  }
  const previous = seenDescriptions.get(description)
  if (previous) fail(`duplicate listing description ${JSON.stringify(description)}: ${previous} and ${page.path}`)
  seenDescriptions.set(description, page.path)
}

// 5: the static heading must exist and match the display name, not the slug.
for (const page of pages) {
  if (!/^(categories|tags)\/[^/]+\.html$/.test(page.path)) continue
  const group = page.path.split('/')[0]
  const name = stem(page.title).slice(PREFIX[group].length)
  const heading = h1Text(page.html)
  if (!heading) fail(`${page.path}: empty <h1>`)
  else if (heading !== name)
    fail(`${page.path}: <h1> ${JSON.stringify(heading)} !== display name ${JSON.stringify(name)}`)
}

// 4: term index pages list one entry per term regardless of frontmatter spellings.
for (const [path, links] of Object.entries(INDEX_TERM_LINKS)) {
  const page = pages.find((candidate) => candidate.path === path)
  if (!page) {
    fail(`${path}: expected index page was not generated`)
    continue
  }
  for (const link of links) {
    const occurrences = page.html.split(`href="${link}"`).length - 1
    if (occurrences !== 1) fail(`${path}: expected exactly 1 badge for ${link}, found ${occurrences}`)
  }
}

// Report.
const duplicates = new Map<string, string[]>()
for (const page of pages) {
  if (KNOWN_DUPLICATE_TITLES.has(stem(page.title))) continue
  const bucket = duplicates.get(page.title) ?? []
  bucket.push(page.path)
  duplicates.set(page.title, bucket)
}
for (const [title, paths] of duplicates) {
  if (paths.length > 1) fail(`duplicate document title ${JSON.stringify(title)}: ${paths.join(', ')}`)
}

if (failures.length > 0) {
  console.error(`verify-titles: ${failures.length} finding(s)`)
  for (const failure of failures) console.error(`  - ${failure}`)
  process.exit(1)
}
console.log(`verify-titles: ${listingPages.length} listing pages and ${pages.length} pages total verified`)
