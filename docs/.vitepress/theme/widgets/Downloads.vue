<script setup>
import { ref } from 'vue'
import { ArrowUpRight, Check, Copy, Download, ShieldCheck } from '@lucide/vue'
import { copyText } from '../copy'
import fullRelease from '../../../public/releases.json'
import panelRelease from '../../../public/panel-release.json'
const props = defineProps({ zh:Boolean, panel:Boolean })
const info = props.panel ? panelRelease : fullRelease
const asset = name => info.assets.find(a => a.name === name)
const kit = info.assets.find(file => file.name.endsWith('-x86_64.tar.gz'))
const copied = ref('')
async function copy(entry) {
  try { await copyText(entry.sha256); copied.value = entry.name } catch { copied.value = 'error' }
}
</script>
<template>
  <section class="downloads" :aria-label="panel ? (zh?'面板更新文件':'LuCI update files') : (zh?'完整安装文件':'Full installation files')">
    <div class="release-row">
      <div>
        <b>{{panel ? 'LuCI 1.0.0-r2' : info.tag}} · x86_64</b>
        <p>OpenWrt / ImmortalWrt · {{(kit.size/1048576).toFixed(2)}} MiB</p>
      </div>
      <a class="primary" :href="kit.url" rel="noopener noreferrer"><Download :size="16"/>{{ panel ? (zh?'下载更新':'Get update') : (zh?'下载套件':'Get kit') }}</a>
    </div>
    <div class="digest">
      <span>SHA-256</span>
      <code>{{kit.sha256}}</code>
      <button class="icon" :aria-label="zh?'复制套件摘要':'Copy kit SHA-256'" @click="copy(kit)"><Check v-if="copied===kit.name" :size="16"/><Copy v-else :size="16"/></button>
    </div>
    <div class="keys">
      <a v-for="name of ['SHA256SUMS','SHA256SUMS.sig','ecmpilot.pub']" :key="name" :href="asset(name).url" rel="noopener noreferrer">
        <ShieldCheck :size="15"/>{{name}}
      </a>
    </div>
    <p v-if="copied==='error'" role="alert">{{zh?'请选择摘要手动复制':'Select the checksum to copy it.'}}</p>
    <details>
      <summary>{{zh?'全部文件':'All assets'}} · {{info.assets.length}}</summary>
      <div v-for="file in info.assets" class="asset" :key="file.name">
        <a :href="file.url" rel="noopener noreferrer">{{file.name}}</a>
        <span>{{file.size.toLocaleString('en-US')}} B</span><code>{{file.sha256}}</code>
      </div>
    </details>
    <div class="more">
      <a :href="info.url" target="_blank" rel="noopener noreferrer">{{zh?'发布说明':'Release notes'}} <ArrowUpRight :size="16"/></a>
    </div>
  </section>
</template>
<style scoped>
.downloads{border:1px solid var(--line);border-radius:16px;background:var(--soft);padding:22px;font-size:14px}
.release-row,.keys,.more,.more a,.keys a,.digest,.asset{display:flex;align-items:center;gap:12px;flex-wrap:wrap}
.release-row,.more,.asset{justify-content:space-between}
.release-row b{font-size:22px;font-weight:660;letter-spacing:-.024em}
.release-row p{color:var(--muted)}
.digest{padding:5px 10px 5px 14px;border:1px solid var(--line);background:var(--surface);border-radius:9px;margin:18px 0;gap:7px}
.digest span,.asset span{font-size:12px;color:var(--muted)}
.digest code,.asset code{font-size:12px;line-height:1.7;overflow-wrap:anywhere;min-width:0}
.digest code{flex:1}
.keys,.more{gap:10px 20px}
.downloads a:not(.primary){color:var(--blue);font-weight:550}
.downloads a:hover:not(.primary){text-decoration:underline}
.keys a,.more a{gap:6px;min-height:33px}
details{border-block:1px solid var(--line);padding:12px 0;margin:16px 0}
summary{font-weight:580}
.asset{padding:12px 0;align-items:baseline;gap:5px;overflow-wrap:anywhere}
.asset code{display:block;width:100%}
@media(max-width:560px){.downloads{padding:15px}.release-row .primary{width:100%}.digest span{width:100%}}
</style>
