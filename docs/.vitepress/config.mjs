import { defineConfig } from 'vitepress'
import { existsSync, readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { site, route } from '../../tools/docs/catalog.mjs'
import { tokenize } from './terms.mjs'

const preview = process.env.DOCS_PREVIEW === '1'
const dimensions = new Map()
export default defineConfig({
  srcDir: '.vitepress/content',
  srcExclude: ['public/**'],
  title: 'ECMPilot',
  description: 'Select source ports for lower TCP handshake latency on OpenWrt and ImmortalWrt.',
  cleanUrls: true,
  // VitePress treats .uci as an HTML route. Require the actual file in the staged tree.
  ignoreDeadLinks: [url => /^\/(v1\.0|next|latest)\/(zh|en)\//.test(url), url => /^\/(?:ECMPilot-handbook\.zip(?:\.sha256)?|(?:(?:zh|en)\/)?llms(?:-full)?\.txt|(?:en|zh)\/ai\/[a-z-]+\.txt)$/.test(url),
    url => /^\/(examples|research|data|schemas)\/[\w.-]+$/.test(url)
    && existsSync('docs/.vitepress/content/public' + url)],
  appearance: true,
  useWebFonts: false,
  vite: { publicDir: resolve('docs/.vitepress/content/public'), build: { sourcemap: false, license: { fileName: 'assets/dependencies.md' } } },
  router: { prefetchLinks: false },
  locales: {
    root: { label: 'English', lang: 'en' },
    en: { label: 'English', lang: 'en' },
    zh: { label: '简体中文', lang: 'zh-CN', description: '在 OpenWrt 和 ImmortalWrt 为新建 TCP 连接优选源端口。' }
  },
  head: [
    ['link', { rel: 'icon', type: 'image/svg+xml', href: '/favicon.svg' }],
    ['meta', { name: 'referrer', content: 'no-referrer' }],
    ['meta', { name: 'theme-color', content: '#1261d6', media: '(prefers-color-scheme: light)' }],
    ['meta', { name: 'theme-color', content: '#101722', media: '(prefers-color-scheme: dark)' }],
    ...(preview ? [['meta', { name: 'robots', content: 'noindex,nofollow' }]] : [])
  ],
  themeConfig: {
    search: { provider: 'local', options: {
      disableQueryPersistence: true, miniSearch: { options: { tokenize, storeFields: ['title', 'titles', 'text'] } }
    } }
  },
  markdown: {
    languageAlias: { uci: "shellscript" },
    headers: { level: [2, 3] },
    image: { lazyLoading: true },
    config(md) {
      const draw = md.renderer.rules.image
      md.renderer.rules.image = (tokens, index, ...rest) => {
        const token = tokens[index]
        const path = token.attrGet('src')
        if (/^\/media\/[\w/.-]+\.png$/.test(path) && !path.includes('..')) {
          if (!dimensions.has(path)) {
            const bytes = readFileSync('docs/.vitepress/content/public' + path)
            dimensions.set(path, [bytes.readUInt32BE(16), bytes.readUInt32BE(20)])
          }
          const [width, height] = dimensions.get(path)
          token.attrSet('width', String(width))
          token.attrSet('height', String(height))
          token.attrSet('decoding', 'async')
          if (path.startsWith('/media/guide/') && tokens[index-1]?.type !== 'link_open') {
            return '<a class="guide-image" href="' + path + '" rel="noopener noreferrer" target="_blank">' + draw(tokens, index, ...rest) + '</a>'
          }
        }
        return draw(tokens, index, ...rest)
      }
    }
  },
  transformHead({ pageData }) {
    const { language, slug } = pageData.frontmatter
    if (!slug) return [['meta', { name: 'robots', content: 'noindex' }]]
    const url = site + route(language, slug)
    const head = [
      ['link', { rel: 'canonical', href: url }],
      ['link', { rel: 'alternate', hreflang: 'en', href: site + route('en', slug) }],
      ['link', { rel: 'alternate', hreflang: 'zh-CN', href: site + route('zh', slug) }],
      ['link', { rel: 'alternate', hreflang: 'x-default', href: site + route('en', slug) }],
      ['meta', { property: 'og:title', content: pageData.title + ' · ECMPilot' }],
      ['meta', { property: 'og:description', content: pageData.description }],
      ['meta', { property: 'og:type', content: slug === 'index' ? 'website' : 'article' }],
      ['meta', { property: 'og:locale', content: language === 'zh' ? 'zh_CN' : 'en_US' }],
      ['meta', { property: 'og:url', content: url }],
      ['meta', { property: 'og:image', content: site + '/media/social.png' }],
      ['meta', { name: 'twitter:card', content: 'summary_large_image' }]
    ]
    if (pageData.relativePath === 'index.md') {
      head.push(['script', {}, `(function(){let lang;try{lang=localStorage.getItem('ecmpilot-lang')}catch{}if(!['zh','en'].includes(lang))lang=/^zh/i.test(navigator.language)?'zh':'en';location.replace('/'+lang+'/'+location.hash)})()`])
    }
    return head
  }
})
