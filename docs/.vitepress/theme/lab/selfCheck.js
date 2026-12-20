export function checkSteps(t) {
  function question(key, label, hint, options) {
    return { key, label, hint, options: { ...options, unknown: t('不确定', 'Unsure') } }
  }
  return [
    {
      title: t('系统与设备', 'System'),
      questions: [
        question('firmware', t('系统', 'Firmware'), t('在 LuCI「状态 → 概览」查看固件版本。', 'Check the firmware name in LuCI under Status → Overview.'), {
          openwrt: 'OpenWrt', immortalwrt: 'ImmortalWrt', other: t('其他', 'Other')
        }),
        question('release', t('稳定版系列', 'Stable release'), t('按版本号前两段选择，快照版选「其他」。', 'Use the first two version numbers. For snapshot builds, choose Other.'), {
          '24.10': '24.10', '25.12': '25.12', other: t('其他', 'Other')
        }),
        question('arch', t('软件包架构', 'Package architecture'), t('查看 /etc/openwrt_release 的 DISTRIB_ARCH。aarch64 属于 ARM64。', 'Read DISTRIB_ARCH in /etc/openwrt_release. An aarch64 build is ARM64.'), {
          x86_64: 'x86_64', arm64: 'ARM64', other: t('其他', 'Other')
        }),
        question('memory', t('总内存', 'Total RAM'), t('查看设备标称内存，虚拟机看分配量。', 'Check installed RAM or the memory assigned to the VM.'), {
          small: '≤ 256 MiB', low: '257–511 MiB', normal: '512–1023 MiB', large: '≥ 1 GiB'
        })
      ]
    },
    {
      title: t('网络与出口', 'Network'),
      questions: [
        question('role', t('设备角色', 'Router role'), t('按这段连接的实际拓扑选择。旁路设备也可承担出口 NAT。', 'Follow this connection. A side router can perform source NAT too.'), {
          gateway: t('主路由', 'Gateway'), side: t('旁路由', 'Side router'), host: t('本机客户端', 'Local client'), bridge: t('仅桥接或旁听', 'Bridge or tap only')
        }),
        question('flow', t('目标连接', 'Traffic path'), t('确认是这台设备转发、由它直接发起，还是走其他网关。', 'Check which device forwards or originates the outer connection.'), {
          forward: t('经过本机转发', 'Forwarded'), local: t('本机发起', 'Local'), bypass: t('绕过本机', 'Bypasses router')
        }),
        question('control', t('可指定出口源端口', 'Can set the source port'), t('核对本机能否对该连接执行源 NAT。只能看到流量还不够。', 'Check whether source NAT can set the port on this device. Visibility alone is insufficient.'), {
          yes: t('可以', 'Yes'), no: t('不能', 'No')
        }),
        question('wan', t('WAN IPv4', 'WAN IPv4'), t('在 LuCI「网络 → 接口」查看实际出口。私有地址和共享地址都选「非公网」。', 'Check the active WAN under Network → Interfaces. Count private and shared addresses as non-public.'), {
          public: t('固定公网', 'Static public'), dynamic: t('动态公网', 'Dynamic public'), private: t('非公网', 'Non-public'), none: t('无 IPv4', 'No IPv4')
        }),
        question('nat', t('上级 NAT', 'Upstream NAT'), t('从本机 WAN 向外看，检查光猫、上级路由和运营商是否再次转换地址。', 'Check for translation beyond this WAN at the modem, another gateway or the ISP.'), {
          none: t('无', 'None'), single: t('单层 NAT', 'One NAT'), cgnat: 'CGNAT', multi: t('多层 NAT', 'Multiple NATs')
        }),
        question('mapping', t('公网映射', 'Public mapping'), t('同一出口和目标下，比较相同源端口多次重连时对端看到的公网地址和端口。', 'Compare the public IP and port seen by the peer on repeated connections with the same WAN, endpoint and source port.'), {
          stable: t('端口保持', 'Port preserved'), translated: t('固定改写', 'Fixed rewrite'), unstable: t('映射不稳', 'Unstable')
        })
      ]
    },
    {
      title: t('业务与许可', 'Service'),
      questions: [
        question('service', t('业务类型', 'Service type'), t('选择真正建立外层连接的应用。', 'Identify the application opening the outer connection.'), {
          proxy: t('代理', 'Proxy'), vpn: 'VPN', remote: t('远程访问', 'Remote access'), api: t('接口或数据库', 'API or database'), other: t('其他', 'Other')
        }),
        question('protocol', t('外层协议', 'Outer transport'), t('查看客户端到网关的传输协议。隧道内的 TCP 可能由 UDP 承载。', 'Check the client-to-gateway transport. A UDP tunnel can carry TCP inside.'), {
          tcp: 'IPv4 TCP', udp: 'UDP / QUIC', ipv6: 'IPv6'
        }),
        question('endpoint', t('远端地址和端口', 'Remote IP and port'), t('确认公网 IPv4 和 TCP 端口。域名有多个结果时需选定可核实的公网 IPv4。', 'Check the public IPv4 and TCP port. If a name returns multiple addresses, choose the public IPv4 used by the service.'), {
          fixed: t('两者固定', 'Both fixed'), dns: t('域名可核对', 'Verifiable DNS'), variable: t('无法固定', 'Unstable')
        }),
        question('line', t('实际出口', 'Actual egress'), t('核对该客户端和该目标实际走的设备。单 WAN 也可用。', 'Check which device carries this client’s traffic to the target. A single WAN is sufficient.'), {
          single: t('单 WAN', 'One WAN'), pinned: t('多线已固定', 'Pinned WAN'), variable: t('线路不固定', 'Varies')
        }),
        question('permission', t('定期探测许可', 'Permission to probe'), t('确认服务方允许定期建立 TCP 连接，握手后即关闭。观察模式也会探测。', 'Confirm permission for periodic TCP handshakes followed by immediate close. Observe mode sends probes too.'), {
          yes: t('已许可', 'Allowed'), no: t('不允许', 'Denied')
        })
      ]
    },
    {
      title: t('收益线索', 'Potential gains'),
      questions: [
        question('frequency', t('新建频率', 'New connections'), t('看外层 TCP 握手次数。复用一条隧道的请求只算一次建连。', 'Count outer TCP handshakes. Many requests on a single tunnel count as one connection.'), {
          frequent: t('经常新建', 'Frequent'), occasional: t('偶尔新建', 'Occasional'), reuse: t('长期复用', 'Long-lived')
        }),
        question('delay', t('端口间延迟差', 'RTT by source port'), t('在同一出口和目标上比较多次握手。仅一次较快不算稳定差异。', 'Compare repeated handshakes on the same WAN and target. A single fast sample is inconclusive.'), {
          repeatable: t('可重复', 'Repeatable gap'), none: t('差异不明显', 'No clear gap'), untested: t('尚未测量', 'Untested')
        }),
        question('verify', t('核实公网映射', 'Mapping checks'), t('通过受控对端或服务方记录，按时间和目标比对多条连接的公网地址和源端口。', 'Match several connections by time and target against public IP and source port records at a controlled peer or the provider.'), {
          checked: t('已多次核实', 'Checked repeatedly'), can: t('可以核实', 'Can check'), cannot: t('无法核实', 'Cannot check')
        })
      ]
    }
  ]
}

export function assess(a, t) {
  const compatibility = ['compatibility', t('系统要求', 'System requirements')]
  const preflight = ['start/preflight', t('安装检查', 'Preflight checks')]
  const service = ['start/prepare', t('核对业务', 'Check the service')]
  const route = ['practice/multi-wan', t('核对出口', 'Check egress')]
  const nat = ['troubleshooting/nat', t('核对映射', 'Check NAT')]
  const experiment = ['evaluation/experiment', t('自测指南', 'Test for a gain')]
  const unknown = (...keys) => keys.some(key => !a[key] || a[key] === 'unknown')

  const system = { key: 'system', title: t('系统兼容性', 'System compatibility'), notes: [] }
  const network = { key: 'network', title: t('网络部署条件', 'Network readiness'), notes: [] }
  const benefit = { key: 'benefit', title: t('优化收益预期', 'Expected benefit'), notes: [] }

  if (a.firmware === 'other' || a.release === 'other')
    system.notes.push(t('仅支持 OpenWrt 与 ImmortalWrt 的 24.10、25.12 稳定版。', 'Only stable OpenWrt and ImmortalWrt 24.10 and 25.12 are supported.'))
  if (a.arch === 'arm64')
    system.notes.push(t('ARM64 套件尚未发布。', 'No ARM64 kit has been released.'))
  if (a.arch === 'other')
    system.notes.push(t('目前仅发布 x86_64 套件。', 'Only the x86_64 kit is available.'))

  if (system.notes.length) {
    system.state = 'stop'
    system.label = t('超出发布范围', 'Outside release scope')
  } else if (unknown('firmware', 'release', 'arch', 'memory') || ['small', 'low'].includes(a.memory)) {
    system.state = 'review'
    system.label = t('需核实', 'Check first')
    if (unknown('firmware', 'release', 'arch', 'memory'))
      system.notes.push(t('核对固件、版本、软件包架构和内存。', 'Confirm the firmware, release, package architecture and RAM.'))
    if (a.memory === 'small')
      system.notes.push(t('总内存不超过 256 MiB，探测暂停后可能无法恢复。', 'At 256 MiB or less, probing may be unable to resume after a pause.'))
    if (a.memory === 'low')
      system.notes.push(t('建议至少 512 MiB，先核对日常可用内存。', '512 MiB or more is advised. Check available RAM under normal load.'))
  } else {
    system.state = 'pass'
    system.label = t('符合发布范围', 'Within release scope')
    system.notes.push(t('安装前仍需核对内核、依赖和空间。', 'Check the kernel, dependencies and free space before installing.'))
  }

  // Keep the most restrictive finding and its action, while showing other relevant checks.
  function issue(state, link, note) {
    if (!network.state || (state === 'stop' && network.state !== 'stop')) {
      network.state = state
      network.link = link
    }
    network.notes.push(note)
  }
  if (a.permission !== 'yes')
    issue(a.permission === 'no' ? 'stop' : 'review', service, t('未经许可，保持停用。观察模式也会探测。', 'Keep the target disabled without permission. Observe mode also sends probes.'))
  if (['udp', 'ipv6'].includes(a.protocol) || a.wan === 'none')
    issue('stop', service, t('外层连接和出口需支持 IPv4 TCP。', 'The outer connection and WAN must support IPv4 TCP.'))
  if (a.role === 'bridge' || a.flow === 'bypass' || a.control === 'no')
    issue('stop', route, t('需由能指定源端口的设备转发或发起连接。', 'The device must forward or originate the connection and control its source port.'))
  if (a.endpoint === 'variable')
    issue('stop', service, t('需稳定的远端 IPv4 和 TCP 端口。', 'Use a stable remote IPv4 address and TCP port.'))
  if (a.line === 'variable')
    issue('stop', route, t('先固定该目标的实际出口。', 'Pin the target to a known egress first.'))
  if (a.mapping === 'unstable')
    issue('stop', nat, t('公网映射不稳定，优选端口无法可靠复用。', 'Unstable public mappings make port reuse unreliable.'))

  if (unknown('service', 'protocol', 'endpoint'))
    issue('review', service, t('核实外层协议和真实远端。', 'Confirm the outer transport and remote endpoint.'))
  if (unknown('role', 'flow', 'control', 'wan', 'line'))
    issue('review', route, t('核实连接经过的设备、出口 IPv4 和源端口控制权。', 'Check the traffic path, egress IPv4 and control of the source port.'))
  if (a.mapping !== 'unstable') {
    if (a.nat === 'cgnat' || a.nat === 'multi')
      issue('review', nat, t('运营商或多层 NAT 需在不同间隔复核公网映射。', 'For carrier-grade or nested NAT, recheck public mappings across several idle intervals.'))
    else if (a.mapping === 'translated')
      issue('review', nat, t('端口被改写，需比对探测与业务的实际映射。', 'Ports are rewritten. Compare the public mappings of probes and traffic.'))
    else if (unknown('nat', 'mapping', 'verify') || (a.wan === 'private' && a.nat === 'none') ||
      (a.nat === 'single' && a.verify !== 'checked'))
      issue('review', nat, t('核对上级 NAT，并在对端多次确认公网映射。', 'Identify upstream NAT and repeatedly verify the mapping at the peer.'))
    if (a.verify === 'cannot' && network.link === nat)
      network.notes.push(t('可请服务方协助核实。', 'Ask the service operator to help verify the mapping.'))
  }
  if (network.state === 'stop') network.label = t('暂不适用', 'Not suitable')
  else if (network.state === 'review') network.label = t('先核实', 'Verify first')
  else {
    network.state = 'pass'
    network.label = t('具备条件', 'Ready')
    network.notes.push(a.wan === 'dynamic'
      ? t('公网 IPv4 变更后需重新学习。', 'A public IPv4 change requires fresh measurements.')
      : t('仅匹配所选出口的新连接。', 'Only new connections on the selected WAN match.'))
    if (a.endpoint === 'dns')
      network.notes.push(t('域名换址时需重新核对地址和许可。', 'Recheck the address and permission when DNS changes.'))
  }

  const ready = system.state === 'pass' && network.state === 'pass'
  if (a.frequency === 'reuse' || a.frequency === 'occasional' || a.delay === 'none') {
    benefit.state = 'limited'
    benefit.label = t('收益可能有限', 'Limited potential')
    if (a.frequency === 'reuse' || a.frequency === 'occasional')
      benefit.notes.push(t('新建机会少，既有连接不会迁移。', 'Few new connections can benefit. Existing sessions stay in place.'))
    if (a.delay === 'none')
      benefit.notes.push(t('尚未观察到稳定的延迟差。', 'No repeatable latency gap has been observed.'))
  } else if (!ready || a.delay !== 'repeatable' || a.frequency !== 'frequent') {
    benefit.state = 'review'
    benefit.label = ready ? t('有待测量', 'Unmeasured') : t('暂不评估', 'Pending checks')
    benefit.notes.push(ready
      ? t('记录新建频率，复测相同源端口的延迟差。', 'Count new connections and retest the same ports for a repeatable gap.')
      : t('先核实系统和部署条件。', 'Resolve the system and network checks first.'))
  } else {
    benefit.state = 'pass'
    benefit.label = t('值得验证', 'Worth testing')
    benefit.notes.push(t('先观察一个目标，再比较真实握手和同期对照。', 'Observe one target, then compare real handshakes with controls from the same period.'))
  }
  let next = preflight
  if (system.state !== 'pass') next = compatibility
  else if (network.link) next = network.link
  else if (benefit.state === 'limited') next = ['troubleshooting/benefit', t('收益排查', 'Review limited gains')]
  else if (benefit.state === 'review') next = experiment
  return { parts: [system, network, benefit], next }
}
