'use strict';
'require baseclass';
'require ecmp.ui as widgets';
'require ecmp.stats as stats';
'require ecmp.charts as charts';

const { h, title, button, tabs, toggle, select, check, pairs, table, cell, gain, diff, pct, fmt, size,
	stamp, modal, notice } = widgets;
const analysisNames = ['收益总览', '线路对比', '延迟分布', '质量衰减', '收益排行'];
const monitorNames = ['资源监测', '探测开销', '运行健康', '事件记录'];
const weights = [[0, '连接加权'], [1, '目标等权']];
const eventNames = {
	reload: '配置重载', pause: '保护暂停', resume: '恢复运行', probe_limit: '探测限速',
	conflict: '端口冲突', empty: '库存用尽', recheck: '复测', relearn: '重新学习',
	restart: '服务重启', clear: '清空历史', start: '开始运行', stop: '停止运行',
	dns: '地址检查', apply: '配置应用', history_error: '历史写入失败', incomplete_accounting: '计量不完整',
	invalid_config: '配置无效', detach: '出口变更'
};

function summaryCard(app, total, probe) {
	const key = probe ? 'probeEqual' : 'businessEqual';
	const label = probe ? '探测收益' : '业务收益';
	const pair = probe ? total.probe : total.business;
	const count = probe ? total.recheckN : total.optimizedN;
	return h('section', 'panel pad stack',
		h('div', 'head', h('h2', null, label),
			select(label + '权重', weights, +app.prefs[key], v => app.preference(key, !!+v))),
		h('div', 'report-gain', gain(pair.pct), pair.delta != null && h('small', null, ' ', diff(pair.delta))),
		h('div', 'head muted',
			h('span', pair.n === 1 ? 'warn' : '', pair.n
				? [pair.n === 1 && '仅 ', fmt(pair.n), ' / ', fmt(count), probe ? ' 次复测' : ' 次握手'] : '样本不足'),
			h('span', null, '覆盖 ', pair.coverage, ' / ', total.count, ' 站')));
}

function distribution(app, stations) {
	const index = app.distribution || 0;
	const station = stations[0];
	if (!app.snapshot.features?.distribution) return notice('当前版本缺少分布数据', 'info');
	if (!station) return notice('暂无目标', 'info');
	const data = app.data('distribution', { target: station.t.name });
	const rows = data.rows.filter(r => stats.matches(r, station.t));
	const active = rows.find(r => r.Address === app.distributionAddress) || rows[0];
	const controls = [
		h('div', 'head', toggle(['直方图', '累计分布', '箱线图'], index, i => {
			app.distribution = i;
			app.drawData(true);
		}), rows.length > 1 && select('出口地址', rows.map(r => r.Address), active.Address, address => {
			app.distributionAddress = address;
			app.drawData(true);
		}), h('small', null, 'RTT · ms')),
		stations.length > 1 && notice('单目标分布 · ' + station.title, 'info'),
		data.error && notice(data.error, 'err')
	];
	if (!active) return [...controls, h('div', 'empty', data.loading ? '正在读取' : '暂无分布样本')];
	const sources = stats.kinds.map(key => active[key]);
	const box = index === 2;
	const labels = ['最低', 'P25', '中位数', 'P75', '最高'];
	const quantiles = ['Min', 'P25', 'Median', 'P75', 'Max'];
	const bins = sources.map(s => new Map(s?.Covered === s?.N ? s?.Bins || [] : []));
	const x = Array.from(new Set(bins.flatMap(b => [...b.keys()]))).filter(Number.isFinite).sort((a, b) => a - b);
	// Group adjacent bins for narrow screens without recalculating the server's quantiles.
	const stride = Math.max(1, Math.ceil(x.length / (app.mobile.matches ? 18 : 48)));
	const groups = [];
	for (let i = 0; i < x.length; i += stride) groups.push(x.slice(i, i + stride));
	const series = sources.map((sample, i) => {
		if (box) return charts.series(stats.groups[i],
			quantiles.map(q => bins[i].size && sample.N ? sample[q] : null), 'ms');
		let cumulative = 0;
		const values = groups.map(group => {
			if (!sample?.N || !bins[i].size) return null;
			const count = group.reduce((n, value) => n + (bins[i].get(value) || 0), 0);
			cumulative += count;
			return stats.ratio(index === 1 ? cumulative : count, sample.N);
		});
		return charts.series(stats.groups[i], values, '%', index === 1 ? 'line' : 'bar');
	});
	const spec = { title: ['延迟分布', '累计分布', '箱线分布'][index], box, data: series,
		xTitle: box ? '指标' : 'RTT (ms)', labels: box ? labels : groups.map(g => fmt(g[g.length - 1], 2)) };
	const rowsForTable = sources.map((sample, i) => [stats.groups[i],
		...['Min', 'P25', 'Median', 'P75', 'P95', 'Max'].map(q => sample?.N ? fmt(sample[q], 2) : '—'),
		fmt(sample?.N)]);
	return [...controls, app.chart(spec), h('div', 'panel tablebox', table(
		['样本', '最低', 'P25', '中位数', 'P75', 'P95', '最高', '有效数'], rowsForTable))];
}

function decay(app, stations) {
	if (!app.snapshot.features?.decay) return notice('当前版本缺少衰减数据', 'info');
	const by = app.ageBy || 'verified';
	const filters = {};
	if (app.target) filters.target = app.target;
	if (app.line) filters.wan = app.line;
	const source = app.data('decay', filters);
	const rows = stats.decay(source.rows.filter(row => stations.some(s => stats.matches(row, s.t))), by, app.prefs);
	return [
		toggle(['距上次验证', '距上次使用'], +(by === 'used'), i => {
			app.ageBy = i ? 'used' : 'verified';
			app.drawData(true);
		}),
		source.error && notice(source.error, 'err'),
		app.chart({ title: '质量衰减', labels: rows.map(r => r.label), xTitle: '间隔（分钟）',
			data: [charts.series('业务收益', rows.map(r => r.business.pct)), charts.series('探测收益', rows.map(r => r.probe.pct))] }),
		h('div', 'panel tablebox', table(['间隔（分钟）', '业务收益', '探测收益', '复测通过率', 'RTT 漂移', '复测数'],
			rows.map(r => [r.label, gain(r.business.pct), gain(r.probe.pct), pct(r.pass),
				fmt(r.drift, 2, ' ms'), fmt(r.checked)])))
	];
}

function ranking(app, stations) {
	const key = app.rank || 'business';
	const min = app.minN || 0;
	const rows = stations.filter(s => s[key].pct != null && s[key].n >= min).sort((a, b) => b[key].pct - a[key].pct);
	return h('section', 'panel tablebox',
		h('div', 'head',
			select('排行依据', [['business', '业务收益'], ['probe', '探测收益']], key, v => {
				app.rank = v;
				app.drawData(true);
			}),
			h('label', 'pair', '最少样本', h('input', {
				type: 'number', min: 0, step: 1, value: min, class: 'min-samples', 'aria-label': '最少样本',
				change(e) { app.minN = Math.max(0, Math.floor(+e.target.value) || 0); app.drawData(true); }
			}))),
		table(['排名', '目标', '线路', '业务收益', '探测收益', '业务样本', '复测样本'], rows.map((s, i) => [
			i + 1, button(s.title, () => app.openTarget(s.t), 'link'), s.line, gain(s.business.pct),
			gain(s.probe.pct), fmt(s.business.n), fmt(s.probe.n)
		]), '样本不足'));
}

function analytics(app) {
	const stations = app.stations();
	const options = app.snapshot.config.targets.filter(t => !app.line || t.wan === app.line).map(t => [t.name, title(t)]);
	const tools = h('div', 'head',
		h('div', 'tools', app.chooseLine(), select('选择目标', [['', '全部目标'], ...options], app.target,
			v => { app.target = v; app.drawData(true); }, { class: 'target-choice' }), app.measure()),
		h('div', 'tools mobileFull', app.timePick(true), app.exportButton()));
	let body;
	if (app.analytic === 0) {
		const total = stats.total(stations, app.prefs);
		const points = app.history(stations);
		body = [h('div', 'grid2', summaryCard(app, total, false), summaryCard(app, total, true)),
			h('div', 'grid2 chartGrid', app.chart(charts.trend(0, points)), app.chart(charts.trend(1, points))),
			app.chart(charts.trend(5, points))];
	} else if (app.analytic === 1) {
		const lines = app.lines(stations);
		body = [app.chart({ ...charts.trend(2, [], lines), xTitle: '线路' }),
			h('div', 'panel tablebox', table(['线路', '目标', '业务收益', '探测收益', '业务样本', '独立复测', '回退'],
				lines.map(r => [r.label, r.count, gain(r.business.pct), gain(r.probe.pct),
					fmt(r.business.n), fmt(r.probe.n), fmt(r.fallback)])))];
	} else if (app.analytic === 2) body = distribution(app, stations);
	else if (app.analytic === 3) body = decay(app, stations);
	else body = ranking(app, stations);
	const error = app.data('target').error;
	return [tabs(analysisNames, app.analytic, i => { app.analytic = i; app.drawData(true); }), tools,
		error && notice('历史读取失败 · ' + error, 'err'), ...[body].flat()];
}

function bars(entries) {
	return h('div', null, entries.map(([name, n, value]) => {
		const bar = h('i');
		bar.style.width = (Number.isFinite(n) ? Math.max(0, Math.min(n, 100)) : 0) + '%';
		return h('div', 'barrow', h('span', null, name), h('div', 'track', bar), h('span', null, value || pct(n, 1)));
	}));
}

function storage(snapshot) {
	const items = [['系统与业务', snapshot.storage?.system], ['端口历史', snapshot.storage?.ports]];
	const labels = { resource: '系统资源', target: '收益与库存', daily: '每日汇总', event: '事件',
		ports: '端口明细', summary: '端口汇总' };
	const coverage = items.flatMap(([name, item]) => {
		if (!item) return [];
		if (!item.series) return [[name, item]];
		return Object.entries(item.series).map(([key, interval]) => [labels[key] || key, interval]);
	});
	return h('div', 'stack',
		bars(items.map(([label, x]) => [label, stats.ratio(x?.used, x?.cap), x ? size(x.used) + ' / ' + size(x.cap) : '—'])),
		coverage.length > 0 && h('section', 'archive', h('h3', null, '归档范围'),
			pairs(coverage.map(([label, x]) => [label, x?.since && x?.until
				? [h('span', null, stamp(x.since)), ' – ', h('span', null, stamp(x.until))] : '—']))));
}

function resources(app) {
	const snapshot = app.snapshot;
	const sys = snapshot.status?.system || {};
	const conn = stats.ratio(sys.Conntrack, sys.Limit);
	const history = app.resources();
	const error = app.data('resource').error;
	const load = [
		['整机 CPU', stats.average((sys.CoreCPU || []).map(n => ({ n })), 'n')],
		...(sys.SoftIRQ || []).map((n, i) => ['核 ' + i + ' 软中断', n]),
		['连接跟踪', conn]
	];
	if (sys.TotalKiB) load.push(['内存占用', stats.ratio(sys.TotalKiB - sys.AvailableKiB, sys.TotalKiB)]);
	return [
		h('div', 'grid4',
			cell('插件单核 CPU', pct(sys.ServiceCPU)),
			cell('插件常驻内存', size(sys.ServiceRSSKiB * 1024)),
			cell('系统可用内存', size(sys.AvailableKiB * 1024)),
			cell('连接跟踪', pct(conn, 1), fmt(sys.Conntrack) + ' / ' + fmt(sys.Limit))),
		error && notice(error, 'err'),
		h('div', 'grid2 chartGrid resources', app.chart(charts.trend(7, [], [], history)),
			h('div', 'panel pad stack', h('div', null, h('h2', null, '系统负载'), bars(load)),
				h('div', null, h('h3', null, '历史存储'), storage(snapshot))))
	];
}

function probeCosts(app) {
	const s = app.snapshot, status = s.status || {};
	const raw = app.data('target');
	const stations = stats.targets(s, s.config.targets, raw.rows, app.prefs);
	const total = stats.total(stations, app.prefs);
	const spacing = status.probe_spacing_ms;
	return [
		h('div', 'grid4',
			cell('全局速率', fmt(s.probe_rate ?? status.probe_rate, 2, ' 次/秒'), spacing > 0 && '间隔 ' + fmt(spacing, 0, ' ms')),
			cell('当前并发', fmt(status.inflight) + ' / ' + fmt(status.probe_limit)),
			cell('今日流量', size(total.todayFlow), s.today_partial && '截至 ' + stamp(s.today_through, true).slice(0, 5)),
			cell('今日计量覆盖', pct(total.todayCoverage, 1))),
		raw.error && notice(raw.error, 'err'),
		app.chart(charts.trend(6, app.history(stations))),
		h('div', 'panel tablebox', table(['线路', '发送', '接收', '复测', '计量覆盖'],
			app.lines(stations).map(r => [r.label, size(r.tx), size(r.rx), fmt(r.checked), pct(r.coverage, 1)])))
	];
}

function health(app) {
	const s = app.snapshot, status = s.status || {};
	const live = Object.values(status.targets || {});
	const config = app.manager.conflict ? '存在冲突' : s.pending ? '其他更改待提交' : app.manager.dirty ? '待应用' : '已同步';
	return h('div', 'grid2',
		h('section', 'panel pad', h('h2', null, '运行状态'), pairs([
			['核心服务', status.state === 'running' ? '运行中' : '已停止'],
			['资源保护', status.guard ? widgets.reason(status.guard) + ' · 暂停' :
				!status.system ? '—' : status.system.Reduced ? '降速中' : '正常'],
			['面板接口', app.compatible ? '兼容' : '只读'],
			['配置变更', config], ['最近快照', stamp(status.updated)], ['启动时间', stamp(status.started)]
		])),
		h('section', 'panel pad', h('h2', null, '分配质量'), pairs([
			['端口冲突', fmt(stats.sum(live, 'conflicts'))],
			['缺货回退', fmt(stats.sum(live, 'fallback_empty'))],
			['未激活回退', fmt(stats.sum(live, 'fallback_inactive'))],
			['空库目标', fmt(live.filter(t => t.state === 'live' && t.available === 0).length)],
			['历史写入', status.history_error || (status.history_error === '' ? '正常' : '—')]
		])));
}

function events(app, t) {
	const source = app.data('event', t ? { target: t.name } : {});
	const types = Array.from(new Set(source.rows.map(e => e.Event)));
	const current = t ? 'targetEvent' : 'event';
	const filter = types.includes(app[current]) ? app[current] : '';
	return h('section', 'panel pad stack', select('事件类型',
		[['', '全部事件'], ...types.map(key => [key, eventNames[key] || key])], filter,
		v => { app[current] = v; app.drawData(true); }), source.error && notice(source.error, 'err'),
		table(['时间', '事件', '目标', '详情'], source.rows.filter(e => !filter || e.Event === filter).map(e =>
			[stamp(e.At), eventNames[e.Event] || e.Event, e.Target || '全局', widgets.reason(e.Detail)]),
		source.loading ? '正在读取' : '暂无事件'));
}

function monitor(app) {
	return [
		tabs(monitorNames, app.monitor, i => { app.monitor = i; app.drawData(true); }),
		h('div', 'head', h('h2', null, monitorNames[app.monitor]),
			h('div', 'tools', app.monitor !== 2 && app.timePick(), app.exportButton())),
		...[ [resources, probeCosts, health, events][app.monitor](app) ].flat()
	];
}

function csvCell(value) {
	let text = String(value ?? '');
	if (typeof value === 'string' && (/^[\s\u0000-\u001f\u007f]*[=+@\-＝＋＠－]/u.test(text) || /^[\r\n\t]/.test(text)))
		text = "'" + text;
	return '"' + text.replace(/"/g, '""') + '"';
}

function download(rows, format) {
	let content;
	if (format === 'CSV') {
		const values = [Object.keys(rows[0]), ...rows.map(r => Object.values(r))];
		content = '\ufeff' + values.map(row => row.map(csvCell).join(',')).join('\r\n');
	} else content = JSON.stringify(rows, null, 2);
	const type = format === 'CSV' ? 'text/csv' : 'application/json';
	const href = URL.createObjectURL(new Blob([content], { type: type + ';charset=utf-8' }));
	const link = h('a', { href, download: 'ecmp-' + Date.now() + '.' + format.toLowerCase() });
	link.click();
	setTimeout(() => URL.revokeObjectURL(href), 60000);
}

function exportDialog(app) {
	const s = app.snapshot;
	const dialog = modal('导出数据');
	const checks = {};
	const field = (label, node) => h('label', 'field', label, node);
	const format = select('文件格式', ['CSV', 'JSON'], 'CSV');
	const period = select('时间范围', stats.periods.map((label, i) => [i, label]), app.period);
	const wan = select('出口线路', [['', '全部线路'], ...widgets.lineOptions(s)], app.page === 3 ? '' : app.line);
	const target = select('目标', [], '');
	const group = select('汇总方式', [['target', '按目标'], ['line', '按线路']], 'target');
	const step = select('时间粒度', [[0, '全时段'], [900, '15 分钟'], [3600, '1 小时'], [21600, '6 小时'], [86400, '1 天']], 0);
	const type = select('数据', ['收益对照', '探测开销'], app.page === 3 ? '探测开销' : '收益对照');
	const err = notice('', 'err');
	err.hidden = true;
	function refreshTargets() {
		const options = s.config.targets.filter(t => !wan.value || wan.value === t.wan);
		target.replaceChildren(h('option', { value: '' }, '全部目标'),
			...options.map(t => h('option', { value: t.name, selected: app.page === 1 && app.target === t.name }, title(t))));
	}
	wan.addEventListener('change', refreshTargets);
	refreshTargets();
	const fields = h('div', 'tools');
	for (const k of ['收益', '样本', '发放', '隐藏出口 IP']) {
		const c = check(k, true);
		checks[k] = c.querySelector('input');
		fields.append(c);
	}
	type.addEventListener('change', () => {
		for (const name of ['收益', '样本', '发放']) checks[name].disabled = type.value === '探测开销';
	});
	type.dispatchEvent(new Event('change'));
	dialog.inside.append(err, h('div', 'formgrid', field('文件格式', format), field('时间范围', period),
		field('出口线路', wan), field('目标', target), field('汇总方式', group), field('时间粒度', step), field('数据', type)), fields);
	const submit = button('导出', async () => {
		submit.disabled = true;
		err.hidden = true;
		try {
			const query = stats.range(s.now, +period.value);
			if (+step.value) query.step = +step.value;
			const args = { ...query, kind: 'target' };
			if (wan.value) args.wan = wan.value;
			if (target.value) args.target = target.value;
			const flags = Object.fromEntries(Object.entries(checks).map(([key, c]) => [key, c.checked]));
			const gains = type.value === '收益对照', byTarget = group.value === 'target';
			const byTime = +step.value, file = format.value;
			if (gains && !flags['收益'] && !flags['样本'] && !flags['发放']) throw new Error('请选择导出字段');
			const rows = await app.readRows('history', args);
			if (!dialog.open) return;
			const groups = stats.groupBy(rows, r =>
				JSON.stringify([r.WAN, byTarget && r.Target, byTarget && r.Remote, byTime && r.At]));
			const output = Array.from(groups.values(), items => {
				const first = items[0], t = s.config.targets.find(t => t.name === first.Target);
				const total = stats.summary(items, app.prefs);
				const from = byTime ? first.At : query.from;
				const to = byTime ? first.End ?? Math.min(query.to, first.At + query.step) : query.to;
				const targetLabel = t && stats.matches(first, t) ? title(t) : first.Remote || first.Target;
				const row = { 开始时间: new Date(from * 1000).toISOString(), 结束时间: new Date(to * 1000).toISOString(),
					线路: widgets.line(s, first.WAN), 目标: byTarget ? targetLabel : new Set(items.map(r => r.Target)).size };
				if (!flags['隐藏出口 IP']) row.出口地址 = [...new Set(items.map(r => r.Address).filter(Boolean))].join(' ');
				if (!gains) Object.assign(row, { 发送字节: total.tx, 接收字节: total.rx,
					已计量: total.accounted, 探测次数: total.attempts, '覆盖率(%)': total.coverage });
				if (gains && flags['收益']) Object.assign(row, { '业务收益(%)': total.business.pct,
					'业务收益(ms)': total.business.delta, '探测收益(%)': total.probe.pct, '探测收益(ms)': total.probe.delta });
				if (gains && flags['样本']) Object.assign(row, { 业务样本: total.business.n, 独立复测: total.probe.n,
					随机对照: total.controlN, 业务覆盖: total.business.coverage, 探测覆盖: total.probe.coverage });
				if (gains && flags['发放']) Object.assign(row, { 正式发放: total.issued, 缺货回退: total.empty,
					未激活回退: total.inactive, '命中率(%)': total.hit });
				return row;
			});
			if (!output.length) throw new Error('没有匹配数据');
			download(output, file);
			dialog.close();
		} catch (e) {
			err.textContent = e.message;
			err.hidden = false;
		} finally { submit.disabled = false; }
	}, 'primary', 'download');
	dialog.actions.append(button('取消', () => dialog.close()), submit);
}

return baseclass.extend({ analytics, monitor, events, storage, exportDialog });
