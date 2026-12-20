'use strict';
'require baseclass';
'require ecmp.ui as widgets';
'require ecmp.stats as stats';
'require ecmp.charts as charts';
'require ecmp.reports as reports';

const { h, action, button, select, toggle, check, table, flag, fmt, gain, diff, pct, stamp,
	icon, patch, notice, modal, cell, pairs, tabs } = widgets;
const columns = ['目标', '线路', '状态', '算法', '随机 RTT', '优选 RTT', '业务收益', '探测收益', '命中率', '库存', '连接'];
const states = ['优选', '观察', '停用', '学习', '验证', '暂停', '离线'];
const dnsModes = { fixed: '固定 IP', notify: '变更提醒', auto: '自动更新' };
const strategies = { auto: '自动', percentile: '百分位' };
const detailPages = ['实时状态', '收益趋势', '端口库存', '事件记录'];
const portStates = { available: '可用', spare: '备用', cooling: '冷却', waiting: '待复测', busy: '使用中' };
const portEvents = { explore: '探索', recheck: '复测', issued: '发放', optimized: '优选使用', summary: '汇总' };

function chooseColumns(app) {
	const selected = new Set(app.prefs.columns);
	const order = [...selected, ...columns.map((_, i) => i).filter(i => !selected.has(i))];
	const dialog = modal('列设置');
	const move = (i, d) => {
		[order[i], order[i + d]] = [order[i + d], order[i]];
		render();
	};
	function render() {
		patch(dialog.inside, h('div', 'panel pad', order.map((c, i) => {
			const field = check(columns[c], selected.has(c), on => on ? selected.add(c) : selected.delete(c));
			if (!c) field.querySelector('input').disabled = true;
			return h('div', 'line head', field, h('div', 'tools',
				button('上移', () => move(i, -1), 'ghost', '', { disabled: i < 2, 'aria-label': columns[c] + '上移' }),
				button('下移', () => move(i, 1), 'ghost', '', { disabled: !i || i === order.length - 1, 'aria-label': columns[c] + '下移' })));
		})));
	}
	render();
	dialog.actions.append(button('重置', () => {
		dialog.close();
		app.preference('columns', columns.map((_, i) => i));
	}), button('确定', () => {
		dialog.close();
		app.preference('columns', order.filter(i => selected.has(i)));
	}, 'primary'));
}

function options(app, t, manage) {
	const dialog = modal(widgets.title(t));
	const entry = (label, fn, writable = true, cls = '') => button(label, () => {
		dialog.close();
		fn();
	}, cls, '', { disabled: !writable });
	const command = a => app.manager.command(a, t);
	const state = (k, label) => entry(label, () => app.manager.state(k, [t]), app.can(), k === 'delete' ? 'neg' : '');
	const active = app.snapshot.config.targets.some(x => x.name === t.name);
	dialog.inside.append(h('div', 'grid2',
		entry('详情', () => detail(app, t), active),
		entry('编辑', () => app.manager.edit(t), app.can()),
		entry('复测', () => command('recheck'), active && app.can('commands') && t.enabled),
		entry('重学', () => command('relearn'), active && app.can('commands') && t.enabled),
		(!t.enabled || t.mode !== 'live') && state('live', '启用'),
		(!t.enabled || t.mode !== 'observe') && state('observe', '观察'),
		t.enabled && state('off', '停用'),
		manage && state('delete', '删除')));
}

function sortKey(row, key) {
	return [row.title, row.line, row.state[0], row.method, row.control, row.optimized,
		row.business.pct, row.probe.pct, row.hit, row.live.available, row.live.established][key];
}

function matching(app, stations, manage) {
	const query = app.query.trim().toLowerCase();
	const rows = stations.filter(s => {
		const t = s.t;
		const state = manage ? (!t.enabled ? '停用' : t.mode === 'observe' ? '观察' : t.mode === 'pilot' ? '验证' : '优选') : s.state[0];
		return (!app.filter || app.filter === state) &&
			[t.label, t.name, t.domain, t.address, t.region, t.tags, t.note, s.line].join(' ').toLowerCase().includes(query);
	});
	if (app.sort >= 0 && !manage)
		rows.sort((a, b) => {
			const x = sortKey(a, app.sort), y = sortKey(b, app.sort);
			if (x == null || y == null) return Number(x == null) - Number(y == null);
			return app.dir * (typeof x === 'number' ? x - y : x.localeCompare(y, 'zh', { numeric: true }));
		});
	return rows;
}

function list(app, stations, manage) {
	const count = h('small');
	const rows = h('div');
	const mobile = app.mobile.matches;
	const prefs = app.prefs;
	const picks = app.selection;
	const selected = t => picks.has(t);
	const search = h('label', 'search', icon('search'), h('input', {
		'aria-label': '搜索目标', placeholder: '搜索目标', value: app.query, type: 'search',
		input(e) { app.query = e.target.value; render(); }
	}));
	function pick(items, on) {
		for (const t of items) {
			if (on) picks.add(t);
			else picks.delete(t);
		}
		render();
	}
	function checkbox(label, checked, items) {
		const field = check('', checked, on => pick(items, on), label);
		field.querySelector('input').disabled = !app.can() || !items.length;
		return field;
	}
	function sort(i) {
		app.dir = app.sort === i ? -app.dir : 1;
		app.sort = i;
		render();
	}
	function row(s) {
		const { t, live } = s;
		const entry = () => manage && app.can() ? app.manager.edit(t) : detail(app, t);
		const more = action('more', s.title + ' 操作', () => options(app, t, manage));
		const name = button(s.title, entry, 'link hostname', '', {
			'data-key': 'target-' + (t.name || s.title), title: [t.label, t.domain, t.address, t.port].filter(Boolean).join(' · ')
		});
		const ck = manage && checkbox('选择 ' + s.title, selected(t), [t]);
		const stock = fmt(live.available) + ' / ' + fmt(s.stock);
		const state = manage ? (!t.enabled ? ['停用', 'off'] : t.mode === 'observe' ? ['观察', 'caution'] :
			t.mode === 'pilot' ? ['验证', 'caution'] : ['优选', '']) : s.state;
		const dns = dnsModes[t.dns] || '—';
		if (mobile) {
			name.append(h('small', null, s.line + ' · ' + state[0]));
			return h('div', 'mobileRow' + (prefs.cards ? ' cardview' : ''),
				h('div', 'pair', ck, name),
				h('div', 'gain', manage ? [t.address || '待解析', h('small', null, dns)] :
					['业务 ', gain(s.business.pct), h('small', null, '探测 ', gain(s.probe.pct))]),
				more, prefs.cards && h('div', 'below head', manage
					? [(t.label || t.name), ' · TCP ', t.port, ' · ', strategies[t.strategy]]
					: [h('div', null, '随机 ', fmt(s.control, 1), ' → 优选 ', fmt(s.optimized, 1), ' ms'),
						h('div', null, '命中 ', pct(s.hit, 1), '　库存 ', stock, '　连接 ', fmt(live.established))]));
		}
		const values = [name, s.line, flag(...state), s.method, fmt(s.control, 2), fmt(s.optimized, 2),
			gain(s.business.pct), gain(s.probe.pct), pct(s.hit, 1), stock, fmt(live.established)];
		return manage ? [ck, name, s.line, t.address || '待解析', fmtPort(t.port), dns, strategies[t.strategy],
			t.stock || '继承', flag(...state), [button('编辑', () => app.manager.edit(t), 'link', '', { disabled: !app.can() }), more]]
			: [...prefs.columns.map(i => values[i]), more];
	}
	function render() {
		const visible = matching(app, stations, manage);
		count.textContent = visible.length + ' 个' + (manage || mobile ? '' : ' · RTT 单位 ms');
		const all = manage && checkbox('全选', visible.length > 0 && visible.every(s => selected(s.t)), visible.map(s => s.t));
		const headings = manage ? [all, '目标', '线路', '目标地址', '端口', '地址变更', '策略', '库存下限', '状态', '操作'] :
			[...prefs.columns.map(i => button(columns[i] + (app.sort === i ? app.dir > 0 ? ' ↑' : ' ↓' : ''),
				() => sort(i), 'ghost', '', { 'aria-label': columns[i] + '排序' })), '操作'];
		const groups = prefs.group ? Array.from(stats.groupBy(visible, s => s.t.wan).values()) : [visible];
		const body = [];
		for (const group of groups) {
			if (!group.length) continue;
			const wan = group[0].t.wan;
			if (prefs.group) {
				const folded = app.folds.has(wan), total = stats.total(group, prefs);
				const label = [icon(folded ? 'right' : 'down'), group[0].line, h('small', null, group.length + ' 个'),
					!manage && h('small', null, '业务 ', gain(total.business.pct), '　探测 ', gain(total.probe.pct))];
				const control = button(label, () => {
					if (folded) app.folds.delete(wan);
					else app.folds.add(wan);
					render();
				}, mobile ? 'mgroup' : 'ghost', '', { 'aria-expanded': !folded, 'data-key': 'wan-' + wan });
				body.push(mobile ? control : h('tr', 'group', h('td', { colspan: headings.length }, control)));
				if (folded) continue;
			}
			body.push(...group.map(row));
		}
		const none = h('div', 'empty', '没有匹配的目标　', button('清除筛选', () => {
			app.line = app.query = app.filter = '';
			app.draw();
		}, 'link'));
		const block = manage && h('div', 'head pickline',
			h('div', 'tools', mobile && all, mobile && '全选', h('small', null, '已选 ' + picks.size + ' 个')),
			button('批量操作', () => app.manager.bulk(), '', '', { disabled: !picks.size || !app.can() }));
		const grid = !body.length ? none : mobile ? body : table(headings, body);
		if (!mobile && !manage && body.length && prefs.columns.includes(app.sort))
			grid.querySelectorAll('th')[prefs.columns.indexOf(app.sort)].setAttribute('aria-sort', app.dir > 0 ? 'ascending' : 'descending');
		patch(rows, block, grid);
	}
	render();
	const filters = manage ? ['优选', '观察', '停用', '验证'] : states;
	const tools = h('div', 'tools', search,
		select('筛选状态', [['', '全部状态'], ...filters], app.filter, v => { app.filter = v; render(); }),
		mobile ? toggle(['紧凑', '卡片'], +prefs.cards, i => app.preference('cards', !!i)) :
			[toggle(['按线路', '平铺'], +!prefs.group, i => app.preference('group', !i)),
				button(prefs.compact ? '标准' : '紧凑', () => app.preference('compact', !prefs.compact), 'ghost'),
				!manage && button('列设置', () => chooseColumns(app), '', 'gear')]);
	return h('section', 'target-list panel tablebox',
		h('div', 'head', h('div', 'tools', h('h2', null, manage ? '管理目标' : '目标状态'), count), tools), rows);
}

function fmtPort(port) {
	return Number.isInteger(port) ? String(port) : '—';
}

function comparison(station) {
	const { t, live } = station;
	const samples = ['control', 'recheck', 'optimized'].map(key => live.stats?.[key]);
	const number = key => samples.map(s => s?.Valid > 0 ? fmt(s[key], 2) : '—');
	const metrics = [
		['均值', ...number('Mean')], ['中位数', ...number('Median')], ['P95', ...number('P95')],
		['抖动', ...number('Jitter')],
		['成功率', ...samples.map(s => pct(stats.ratio(s?.Connected, s?.Attempted)))],
		['有效样本', ...samples.map(s => fmt(s?.Valid))]
	];
	return [
		h('section', 'panel tablebox', h('div', 'head', h('h2', null, '握手对比'), h('small', null, '最近样本 · ms')),
			table(['指标', ...stats.groups], metrics)),
		h('section', 'panel pad', pairs([
			['当前状态', [flag(...station.state), live.pause && ' · ' + widgets.reason(live.pause)]],
			['当前连接', fmt(live.established)],
			['正式发放', fmt(station.issuedLive)], ['缺货回退', fmt(live.fallback_empty)],
			['未激活回退', fmt(live.fallback_inactive)], ['端口冲突', fmt(live.conflicts)],
			['当前出口', station.line + ' · ' + (live.address || '—')],
			['最近验证', stamp(live.verified_at)], ['地址策略', dnsModes[t.dns]],
			['普通排除', t.exclude_ports || '—'], ['标签', t.tags?.join('、') || '—'], ['备注', t.note || '—']
		]))
	];
}

function age(now, at) {
	if (!at) return '—';
	const delta = Math.max(0, now - at);
	if (delta < 60) return fmt(delta) + ' 秒';
	if (delta < 3600) return fmt(Math.floor(delta / 60)) + ' 分钟';
	return fmt(delta / 3600, 1) + ' 小时';
}

function portDetail(app, station, p) {
	const { t, live, line } = station;
	const dialog = modal('源端口 ' + p.port);
	let period = 2;
	const identity = () => {
		const current = app.snapshot.status?.targets?.[t.name];
		return current?.address === live.address && current?.target === t.address &&
			current?.port === t.port && current?.wan === t.wan;
	};
	function draw() {
		if (!dialog.open) return;
		if (!identity()) return patch(dialog.inside, notice('目标出口已变更，请重新选择端口'));
		const inventory = app.data('ports', { target: t.name });
		if (!inventory.loading && !inventory.error)
			p = inventory.rows.find(item => item.port === p.port) || { port: p.port };
		const source = app.data('timeline', { target: t.name, port: p.port }, period);
		const recent = [...source.rows].sort((a, b) => a.at - b.at);
		const points = recent.map(r => stamp(r.at));
		const valid = r => r.ok !== false && !r.retransmit && r.rtt > 0;
		const series = key => recent.map(r => r.kind === key && valid(r) ? r.rtt : null);
		const spec = { title: '端口 RTT', labels: points, data: [
			charts.series('独立复测', series('recheck'), 'ms'),
			charts.series('业务握手', series('optimized'), 'ms'),
			charts.series('探索', series('explore'), 'ms')
		] };
		if (recent.some(row => row.kind === 'summary')) spec.data.push(charts.series('日均值', series('summary'), 'ms'));
		const chart = spec.data.some(s => s.values.some(Number.isFinite)) && app.chart(spec);
		const daily = recent.filter(r => r.kind === 'summary').reverse();
		const detail = recent.filter(r => r.kind !== 'summary').reverse();
		const result = r => r.retransmit ? '重传' : r.ok === false ? '失败' :
			r.kind === 'recheck' && r.kept != null ? r.kept ? '通过' : '淘汰' : r.ok === true ? '成功' : '—';
		patch(dialog.inside,
			h('div', 'muted line', line + ' · ' + live.address + ' → ' + t.address + ':' + t.port),
			h('div', 'head', toggle(stats.periods.slice(2), period - 2, i => { period = i + 2; draw(); }),
				h('small', null, portStates[p.state] || '不在库存', p.until ? '至 ' + stamp(p.until) : '')),
			h('div', 'grid3', cell('最近验证', p.rtt > 0 ? fmt(p.rtt, 2, ' ms') : '—', p.verified ? stamp(p.verified) : null),
				cell('复测通过', pct(stats.ratio(p.kept, p.checked), 1), p.checked ? fmt(p.kept) + ' / ' + fmt(p.checked) : null),
				cell('最近使用', age(app.snapshot.now, p.used), p.used ? stamp(p.used) : null)),
			source.error && notice(source.error, 'err'), chart,
			!daily.length || detail.length ? h('section', 'panel tablebox',
				h('div', 'head', h('h2', null, '复测与使用')),
				table(['时间', '事件', 'RTT (ms)', '结果'], detail.map(r => [
					stamp(r.at), portEvents[r.kind] || r.kind, valid(r) ? fmt(r.rtt, 2) : '—', result(r)
				]), source.loading ? '正在读取' : '暂无记录')) : null,
			daily.length ? h('section', 'panel tablebox', h('div', 'head', h('h2', null, '每日汇总')),
				table(['日期', '复测', '已连接', '有效数', '均值 (ms)'], daily.map(r => [
					stamp(r.at).slice(0, 5), fmt(r.checked ?? 0), fmt(r.connected ?? 0), fmt(r.n),
					valid(r) ? fmt(r.rtt, 2) : '—'
				]))) : null);
	}
	dialog.update = draw;
	draw();
}

function pool(app, station, filter) {
	const t = station.t;
	const source = app.data('ports', { target: t.name });
	const rows = source.rows;
	if (source.error && !rows.length) return notice(source.error, 'err');
	const out = h('div', 'panel tablebox pool-table');
	const controls = h('div', 'grid4');
	const states = Object.entries(portStates).filter(([key]) => key !== 'busy' || rows.some(r => r.state === key));
	const status = select('端口状态', [['', '全部状态'], ...states], filter.state, v => {
		filter.state = v;
		render();
	});
	const sorts = [['rtt', 'RTT 升序'], ['port', '端口升序'], ['verified', '最近验证'], ['used', '最近使用']];
	const tools = h('div', 'tools poolTools',
		h('input', { 'aria-label': '查找源端口', placeholder: '查找源端口', value: filter.query,
			inputmode: 'numeric', input: e => { filter.query = e.target.value; render(); } }),
		status, select('端口排序', sorts, filter.sort, v => { filter.sort = v; render(); }));
	function render() {
		patch(controls, states.filter(([key]) => key !== 'busy').map(([key, label]) => {
			const n = rows.filter(r => r.state === key).length;
			const known = key === 'available' || !!app.snapshot.features?.ports;
			return button([label, '　', known ? fmt(n) : '—'], () => {
				filter.state = filter.state === key ? '' : key;
				status.value = filter.state;
				render();
			}, filter.state === key ? 'on' : '', '', { disabled: !known, 'aria-pressed': filter.state === key });
		}));
		const visible = rows.filter(p => (!filter.state || filter.state === p.state) &&
			String(p.port).includes(filter.query.trim()));
		const key = filter.sort;
		const dir = key === 'rtt' || key === 'port' ? 1 : -1;
		visible.sort((a, b) => !a[key] || !b[key]
			? Number(!a[key]) - Number(!b[key]) : (a[key] - b[key]) * dir);
		patch(out, table(['源端口', '状态', 'RTT (ms)', '复测', '距今'], visible.map(p => [
			app.snapshot.features?.ports
				? button(fmtPort(p.port), () => portDetail(app, station, p), 'link') : fmtPort(p.port),
			portStates[p.state], p.rtt > 0 ? fmt(p.rtt, 2) : '—', fmt(p.checked, 0, ' 次'), age(app.snapshot.now, p.verified)
		]), source.loading ? '正在读取' : '暂无端口'));
	}
	render();
	return h('div', 'stack pool', source.error && notice(source.error, 'err'),
		!app.snapshot.features?.ports && notice('当前版本仅显示可发端口', 'info'), controls, tools, out);
}

function detail(app, target) {
	if (app.detail?.open) {
		app.detail.showTarget(target.name);
		return;
	}
	const dialog = modal('目标详情', null, 'drawer detail');
	app.detail = dialog;
	let name = target.name, page = 0, full = false;
	let filter = { query: '', sort: 'rtt', state: '' };
	function step(n) {
		const pool = matching(app, app.stations(), app.page === 2);
		if (!pool.length) return;
		const i = pool.findIndex(s => s.t.name === name);
		dialog.showTarget(pool[(i + n + pool.length) % pool.length].t.name);
	}
	dialog.showTarget = id => {
		name = id;
		filter = { query: '', sort: 'rtt', state: '' };
		draw(true);
		dialog.scrollTop = 0;
	};
	function draw(force = false) {
		if (!dialog.open) return;
		const sub = Array.from(app.root.querySelectorAll('dialog[open]')).pop();
		if (sub !== dialog) {
			sub?.update?.();
			return;
		}
		if (!force && dialog.querySelector('input:focus,select:focus,.plot:focus,.tip:not([hidden])')) return;
		dialog.chartTab = page === 1;
		const station = app.stations().find(s => s.t.name === name);
		if (!station) return patch(dialog.inside, notice('目标已变更'));
		const { t, line, method, business, probe } = station;
		dialog.heading.textContent = t.label || '目标详情';
		dialog.setAttribute('aria-label', '目标详情 ' + station.title);
		dialog.className = (full ? 'full' : 'drawer') + ' detail';
		const head = h('div', 'head', h('div', 'tools',
			action('left', '上一个目标', () => step(-1)), action('right', '下一个目标', () => step(1)), t.region),
			button(full ? '收起' : '全屏', () => { full = !full; draw(true); }, 'ghost desktopOnly', 'expand'));
		const summary = h('div', 'panel pad stack',
			h('div', 'head', h('div', null, h('h2', null, station.title),
				h('span', 'muted', (t.domain ? t.address + ' · ' : '') + 'TCP ' + t.port)),
			h('div', 'tools',
				button('编辑', () => app.manager.edit(t), '', '', { disabled: !app.can() }),
				button('复测', () => app.manager.command('recheck', t), '', '', { disabled: !app.can('commands') || !t.enabled }),
				action('more', '目标操作', () => options(app, t, false)))),
			h('div', 'grid4', cell('线路', line), cell('算法', method),
				cell('业务收益', gain(business.pct), business.delta != null && diff(business.delta)),
				cell('探测收益', gain(probe.pct), probe.delta != null && diff(probe.delta))));
		let body;
		if (page === 0) body = comparison(station);
		if (page === 1) {
			const history = app.history([station]);
			body = [h('div', 'tools', app.timePick(app.page === 1)),
				...[0, 3, 1].map(i => app.chart(charts.trend(i, history)))];
		}
		if (page === 2) body = pool(app, station, filter);
		if (page === 3) body = reports.events(app, t);
		patch(dialog.inside, head, summary, tabs(detailPages, page, i => {
			page = i;
			draw(true);
			dialog.scrollTop = 0;
		}), body);
	}
	dialog.update = draw;
	dialog.addEventListener('close', () => {
		if (app.detail === dialog) app.detail = null;
		app.drawData();
	});
	draw();
}

return baseclass.extend({ columns, list, detail });
