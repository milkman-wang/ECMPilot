'use strict';
'require baseclass';
'require ecmp.ui as widgets';

const { h, button, select, table, notice, modal, toast, patch, stamp, title } = widgets;
const dnsModes = [['notify', '变更提醒'], ['auto', '自动更新'], ['fixed', '固定 IP']];
const issues = { changed: '地址变更', multiple: '多地址', invalid: '地址无效', failed: '解析失败',
	conflict: '地址冲突', awaiting: '待复核', updated: '已更新' };
const limits = { label: 64, region: 32, note: 256 };

function isPublic(address) {
	const parts = address.split('.');
	if (parts.length !== 4 || !parts.every(v => /^(0|[1-9]\d{0,2})$/.test(v) && Number(v) < 256)) return false;
	const [a, b, c] = parts.map(Number);
	return a > 0 && a < 224 && ![10, 127].includes(a) && !(a === 100 && b >= 64 && b <= 127) &&
		!(a === 169 && b === 254 || a === 172 && b >= 16 && b <= 31) &&
		!(a === 192 && (b === 168 || b === 0 && [0, 2].includes(c) || b === 88 && c === 99)) &&
		!(a === 198 && ([18, 19].includes(b) || b === 51 && c === 100)) && !(a === 203 && b === 0 && c === 113);
}

function validDomain(value) {
	return value.length <= 253 && value.includes('.') && !/\.\d+$/.test(value) &&
		value.split('.').every(label => /^[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?$/i.test(label));
}

function validPorts(input, preferred, minimum = 96) {
	if (!input) return null;
	const min = preferred ? 61000 : 1024, max = preferred ? 65535 : 60999;
	const ranges = [];
	let last = min - 1;
	for (const part of input.split(',')) {
		const match = /^(\d{1,5})(?:-(\d{1,5}))?$/.exec(part.trim());
		if (!match) return '请用英文逗号分隔端口或区间';
		const from = +match[1], to = +(match[2] ?? match[1]);
		if (from < min || to > max || from > to) return '端口范围为 ' + min + '–' + max;
		if (!preferred && from <= last) return '普通端口需升序且不重叠';
		ranges.push([from, to]);
		last = to;
	}
	ranges.sort((a, b) => a[0] - b[0]);
	let available = max - min + 1;
	last = min - 1;
	for (const [from, to] of ranges) {
		available -= Math.max(0, to - Math.max(from - 1, last));
		last = Math.max(last, to);
	}
	if (preferred && available < minimum) return '至少保留 ' + minimum + ' 个优选端口';
	if (!preferred && available < 1) return '至少保留 1 个普通端口';
	return null;
}

function validTarget(t, targets, previous) {
	const errors = [];
	if (!t.wan || !t.device) errors.push(['wan', '请选择出口线路']);
	if (t.domain && !validDomain(t.domain)) errors.push(['domain', '域名无效']);
	if (t.dns !== 'fixed' && !t.domain) errors.push(['domain', '请填写域名或选择固定 IP']);
	if ((t.dns === 'fixed' || t.address) && !isPublic(t.address))
		errors.push(['address', '请填写有效公网 IPv4']);
	if (!Number.isInteger(t.port) || t.port < 1 || t.port > 65535) errors.push(['port', '端口范围为 1–65535']);
	const omit = validPorts(t.exclude_ports, false);
	if (omit) errors.push(['exclude_ports', omit]);
	if (targets.some(x => x !== previous && x.device === t.device && x.port === t.port &&
		(t.address && x.address === t.address || !t.address && !x.address && t.domain && x.domain?.toLowerCase() === t.domain.toLowerCase())))
		errors.push(['port', '同一出口的目标和端口重复']);
	for (const key of Object.keys(limits))
		if (Array.from(t[key] || '').length > limits[key] || /[\u0000-\u001f\u007f]/.test(t[key]))
			errors.push([key, '限 ' + limits[key] + ' 字且不含控制字符']);
	if (t.tags.length > 16 || t.tags.some(tag => Array.from(tag).length > 24 || /[\u0000-\u001f\u007f]/.test(tag)))
		errors.push(['tags', '最多 16 个标签，每项 24 字']);
	return errors;
}

let fieldId = 0;
function form() {
	const controls = {};
	const summary = h('div', { class: 'notice err errors', role: 'alert', tabindex: -1, hidden: true });
	function field(label, name, value, type = 'text', attrs = {}, wide = false) {
		const control = Array.isArray(type) ? select(label, type, value, null, attrs)
			: h('input', { type, value: value ?? '', 'aria-label': label, ...attrs });
		control.id = 'ecmp-input-' + ++fieldId;
		controls[name] = control;
		return h('label', 'field' + (wide ? ' wide' : ''), label, control,
			h('small', { class: 'neg', id: control.id + '-error', hidden: true }));
	}
	function errors(list) {
		summary.hidden = !list.length;
		summary.replaceChildren();
		for (const control of Object.values(controls)) {
			control.removeAttribute('aria-invalid');
			control.removeAttribute('aria-describedby');
			control.nextElementSibling.hidden = true;
		}
		for (const [name, message] of list) {
			const control = controls[name];
			if (!control) {
				summary.append(h('div', null, message));
				continue;
			}
			const note = control.nextElementSibling;
			note.hidden = false;
			note.textContent = message;
			control.setAttribute('aria-invalid', true);
			control.setAttribute('aria-describedby', note.id);
			summary.append(button(control.getAttribute('aria-label') + ' · ' + message, () => control.focus(), 'link'));
		}
		if (list.length) summary.focus();
		return !!list.length;
	}
	return { controls, field, summary, errors };
}

function lineOptions(app) {
	const wans = app.snapshot.wans || [];
	return widgets.lineOptions(app.snapshot).map(([wan, label]) => {
		const device = wans.find(w => w.wan === wan)?.device;
		return [wan, label + (device ? ' · ' + device : '')];
	});
}

function defaults(app, wan) {
	const device = app.snapshot.wans?.find(w => w.wan === wan)?.device || '';
	return { name: '', label: '', domain: '', address: '', port: 443, wan, device, enabled: true,
		mode: 'live', strategy: 'auto', stock: 0, exclude_ports: '', dns: 'notify', region: '', note: '', tags: [] };
}

function edit(manager, target, error) {
	if (!manager.guard()) return;
	const { app, draft } = manager;
	const prev = manager.lookup(target);
	if (target && !prev) return toast('目标已移出草稿');
	const wans = lineOptions(app);
	const t = prev || defaults(app, app.line || wans[0]?.[0]);
	const { controls, field, summary, errors } = form();
	const mode = [['live', '优选'], ['observe', '观察'], ['off', '停用']];
	if (t.mode === 'pilot') mode.push(['pilot', '受控验证']);
	const hint = notice('', 'info');
	const resolve = button('解析', async () => {
		const domain = controls.domain.value.trim().toLowerCase().replace(/\.$/, '');
		if (!validDomain(domain)) return errors([['domain', '域名无效']]);
		if (!manager.guard('dns')) return;
		resolve.disabled = true;
		try {
			const result = await app.call('resolve', { domain });
			if (!dialog.open || domain !== controls.domain.value.trim().toLowerCase().replace(/\.$/, '')) return;
			const addresses = (result.addresses || []).filter(isPublic);
			if (!addresses.length) return errors([['domain', '暂无有效解析结果']]);
			const choose = modal('选择地址');
			choose.inside.append(...addresses.map(address => button(address, () => {
				controls.address.value = address;
				choose.close();
				errors([]);
			})));
		} catch (e) { errors([['domain', e.message]]); }
		finally { resolve.disabled = false; }
	}, '', '', { disabled: !app.can('dns') });
	const dialog = modal(prev ? '编辑目标' : '新增目标', [summary, h('div', 'formgrid',
		field('目标名称', 'label', t.label || '', 'text', { placeholder: t.name || '选填' }),
		field('出口线路', 'wan', t.wan, wans),
		field('域名', 'domain', t.domain),
		field('目标端口 · TCP', 'port', t.port, 'number', { min: 1, max: 65535 }),
		field('地址策略', 'dns', t.dns, dnsModes),
		h('div', 'lookup', field('目标 IPv4', 'address', t.address, 'text', { placeholder: '按域名解析' }), resolve),
		field('运行方式', 'mode', t.enabled ? t.mode : 'off', mode),
		field('筛选策略', 'strategy', t.strategy, [['auto', '自动'], ['percentile', '百分位']]),
		field('库存下限', 'stock', t.stock, [[0, '继承'], 32, 64, 128]),
		field('普通端口排除', 'exclude_ports', t.exclude_ports, 'text', { placeholder: '单端口或区间' }),
		field('地区', 'region', t.region), field('标签', 'tags', (t.tags || []).join(','), 'text', { placeholder: '逗号分隔' }),
		field('备注', 'note', t.note, 'text', {}, true)), hint]);
	dialog.dataset.editor = 'target';
	let previousDomain = (t.domain || '').toLowerCase();
	function dnsChange() {
		const dns = controls.dns.value;
		const domain = controls.domain.value.trim().toLowerCase().replace(/\.$/, '');
		controls.address.readOnly = dns !== 'fixed';
		if (dns !== 'fixed' && (domain !== previousDomain || !isPublic(controls.address.value)))
			controls.address.value = domain === t.domain ? t.address || '' : '';
		previousDomain = domain;
		hint.textContent = dns === 'fixed' ? '固定地址不随域名更新。' : dns === 'auto'
			? '连续两次解析一致后更新，多地址需确认。'
			: '每 ' + draft.main.dns_interval + ' 分钟检查，仅提醒变更。';
	}
	controls.domain.addEventListener('input', dnsChange);
	controls.dns.addEventListener('change', dnsChange);
	dnsChange();
	dialog.actions.append(button('取消', () => dialog.close()), button('保存', () => {
		if (!manager.guard()) return;
		const values = Object.fromEntries(Object.entries(controls).map(([name, c]) => [name, c.value.trim()]));
		const remote = app.snapshot.wans.find(w => w.wan === values.wan);
		const next = { ...t, ...values, port: +values.port, stock: +values.stock, enabled: values.mode !== 'off',
			mode: values.mode === 'off' ? t.mode : values.mode, domain: values.domain.toLowerCase().replace(/\.$/, ''),
			device: remote?.device || (t.wan === values.wan ? t.device : ''),
			tags: values.tags.split(/[,，]/).map(x => x.trim()).filter(Boolean) };
		if (errors(validTarget(next, draft.targets, prev))) return;
		if (prev) Object.assign(prev, next);
		else draft.targets.push(next);
		dialog.close();
		manager.save();
	}, 'primary'));
	if (error) errors([error]);
}

function importTargets(manager) {
	if (!manager.guard()) return;
	const { app, draft } = manager;
	const wans = lineOptions(app);
	const wan = select('默认线路', wans, app.line || wans[0]?.[0]);
	const text = h('textarea', { rows: 6, 'aria-label': '每行一个目标', spellcheck: 'false',
		placeholder: '域名:端口\n域名:端口@固定地址\nIPv4:端口' });
	const preview = h('div', null);
	const dialog = modal('批量导入', [h('label', 'field', '默认线路', wan), h('label', 'field', '每行一个目标', text), preview]);
	dialog.dataset.editor = 'import';
	let pending = [];
	const add = button('加入草稿', () => {
		if (!manager.guard() || add.disabled) return;
		draft.targets.push(...pending);
		dialog.close();
		manager.save();
	}, 'primary', '', { disabled: true });
	function parse() {
		const rows = [];
		pending = [];
		text.value.split(/\r?\n/).forEach((raw, i) => {
			if (!raw.trim()) return;
			const m = /^([a-z0-9.-]+)(?::(\d+))?(?:@([\d.]+))?$/i.exec(raw.trim());
			if (!m || isPublic(m[1]) && m[3]) {
				rows.push([i + 1, raw, '格式错误']);
				return;
			}
			const t = defaults(app, wan.value);
			if (isPublic(m[1])) t.address = m[1];
			else { t.domain = m[1].toLowerCase().replace(/\.$/, ''); t.address = m[3] || ''; }
			t.port = +(m[2] || 443);
			t.dns = t.address ? 'fixed' : 'notify';
			const error = validTarget(t, draft.targets.concat(pending))[0];
			if (!error) pending.push(t);
			rows.push([i + 1, title(t) + ':' + t.port, error ? h('span', 'neg', error[1]) : t.dns === 'fixed' ? '固定 IP' : '变更提醒']);
		});
		patch(preview, table(['行', '目标', '检查结果'], rows, '暂无目标'));
		add.disabled = !rows.length || pending.length !== rows.length;
	}
	for (const input of [text, wan])
		input.addEventListener('input', () => { add.disabled = true; preview.replaceChildren(); });
	dialog.actions.append(button('取消', () => dialog.close()), button('预览', parse), add);
}

function addresses(manager, names) {
	const { app, draft } = manager;
	const targets = draft.targets.filter(t => t.domain && t.dns !== 'fixed' &&
		(names ? names.has(t.name) : !app.line || t.wan === app.line));
	const dialog = modal('地址检查');
	dialog.dataset.editor = 'addresses';
	const record = t => app.snapshot.config.targets.some(site => site.name === t.name && site.domain === t.domain)
		? app.snapshot.dns?.[t.name] : null;
	function review(t) {
		const info = record(t);
		const choices = h('div', 'stack');
		const detail = modal('地址变更', [
			widgets.pairs([['目标', title(t)], ['当前地址', t.address || '待解析'], ['最近检查', stamp(info?.at)]]), choices
		]);
		function display(addresses) {
			const values = [...new Set(addresses.filter(isPublic))];
			patch(choices, values.length ? values.map(address => {
				const error = validTarget({ ...t, address }, draft.targets, t)[0];
				return h('div', 'head', h('strong', null, address), error && h('small', 'neg', error[1]),
					button(address === t.address ? '当前' : '加入草稿', () => {
						if (!manager.guard()) return;
						t.address = address;
						detail.close();
						dialog.close();
						manager.save();
					}, '', '', { disabled: !app.can() || !!error || t.address === address }));
			}) : notice('暂无有效解析结果'));
		}
		display(info?.addresses || []);
		const resolve = button('解析', async () => {
			if (!manager.guard('dns')) return;
			resolve.disabled = true;
			try {
				const result = await app.call('resolve', { domain: t.domain });
				display(result.addresses || []);
			} catch (e) { patch(choices, notice(e.message, 'err')); }
			finally { resolve.disabled = false; }
		}, 'primary', '', { disabled: !app.can('dns') });
		detail.actions.append(button('关闭', () => detail.close()), resolve);
	}
	dialog.inside.append(table(['目标', '当前地址', '检查时间', '结果'], targets.map(t => {
		const result = record(t);
		const label = issues[result?.issue] || (result?.matches ? '一致' : '待检查');
		return [button(title(t), () => review(t), 'link'), t.address || '—', stamp(result?.at), label];
	}), '暂无域名目标'));
}

return baseclass.extend({ form, validPorts, edit, importTargets, addresses });
