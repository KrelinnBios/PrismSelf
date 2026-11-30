/* Route-aware Chinese helper.
 * Simplified and Traditional are separate routes, so this script never rewrites
 * the initial document. It exposes translation helpers to dynamic widgets and,
 * on the Traditional route, converts nodes inserted later by other scripts. */
(function () {
  var root = document.documentElement;
  var traditional = root.lang === 'zh-Hant';

  function identity(value) { return String(value == null ? '' : value); }

  if (!window.OpenCC || typeof window.OpenCC.Converter !== 'function') {
    window.PrismSelfLanguage = {
      get language() { return root.lang; },
      get isTraditional() { return traditional; },
      translate: identity,
      toSimplified: identity,
      toTraditional: identity
    };
    return;
  }

  var traditionalConverter = null;
  var simplifiedConverter = null;
  var hanPattern = /[\u4e00-\u9fff]/;

  function toTraditionalText(text) {
    var value = identity(text);
    if (!hanPattern.test(value)) return value;
    if (!traditionalConverter) traditionalConverter = window.OpenCC.Converter({ from: 'cn', to: 't' });
    return traditionalConverter(value);
  }

  function toSimplifiedText(text) {
    var value = identity(text);
    if (!hanPattern.test(value)) return value;
    if (!simplifiedConverter) simplifiedConverter = window.OpenCC.Converter({ from: 't', to: 'cn' });
    return simplifiedConverter(value);
  }

  var originals = new WeakMap();
  var originalAttributes = new WeakMap();
  var textAttributes = ['aria-label', 'placeholder', 'title', 'alt', 'data-label', 'data-alt', 'data-placeholder'];
  var textAttributeSelector = textAttributes.map(function (name) { return '[' + name + ']'; }).join(',');
  var preserveSelector = 'script,style,pre,code,textarea,[contenteditable],[data-lang-preserve]';

  function convertTextNode(node) {
    if (!node.parentElement || node.parentElement.closest(preserveSelector)) return;
    var current = node.nodeValue;
    var saved = originals.get(node);
    var original = saved && current === saved.displayed ? saved.original : current;
    var displayed = toTraditionalText(original);
    originals.set(node, { original: original, displayed: displayed });
    if (current !== displayed) node.nodeValue = displayed;
  }

  function convertAttributes(node) {
    if (node.nodeType !== Node.ELEMENT_NODE || node.closest(preserveSelector)) return;
    var savedAttributes = originalAttributes.get(node) || {};
    textAttributes.forEach(function (name) {
      var current = node.getAttribute(name);
      if (current === null) {
        delete savedAttributes[name];
        return;
      }
      var saved = savedAttributes[name];
      var original = saved && current === saved.displayed ? saved.original : current;
      var displayed = toTraditionalText(original);
      savedAttributes[name] = { original: original, displayed: displayed };
      if (current !== displayed) node.setAttribute(name, displayed);
    });
    originalAttributes.set(node, savedAttributes);
  }

  function convertNode(node) {
    if (node.nodeType === Node.TEXT_NODE) {
      convertTextNode(node);
      return;
    }
    if (node.nodeType !== Node.ELEMENT_NODE || node.closest(preserveSelector)) return;
    convertAttributes(node);
    node.querySelectorAll(textAttributeSelector).forEach(convertAttributes);
    var walker = document.createTreeWalker(node, NodeFilter.SHOW_TEXT);
    while (walker.nextNode()) convertTextNode(walker.currentNode);
  }

  if (traditional && document.body) {
    var observer = new MutationObserver(function (records) {
      records.forEach(function (record) {
        if (record.type === 'attributes') {
          convertAttributes(record.target);
        } else if (record.type === 'characterData') {
          var saved = originals.get(record.target);
          if (saved && record.target.nodeValue === saved.displayed) return;
          convertTextNode(record.target);
        } else {
          record.addedNodes.forEach(function (node) {
            if (node.nodeType === Node.TEXT_NODE || node.nodeType === Node.ELEMENT_NODE) convertNode(node);
          });
        }
      });
    });
    observer.observe(document.body, {
      subtree: true,
      childList: true,
      characterData: true,
      attributes: true,
      attributeFilter: textAttributes
    });
  }

  function translate(value) {
    var text = identity(value);
    return traditional ? toTraditionalText(text) : text;
  }

  if (typeof window.alert === 'function') {
    var nativeAlert = window.alert.bind(window);
    window.alert = function (message) {
      return nativeAlert(message === undefined ? undefined : translate(message));
    };
  }
  if (typeof window.confirm === 'function') {
    var nativeConfirm = window.confirm.bind(window);
    window.confirm = function (message) {
      return nativeConfirm(message === undefined ? undefined : translate(message));
    };
  }

  window.PrismSelfLanguage = {
    get language() { return root.lang; },
    get isTraditional() { return traditional; },
    translate: translate,
    toSimplified: toSimplifiedText,
    toTraditional: toTraditionalText
  };

  document.dispatchEvent(new CustomEvent('prismself:languagechange', { detail: { language: root.lang } }));
})();
