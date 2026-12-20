'use strict';
'require view';
'require rpc';
'require ecmp.ui as widgets';
'require ecmp.stats as stats';
'require ecmp.charts as charts';
'require ecmp.targets as targets';
'require ecmp.reports as reports';
'require ecmp.management as management';

const { h, button, action, select, toggle, pairs, flag, modal, notice, fmt, pct, gain,
	diff, size, stamp, patch } = widgets;
const pages = ['运行概览', '收益分析', '目标管理', '系统监测', '全局设置'];
const glyphs = ['grid', 'bars', 'target', 'pulse', 'gear'];
const intervals = [[5, '5 秒'], [10, '10 秒'], [30, '30 秒'], [60, '60 秒'], [0, '暂停']];
const prefKey = 'ecmp-optimizer.ui.v1';
const methods = {};
for (const method of ['snapshot', 'history', 'distribution', 'decay', 'ports', 'timeline',
	'preview', 'apply', 'versions', 'restore', 'command', 'resolve'])
	methods[method] = rpc.declare({ object: 'luci.ecmp_optimizer', method, params: ['data'] });

async function request(method, data = {}) {
	const result = await methods[method](JSON.stringify(data));
	if (!result || result.error)
		throw Object.assign(new Error(result?.message || '读取失败'), { field: result?.field, code: result?.error });
	if (method === 'snapshot') {
		if (!Number.isFinite(result.now)) throw new Error('快照不可用');
		if (!result.config?.main || !Array.isArray(result.config.targets)) {
			result.compatible = false;
			result.config_error = result.config_error || '配置读取失败';
			const live = Object.entries(result.status?.targets || {});
			result.config = { main: { enabled: result.status?.state === 'running' },
				targets: live.map(([name, t]) => ({ name, address: t.target, port: t.port, wan: t.wan,
					device: t.device, enabled: true, mode: t.mode, strategy: t.strategy })) };
		}
	}
	return result;
}

function preferences() {
	let p = {};
	try { p = JSON.parse(localStorage.getItem(prefKey)) || {}; } catch (_) {}
	const columns = Array.isArray(p.columns) ? [...new Set(p.columns)].filter(i =>
		Number.isInteger(i) && i >= 0 && i < targets.columns.length) : [];
	return {
		dark: p.dark ?? matchMedia('(prefers-color-scheme: dark)').matches,
		tick: intervals.some(([n]) => n === p.tick) ? p.tick : 5,
		group: p.group !== false, cards: !!p.cards, compact: !!p.compact,
		columns: columns[0] === 0 ? columns : targets.columns.map((_, i) => i),
		plots: [0, 1].map(i => Number.isInteger(p.plots?.[i]) && charts.titles[p.plots[i]] ? p.plots[i] : i),
		collapsed: [0, 1].map(i => !!p.collapsed?.[i]),
		measure: stats.quantiles.includes(p.measure) ? p.measure : 'Mean',
		businessEqual: !!p.businessEqual, probeEqual: p.probeEqual !== false,
		expert: !!p.expert
	};
}

function shellStatus(snapshot) {
	const status = snapshot.status;
	if (!snapshot.config?.main?.enabled) return flag('已停止', 'off');
	if (status?.state !== 'running') return flag('离线', 'bad');
	if (status.guard) return flag('保护暂停', 'caution');
	if (status.system?.Reduced) return flag('保护降速', 'caution');
	return flag('运行中');
}

function formula() {
	modal('统计口径', [
		h('div', 'panel pad', pairs([
			['相对收益', '（随机 RTT − 优选 RTT）÷ 随机 RTT'],
			['业务收益', '真实优选握手与同期随机对照'],
			['探测收益', '同端口独立复测与同期随机对照'],
			['优选 RTT', '真实优选业务握手（ms）'],
			['优选命中率', '正式发放 ÷（正式发放＋缺货＋未激活）'],
			['正式发放', '发放总数扣除受控验证'],
			['分组', '按目标、出口及地址分时配对'],
			['统计范围', '连接和库存取快照，今日值按设备本地日'],
			['缺样', '无有效样本或无法合并时留空']
		])),
		notice('业务收益为同期对照估计。普通回退不作随机对照。', 'info')
	]);
}

class Panel {
	constructor(view, initial) {
		this.view = view;
		this.prefs = preferences();
		this.mobile = matchMedia('(max-width: 700px)');
		this.page = this.analytic = this.monitor = this.settings = 0;
		this.period = 2;
		this.line = this.target = '';
		this.query = this.filter = '';
		this.sort = -1;
		this.dir = 1;
		this.folds = new Set();
		this.selection = new Set();
		this.legends = new Map();
		this.cache = new Map();
		this.pending = new Map();
		this.snapshot = initial;
		this.last = performance.now();
		this.next = this.last + this.prefs.tick * 1000;
		this.refreshing = null;
		this.manager = management.create(this);
		this.title = h('div', 'ep-title head');
		this.nav = h('nav', { class: 'nav wrap', 'aria-label': '优选功能' });
		this.notes = h('div', 'stack notes');
		this.content = h('div', 'stack');
		this.footer = h('footer', 'wrap');
		this.root = h('div', { id: 'ecmp-panel' }, this.title, h('div', 'navline', this.nav),
			h('main', 'wrap', this.notes, this.content), this.footer);
		this.draw();
	}

	start() {
		this.visibility = () => {
			if (document.hidden) return;
			this.tick();
			this.drawData();
		};
		this.layout = () => this.draw();
		this.unload = () => this.stop();
		document.addEventListener('visibilitychange', this.visibility);
		this.mobile.addEventListener('change', this.layout);
		window.addEventListener('pagehide', this.unload);
		this.timer = setInterval(() => this.tick(), 1000);
	}

	stop() {
		this.stopped = true;
		clearInterval(this.timer);
		document.removeEventListener('visibilitychange', this.visibility);
		this.mobile.removeEventListener('change', this.layout);
		window.removeEventListener('pagehide', this.unload);
		widgets.dispose(this.root);
		this.cache.clear();
	}

	get stale() {
		const s = this.snapshot;
		const age = s.status?.state === 'running' && s.status.updated ? s.now - s.status.updated : 0;
		return !s.now || age * 1000 + performance.now() - this.last > 10000;
	}

	get compatible() {
		return this.snapshot.api === 1 && this.snapshot.compatible === true;
	}

	can(feature = 'manage') {
		const s = this.snapshot;
		return this.compatible && !!s.features?.manage && !!s.features[feature] &&
			!!L.hasViewPermission() && !this.stale && !s.pending && !this.manager?.busy && !this.manager?.conflict;
	}

	async call(method, data) {
		return request(method, data);
	}

	tick() {
		if (!this.root.isConnected) return this.stop();
		if (document.hidden) return;
		if (this.stale !== this.wasStale) {
			this.chrome();
			this.drawData(this.page === 4);
		}
		const now = performance.now(), interval = this.prefs.tick * 1000;
		if (interval && !this.refreshing && !this.manager.busy && now >= this.next) {
			this.next += (Math.floor((now - this.next) / interval) + 1) * interval;
			this.refresh();
		}
	}

	async refresh(force = false) {
		if (document.hidden || this.stopped || this.refreshing) return this.refreshing;
		const writable = this.can();
		const revision = this.snapshot.revision;
		if (force) this.next = performance.now() + this.prefs.tick * 1000;
		this.refreshing = request('snapshot');
		try {
			const s = await this.refreshing;
			const old = this.snapshot;
			if (s.probe_rate == null) s.probe_rate = s.status?.probe_rate;
			if (s.probe_rate == null && s.status?.started === old.status?.started &&
				s.status?.updated > old.status?.updated && s.status.probe_starts >= old.status.probe_starts)
				s.probe_rate = (s.status.probe_starts - old.status.probe_starts) / (s.status.updated - old.status.updated);
			if (force || old.revision !== s.revision || !old.now) this.cache.clear();
			this.snapshot = s;
			this.manager.sync();
			this.last = performance.now();
			this.failure = null;
		} catch (e) {
			this.failure = e.message;
		} finally {
			this.refreshing = null;
			if (!this.stopped && !document.hidden) {
				this.chrome();
				this.drawData(this.page === 4 && (force || this.can() !== writable || revision !== this.snapshot.revision));
			}
		}
	}

	async afterWrite() {
		await this.refreshing?.catch(() => {});
		this.cache.clear();
		this.next = 0;
		await this.refresh(true);
	}

	portIdentity(method, target) {
		if (method !== 'ports' && method !== 'timeline') return null;
		const live = this.snapshot.status?.targets?.[target];
		return [live?.wan, live?.address, live?.target, live?.port];
	}

	async readRows(method, args) {
		const key = JSON.stringify([method, args, this.snapshot.revision, this.portIdentity(method, args.target)]);
		if (this.pending.has(key)) return this.pending.get(key);
		const task = (async () => {
			const rows = [];
			let { to, offset = 0 } = args;
			do {
				if (document.hidden || this.stopped) throw new Error('读取已暂停');
				const page = await request(method, { ...args, to, offset });
				if (!Array.isArray(page.rows)) throw new Error('数据格式不兼容');
				rows.push(...page.rows);
				if (page.next == null && !page.cursor) break;
				const next = page.cursor || { to, offset: page.next };
				if (!Number.isSafeInteger(next.offset) || next.offset < 0 ||
					page.cursor && (!Number.isSafeInteger(next.to) || next.to <= args.from || next.to > to) ||
					next.to === to && next.offset <= offset)
					throw new Error('分页异常');
				to = next.to;
				offset = next.offset;
			} while (true);
			return rows;
		})();
		this.pending.set(key, task);
		try { return await task; } finally { this.pending.delete(key); }
	}

	// Keep the last valid result while refreshing only the visible selection.
	data(kind, filters = {}, period = this.period) {
		if (kind === 'target' && this.prefs.measure !== 'Mean' && this.snapshot.features?.distribution &&
			(this.page === 0 && this.prefs.plots.includes(3) || this.detail?.open && this.detail.chartTab))
			filters = { ...filters, bins: true };
		const key = JSON.stringify([kind, filters, period, this.portIdentity(kind, filters.target)]);
		const query = stats.range(this.snapshot.now, period);
		if (kind === 'resource' && period === 0) query.step = 60;
		if (period === 2 && this.snapshot.now - this.snapshot.status?.started < 21600) {
			if (kind === 'target') query.step = 900;
			if (kind === 'resource') query.step = 300;
		}
		const historical = ['target', 'resource', 'event', 'daily'].includes(kind);
		const args = kind === 'ports' ? filters : { ...query, ...filters };
		if (historical) args.kind = kind;
		const ttl = { event: 30000, ports: 15000, timeline: 30000, resource: 60000 }[kind] || 180000;
		let entry = this.cache.get(key);
		if (!entry) {
			entry = { rows: [], query, due: 0 };
			if (this.cache.size >= 12) this.cache.delete(this.cache.keys().next().value);
			this.cache.set(key, entry);
		}
		if (!entry.loading && performance.now() >= entry.due && !this.stopped && !document.hidden &&
			this.snapshot.now && !this.stale) {
			entry.loading = true;
			this.readRows(historical ? 'history' : kind, args).then(rows => {
				entry.rows = rows;
				entry.query = { ...query, dayStart: this.snapshot.day_start };
				entry.error = null;
			}).catch(e => { entry.error = e.message; }).finally(() => {
				entry.due = performance.now() + (document.hidden ? 0 : entry.error ? 30000 : ttl);
				entry.loading = false;
				if (this.cache.get(key) === entry && !this.stopped && !document.hidden) this.drawData();
			});
		}
		return entry;
	}

	preference(key, value, redraw = true) {
		this.prefs[key] = value;
		try { localStorage.setItem(prefKey, JSON.stringify(this.prefs)); } catch (_) {}
		if (key === 'tick') this.next = performance.now() + value * 1000;
		if (redraw) this.draw();
	}

	route(page, tab = 0) {
		this.page = page;
		if (page === 1) this.analytic = tab;
		if (page === 3) this.monitor = tab;
		if (page !== 1) this.period = Math.min(3, this.period);
		this.target = this.filter = this.query = '';
		this.selection.clear();
		this.draw();
	}

	chooseLine() {
		return select('出口线路', [['', '全部线路'], ...widgets.lineOptions(this.snapshot)], this.line, v => {
			this.line = v;
			this.target = '';
			this.selection.clear();
			this.draw();
		});
	}

	measure() {
		return [select('统计值', stats.quantiles.map((k, i) => [k, ['均值', '中位数', 'P95'][i]]),
			this.prefs.measure, v => this.preference('measure', v)), action('info', '统计口径', formula)];
	}

	timePick(long = false) {
		return toggle(stats.periods.slice(0, long ? 5 : 4), this.period, i => {
			this.period = i;
			this.drawData(true);
		});
	}

	exportButton() {
		return button('导出', () => reports.exportDialog(this), '', 'download');
	}

	openTarget(target) {
		targets.detail(this, target);
	}

	chart(spec, opts = {}) {
		const id = (opts.slot ?? '') + ':' + spec.title;
		if (!this.legends.has(id)) this.legends.set(id, new Set());
		return charts.chart(spec, { ...opts, hidden: this.legends.get(id) });
	}

	stations(manage = false) {
		const config = manage ? this.manager.draft : this.snapshot.config;
		const configured = (config?.targets || []).filter(t => (!this.line || t.wan === this.line) &&
			(this.page !== 1 || !this.target || t.name === this.target));
		const distribution = !manage && this.page === 0 && this.prefs.measure !== 'Mean' &&
			this.snapshot.features?.distribution ? this.data('distribution').rows : [];
		return stats.targets(this.snapshot, configured, manage ? [] : this.data('target').rows, this.prefs, distribution);
	}

	history(stations) {
		return stats.timeline(stations.flatMap(s => s.history), this.data('target').query, this.prefs);
	}

	lines(stations) {
		return Array.from(stats.groupBy(stations, s => s.t.wan), ([wan, group]) =>
			({ label: widgets.line(this.snapshot, wan), ...stats.total(group, this.prefs) }));
	}

	resources() {
		const source = this.data('resource');
		return stats.timeline(source.rows, source.query, this.prefs, true);
	}

	chrome() {
		const s = this.snapshot, status = s.status || {}, sys = status.system || {};
		this.wasStale = this.stale;
		this.root.classList.toggle('dark', this.prefs.dark);
		this.root.classList.toggle('compact', this.prefs.compact);
		patch(this.title, h('h1', null, 'ECMPilot'),
			h('div', 'tools', h('span', this.stale ? 'warn meta' : 'meta',
				this.stale ? '数据已过期' : stamp(status.updated || s.now, true)),
			select('刷新间隔', intervals, this.prefs.tick, v => this.preference('tick', +v)),
			action('refresh', '刷新', () => this.refresh(true)),
			action(this.prefs.dark ? 'sun' : 'moon', '切换主题', () => this.preference('dark', !this.prefs.dark))));
		patch(this.nav, pages.map((title, i) => button(title, () => this.route(i),
			i === this.page ? 'active' : '', glyphs[i], { 'aria-current': i === this.page ? 'page' : null })));
		const warnings = [];
		if (!s.now || this.failure)
			warnings.push(notice(s.now ? '刷新失败，保留上次快照' : '面板接口不可用', 'err'));
		if (s.config_error) warnings.push(notice(s.config_error, 'err'));
		if (s.now && this.stale) warnings.push(notice('状态已过期 · 暂停写入'));
		if (s.now && (!this.compatible || !s.features?.manage))
			warnings.push(notice('核心 ' + (s.core || '—') + ' · 当前版本仅支持读取', 'info'));
		else if (s.now && !L.hasViewPermission()) warnings.push(notice('当前账号仅可查看', 'info'));
		if (s.pending) warnings.push(notice('检测到其他未提交配置 · 暂停写入'));
		if (status.guard) warnings.push(notice('资源保护已暂停发放 · ' + widgets.reason(status.guard)));
		else if (sys.Reduced) warnings.push(notice('资源保护已降速 · 并发上限 ' + fmt(status.probe_limit)));
		if (this.manager.conflict) warnings.push(notice('配置已更新 · 草稿待核对'));
		patch(this.notes, warnings, this.manager.dnsNotice(), this.manager.banner());
		patch(this.footer,
			h('span', null, '插件 CPU　', pct(sys.ServiceCPU)),
			h('span', null, '内存　', size(sys.ServiceRSSKiB * 1024)),
			h('span', null, '探测　', fmt(s.probe_rate ?? status.probe_rate, 2, ' 次/秒')),
			h('span', null, '在途　', fmt(status.inflight), ' / ', fmt(status.probe_limit)),
			h('span', 'right', '更新于 ', stamp(status.updated || s.now, true)));
	}

	cards(stations, history) {
		const s = stats.total(stations, this.prefs);
		const sample = pair => pair.n
			? [diff(pair.delta), ' · ', pair.n === 1 ? h('span', 'warn', '仅 1 次') : fmt(pair.n) + ' 次']
			: '样本不足';
		const today = this.snapshot.today_partial
			? '截至 ' + stamp(this.snapshot.today_through, true).slice(0, 5) : '正式业务连接';
		const sort = (index, direction) => {
			this.sort = index;
			this.dir = direction;
			this.preference('group', false);
			this.content.querySelector('.target-list')?.scrollIntoView({ block: 'start' });
		};
		const cards = [
			['target', '优选目标', [fmt(s.active), h('small', null, ' / ', fmt(s.count))],
				'覆盖 ' + s.wanCount + ' 条线路', 'b', () => this.route(2), p => p.count],
			['up', '业务收益', gain(s.business.pct), sample(s.business), 'c', () => this.route(1), p => p.business.pct],
			['pulse', '探测收益', gain(s.probe.pct), sample(s.probe), 'c', () => this.route(1, 1), p => p.probe.pct],
			['check', '优选命中率', pct(s.hit), '回退 ' + fmt(s.fallback) + ' 次', 'b', formula, p => p.hit],
			['connect', '当前连接', fmt(s.connections), ['近 1 分钟新建', h('span', 'count', fmt(s.new60s))], 'v',
				() => sort(10, -1), p => p.connections],
			['box', '可用库存', [fmt(s.available), h('small', null, ' / ', fmt(s.stock))],
				'空库 ' + s.emptyStations + ' 站', 'b', () => sort(9, 1), p => p.available],
			['layers', '今日优选', fmt(s.today), today, 'v', () => this.route(1, 4), p => p.issued],
			['arrow', '探测流量', size(s.todayFlow), '今日计量覆盖 ' + pct(s.todayCoverage, 1),
				'b', () => this.route(3, 1), p => p.flow]
		];
		const metrics = [s.active, s.business.pct, s.probe.pct, s.hit, s.connections, s.available, s.today, s.todayFlow];
		return h('div', 'grid4', cards.map(([glyph, name, value, desc, color, click, get], i) => {
			const label = h('span', null, widgets.icon(glyph));
			label.style.color = 'var(--' + color + ')';
			return button([h('span', 'label', label, name), h('span', 'num', value),
				h('span', 'desc', desc), metrics[i] != null && charts.spark(history.map(get), label.style.color)],
			click, 'kpi', '', { 'data-key': name });
		}));
	}

	overview() {
		const data = this.data('target');
		const stations = this.stations();
		const history = this.history(stations), lines = this.lines(stations);
		const rows = stations.flatMap(s => s.history);
		const earliest = Math.min(...rows.map(r => r.At));
		const latest = Math.min(this.snapshot.today_through || this.snapshot.now,
			Math.max(...rows.map(r => r.End || r.At)));
		const time = unix => stamp(unix, this.period < 2).slice(0, -3);
		const span = rows.length ? '统计 ' + time(earliest) + ' – ' + time(latest) : data.loading ? '读取历史中' : '暂无历史';
		const plots = this.prefs.plots.map((index, slot) => {
			const heading = select('图表类型 ' + (slot + 1), charts.titles.map((s, i) => [i, s]), index, v => {
				this.prefs.plots[slot] = +v;
				this.preference('plots', this.prefs.plots);
			}, { class: 'title' });
			const folded = this.prefs.collapsed[slot];
			const fold = () => {
				this.prefs.collapsed[slot] = !folded;
				this.preference('collapsed', this.prefs.collapsed);
			};
			const spec = charts.trend(index, history, lines, index === 7 && !folded ? this.resources() : []);
			if (index === 2) spec.xTitle = '线路';
			return this.chart(spec, { heading, fold, folded, slot });
		});
		return [
			h('div', 'head', h('div', 'tools', shellStatus(this.snapshot), this.chooseLine(), this.measure(), h('small', null, span)),
				h('div', 'tools mobileFull', this.timePick(), this.exportButton())),
			data.error && notice('历史读取失败 · ' + data.error, 'err'),
			this.cards(stations, history),
			h('div', 'grid2 chartGrid', plots),
			targets.list(this, stations, false)
		];
	}

	drawData(force = false) {
		if (!this.snapshot.now) return;
		if (this.detail?.open) this.detail.update(force);
		if (!force && (this.page === 4 && [0, 2].includes(this.settings) || this.root.querySelector('dialog[open]') ||
			this.content.querySelector('input:focus,select:focus,textarea:focus,.plot:focus,.tip:not([hidden])'))) return;
		if (this.snapshot.config_error && (this.page === 2 || this.page === 4))
			return patch(this.content, h('div', 'empty', '配置暂不可用'));
		const node = [
			() => this.overview(), () => reports.analytics(this),
			() => [this.manager.tools(), targets.list(this, this.stations(true), true)],
			() => reports.monitor(this), () => this.manager.settings()
		][this.page]();
		patch(this.content, node);
	}

	draw() {
		this.chrome();
		this.drawData(true);
	}
}

return view.extend({
	load() {
		if (!document.getElementById('ecmp-styles'))
			document.head.append(h('link', { id: 'ecmp-styles', rel: 'stylesheet', href: L.resource('ecmp/panel.css') }));
		return request('snapshot').catch(() => ({}));
	},

	render(initial) {
		this.panel = new Panel(this, initial);
		this.panel.start();
		return this.panel.root;
	},

	handleSave() { return this.panel.manager.save(); },
	handleSaveApply() { return this.panel.manager.review(); },
	handleReset() { return this.panel.manager.reset(); },

	// Only the scoped draft participates in this view's native save actions.
	addFooter() { return null; }
});
