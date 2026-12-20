'use strict';
'require baseclass';
'require ecmp.ui as widgets';
'require ecmp.editing as editing';
'require ecmp.reports as reports';

const { h, button, toggle, tabs, pairs, table, fmt, stamp, title, modal, notice, toast, patch } = widgets;
const settingsNames = ['基础设置', '探测策略', '端口管理', '资源保护', '数据存储', '维护管理'];
const modeNames = { live: '启用', observe: '观察', off: '停用', delete: '删除' };
const commandNames = { recheck: '复测', relearn: '重学', restart: '重启', clear: '清空历史' };
const draftKey = 'ecmp-optimizer.draft.v1';
const labels = { main: '全局设置', name: '标识', label: '名称', enabled: '启用', mode: '运行方式', domain: '域名',
	address: '目标地址', port: '端口', wan: '线路', device: '设备', strategy: '策略', stock: '库存下限',
	dns: '地址策略', dns_interval: '检查间隔', region: '地区', tags: '标签', note: '备注',
	exclude_ports: '普通排除', exclude_preferred_ports: '优选排除', add: '新增', delete: '删除' };
const options = { live: '优选', observe: '观察', pilot: '受控验证', fixed: '固定 IP', notify: '变更提醒',
	auto: '自动', percentile: '百分位' };

function display(value, name) {
	if (value == null || value === '') return '—';
	if (typeof value === 'boolean') return value ? '是' : '否';
	if (Array.isArray(value)) return value.join('、') || '—';
	if (typeof value === 'object') return pairs(Object.entries(value)
		.filter(([, v]) => v !== '' && v != null).map(([k, v]) => [labels[k] || k, display(v, k)]));
	if (name === 'stock' && !value) return '继承';
	if (name === 'dns' && value === 'auto') return '自动更新';
	return ['mode', 'dns', 'strategy'].includes(name) ? options[value] || value : String(value);
}

function changeRows(changes) {
	return h('div', 'panel pad', changes.map(change => {
		const { target, field, before, after } = change;
		return h('div', 'line stack',
			h('strong', null, target === 'main' ? labels.main : target, ' · ', labels[field] || field),
			field === 'add' ? display(after, field) : field === 'delete' ? display(before, field)
				: pairs([['原值', display(before, field)], ['新值', display(after, field)]]));
	}));
}

function confirm(title, message, submit, act, danger = false) {
	const dialog = modal(title, message);
	dialog.dataset.editor = 'confirm';
	const ok = button(submit, async () => {
		ok.disabled = true;
		try { await act(dialog); } finally { ok.disabled = false; }
	}, danger ? 'danger' : 'primary');
	dialog.actions.append(button('取消', () => dialog.close()), ok);
	return dialog;
}

function clone(value) {
	return JSON.parse(JSON.stringify(value));
}

class Manager {
	constructor(app) {
		this.app = app;
		this.busy = false;
		this.sync(true);
	}

	sync(initial = false) {
		const { snapshot, root } = this.app;
		const base = snapshot.config || { main: {}, targets: [] };
		// UCI may include uncommitted values without changing the file revision.
		// Keep an existing clean base. A first read under that lock is provisional.
		if (!initial && (snapshot.pending || snapshot.config_error)) return;
		if (this.pendingBase) initial = true;
		this.pendingBase = !!snapshot.pending;
		if (!initial && snapshot.revision === this.revision) return;
		if (!initial && (this.dirty || root?.querySelector('dialog[data-editor][open]'))) {
			this.conflict = true;
			return;
		}
		this.load(base);
		if (initial && snapshot.revision && snapshot.features?.manage && L.hasViewPermission()) {
			let draft;
			try { draft = JSON.parse(sessionStorage.getItem(draftKey)); } catch (_) {}
			if (draft?.config?.main && Array.isArray(draft.config.targets)) {
				this.draft = draft.config;
				this.conflict = draft.revision !== this.revision;
			}
		}
	}

	load(config) {
		this.base = JSON.stringify(config);
		this.draft = clone(config);
		this.revision = this.app.snapshot.revision;
		this.conflict = false;
		this.app.selection.clear();
	}

	get dirty() {
		return this.base !== JSON.stringify(this.draft);
	}

	lookup(t) {
		return t && this.draft.targets.find(row => row === t || t.name && row.name === t.name);
	}

	guard(feature = 'manage') {
		if (this.conflict || this.revision !== this.app.snapshot.revision) {
			toast('配置已变更，请核对草稿');
			return false;
		}
		if (!this.app.can(feature)) {
			toast('当前仅可查看');
			return false;
		}
		return true;
	}

	edit(t) { editing.edit(this, t); }

	tools() {
		const app = this.app;
		return h('div', 'head', h('div', 'tools', app.chooseLine(),
			button('地址检查', () => editing.addresses(this), '', 'refresh')),
		h('div', 'tools', app.exportButton(),
			button('批量导入', () => editing.importTargets(this), '', '', { disabled: !app.can() }),
			button('新增', () => this.edit(), 'primary', 'plus', { disabled: !app.can() })));
	}

	banner() {
		if (!this.dirty && !this.conflict) return null;
		if (this.app.page === 4 && (this.app.settings === 0 || this.app.settings === 2)) return null;
		return notice(h('div', 'head', '有待应用的更改', this.actions()), 'info');
	}

	dnsNotice() {
		const { snapshot } = this.app;
		if (!snapshot.features?.dns) return null;
		const names = new Set(snapshot.config.targets.filter(t => t.domain && t.dns !== 'fixed' &&
			['changed', 'multiple', 'failed', 'invalid', 'conflict'].includes(snapshot.dns?.[t.name]?.issue))
			.map(t => t.name));
		return names.size ? notice(h('div', 'head', names.size + ' 个目标地址待核对',
			button('查看', () => editing.addresses(this, names)))) : null;
	}

	actions() {
		const writable = this.app.can() && !this.conflict;
		const view = this.app.view;
		return h('div', 'tools',
			button('重置', () => view.handleReset(), '', '', { disabled: !this.dirty && !this.conflict }),
			button('保存', () => view.handleSave(), '', '', { disabled: !writable }),
			button('保存应用', () => view.handleSaveApply(), 'primary', '', { disabled: !writable }));
	}

	settings() {
		const app = this.app, s = app.snapshot;
		const index = app.settings, expert = app.prefs.expert;
		const main = this.draft.main;
		const { controls, summary, field, errors } = editing.form();
		this.formErrors = errors;
		const locked = { disabled: !app.can() || this.conflict };
		const policy = s.policy || {};
		const status = s.status || {};
		const sections = [
			[['转发范围', '本机及下游'], ['线路匹配', '实际出口设备'], ['默认端口', 'TCP 443'], ['低收益目标', '持续优选']],
			policy.probe || [], policy.ports || [], policy.limits || [], policy.storage || [],
			[['核心版本', s.core || '—'], ['接口版本', fmt(s.api)], ['兼容状态', app.compatible ? '兼容' : '只读'],
				['安装来源', '本地安装包'], ['外部通知', '未接入']]
		];
		const body = [];
		if (index === 0) body.push(h('div', 'formgrid',
			field('核心服务', 'enabled', +!!main.enabled, [[1, '启用'], [0, '停用']], locked),
			field('默认库存下限', 'stock', main.stock, [32, 64, 128], locked),
			field('地址检查间隔（分钟）', 'dns_interval', main.dns_interval, [15, 30, 60], { ...locked, disabled: locked.disabled || !s.features?.dns })));
		if (index === 1) body.push(pairs([
			['探测速率', fmt(s.probe_rate ?? status.probe_rate, 2, ' 次/秒')],
			['探测间隔', fmt(status.probe_spacing_ms, 0, ' ms')], ['并发上限', fmt(status.probe_limit)],
			...(expert ? [['累计探测', fmt(status.probe_starts)], ['并发峰值', fmt(status.peak_inflight)],
				['RTT 样本上限', fmt(status.rtt_window)]] : [])
		]));
		if (index === 2) body.push(h('div', 'formgrid',
			field('全局优选端口排除', 'exclude_preferred_ports', main.exclude_preferred_ports,
				'text', { ...locked, placeholder: '单端口或区间，逗号分隔' }, true)));
		if (index === 3) body.push(pairs([
			['保护状态', status.guard ? '已暂停' : !status.system ? '—' : status.system.Reduced ? '降速中' : '正常'],
			['资源压力', widgets.reason(status.guard || status.system?.Pressure)],
			...(expert ? [['核心 CPU', fmt(status.system?.CPU, 2, '%')], ['辅助 CPU', fmt(status.system?.HelperCPU, 2, '%')],
				['连接跟踪上限', fmt(status.system?.Limit)]] : [])
		]));
		if (index === 4) body.push(reports.storage(s));
		if (index === 5) body.push(h('div', 'tools',
			button('历史配置', () => this.versions(), '', '', { disabled: !app.can() }),
			button('重启', () => this.command('restart'), '', '', { disabled: !app.can('commands') }),
			button('清空历史', () => this.command('clear'), 'neg', '', { disabled: !app.can('commands') })));
		if (index === 0 || index === 2) {
			const actions = this.actions();
			body.push(actions);
			for (const [key, control] of Object.entries(controls)) {
				control.addEventListener('input', () => {
					main[key] = key === 'enabled' ? !!+control.value :
						key === 'exclude_preferred_ports' ? control.value.trim() : +control.value;
					actions.querySelector('button').disabled = !this.dirty;
				});
			}
		}
		return [
			h('div', 'head', h('h2', null, '全局设置'), toggle(['标准', '专家'], +expert,
				i => app.preference('expert', !!i))),
			tabs(settingsNames, index, i => { app.settings = i; app.draw(); }),
			h('div', 'grid2', h('section', 'panel pad stack', h('h2', null, settingsNames[index]), summary, body),
				h('section', 'panel pad', h('h2', null, ['匹配范围', '采样规则', '端口边界', '保护阈值', '保留周期', '版本管理'][index]),
					sections[index].length ? pairs(sections[index]) : h('div', 'empty', '暂无参数')))
		];
	}

	error(error) {
		const path = (error.field || '').replace(/^config\./, '').split('.');
		if (path[0] === 'targets' && this.draft.targets[+path[1]] && !this.conflict && this.app.can()) {
			const field = { device: 'wan', name: 'label' }[path[2]] || path[2];
			editing.edit(this, this.draft.targets[+path[1]], [field, error.message]);
		} else if (path[0] === 'main') {
			this.app.settings = path[1] === 'exclude_preferred_ports' ? 2 : 0;
			this.app.route(4);
			this.formErrors([[path[1], error.message]]);
		} else modal('操作失败', notice(error.message, 'err'));
	}

	save(silent = false) {
		if (!this.guard()) return false;
		const minimum = Math.max(96, this.draft.main.stock || 0, ...this.draft.targets.map(t => t.stock || 0));
		const error = editing.validPorts(this.draft.main.exclude_preferred_ports, true, minimum);
		if (error) {
			this.error({ field: 'main.exclude_preferred_ports', message: error });
			return false;
		}
		try {
			if (this.dirty)
				sessionStorage.setItem(draftKey, JSON.stringify({ revision: this.revision, config: this.draft }));
			else sessionStorage.removeItem(draftKey);
		} catch (_) {
			toast('草稿仅保留在当前页面');
			this.app.draw();
			return true;
		}
		this.app.draw();
		if (!silent) toast(this.dirty ? '已保存草稿' : '没有新更改');
		return true;
	}

	reset() {
		if (!this.dirty && !this.conflict) return;
		confirm('放弃更改', '将清除本页未应用的更改。', '重置', dialog => {
			try { sessionStorage.removeItem(draftKey); } catch (_) {}
			this.load(this.app.snapshot.config);
			dialog.close();
			this.app.draw();
		}, true);
	}

	async review() {
		if (!this.save(true)) return;
		if (!this.dirty) return toast('没有新更改');
		let preview;
		const revision = this.revision;
		const config = clone(this.draft);
		this.busy = true;
		try {
			preview = await this.app.call('preview', { revision, config });
		} catch (e) {
			this.busy = false;
			this.error(e);
			return;
		} finally { this.busy = false; }
		if (!this.guard() || this.app.stopped) return;
		if (!preview.token || !preview.config || !Array.isArray(preview.changes)) return toast('预览结果不完整');
		if (JSON.stringify(config) !== JSON.stringify(this.draft)) return toast('草稿已更新，请重新预览');
		if (!preview.changes.length) return toast('没有新更改');
		const risky = preview.changes.some(x => x.field === 'delete' || x.field === 'enabled' && x.after === false);
		const stop = preview.changes.some(x => x.target === 'main' && x.field === 'enabled' && !x.after);
		const body = [notice('共 ' + preview.changes.length + ' 项更改 · 应用后生效', risky ? '' : 'info'),
			stop && notice('停止核心后仍保留回退规则。停用目标后恢复原 NAT。'),
			changeRows(preview.changes)];
		confirm('变更预览', body, '确认应用', async dialog => {
			if (!this.guard() || revision !== this.revision) return;
			this.busy = true;
			try {
				const result = await this.app.call('apply', { revision, config: preview.config, token: preview.token, confirm: true });
				if (!result.ok) throw new Error('应用未完成');
				try { sessionStorage.removeItem(draftKey); } catch (_) {}
				this.load(preview.config);
				dialog.close();
				await this.app.afterWrite();
				toast('配置已应用');
			} catch (e) {
				dialog.close();
				this.busy = false;
				this.error(e);
			} finally {
				this.busy = false;
				this.app.draw();
			}
		}, risky);
	}

	bulk() {
		if (!this.guard()) return;
		const targets = Array.from(this.app.selection);
		if (!targets.length) return;
		const dialog = modal('批量操作 · ' + targets.length + ' 个目标');
		dialog.inside.append(h('div', 'grid2', Object.entries(modeNames).map(([key, label]) =>
			button(label, () => {
				dialog.close();
				this.state(key, targets);
			}, key === 'delete' ? 'neg' : ''))));
	}

	state(mode, items) {
		if (!this.guard()) return;
		const list = items.map(t => this.lookup(t)).filter(Boolean);
		if (list.length !== items.length) return toast('部分目标已移出草稿');
		const explanation = {
			live: '持续优选，低收益目标保留。', observe: '保留探测和隔离，暂停发放优选端口。',
			off: '停止探测和隔离，新连接恢复原 NAT。', delete: '移除目标并解除隔离。'
		};
		confirm(modeNames[mode] + '目标', [
			h('div', 'line', list.map(title).join('、')), notice(explanation[mode] + '已建立连接保持原映射。')
		], '加入草稿', dialog => {
			if (!this.guard()) return;
			if (mode === 'delete') this.draft.targets = this.draft.targets.filter(t => !list.includes(t));
			else for (const t of list) {
				t.enabled = mode !== 'off';
				if (t.enabled) t.mode = mode;
			}
			this.app.selection.clear();
			dialog.close();
			this.save();
		}, mode === 'delete' || mode === 'off');
	}

	command(action, target) {
		if (!this.guard('commands')) return;
		if (target) {
			target = this.app.snapshot.config.targets.find(t => t.name === target.name);
			if (!target?.enabled) return toast('该目标尚未启用');
		}
		const description = {
			recheck: '按现有探测预算提交复测。', relearn: '清除该目标的学习结果并重新探索。',
			clear: '永久删除系统、业务和端口历史。', restart: '重启优选服务，期间暂停优选。'
		};
		const name = commandNames[action];
		const data = { action, target: target?.name, confirm: true, revision: this.revision };
		const run = async dialog => {
			if (!this.guard('commands') || data.revision !== this.revision) return;
			this.busy = true;
			try {
				const result = await this.app.call('command', data);
				if (!result.ok) throw new Error('操作未完成');
				dialog.close();
				await this.app.afterWrite();
				toast('已提交' + name);
			} catch (e) { this.error(e); }
			finally { this.busy = false; this.app.draw(); }
		};
		const immediate = [target && h('strong', null, title(target)), notice(description[action]),
			h('small', null, '立即执行，不随草稿撤销。')];
		if (action === 'recheck') return confirm(name, immediate, name, run);
		confirm(name, immediate, '继续', dialog => {
			dialog.close();
			confirm('确认' + name, notice(description[action], 'err'), '确认', run, true);
		});
	}

	async versions() {
		if (!this.guard()) return;
		const dialog = modal('历史配置', '正在读取');
		const restore = async row => {
			if (!this.guard()) return;
			if (this.dirty) return toast('请先处理已有草稿');
			try {
				const result = await this.app.call('restore', { id: row.id, revision: this.revision });
				if (!dialog.open || !this.guard()) return;
				if (!result.config?.main || !Array.isArray(result.config.targets)) throw new Error('配置版本无效');
				this.draft = clone(result.config);
				this.app.selection.clear();
				dialog.close();
				await this.review();
			} catch (e) { this.error(e); }
		};
		try {
			const { rows } = await this.app.call('versions', {});
			patch(dialog.inside, table(['时间', '目标数', '操作'], rows.slice(0, 10).map(row => [
				stamp(row.at), fmt(row.count), button('回滚', () => restore(row))
			]), '暂无历史配置'));
		} catch (e) { patch(dialog.inside, notice(e.message, 'err')); }
	}
}

return baseclass.extend({ create: app => new Manager(app) });
