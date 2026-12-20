<script setup>
defineProps({ zh: Boolean })
</script>

<template>
  <figure class="network">
    <svg viewBox="0 0 568 376" role="img" :aria-label="zh?'多路径模拟，同一出口三档握手延迟，129 毫秒的路径入选。':'Simulated paths on one WAN. The 129 ms path has the lowest handshake latency.'">
      <defs>
        <pattern id="dots" width="18" height="18" patternUnits="userSpaceOnUse">
          <circle cx="9" cy="9" r="1.02" fill="var(--point)"/>
        </pattern>
        <radialGradient id="fade">
          <stop offset="36%" stop-color="white"/><stop offset="100%" stop-color="black"/>
        </radialGradient>
        <mask id="blend"><ellipse cx="284" cy="188" rx="325" ry="230" fill="url(#fade)"/></mask>
        <linearGradient id="surface" x2=".7" y2="1">
          <stop stop-color="var(--face)"/><stop offset="1" stop-color="var(--edge)"/>
        </linearGradient>
        <linearGradient id="side">
          <stop stop-color="#2359c9"/><stop offset=".5" stop-color="#477ffb"/><stop offset=".51" stop-color="#1753ce"/><stop offset="1" stop-color="#173fa9"/>
        </linearGradient>
        <linearGradient id="nodecap" x2=".45" y2="1">
          <stop stop-color="#74a7ff"/><stop offset="1" stop-color="#1d5fe2"/>
        </linearGradient>
        <filter id="lift" x="-50%" width="210%" y="-70%" height="260%">
          <feDropShadow dx="0" dy="8" stdDeviation="9" flood-color="#1846a9" flood-opacity=".16"/>
        </filter>
        <path id="early" d="M98 186C154 186 151 83 211 83H366C426 83 425 186 474 186"/>
        <path id="best" d="M98 186H474"/>
        <path id="other" d="M98 186C154 186 151 289 211 289H366C426 289 425 186 474 186"/>
        <g id="switch">
          <path d="M-50 0L-50 14Q-50 18 -45 20L-6 39Q0 42 6 39L45 20Q50 18 50 14L50 0Z" fill="url(#side)" stroke="#1951c6" stroke-width="1.1"/>
          <path d="M-46 -6L-7 -25Q0 -28 7 -25L46 -6Q55 -1 46 4L7 23Q0 26 -7 23L-46 4Q-55 -1 -46 -6Z" fill="url(#nodecap)" stroke="#8db8ff" stroke-width="1.4"/>
          <path d="M-39 12L-34 14.4M-29 17L-24 19.4M-19 22L-14 24.4" stroke="#cdf5ff" stroke-width="2.3" stroke-linecap="round"/>
          <path d="M36 14L40 12" stroke="#61ffe4" stroke-width="3" stroke-linecap="round"/>
        </g>
        <g id="disc">
          <circle r="9" fill="var(--surface)" stroke="currentColor" stroke-width="2"/>
          <circle r="3.5" fill="currentColor"/>
        </g>
      </defs>
      <rect width="568" height="376" fill="url(#dots)" mask="url(#blend)"/>
      <g stroke="var(--grid)" stroke-width=".8" fill="none">
        <path d="M26 81H541M26 186H541M26 290H541M82 31V332M487 31V332" stroke-dasharray="3 6"/>
        <path d="M76 81H88M82 75V87M481 81H493M487 75V87M76 290H88M82 284V296M481 290H493M487 284V296"/>
      </g>
      <g fill="none" stroke-linecap="round">
        <use href="#early" stroke="var(--amber)" stroke-width="2" stroke-dasharray="5 7" opacity=".8"/>
        <use href="#other" stroke="var(--grey)" stroke-width="2" stroke-dasharray="5 7"/>
        <use href="#best" stroke="var(--green)" stroke-width="13" opacity=".09"/>
        <use href="#best" stroke="var(--green)" stroke-width="3"/>
        <use href="#best" class="packet" stroke="var(--surface)" stroke-width="2.7" stroke-dasharray="6 380"/>
      </g>
      <g style="color:var(--amber)"><use href="#disc" x="209" y="83"/><use href="#disc" x="359" y="83"/></g>
      <g style="color:var(--grey)"><use href="#disc" x="209" y="289"/><use href="#disc" x="359" y="289"/></g>
      <g style="color:var(--green)">
        <use href="#disc" x="186" y="186"/><use href="#disc" x="382" y="186"/>
        <path d="M208 181L214 186L208 191M409 181L415 186L409 191" fill="none" stroke="currentColor" stroke-width="2.8" stroke-linecap="round"/>
      </g>
      <g filter="url(#lift)">
        <g transform="translate(82 173)">
          <use href="#switch"/>
          <g transform="matrix(.76 -.37 .76 .37 -2 0)" fill="none" stroke="#fff" stroke-width="4" stroke-linecap="round" stroke-linejoin="round">
            <path d="M-19 0H19M12 -7L19 0L12 7M-19 -9H-7L1 -18H12M-19 9H-7L1 18H12"/>
          </g>
        </g>
        <g transform="translate(487 189) scale(.9)">
          <use href="#switch"/><use href="#switch" y="-19"/><use href="#switch" y="-38"/>
          <path d="M-20 -37L-2 -46L17 -37L-2 -28Z" fill="none" stroke="#ebf5ff" stroke-width="2"/>
          <path d="M-7 -37L-2 -40L4 -37L-2 -34Z" fill="white"/>
        </g>
      </g>
      <g text-anchor="middle" font-weight="600" font-size="14">
        <text x="82" y="245" fill="var(--ink)">{{ zh?'同一出口':'One WAN' }}</text>
        <text x="487" y="245" fill="var(--ink)">{{ zh?'目标服务':'Service' }}</text>
      </g>
      <g text-anchor="middle" font-size="14" font-weight="600" class="mono">
        <rect x="239" y="66" width="90" height="34" rx="10" fill="var(--surface)" stroke="var(--line)"/>
        <text x="284" y="88" fill="var(--warning)">141 ms</text>
        <rect x="239" y="272" width="90" height="34" rx="10" fill="var(--surface)" stroke="var(--line)"/>
        <text x="284" y="294" fill="var(--muted)">135 ms</text>
      </g>
      <g transform="translate(284 186)">
        <rect x="-57" y="-22" width="114" height="44" rx="13" fill="var(--surface)"/>
        <rect x="-57" y="-22" width="114" height="44" rx="13" fill="var(--success-bg)" stroke="var(--green)" stroke-width="1.4"/>
        <circle cx="-34" cy="0" r="9" fill="var(--green)"/>
        <path d="M-38 0L-35 3L-30 -3" stroke="var(--surface)" fill="none" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"/>
        <text x="12" y="5" class="mono" font-size="17" text-anchor="middle" font-weight="700" fill="var(--success)">129 ms</text>
      </g>
    </svg>
    <figcaption>{{ zh ? '路径模拟 · TCP 握手 RTT' : 'Simulated paths · TCP handshake RTT' }}</figcaption>
  </figure>
</template>

<style scoped>
.network{position:relative;margin:0;width:100%;isolation:isolate;--point:#bfd2ed;--grid:#a8c1e4;--green:#06a47a;--grey:#8e9cb4;--amber:#db9835}
:global(.dark) .network{--point:#375579;--grid:#45618a;--grey:#8c9bb3;--amber:#e4a94f;--green:#53d5aa}
.network:before{content:"";position:absolute;inset:1%;z-index:-1;background:radial-gradient(ellipse 66% 53%,var(--tint),transparent)}
svg{display:block;width:100%;overflow:visible}
figcaption{position:absolute;bottom:1%;left:0;right:0;color:var(--muted);text-align:center;font-size:12px}
@media(prefers-reduced-motion:no-preference){.packet{animation:transmit 2.1s linear 2}@keyframes transmit{to{stroke-dashoffset:-386}}}
@media(max-width:480px){figcaption{font-size:11px;bottom:-4px}}
</style>
