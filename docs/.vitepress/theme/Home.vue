<script setup>
import { ArrowRight, ArrowUpRight, Download, ChevronRight, CircleCheck, CircleMinus, GitPullRequest, Route, Network, Server, Globe, Cable, ShieldCheck } from '@lucide/vue'
import { contentInfo, repository } from './paths'
import HeroNetwork from './HeroNetwork.vue'
import TaskLinks from './widgets/TaskLinks.vue'
const { root, zh, text: t } = contentInfo()
const cases = [
  ['single-wan', Route, 'One WAN', '单 WAN', 'Test one fixed endpoint first.', '先验证一个固定端点'],
  ['multi-wan', Network, 'Multiple WANs', '多 WAN 与爱快', 'Keep existing routing rules.', '沿用已有出口策略'],
  ['proxy', Cable, 'TCP tunnels', 'TCP 代理隧道', 'Match the remote address and port.', '匹配远端地址与端口'],
  ['vpn', ShieldCheck, 'Remote access', 'VPN 与远程访问', 'Check the outer TCP connection.', '核对外层 TCP 连接'],
  ['database', Server, 'Database and RPC', '数据库与 RPC', 'Measure new pool connections.', '观测连接池新建请求'],
  ['dynamic-ip', Globe, 'Dynamic IP', '动态 IP', 'Review address changes first.', '先核实地址变动']
]
</script>

<template>
  <main class="home" id="main">
    <div class="hero-field">
      <div class="hero wrap">
        <div class="intro">
          <a class="release" :href="root+'development/changes'">
            <span>v1.0.0</span> OpenWrt · ImmortalWrt <ChevronRight :size="14"/>
          </a>
          <h1 v-if="zh">为 TCP 新连接<br><span>优选低延迟路径</span></h1>
          <h1 v-else>Find a faster path<br><span>for new TCP flows</span></h1>
          <p>{{ t('ECMPilot tests source ports on your existing WAN. New IPv4 TCP connections can use the quickest ports, while established sessions stay on their original mapping.', 'ECMPilot 在既定出口上测量源端口，为新建 IPv4 TCP 连接保留延迟更低的端口。原有选路和已建立的连接保持不变。') }}</p>
          <div class="actions">
            <a class="primary" :href="root+'start/here'">{{ t('Get started','快速开始') }} <ArrowRight :size="17"/></a>
            <a class="secondary" :href="root+'download'"><Download :size="17"/> {{ t('Download','下载套件') }}</a>
          </div>
          <a :href="root+'guide/fit'" class="subtle-link">{{ t('Will it work on my network?', '我的网络适用吗？') }}<ChevronRight :size="15"/></a>
        </div>
        <HeroNetwork :zh="zh"/>
      </div>
    </div>
    <section class="wrap snapshot" id="snapshot" :aria-label="t('Early field results','早期实测')">
      <div>
        <h2>{{ t('Field observation','早期生产观察') }}</h2>
        <span>{{ t('24 targets · 3 WANs','24 个目标 · 3 条出口') }}</span>
        <a :href="root+'results'">{{ t('See the data','查看数据') }}<ArrowRight :size="14"/></a>
      </div>
      <dl>
        <div><dt>{{ t('Mean RTT reduction','平均 RTT 降低') }}</dt><dd class="gain">4.15<small>%</small></dd></div>
        <div><dt>{{ t('Time saved per handshake','平均握手节省') }}</dt><dd>2.60 <small>ms</small></dd></div>
        <div><dt>{{ t('Preferred allocations','优选命中') }}</dt><dd>3,626<small> / 3,636</small></dd></div>
        <div><dt>{{ t('Fallbacks / failed handshakes','回退 / 握手失败') }}</dt><dd>10 <small>/</small> 0</dd></div>
      </dl>
    </section>
    <p class="wrap caveat">{{ t('Connection-weighted comparison against concurrent random probes, using 3,227 preferred and 2,005 control samples. One target’s P95 rose by 0.748 ms.', '与同期随机探测相比，按业务连接数加权。有效优选样本 3,227 个，对照 2,005 个。一个目标的 P95 上升了 0.748 ms。') }}</p>

    <section class="wrap band" id="experiment">
      <div class="heading-row">
        <div><h2>{{ t('One service, different paths','同一服务，不同路径') }}</h2>
          <p>{{ t('Follow a new connection, then change the simulated network. Some paths offer no gain.', '观察一条新连接如何选路，切换网络场景，看看何时没有收益。') }}</p>
        </div>
        <a :href="root+'design'">{{ t('How it works','优选原理') }} <ArrowRight :size="16"/></a>
      </div>
      <PortalTool kind="path" :zh="zh" defer/>
      <p class="no-scripts">{{ t('The router explores ports, compares candidates and assigns an available port only to a new connection. Existing sessions continue unchanged.', '路由器探索源端口，筛选候选并为新连接分配可用端口。已有会话保持原映射。') }}</p>
    </section>
    <section class="wrap band" id="tasks">
      <h2>{{ t('Start here','从这里开始') }}</h2>
      <TaskLinks :zh="zh"/>
    </section>
    <section class="showcase" id="dashboard">
      <div class="wrap">
        <div class="heading-row">
          <div><h2>{{ t('See what changed in LuCI','在 LuCI 核对每次优选') }}</h2>
            <p>{{ t('Follow the available pool, new handshakes and fallback counts. Screens show example data.', '查看可用库存、新建握手与回退次数。界面为演示数据。') }}</p></div>
          <a :href="root+'luci/overview'">{{ t('Explore LuCI','面板指南') }}<ArrowRight :size="16"/></a>
        </div>
        <a class="product-shot" :href="root+'luci/overview'">
          <img class="day" :src="'/media/guide/'+(zh?'zh':'en')+'/overview.png'" width="1180" height="1287" loading="lazy" decoding="async" :alt="t('LuCI overview with handshake latency and new connections','LuCI 概览，含握手延迟与新建连接图表')">
          <img class="night" :src="'/media/guide/'+(zh?'zh':'en')+'/overview-dark.png'" width="1180" height="1287" loading="lazy" decoding="async" :alt="t('LuCI dark dashboard with latency and connection charts','深色 LuCI 概览，含延迟与连接图表')">
        </a>
      </div>
    </section>
    <section class="wrap band" id="cases">
      <div class="heading-row">
        <h2>{{ t('Choose a deployment','按使用场景选择') }}</h2>
        <a :href="root+'practice/scale'">{{ t('Plan for bursts','高并发规划') }}<ArrowRight :size="16"/></a>
      </div>
      <div class="scenarios">
        <a v-for="c of cases" :key="c[0]" :href="root+'practice/'+c[0]">
          <component :is="c[1]" :size="23"/>
          <div><h3>{{t(c[2],c[3])}}</h3><p>{{t(c[4],c[5])}}</p></div>
          <ChevronRight :size="16"/>
        </a>
      </div>
    </section>
    <section class="wrap band" id="data">
      <div class="heading-row">
        <div><h2>{{ t('Compare real handshakes','对比真实握手延迟') }}</h2>
          <p>{{ t('Anonymized early observations. Random probes provide a reference, not a randomized business trial.', '早期观测的匿名快照。随机探测作为同期参照，未对业务做随机分组。') }}</p>
        </div>
        <a :href="root+'results'">{{ t('Methods and data','口径与数据') }}<ArrowRight :size="16"/></a>
      </div>
      <PortalTool kind="research" :zh="zh" compact defer/>
    </section>
    <section class="wrap band boundaries" id="scope">
      <div>
        <h2>{{t('Where it helps','适合的业务')}}</h2>
        <p><CircleCheck/>{{t('A fixed IPv4 TCP endpoint that you have permission to probe.','获准探测的固定 IPv4 TCP 服务。')}}</p>
        <p><CircleCheck/>{{t('Recurring connections on a WAN with reproducible RTT differences.','经常新建连接，同一出口的延迟差异可重复。')}}</p>
        <p><CircleCheck/>{{t('Traffic forwarded through the router or created on the router.','经路由器转发，或由路由器本机发起。')}}</p>
      </div>
      <div>
        <h2>{{t('Limits','适用边界')}}</h2>
        <p><CircleMinus/>{{t('No UDP or IPv6. The router still chooses the WAN.','仅处理 IPv4 TCP，原路由策略决定出口。')}}</p>
        <p><CircleMinus/>{{t('An upstream NAT or a new hash can erase the benefit.','上游 NAT 改写或哈希变动可能抵消收益。')}}</p>
        <p><CircleMinus/>{{t('Handshake RTT cannot identify physical paths or predict application delay.','握手 RTT 无法证明物理路径或应用时延。')}}</p>
      </div>
    </section>
    <section class="wrap band community" id="community">
      <div><h2>{{ t('Join the project','参与开源项目') }}</h2><p>{{t('Share a reproducible experiment, improve a translation or review the code.', '分享脱敏实验、改进翻译或审阅代码。')}}</p></div>
      <div class="actions">
        <a class="secondary" :href="root+'development/contribute'"><GitPullRequest :size="17"/>{{ t('Contribute','参与贡献') }}</a>
        <a class="primary" :href="repository" target="_blank" rel="noreferrer noopener">GitHub <ArrowUpRight :size="17"/></a>
      </div>
    </section>
  </main>
</template>
