import { computed } from 'vue'
import { useData } from 'vitepress'
import sections from '../generated/navigation.json'
import { repository } from '../../../tools/docs/catalog.mjs'

export { repository, sections }
export function contentInfo() {
  const { frontmatter, page } = useData()
  const zh = computed(() => frontmatter.value.language === 'zh')
  const locale = computed(() => zh.value ? 'zh' : 'en')
  const slug = computed(() => frontmatter.value.slug || '')
  const group = computed(() => sections.find(g => g.rows.some(row => row[0] === slug.value)))
  const category = computed(() => group.value?.key || slug.value)
  const readerMenu = computed(() => sections.filter(g => g.key === category.value))
  const flat = computed(() => readerMenu.value.flatMap(g => g.rows))
  const adjacent = computed(() => {
    const index = flat.value.findIndex(item => item[0] === slug.value)
    return index < 0 ? [] : [flat.value[index - 1], flat.value[index + 1]]
  })
  const root = computed(() => '/' + locale.value + '/')
  const pageUrl = computed(() => root.value + (slug.value === 'index' ? '' : slug.value))
  const text = (en, cn) => zh.value ? cn : en
  const label = item => text(item[1], item[2])
  return { zh, page, locale, slug, group, category, readerMenu, adjacent, root, pageUrl, text, label }
}
