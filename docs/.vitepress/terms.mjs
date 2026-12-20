const vocabulary = [
  ['fallback', '回退', '旁路', '降级'], ['pool', 'stock', 'inventory', '库存', '补库', '补货'],
  ['probe', 'probes', '探测', '探针'], ['retest', 'recheck', '复测', '复检'], ['latency', 'rtt', '时延', '延迟'],
  ['source port', '源端口', '源口'], ['handshake', '握手', 'synack'], ['cooldown', '冷却', '冷却期'],
  ['wan', 'uplink', '出口', '线路'], ['install', '安装'], ['remove', 'uninstall', '卸载', '撤销'],
  ['troubleshooting', 'diagnose', '排障', '排查'], ['live', '优选'], ['observe', '观察'],
  ['benefit', '收益', '改善'], ['hit', 'hits', '命中'], ['protection', 'guard', '保护'],
  ['settings', 'configuration', '配置', '设置'], ['routing', '路由', '选路'],
  ['database', '数据库'], ['proxy', '代理'], ['history', '历史'], ['ike', 'ikuai', '爱快'],
  ['preflight', 'checklist', '安装前', '检查清单'], ['suitability', 'fit', '自检', '适用'],
  ['cgnat', '双重', '多层', '上级', '光猫'], ['mapping', '映射', '端口保持'],
  ['compatibility', '兼容', '架构'], ['signature', '签名', '验签'], ['backup', '备份']
]
// Index and query use identical segmentation, including when Intl.Segmenter is absent.
export function tokenize(value) {
  const text = String(value).toLowerCase()
  const tokens = []
  for (const match of text.matchAll(/[a-z0-9_]+|[\p{Script=Han}]+/gu)) {
    const word = match[0]
    if (/^[a-z0-9_]/.test(word) || word.length === 1) tokens.push(word)
    else for (let k = 0; k < word.length - 1; k++) tokens.push(word.slice(k, k + 2))
  }
  for (const [i, group] of vocabulary.entries()) {
    if (group.some(term => term.match(/^[a-z]/) ? (term.includes(' ') ? text.includes(term) : tokens.includes(term)) : text.includes(term))) tokens.push('ecmterm' + i)
  }
  return tokens
}
