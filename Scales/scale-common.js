(function () {
	'use strict';

	const defaultConfig = {
		formId: '',
		storageKey: '',
		totalQuestions: 0,
		resultId: 'result',
		progressTextId: 'globalProgressText',
		progressBarId: 'globalProgressBar'
	};
	const radarCharts = new Map();
	const radarConfigs = new Map();
	const radarFontTasks = new Map();
	const resultObservers = new WeakMap();

	function getConfig() {
		return Object.assign({}, defaultConfig, window.PRISM_SCALE_CONFIG || {});
	}

	// 答案用 sessionStorage 暂存：只有刷新时保留；返回主页、从其他页面进入、前进后退或关闭后都从空白开始。
	// 同时清掉旧版留在 localStorage 中的长期答案。
	function isReload() {
		const entry = performance.getEntriesByType ? performance.getEntriesByType('navigation')[0] : null;
		return entry ? entry.type === 'reload' : Boolean(performance.navigation && performance.navigation.type === 1);
	}

	function clearSavedAnswers(includeSession) {
		try {
			const key = getConfig().storageKey;
			if (!key) return;
			localStorage.removeItem(key);
			if (key === 'genderQuizAnswersV2') localStorage.removeItem('genderQuizAnswers');
			if (includeSession) sessionStorage.removeItem(key);
		} catch (error) {
			// 存储不可用时没有暂存需要清理。
		}
	}

	clearSavedAnswers(!isReload());
	// 从往返缓存恢复时页面仍带着离开前的作答，清掉暂存后重新载入为空白。
	window.addEventListener('pageshow', (event) => {
		if (!event.persisted) return;
		clearSavedAnswers(true);
		location.reload();
	});

	function getForm(config) {
		return config.formId ? document.getElementById(config.formId) : document.querySelector('form');
	}

	function getAnsweredCount(form) {
		if (!form) return 0;
		const names = new Set();
		form.querySelectorAll('select').forEach(select => {
			if (select.value !== '') names.add(select.name || select.id);
		});
		return names.size;
	}

	function updateProgress(config = getConfig()) {
		const form = getForm(config);
		const total = Number(config.totalQuestions) || form?.querySelectorAll('select').length || 0;
		const answered = getAnsweredCount(form);
		const progressText = document.getElementById(config.progressTextId);
		const progressBar = document.getElementById(config.progressBarId);
		if (progressText) progressText.textContent = `进度：${answered}/${total}`;
		if (progressBar) progressBar.style.width = total ? `${Math.round((answered / total) * 100)}%` : '0%';
	}

	function collectAnswers(form = getForm(getConfig())) {
		const answers = {};
		if (!form) return answers;
		form.querySelectorAll('select').forEach(select => {
			if (select.value !== '') answers[select.name || select.id] = select.value;
		});
		return answers;
	}

	function cssColor(name, fallback) {
		return getComputedStyle(document.documentElement).getPropertyValue(name).trim() || fallback;
	}

	function drawResultRadar(config, fontsReady = false) {
		const canvasId = config.canvasId || 'radarChart';
		const canvas = document.getElementById(canvasId);
		if (!canvas || typeof window.Chart !== 'function') return null;

		const previous = radarCharts.get(canvasId);
		if (previous) previous.destroy();

		const max = Number(config.max) || 5;
		const family = cssColor('--font-ui', 'sans-serif');
		const dark = document.documentElement.getAttribute('data-theme') === 'dark';
		const accent = cssColor('--scale-accent', dark ? '#91add3' : '#3e5a80');
		const ink = cssColor('--scale-ink', dark ? '#e6edf5' : '#263447');
		const line = cssColor('--scale-line', dark ? '#56677b' : '#dde5ee');

		const translate = value => {
			const text = String(value ?? '');
			return window.PrismSelfLanguage ? window.PrismSelfLanguage.translate(text) : text;
		};
		const chart = new window.Chart(canvas.getContext('2d'), {
			type: 'radar',
			data: {
				labels: config.labels.map(translate),
				datasets: [{
					label: translate(config.datasetLabel || '维度得分'),
					data: config.values,
					backgroundColor: dark ? 'rgba(145, 173, 211, 0.22)' : 'rgba(62, 90, 128, 0.18)',
					borderColor: accent,
					pointBackgroundColor: accent,
					pointBorderColor: dark ? '#18212d' : '#ffffff',
					pointHoverBackgroundColor: ink,
					pointHoverBorderColor: accent,
					borderWidth: 2.4,
					pointRadius: 3.5,
					pointHoverRadius: 5
				}]
			},
			options: {
				font: { family },
				responsive: true,
				maintainAspectRatio: true,
				animation: { duration: 450 },
				scales: {
					r: {
						beginAtZero: true,
						min: 0,
						max,
						ticks: { display: false, stepSize: max / 5, backdropColor: 'transparent' },
						grid: { color: line },
						angleLines: { color: line },
						pointLabels: { color: ink, font: { family, size: 12, weight: 600 }, padding: 8 }
					}
				},
				plugins: {
					legend: { display: false },
					tooltip: {
						titleFont: { family }, bodyFont: { family }, footerFont: { family },
						callbacks: {
							label: context => `${context.dataset.label}：${Number(context.raw).toFixed(1)} / ${max}`
						}
					}
				}
			}
		});

		radarCharts.set(canvasId, chart);
		// Canvas 不自动继承 CSS 字体；字体加载后重建一次，避免旧字宽缓存。
		if (!fontsReady && document.fonts?.load && document.fonts?.check) {
			const text = config.labels.map(translate).join(' ') + translate(config.datasetLabel || '维度得分') + ' 0123456789';
			const specs = [`600 12px ${family}`, `400 12px ${family}`];
			if (specs.some(spec => !document.fonts.check(spec, text))) {
				const task = Promise.all(specs.map(spec => document.fonts.load(spec, text)))
					.then(() => {
						if (radarCharts.get(canvasId) !== chart) return;
						const fresh = drawResultRadar(config, true);
						fresh?.stop?.();
						fresh?.update?.('none');
					}).catch(() => { /* 字体不可用时保留系统回退。 */ })
					.finally(() => { if (radarFontTasks.get(canvasId) === task) radarFontTasks.delete(canvasId); });
				radarFontTasks.set(canvasId, task);
			}
		}
		return chart;
	}

	function renderResultRadar(config) {
		if (!config || !Array.isArray(config.labels) || !Array.isArray(config.values)) return null;
		const canvasId = config.canvasId || 'radarChart';
		const normalized = Object.assign({}, config, {
			canvasId,
			labels: config.labels.slice(),
			values: config.values.map(value => Number(value) || 0)
		});
		radarConfigs.set(canvasId, normalized);
		return drawResultRadar(normalized);
	}

	function escapeHtml(value) {
		return String(value ?? '').replace(/[&<>"']/g, character => ({
			'&': '&amp;',
			'<': '&lt;',
			'>': '&gt;',
			'"': '&quot;',
			"'": '&#39;'
		}[character]));
	}

	function renderResultSummary(config = {}) {
		const summary = document.getElementById(config.targetId || 'scoreSummary');
		if (!summary) return null;

		const metrics = Array.isArray(config.metrics) ? config.metrics : [];
		const columnsClass = metrics.length === 2
			? ' summary-metrics--two'
			: metrics.length === 4
				? ' summary-metrics--four'
				: '';
		const metricsHtml = metrics.length
			? `<div class="summary-metrics${columnsClass}">${metrics.map(metric => `
				<div class="summary-metric">
					<span>${escapeHtml(metric.label)}</span>
					<strong>${escapeHtml(metric.value)}</strong>
				</div>`).join('')}
			</div>`
			: '';

		summary.innerHTML = `
			<h3 class="result-primary-title">${escapeHtml(config.title || '')}</h3>
			${metricsHtml}`;

		const lead = document.getElementById(config.leadId || 'typeJudgment');
		if (lead) {
			lead.innerHTML = config.lead
				? `<p class="result-lead">${escapeHtml(config.lead)}</p>`
				: '';
		}

		return summary;
	}

	function createResultDimensionHeader(config = {}) {
		const metrics = Array.isArray(config.metrics)
			? config.metrics
			: [{ score: config.score, max: config.max, level: config.level }];
		const metricHtml = metrics
			.filter(metric => metric && metric.score !== undefined && metric.score !== null)
			.map(metric => {
				const numericScore = Number(metric.score);
				const numericMax = Number(metric.max ?? 5);
				const scoreText = Number.isFinite(numericScore) ? numericScore.toFixed(1) : String(metric.score);
				const maxText = Number.isFinite(numericMax) ? numericMax.toFixed(1) : String(metric.max ?? 5);
				return '<span class="result-dimension-metric">' +
					(metric.label ? '<small>' + escapeHtml(metric.label) + '</small>' : '') +
					'<strong>' + escapeHtml(scoreText) + ' / ' + escapeHtml(maxText) + '</strong>' +
					(metric.level ? '<span>' + escapeHtml(metric.level) + '</span>' : '') +
					'</span>';
			})
			.join('');
		const index = config.index === undefined || config.index === null
			? ''
			: '<span class="result-dimension-index">' + escapeHtml(config.index) + '.</span>';

		return '<div class="result-dimension-header">' +
			'<h4 class="result-dimension-title">' + index + escapeHtml(config.title || '') + '</h4>' +
			(metricHtml ? '<div class="result-dimension-metrics">' + metricHtml + '</div>' : '') +
			'</div>';
	}

	function renderReflectionActions(target, actions, options = {}) {
		const container = typeof target === 'string' ? document.getElementById(target) : target;
		if (!container) return;
		const items = Array.isArray(actions) ? actions.slice(0, 5) : [];
		container.innerHTML =
			'<h3 class="result-section-heading">' + escapeHtml(options.heading || '深度反思与行动建议') + '</h3>' +
			'<section class="insight-card reflection-actions">' +
			items.map((item, index) =>
				'<div class="reflection-action-item">' +
				'<h4>' + (index + 1) + '. ' + escapeHtml(item.title || '') + '</h4>' +
				'<p>' + (item.text || '') + '</p>' +
				'</div>'
			).join('') +
			'</section>';
	}

	function destroyResultRadar(canvasId = 'radarChart') {
		const chart = radarCharts.get(canvasId);
		if (chart) chart.destroy();
		radarCharts.delete(canvasId);
		radarConfigs.delete(canvasId);
		radarFontTasks.delete(canvasId);
	}

	function normalizeResultContent(result) {
		const reportTitle = result.querySelector(':scope > h2');
		if (reportTitle) reportTitle.classList.add('result-report-title');

		result.querySelectorAll('.result-section-slot').forEach(section => {
			const heading = section.querySelector(':scope > h3');
			if (heading) heading.classList.add('result-section-heading');
		});

		result.querySelectorAll('table').forEach(table => {
			const headingRow = table.tHead?.rows[table.tHead.rows.length - 1];
			const labels = headingRow ? Array.from(headingRow.cells, cell => cell.textContent.trim()) : [];
			if (labels.length) {
				table.classList.add('result-responsive-table');
				Array.from(table.tBodies).forEach(body => {
					Array.from(body.rows).forEach(row => {
						Array.from(row.cells).forEach((cell, index) => {
							if (!cell.dataset.label && labels[index]) cell.dataset.label = labels[index];
						});
					});
				});
			}

			let shell = table.parentElement;
			if (!shell?.classList.contains('result-table-shell')) {
				shell = document.createElement('div');
				shell.className = 'result-table-shell';
				table.parentNode.insertBefore(shell, table);
				shell.appendChild(table);
			}
			if (labels.length) shell.classList.add('result-table-shell--responsive');
		});
	}

	function syncResultVisibility(result) {
		const isVisible = result && !result.hidden && getComputedStyle(result).display !== 'none';
		document.body.classList.toggle('scale-result-visible', Boolean(isVisible));
	}

	function showResult(result, options = {}) {
		if (!result) return;
		if (window.PrismSupport) {
			const support = window.PrismSupport.mountAfter(result);
			support?.classList.add('prism-support-cta--scale');
		}

		const active = document.activeElement;
		if (active && active !== document.body && typeof active.blur === 'function') active.blur();

		result.hidden = false;
		result.style.display = 'block';
		syncResultVisibility(result);

		requestAnimationFrame(() => {
			const toolbar = document.querySelector('.global-progress');
			const toolbarStyle = toolbar ? getComputedStyle(toolbar) : null;
			const toolbarOffset = toolbar && ['sticky', 'fixed'].includes(toolbarStyle?.position)
				? toolbar.getBoundingClientRect().height + 16
				: 16;
			const top = Math.max(0, window.scrollY + result.getBoundingClientRect().top - toolbarOffset);
			const behavior = options.behavior || (window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth');

			document.documentElement.scrollLeft = 0;
			document.body.scrollLeft = 0;
			window.scrollTo({ top, left: 0, behavior });
		});
	}

	function markStructure(config = getConfig()) {
		document.body.classList.add('scale-page');

		const form = getForm(config);
		if (form) {
			form.classList.add('scale-form');
			form.dataset.scaleForm = 'true';
			const actionBlock = Array.from(form.children).find(child => child.querySelectorAll && child.querySelectorAll('button').length >= 2);
			if (actionBlock) actionBlock.classList.add('scale-actions');
		}

		const result = document.getElementById(config.resultId);
		if (result) {
			result.classList.add('scale-result');
			result.dataset.scaleResult = 'true';
			[
				'currentProfileAnalysis',
				'mainInterpretation',
				'detailedAnalysis',
				'deepPersonalAnalysis',
				'sectionScores',
				'personalizedSuggestions'
			].forEach(id => {
				const section = document.getElementById(id);
				if (section && result.contains(section)) section.classList.add('result-section-slot');
			});
			normalizeResultContent(result);
			syncResultVisibility(result);
			if (!resultObservers.has(result)) {
				const observer = new MutationObserver(mutations => {
					if (mutations.some(mutation => mutation.type === 'childList')) {
						normalizeResultContent(result);
					}
					if (mutations.some(mutation => mutation.type === 'childList' || mutation.target === result)) {
						syncResultVisibility(result);
					}
				});
				observer.observe(result, {
					attributes: true,
					attributeFilter: ['class', 'hidden', 'style'],
					childList: true,
					subtree: true
				});
				resultObservers.set(result, observer);
			}
		}
	}

	function cleanExampleText(text) {
		return String(text || '')
			.replace(/^\s*(?:具体案例：)?\s*(?:例[一二三]：|例如[：，,]?)/, '')
			.replace(/\s+/g, ' ')
			.replace(/[，,]也$/, '')
			.replace(/[。！？!?；;，,\s]+$/, '')
			.trim();
	}

	function formatExampleSet(primary, options = {}) {
		const high = cleanExampleText(primary);
		const middle = cleanExampleText(options.middle || options.middleFallback || '这种情况只在部分场合出现，具体表现会随情境变化');
		const low = cleanExampleText(options.low || options.lowFallback || '在相似情境中通常不会出现例一所描述的反应');
		const highScore = options.highScore || '4–5';
		const middleScore = options.middleScore || '2–3';
		const lowScore = options.lowScore || '0–1';
		return `例一：${high}，可选 ${highScore} 分；例二：${middle}，可选 ${middleScore} 分；例三：${low}，可选 ${lowScore} 分。`;
	}

	function classifyLegacyExample(text) {
		if (/(?:4\s*(?:–|-|或)\s*5|5分|4分|高分)/.test(text)) return 'high';
		if (/(?:2\s*(?:–|-|或)\s*3|3分|2分|中等分)/.test(text)) return 'middle';
		if (/(?:0\s*(?:–|-|或)\s*1|1分|0分|低分)/.test(text)) return 'low';
		return '';
	}

	function removeLegacyScore(text) {
		const score = '(?:高分|中等分|低分|\\d\\s*(?:(?:–|-|或)\\s*\\d)?分)';
		return cleanExampleText(text
			.replace(new RegExp('[，,]?(?:则)?可据频率选择' + score, 'g'), '')
			.replace(new RegExp('[，,]?(?:则)?可选择' + score, 'g'), '')
			.replace(new RegExp('[，,]?(?:则)?可选' + score, 'g'), '')
			.replace(new RegExp('[，,]?(?:则)?选择' + score, 'g'), '')
			.replace(new RegExp('[，,]?(?:则)?选' + score, 'g'), '')
			.replace(new RegExp('[，,]?(?:这)?(?:则)?(?:非常)?符合' + score, 'g'), '')
			.replace(new RegExp('[，,]?(?:则)?为(?:高|中等|低)分', 'g'), ''));
	}

	function parseLegacyExamples(text) {
		const body = String(text || '').replace(/^\s*具体案例：\s*/, '');
		const chunks = body.split(/例[一二三]：/).slice(1);
		const result = { high: '', middle: '', low: '', first: '' };
		chunks.forEach(chunk => {
			chunk.split(/[；;。]相反，?/).forEach(part => {
				const cleaned = removeLegacyScore(part);
				if (!cleaned) return;
				if (!result.first) result.first = cleaned;
				const level = classifyLegacyExample(part);
				if (level && !result[level]) result[level] = cleaned;
			});
		});
		return result;
	}

	function normalizeQuestionExamples(container, options = {}) {
		if (!container) return;
		container.querySelectorAll('.question').forEach(question => {
			const titleElement = question.querySelector('.question-title');
			const variantSource = String(titleElement?.textContent || '').replace(/^\s*\d+[.、]\s*/, '').trim();
			const declarativeSource = variantSource.replace(/^(?:您|你)是否/, '你').replace(/[？?]$/, '');
			const paragraph = Array.from(question.querySelectorAll('.explanation p')).find(item => /^(?:具体案例|具體案例)[：:]$/.test(String(item.querySelector('strong')?.textContent || '').trim()));
			if (!paragraph) return;
			const parsed = parseLegacyExamples(paragraph.textContent);
			const minimumLength = Number(options.minExampleLength) || 0;
			const keep = value => value && value.length >= minimumLength ? value : '';
			const primary = keep(parsed.high) || keep(parsed.first) || declarativeSource;
			const preferFallback = options.preferFallbackForQuestions && /是否|如何|多少|哪/.test(variantSource);
			const formatted = formatExampleSet(primary, {
				variantSource: declarativeSource,
				middle: keep(parsed.middle) || (preferFallback ? options.middleFallback : ''),
				low: keep(parsed.low) || (preferFallback ? options.lowFallback : ''),
				middleFallback: options.middleFallback,
				lowFallback: options.lowFallback,
				highScore: options.highScore,
				middleScore: options.middleScore,
				lowScore: options.lowScore
			});
			const label = document.createElement('strong');
			label.textContent = '具体案例：';
			paragraph.replaceChildren(label, document.createTextNode(formatted));
		});
	}
	// 部分量表的题目说明只响应鼠标点击：补齐按钮语义、键盘展开，以及下拉框对应的题目标签
	function enhanceQuestionAccessibility(config = getConfig()) {
		const form = getForm(config);
		if (!form) return;

		const syncExpanded = title => {
			const explanation = title.parentElement.querySelector('.explanation');
			title.setAttribute('aria-expanded', explanation && explanation.classList.contains('show') ? 'true' : 'false');
		};

		const enhance = () => {
			form.querySelectorAll('.question').forEach((question, index) => {
				const title = question.querySelector('.question-title');
				if (!title) return;
				const number = String(title.querySelector('.q-number')?.textContent || index + 1).replace(/[.、\s]/g, '');
				const select = question.querySelector('select');
				if (select && !select.hasAttribute('aria-label') && !select.hasAttribute('aria-labelledby') && !(select.labels && select.labels.length)) {
					const text = title.textContent.replace(/^\s*\d+[.、]\s*/, '').trim();
					select.setAttribute('aria-label', `第 ${number} 题：${text}`);
				}

				const explanation = question.querySelector('.explanation');
				if (!explanation || title.hasAttribute('role')) return;
				if (!explanation.id) explanation.id = `${form.id || 'scale'}-q${number}-explanation`;
				title.dataset.keyboardToggle = 'true';
				title.setAttribute('role', 'button');
				title.setAttribute('tabindex', '0');
				title.setAttribute('aria-controls', explanation.id);
				syncExpanded(title);
			});
		};

		form.addEventListener('keydown', event => {
			const title = event.target.closest && event.target.closest('.question-title[data-keyboard-toggle]');
			if (!title || (event.key !== 'Enter' && event.key !== ' ')) return;
			event.preventDefault();
			title.click();
		});

		let pending = false;
		new MutationObserver(mutations => {
			mutations.forEach(mutation => {
				if (mutation.type !== 'attributes' || !mutation.target.classList.contains('explanation')) return;
				const title = mutation.target.parentElement?.querySelector('.question-title[data-keyboard-toggle]');
				if (title) syncExpanded(title);
			});
			if (pending || !mutations.some(mutation => mutation.type === 'childList')) return;
			pending = true;
			queueMicrotask(() => {
				pending = false;
				enhance();
			});
		}).observe(form, { childList: true, subtree: true, attributes: true, attributeFilter: ['class'] });

		enhance();
	}

	function bindCommonEvents(config = getConfig()) {
		const form = getForm(config);
		if (form) {
			form.addEventListener('change', () => updateProgress(config));
		}
	}

	function getExportFilename(extension, config = getConfig()) {
		const safeExtension = String(extension || '').replace(/^\.+/, '').toLowerCase() || 'png';
		const rawTitle = String(config.title || '量表').trim().replace(/自评量表$/, '').replace(/[\\/:*?"<>|]+/g, '-');
		const filename = window.PrismSelfLanguage ? window.PrismSelfLanguage.translate(`${rawTitle}自评结果`) : `${rawTitle}自评结果`;
		return `${filename}.${safeExtension}`;
	}

	async function captureDesktopResult(element, options = {}) {
		if (!element) return Promise.reject(new Error('未找到需要导出的量表结果。'));
		if (typeof window.html2canvas !== 'function') return Promise.reject(new Error('图片导出组件尚未加载。'));
		// 旧页面会按后代元素序号复制计算样式。结果结构统一后序号不再可靠，
		// 可能把表头颜色误贴到无关单元格，因此忽略旧的克隆回调。
		const { onclone: _legacyOnclone, ...rendererOptions } = options;
		const resultId = element.id;
		const backgroundColor = rendererOptions.backgroundColor || getComputedStyle(element).backgroundColor;
		await document.fonts?.ready;
		await Promise.all(radarFontTasks.values());
		radarCharts.forEach(chart => { chart.stop?.(); chart.update?.('none'); });
		return window.html2canvas(element, {
			scale: 2,
			useCORS: true,
			logging: false,
			backgroundColor,
			...rendererOptions,
			// 导出永远使用桌面视口，避免手机媒体查询把结果压成细长单列。
			windowWidth: 1280,
			scrollX: 0,
			scrollY: 0,
			onclone: doc => {
				doc.documentElement.classList.add('scale-export-desktop');
				const clonedResult = resultId ? doc.getElementById(resultId) : doc.querySelector('.result');
				if (clonedResult) {
					clonedResult.classList.add('scale-export-sheet');
					clonedResult.style.setProperty('display', 'block', 'important');
					clonedResult.style.setProperty('width', '980px', 'important');
					clonedResult.style.setProperty('max-width', 'none', 'important');
					clonedResult.style.setProperty('box-sizing', 'border-box', 'important');
					// 将导出目标固定在克隆画布原点，消除 iPad 滚动位置和可视视口偏移。
					clonedResult.style.setProperty('position', 'absolute', 'important');
					clonedResult.style.setProperty('inset', '0 auto auto 0', 'important');
					clonedResult.style.setProperty('margin', '0', 'important');
					clonedResult.style.setProperty('transform', 'none', 'important');
					clonedResult.style.setProperty('overflow', 'visible', 'important');
					// 桌面导出已有可见表头，移除移动端卡片标签以免重复渲染。
					clonedResult.querySelectorAll('[data-label]').forEach(cell => cell.removeAttribute('data-label'));
				}
			}
		});
	}

	function init(config = getConfig()) {
		markStructure(config);
		enhanceQuestionAccessibility(config);
		bindCommonEvents(config);
		updateProgress(config);
	}

	window.PrismScale = {
		captureDesktopResult,
		collectAnswers,
		destroyResultRadar,
		getAnsweredCount,
		getConfig,
		getExportFilename,
		init,
		createResultDimensionHeader,
		renderReflectionActions,
		markStructure,
		renderResultRadar,
		renderResultSummary,
		showResult,
		formatExampleSet,
		normalizeQuestionExamples,
		updateProgress
	};

	new MutationObserver(mutations => {
		if (!mutations.some(mutation => mutation.attributeName === 'data-theme' || mutation.attributeName === 'lang')) return;
		radarConfigs.forEach(config => drawResultRadar(config));
	}).observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme', 'lang'] });

	if (document.readyState === 'loading') {
		document.addEventListener('DOMContentLoaded', () => init(), { once: true });
	} else {
		init();
	}
})();
