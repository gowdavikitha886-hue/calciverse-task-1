/**
 * CalcVerse - Frontend JavaScript
 * Handles UI interactions, API calls, validation, and history actions.
 */
(function () {
  'use strict';

  // -------------------- Utilities --------------------
  function $(id) { return document.getElementById(id); }
  function q(sel, root) { return (root || document).querySelector(sel); }
  function qa(sel, root) { return Array.from((root || document).querySelectorAll(sel)); }

  function showToast(message, type) {
    var container = $('toastContainer');
    if (!container) return;
    var toast = document.createElement('div');
    toast.className = 'toast toast-' + (type || 'info');

    var iconClass = 'fa-circle-info';
    if (type === 'success') iconClass = 'fa-circle-check';
    if (type === 'error') iconClass = 'fa-circle-exclamation';

    toast.innerHTML =
      '<span class="toast-icon"><i class="fa-solid ' + iconClass + '"></i></span>' +
      '<span class="toast-message">' + escapeHtml(message) + '</span>';

    container.appendChild(toast);

    setTimeout(function () {
      toast.classList.add('toast-hide');
      toast.addEventListener('animationend', function () { toast.remove(); }, { once: true });
    }, 2800);
  }

  function escapeHtml(str) {
    return String(str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#039;');
  }

  function formatNumber(value) {
    var num = Number(value);
    if (!isFinite(num)) return String(value);
    // Avoid long floating tails
    var fixed = parseFloat(num.toFixed(10));
    return fixed.toLocaleString(undefined, { maximumFractionDigits: 10 });
  }

  async function copyToClipboard(text) {
    var value = String(text || '').trim();
    if (!value) {
      showToast('Nothing to copy yet.', 'error');
      return;
    }
    try {
      await navigator.clipboard.writeText(value);
      showToast('Copied to clipboard!', 'success');
    } catch (e) {
      // Fallback
      var ta = document.createElement('textarea');
      ta.value = value;
      ta.style.position = 'fixed';
      ta.style.left = '-9999px';
      document.body.appendChild(ta);
      ta.select();
      try {
        document.execCommand('copy');
        showToast('Copied to clipboard!', 'success');
      } catch (err) {
        showToast('Could not copy. Please copy manually.', 'error');
      }
      document.body.removeChild(ta);
    }
  }

  function setInlineError(el, message) {
    if (!el) return;
    if (message) {
      el.textContent = message;
      el.classList.add('show');
    } else {
      el.textContent = '';
      el.classList.remove('show');
    }
  }

  function setInputError(input, hasError) {
    if (!input) return;
    if (hasError) input.classList.add('has-error');
    else input.classList.remove('has-error');
  }

  async function postJSON(url, payload) {
    var res = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload)
    });
    var data = null;
    try {
      data = await res.json();
    } catch (e) {
      data = null;
    }
    if (!res.ok) {
      var msg = (data && data.error) ? data.error : 'Something went wrong. Please try again.';
      var err = new Error(msg);
      err.data = data;
      throw err;
    }
    return data;
  }

  async function getJSON(url) {
    var res = await fetch(url, { headers: { 'Accept': 'application/json' } });
    var data = await res.json();
    if (!res.ok) {
      throw new Error((data && data.error) || 'Request failed.');
    }
    return data;
  }

  // -------------------- Theme --------------------
  function initTheme() {
    var toggle = $('themeToggle');
    var root = document.documentElement;
    var stored = localStorage.getItem('calcverse-theme');
    if (stored === 'dark' || stored === 'light') {
      root.setAttribute('data-theme', stored);
    } else {
      // Default to light (premium look) but respect system if explicitly dark
      root.setAttribute('data-theme', 'light');
    }
    if (!toggle) return;
    toggle.addEventListener('click', function () {
      var current = root.getAttribute('data-theme') || 'light';
      var next = current === 'dark' ? 'light' : 'dark';
      root.setAttribute('data-theme', next);
      localStorage.setItem('calcverse-theme', next);
      showToast(next === 'dark' ? 'Dark mode enabled.' : 'Light mode enabled.', 'info');
    });
  }

  // -------------------- Sidebar / topbar --------------------
  function initSidebar() {
    var sidebar = $('sidebar');
    var overlay = $('sidebarOverlay');
    var menuBtn = $('mobileMenuBtn');
    var closeBtn = $('sidebarClose');

    function open() {
      if (sidebar) sidebar.classList.add('open');
      if (overlay) overlay.classList.add('show');
    }
    function close() {
      if (sidebar) sidebar.classList.remove('open');
      if (overlay) overlay.classList.remove('show');
    }

    if (menuBtn) menuBtn.addEventListener('click', open);
    if (closeBtn) closeBtn.addEventListener('click', close);
    if (overlay) overlay.addEventListener('click', close);

    // Close when clicking a nav link on mobile
    qa('.nav-link', sidebar).forEach(function (link) {
      link.addEventListener('click', function () {
        if (window.innerWidth <= 920) close();
      });
    });

    // Close on escape
    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape') close();
    });
  }

  function initTopbarDate() {
    var el = $('topbarDateText');
    if (!el) return;
    var now = new Date();
    var options = { weekday: 'short', day: '2-digit', month: 'short', year: 'numeric' };
    el.textContent = now.toLocaleDateString(undefined, options);
  }

  // -------------------- Mini calculator (dashboard) --------------------
  function initMiniCalc() {
    var root = $('miniCalc');
    if (!root) return;

    var exprEl = $('miniCalcExpr');
    var resultEl = $('miniCalcResult');
    var expr = '';
    var justEvaluated = false;

    function updateDisplay() {
      exprEl.textContent = expr || '0';
    }

    function appendValue(val) {
      if (justEvaluated && /[0-9.]/.test(val)) {
        // start fresh if user types a number after equals
        expr = '';
        justEvaluated = false;
      } else {
        justEvaluated = false;
      }

      // Prevent two operators in a row (replace last)
      if (/[+\-*/]/.test(val)) {
        if (!expr && val !== '-') return; // only minus can start
        if (/[+\-*/] $/.test(expr + ' ')) {
          // no-op, handled below
        }
        if (/[+\-*/]$/.test(expr)) {
          expr = expr.slice(0, -1) + val;
          updateDisplay();
          return;
        }
      }

      // Prevent multiple decimals in the current number
      if (val === '.') {
        var parts = expr.split(/[+\-*/]/);
        var last = parts[parts.length - 1];
        if (last.includes('.')) return;
        if (last === '') expr += '0';
      }

      expr += val;
      updateDisplay();
    }

    function clearAll() {
      expr = '';
      resultEl.textContent = '0';
      updateDisplay();
      justEvaluated = false;
    }

    function backspace() {
      if (justEvaluated) { justEvaluated = false; }
      expr = expr.slice(0, -1);
      updateDisplay();
    }

    function percent() {
      if (!expr) return;
      // Convert the current number to percent
      var match = expr.match(/(.*?)([0-9.]+)$/);
      if (!match) return;
      var head = match[1];
      var num = parseFloat(match[2]);
      if (!isFinite(num)) return;
      expr = head + String(parseFloat((num / 100).toFixed(10)));
      updateDisplay();
    }

    function evaluateExpr() {
      if (!expr) return;
      // Only allow safe characters
      if (!/^[0-9+\-*/.() ]+$/.test(expr)) {
        resultEl.textContent = 'Error';
        showToast('Invalid expression.', 'error');
        return;
      }
      if (/[+\-*/.]$/.test(expr)) {
        // trim trailing operator
        expr = expr.slice(0, -1);
      }
      try {
        // eslint-disable-next-line no-new-func
        var result = Function('"use strict"; return (' + expr + ')')();
        if (!isFinite(result)) {
          resultEl.textContent = 'Error';
          showToast('Cannot divide by zero.', 'error');
          return;
        }
        var formatted = formatNumber(result);
        resultEl.textContent = formatted;
        expr = String(parseFloat(Number(result).toFixed(10)));
        justEvaluated = true;
        updateDisplay();
      } catch (e) {
        resultEl.textContent = 'Error';
        showToast('Could not calculate that expression.', 'error');
      }
    }

    root.addEventListener('click', function (e) {
      var btn = e.target.closest('button');
      if (!btn) return;
      var action = btn.getAttribute('data-action');
      var value = btn.getAttribute('data-value');

      if (action === 'clear') return clearAll();
      if (action === 'backspace') return backspace();
      if (action === 'percent') return percent();
      if (action === 'equals') return evaluateExpr();
      if (value) return appendValue(value);
    });

    // Keyboard support when not typing in an input
    document.addEventListener('keydown', function (e) {
      var tag = (e.target.tagName || '').toLowerCase();
      if (tag === 'input' || tag === 'select' || tag === 'textarea' || e.target.isContentEditable) return;
      if (!root.isConnected) return;

      if (e.key >= '0' && e.key <= '9') { appendValue(e.key); return; }
      if (e.key === '.') { appendValue('.'); return; }
      if (e.key === '+') { appendValue('+'); return; }
      if (e.key === '-') { appendValue('-'); return; }
      if (e.key === '*') { appendValue('*'); return; }
      if (e.key === '/') { e.preventDefault(); appendValue('/'); return; }
      if (e.key === 'Enter' || e.key === '=') { e.preventDefault(); evaluateExpr(); return; }
      if (e.key === 'Backspace') { backspace(); return; }
      if (e.key === 'Escape') { clearAll(); return; }
      if (e.key === '%') { percent(); return; }
    });

    updateDisplay();
  }
  // -------------------- Calculator page --------------------
  function initCalculatorPage() {
    var form = $('calcForm');
    if (!form) return;

    var aInput = $('calcA');
    var bInput = $('calcB');
    var opInput = $('calcOperation');
    var opGrid = $('operationGrid');
    var errorEl = $('calcError');
    var exprEl = $('calcExpression');
    var resultEl = $('calcResultValue');
    var metaEl = $('calcResultMeta');
    var copyBtn = $('calcCopyBtn');
    var clearBtn = $('calcClearBtn');
    var lastResult = '';

    var opSymbols = { add: '+', subtract: '−', multiply: '×', divide: '÷' };
    var opNames = { add: 'Addition', subtract: 'Subtraction', multiply: 'Multiplication', divide: 'Division' };

    function getSelectedOp() {
      return (opInput && opInput.value) || 'add';
    }

    function setActiveOp(op) {
      if (opInput) opInput.value = op;
      qa('.op-btn', opGrid).forEach(function (btn) {
        btn.classList.toggle('active', btn.getAttribute('data-op') === op);
      });
    }

    if (opGrid) {
      opGrid.addEventListener('click', function (e) {
        var btn = e.target.closest('.op-btn');
        if (!btn) return;
        var op = btn.getAttribute('data-op');
        if (op) setActiveOp(op);
      });
    }

    function validate() {
      var a = aInput.value.trim();
      var b = bInput.value.trim();
      var op = getSelectedOp();
      var ok = true;

      setInputError(aInput, false);
      setInputError(bInput, false);
      setInlineError(errorEl, '');

      if (a === '') {
        setInputError(aInput, true);
        setInlineError(errorEl, 'Please enter the first number.');
        aInput.focus();
        return { ok: false };
      }
      if (b === '') {
        setInputError(bInput, true);
        setInlineError(errorEl, 'Please enter the second number.');
        bInput.focus();
        return { ok: false };
      }
      if (isNaN(Number(a)) || isNaN(Number(b))) {
        setInlineError(errorEl, 'Invalid input. Please enter numeric values only.');
        return { ok: false };
      }
      if (op === 'divide' && Number(b) === 0) {
        setInputError(bInput, true);
        setInlineError(errorEl, 'Cannot divide by zero. Please enter a non-zero second number.');
        bInput.focus();
        return { ok: false };
      }
      return { ok: true, a: a, b: b, op: op };
    }

    form.addEventListener('submit', async function (e) {
      e.preventDefault();
      var v = validate();
      if (!v.ok) return;

      try {
        var data = await postJSON('/api/calculate', { a: v.a, b: v.b, operation: v.op });
        var symbol = opSymbols[v.op] || v.op;
        exprEl.textContent = v.a + ' ' + symbol + ' ' + v.b;
        resultEl.textContent = data.formatted;
        metaEl.textContent = opNames[v.op] + ' completed successfully.';
        lastResult = String(data.formatted);
        copyBtn.disabled = false;
        setInlineError(errorEl, '');
        showToast('Calculation completed.', 'success');
      } catch (err) {
        setInlineError(errorEl, err.message || 'Calculation failed.');
        showToast(err.message || 'Calculation failed.', 'error');
      }
    });

    function clearAll() {
      aInput.value = '';
      bInput.value = '';
      setActiveOp('add');
      setInputError(aInput, false);
      setInputError(bInput, false);
      setInlineError(errorEl, '');
      exprEl.textContent = '—';
      resultEl.textContent = '0';
      metaEl.textContent = 'Select an operation and click Calculate.';
      lastResult = '';
      copyBtn.disabled = true;
      aInput.focus();
    }

    if (clearBtn) clearBtn.addEventListener('click', clearAll);

    if (copyBtn) {
      copyBtn.addEventListener('click', function () { copyToClipboard(lastResult); });
    }

    // Live validation clearing
    [aInput, bInput].forEach(function (inp) {
      inp.addEventListener('input', function () {
        setInputError(inp, false);
        setInlineError(errorEl, '');
      });
    });
  }
  // -------------------- Unit converter page --------------------
  function initUnitConverterPage() {
    var form = $('unitForm');
    if (!form) return;

    var typeEl = $('conversionType');
    var valueEl = $('unitValue');
    var suffixEl = $('unitInputSuffix');
    var hintEl = $('unitHint');
    var iconEl = $('unitInputIcon');
    var errorEl = $('unitError');
    var exprEl = $('unitExpression');
    var resultEl = $('unitResultValue');
    var metaEl = $('unitResultMeta');
    var copyBtn = $('unitCopyBtn');
    var swapBtn = $('unitSwapBtn');
    var clearBtn = $('unitClearBtn');
    var lastResult = '';

    var config = {
      km_to_miles: { from: 'km', to: 'miles', hint: 'Formula: Miles = Kilometers × 0.621371', icon: 'fa-road', placeholder: 'e.g. 10' },
      miles_to_km: { from: 'miles', to: 'km', hint: 'Formula: Kilometers = Miles ÷ 0.621371', icon: 'fa-road', placeholder: 'e.g. 5' },
      c_to_f:      { from: '°C', to: '°F', hint: 'Formula: °F = (°C × 9/5) + 32', icon: 'fa-temperature-half', placeholder: 'e.g. 25' },
      f_to_c:      { from: '°F', to: '°C', hint: 'Formula: °C = (°F − 32) × 5/9', icon: 'fa-temperature-half', placeholder: 'e.g. 77' }
    };

    var swapMap = {
      km_to_miles: 'miles_to_km',
      miles_to_km: 'km_to_miles',
      c_to_f: 'f_to_c',
      f_to_c: 'c_to_f'
    };

    function updateUI() {
      var type = typeEl.value;
      var c = config[type] || config.km_to_miles;
      suffixEl.textContent = c.from;
      hintEl.textContent = c.hint;
      iconEl.innerHTML = '<i class="fa-solid ' + c.icon + '"></i>';
      valueEl.placeholder = c.placeholder;
      valueEl.classList.add('has-suffix');
    }

    function validate() {
      var raw = valueEl.value.trim();
      var type = typeEl.value;
      setInputError(valueEl, false);
      setInlineError(errorEl, '');

      if (raw === '') {
        setInputError(valueEl, true);
        setInlineError(errorEl, 'Please enter a value to convert.');
        valueEl.focus();
        return { ok: false };
      }
      var num = Number(raw);
      if (isNaN(num)) {
        setInputError(valueEl, true);
        setInlineError(errorEl, 'Invalid input. Please enter a numeric value.');
        valueEl.focus();
        return { ok: false };
      }
      if ((type === 'km_to_miles' || type === 'miles_to_km') && num < 0) {
        setInputError(valueEl, true);
        setInlineError(errorEl, 'Distance cannot be negative.');
        valueEl.focus();
        return { ok: false };
      }
      if (type === 'c_to_f' && num < -273.15) {
        setInputError(valueEl, true);
        setInlineError(errorEl, 'Temperature cannot be below absolute zero (-273.15°C).');
        valueEl.focus();
        return { ok: false };
      }
      if (type === 'f_to_c' && num < -459.67) {
        setInputError(valueEl, true);
        setInlineError(errorEl, 'Temperature cannot be below absolute zero (-459.67°F).');
        valueEl.focus();
        return { ok: false };
      }
      return { ok: true, value: raw, type: type };
    }

    typeEl.addEventListener('change', function () {
      updateUI();
      setInlineError(errorEl, '');
      setInputError(valueEl, false);
    });

    if (swapBtn) {
      swapBtn.addEventListener('click', function () {
        var current = typeEl.value;
        typeEl.value = swapMap[current] || current;
        updateUI();
        // If there is a result, swap the input to the result for convenience
        if (lastResult) {
          // Use the numeric value from last result
          var numeric = String(lastResult).replace(/,/g, '');
          if (!isNaN(Number(numeric))) {
            valueEl.value = numeric;
          }
        }
        setInlineError(errorEl, '');
        showToast('Conversion direction swapped.', 'info');
      });
    }

    if (clearBtn) {
      clearBtn.addEventListener('click', function () {
        valueEl.value = '';
        typeEl.value = 'km_to_miles';
        updateUI();
        setInlineError(errorEl, '');
        setInputError(valueEl, false);
        exprEl.textContent = '—';
        resultEl.textContent = '0';
        metaEl.textContent = 'Enter a value and click Convert.';
        lastResult = '';
        copyBtn.disabled = true;
        valueEl.focus();
      });
    }

    valueEl.addEventListener('input', function () {
      setInputError(valueEl, false);
      setInlineError(errorEl, '');
    });

    form.addEventListener('submit', async function (e) {
      e.preventDefault();
      var v = validate();
      if (!v.ok) return;

      try {
        var data = await postJSON('/api/convert-unit', { value: v.value, conversion_type: v.type });
        var c = config[v.type];
        exprEl.textContent = v.value + ' ' + c.from + ' =';
        resultEl.textContent = data.formatted + ' ' + data.unit;
        metaEl.textContent = 'Converted successfully using the standard formula.';
        lastResult = data.formatted;
        copyBtn.disabled = false;
        showToast('Unit converted successfully.', 'success');
      } catch (err) {
        setInlineError(errorEl, err.message || 'Conversion failed.');
        showToast(err.message || 'Conversion failed.', 'error');
      }
    });

    if (copyBtn) {
      copyBtn.addEventListener('click', function () { copyToClipboard(lastResult); });
    }

    // Apply reuse payload if present
    applyReuseIfAny('unit', function (payload) {
      if (!payload || !payload.description) return;
      // Try to detect type from description
      var desc = payload.description;
      var type = null;
      if (desc.indexOf('km') !== -1 && desc.indexOf('miles') !== -1 && desc.indexOf('km') < desc.indexOf('miles')) type = 'km_to_miles';
      if (desc.indexOf('miles') !== -1 && desc.indexOf('km') !== -1 && desc.indexOf('miles') < desc.indexOf('km')) type = 'miles_to_km';
      if (desc.indexOf('°C') !== -1 && desc.indexOf('°F') !== -1) type = 'c_to_f';
      if (desc.indexOf('°F') !== -1 && desc.indexOf('°C') !== -1) type = 'f_to_c';
      // Fallback: use result as value
      var valMatch = desc.match(/([-+]?[0-9]*\.?[0-9]+)/);
      if (type) typeEl.value = type;
      updateUI();
      if (valMatch) valueEl.value = valMatch[1];
      showToast('Value loaded from history. You can convert it now.', 'info');
    });

    updateUI();
  }
  // -------------------- Currency converter page --------------------
  function initCurrencyPage() {
    var form = $('currencyForm');
    if (!form) return;

    var amountEl = $('currencyAmount');
    var fromEl = $('fromCurrency');
    var toEl = $('toCurrency');
    var swapBtn = $('currencySwapBtn');
    var clearBtn = $('currencyClearBtn');
    var copyBtn = $('currencyCopyBtn');
    var errorEl = $('currencyError');
    var exprEl = $('currencyExpression');
    var resultEl = $('currencyResultValue');
    var metaEl = $('currencyResultMeta');
    var rateValueEl = $('rateValue');
    var rateUpdatedEl = $('rateUpdated');
    var rateSourceEl = $('rateSource');
    var modePill = $('rateModePill');
    var modeBanner = $('rateModeBanner');
    var modeText = $('rateModeText');
    var submitBtn = $('currencyConvertBtn');
    var lastResult = '';

    function setLoading(isLoading) {
      if (!submitBtn) return;
      submitBtn.classList.toggle('is-loading', isLoading);
      submitBtn.disabled = isLoading;
    }

    function validate() {
      var amount = amountEl.value.trim();
      var from = fromEl.value;
      var to = toEl.value;
      setInputError(amountEl, false);
      setInlineError(errorEl, '');

      if (amount === '') {
        setInputError(amountEl, true);
        setInlineError(errorEl, 'Please enter an amount.');
        amountEl.focus();
        return { ok: false };
      }
      var num = Number(amount);
      if (isNaN(num)) {
        setInputError(amountEl, true);
        setInlineError(errorEl, 'Invalid amount. Please enter a numeric value.');
        amountEl.focus();
        return { ok: false };
      }
      if (num < 0) {
        setInputError(amountEl, true);
        setInlineError(errorEl, 'Amount cannot be negative.');
        amountEl.focus();
        return { ok: false };
      }
      if (!from || !to) {
        setInlineError(errorEl, 'Please select both currencies.');
        return { ok: false };
      }
      return { ok: true, amount: amount, from: from, to: to };
    }

    function updateModeUI(mode, source) {
      if (mode === 'live') {
        modePill.innerHTML = '<i class="fa-solid fa-signal"></i> Live rate';
        modePill.className = 'panel-pill pill-green';
        modeBanner.className = 'rate-mode-banner live';
        modeText.textContent = 'Live exchange rate fetched successfully. ' + (source || '');
      } else if (mode === 'demo') {
        modePill.innerHTML = '<i class="fa-solid fa-triangle-exclamation"></i> Demo rate';
        modePill.className = 'panel-pill';
        modePill.style.background = 'rgba(245, 154, 61, 0.12)';
        modePill.style.color = '#d8872a';
        modePill.style.borderColor = 'rgba(245, 154, 61, 0.2)';
        modeBanner.className = 'rate-mode-banner demo';
        modeText.textContent = 'Demo/fallback rate used (not live). ' + (source || '');
      } else {
        modePill.innerHTML = '<i class="fa-solid fa-signal"></i> Live when available';
        modePill.className = 'panel-pill pill-green';
        modePill.style.background = '';
        modePill.style.color = '';
        modePill.style.borderColor = '';
        modeBanner.className = 'rate-mode-banner';
        modeText.textContent = 'Rates will be fetched when you convert. If the live API is unavailable, a clearly labelled demo/fallback rate will be used.';
      }
    }

    if (swapBtn) {
      swapBtn.addEventListener('click', function () {
        var fromVal = fromEl.value;
        fromEl.value = toEl.value;
        toEl.value = fromVal;
        showToast('Currencies swapped.', 'info');
      });
    }

    if (clearBtn) {
      clearBtn.addEventListener('click', function () {
        amountEl.value = '';
        fromEl.value = 'INR';
        toEl.value = 'USD';
        setInputError(amountEl, false);
        setInlineError(errorEl, '');
        exprEl.textContent = '—';
        resultEl.textContent = '0';
        metaEl.textContent = 'Enter an amount and click Convert.';
        rateValueEl.textContent = '—';
        rateUpdatedEl.textContent = '—';
        rateSourceEl.textContent = '—';
        lastResult = '';
        copyBtn.disabled = true;
        updateModeUI(null);
        amountEl.focus();
      });
    }

    amountEl.addEventListener('input', function () {
      setInputError(amountEl, false);
      setInlineError(errorEl, '');
    });

    form.addEventListener('submit', async function (e) {
      e.preventDefault();
      var v = validate();
      if (!v.ok) return;

      setLoading(true);
      setInlineError(errorEl, '');

      try {
        var data = await postJSON('/api/convert-currency', {
          amount: v.amount,
          from_currency: v.from,
          to_currency: v.to
        });

        exprEl.textContent = formatNumber(v.amount) + ' ' + data.from_currency + ' =';
        resultEl.textContent = data.formatted + ' ' + data.to_currency;
        metaEl.textContent = 'Conversion completed successfully.';
        rateValueEl.textContent = '1 ' + data.from_currency + ' = ' + formatNumber(data.rate) + ' ' + data.to_currency;
        rateUpdatedEl.textContent = data.last_updated || '—';
        rateSourceEl.textContent = data.source || '—';
        lastResult = data.formatted;
        copyBtn.disabled = false;
        updateModeUI(data.mode, data.source);

        if (data.mode === 'live') {
          showToast('Currency converted using live rates.', 'success');
        } else {
          showToast('Converted using demo/fallback rates (offline).', 'info');
        }
      } catch (err) {
        setInlineError(errorEl, err.message || 'Currency conversion failed.');
        showToast(err.message || 'Currency conversion failed.', 'error');
      } finally {
        setLoading(false);
      }
    });

    if (copyBtn) {
      copyBtn.addEventListener('click', function () { copyToClipboard(lastResult); });
    }

    // Apply reuse payload if present
    applyReuseIfAny('currency', function (payload) {
      if (!payload || !payload.description) return;
      // Parse "1000 INR → USD"
      var m = payload.description.match(/([-+]?[0-9]*\.?[0-9]+)\s+([A-Z]{3})\s+→\s+([A-Z]{3})/);
      if (m) {
        amountEl.value = m[1];
        fromEl.value = m[2];
        toEl.value = m[3];
        showToast('Values loaded from history. Click Convert to update with current rates.', 'info');
      }
    });
  }
  // -------------------- Reuse from history --------------------
  function saveReusePayload(payload) {
    try {
      sessionStorage.setItem('calcverse_reuse', JSON.stringify(payload));
    } catch (e) {
      // ignore storage errors
    }
  }

  function readReusePayload() {
    try {
      var raw = sessionStorage.getItem('calcverse_reuse');
      if (!raw) return null;
      sessionStorage.removeItem('calcverse_reuse');
      return JSON.parse(raw);
    } catch (e) {
      return null;
    }
  }

  function applyReuseIfAny(expectedPage, handler) {
    var payload = readReusePayload();
    if (!payload) return;
    if (payload.page !== expectedPage) {
      // Put it back for the correct page
      saveReusePayload(payload);
      return;
    }
    try {
      handler(payload);
    } catch (e) {
      console.error('Reuse payload error', e);
    }
  }

  function navigateToReuse(payload) {
    saveReusePayload(payload);
    var routes = {
      calculator: '/calculator',
      unit: '/unit-converter',
      currency: '/currency-converter'
    };
    window.location.href = routes[payload.page] || '/';
  }

  // -------------------- History page --------------------
  function initHistoryPage() {
    var tableBody = $('historyTableBody');
    var emptyState = $('historyEmptyState');
    var clearBtn = $('clearHistoryBtn');
    var refreshBtn = $('refreshHistoryBtn');
    var filterEl = $('historyFilter');
    var countEl = $('historyCount');
    if (!tableBody) return;

    function updateCount() {
      var visible = qa('tr', tableBody).filter(function (r) { return r.style.display !== 'none'; }).length;
      if (countEl) countEl.textContent = String(visible);
      var total = qa('tr', tableBody).length;
      if (clearBtn) clearBtn.disabled = total === 0;
      if (emptyState) {
        emptyState.classList.toggle('hidden', total !== 0);
      }
    }

    function categoryBadge(category) {
      var cls = 'badge-purple';
      var icon = 'fa-calculator';
      if (category === 'Unit Conversion') { cls = 'badge-blue'; icon = 'fa-arrows-left-right'; }
      if (category === 'Currency') { cls = 'badge-green'; icon = 'fa-coins'; }
      return '<span class="history-type-badge ' + cls + '"><i class="fa-solid ' + icon + '"></i> ' + escapeHtml(category) + '</span>';
    }

    function renderRows(items) {
      tableBody.innerHTML = '';
      items.forEach(function (item) {
        var tr = document.createElement('tr');
        tr.setAttribute('data-id', item.id);
        tr.setAttribute('data-category', item.category);
        tr.innerHTML =
          '<td>' + categoryBadge(item.category) + '</td>' +
          '<td class="history-desc">' + escapeHtml(item.description) + '</td>' +
          '<td class="history-result">' + escapeHtml(item.result) + '</td>' +
          '<td class="history-time">' + escapeHtml(item.timestamp) + '</td>' +
          '<td class="history-actions">' +
            '<button type="button" class="icon-btn reuse-history-btn" data-id="' + item.id + '" title="Reuse" aria-label="Reuse"><i class="fa-solid fa-rotate-left"></i></button>' +
            '<button type="button" class="icon-btn copy-history-btn" data-result="' + escapeHtml(item.result) + '" title="Copy result" aria-label="Copy result"><i class="fa-regular fa-copy"></i></button>' +
            '<button type="button" class="icon-btn icon-btn-danger delete-history-btn" data-id="' + item.id + '" title="Delete entry" aria-label="Delete entry"><i class="fa-solid fa-trash"></i></button>' +
          '</td>';
        // Store item data for reuse
        tr._historyItem = item;
        tableBody.appendChild(tr);
      });
      applyFilter();
      updateCount();
    }

    async function refreshHistory() {
      try {
        var data = await getJSON('/api/history');
        renderRows(data.history || []);
      } catch (e) {
        showToast('Could not load history.', 'error');
      }
    }

    function applyFilter() {
      var filter = filterEl ? filterEl.value : 'all';
      qa('tr', tableBody).forEach(function (row) {
        var cat = row.getAttribute('data-category');
        var show = (filter === 'all' || cat === filter);
        row.style.display = show ? '' : 'none';
      });
      updateCount();
    }

    function buildReusePayload(item) {
      if (!item) return null;
      if (item.category === 'Calculator') {
        // Parse "a op b"
        var m = String(item.description).match(/^(.+?)\s*([\+\−×÷])\s*(.+)$/);
        var opMap = { '+': 'add', '−': 'subtract', '×': 'multiply', '÷': 'divide' };
        if (m) {
          return { page: 'calculator', a: m[1].trim(), b: m[3].trim(), op: opMap[m[2]] || 'add' };
        }
        return { page: 'calculator', description: item.description, result: item.result };
      }
      if (item.category === 'Unit Conversion') {
        return { page: 'unit', description: item.description, result: item.result };
      }
      if (item.category === 'Currency') {
        return { page: 'currency', description: item.description, result: item.result };
      }
      return null;
    }

    tableBody.addEventListener('click', async function (e) {
      var copyBtn = e.target.closest('.copy-history-btn');
      var deleteBtn = e.target.closest('.delete-history-btn');
      var reuseBtn = e.target.closest('.reuse-history-btn');

      if (copyBtn) {
        copyToClipboard(copyBtn.getAttribute('data-result') || '');
        return;
      }

      if (reuseBtn) {
        var row = reuseBtn.closest('tr');
        var item = row && row._historyItem;
        if (!item) {
          // fallback from DOM
          item = {
            category: row ? row.getAttribute('data-category') : '',
            description: row ? (q('.history-desc', row).textContent || '') : '',
            result: row ? (q('.history-result', row).textContent || '') : ''
          };
        }
        var payload = buildReusePayload(item);
        if (payload) {
          navigateToReuse(payload);
        } else {
          showToast('Could not reuse this entry.', 'error');
        }
        return;
      }

      if (deleteBtn) {
        var id = deleteBtn.getAttribute('data-id');
        if (!id) return;
        try {
          await postJSON('/api/history/' + encodeURIComponent(id), { _method: 'DELETE' });
          // Our endpoint uses DELETE but postJSON sends POST; handle via fetch directly below
        } catch (err) {
          // fallback: try DELETE
        }
        try {
          var res = await fetch('/api/history/' + encodeURIComponent(id), { method: 'DELETE' });
          var data = await res.json();
          if (!res.ok || !data.success) throw new Error(data.error || 'Delete failed');
          var rowToRemove = deleteBtn.closest('tr');
          if (rowToRemove) rowToRemove.remove();
          updateCount();
          showToast('History entry deleted.', 'success');
        } catch (err2) {
          showToast(err2.message || 'Could not delete entry.', 'error');
        }
      }
    });

    if (clearBtn) {
      clearBtn.addEventListener('click', async function () {
        var ok = window.confirm('Clear all calculation history? This cannot be undone.');
        if (!ok) return;
        try {
          var data = await postJSON('/api/history/clear', {});
          if (data && data.success) {
            tableBody.innerHTML = '';
            applyFilter();
            updateCount();
            showToast('History cleared.', 'success');
          }
        } catch (e) {
          showToast('Could not clear history.', 'error');
        }
      });
    }

    if (refreshBtn) refreshBtn.addEventListener('click', refreshHistory);
    if (filterEl) filterEl.addEventListener('change', applyFilter);

    // Enhance server-rendered rows with _historyItem data
    qa('tr', tableBody).forEach(function (row) {
      row._historyItem = {
        id: row.getAttribute('data-id'),
        category: row.getAttribute('data-category'),
        description: (q('.history-desc', row) || {}).textContent || '',
        result: (q('.history-result', row) || {}).textContent || '',
        timestamp: (q('.history-time', row) || {}).textContent || ''
      };
      // Add reuse button to server-rendered rows if missing
      var actionsCell = q('.history-actions', row);
      if (actionsCell && !q('.reuse-history-btn', actionsCell)) {
        var reuseBtn = document.createElement('button');
        reuseBtn.type = 'button';
        reuseBtn.className = 'icon-btn reuse-history-btn';
        reuseBtn.setAttribute('data-id', row.getAttribute('data-id') || '');
        reuseBtn.title = 'Reuse';
        reuseBtn.setAttribute('aria-label', 'Reuse');
        reuseBtn.innerHTML = '<i class="fa-solid fa-rotate-left"></i>';
        actionsCell.insertBefore(reuseBtn, actionsCell.firstChild);
      }
    });

    updateCount();
  }
  // -------------------- Calculator page: apply reuse payload --------------------
  function applyCalculatorReuse() {
    var form = $('calcForm');
    if (!form) return;
    applyReuseIfAny('calculator', function (payload) {
      if (!payload) return;
      if (payload.a !== undefined) $('calcA').value = payload.a;
      if (payload.b !== undefined) $('calcB').value = payload.b;
      if (payload.op) {
        $('calcOperation').value = payload.op;
        qa('.op-btn', $('operationGrid')).forEach(function (btn) {
          btn.classList.toggle('active', btn.getAttribute('data-op') === payload.op);
        });
      }
      // Try parse description like "10 + 5" if a/b not provided
      if (payload.a === undefined && payload.description) {
        var m = String(payload.description).match(/^(.+?)\s*([\+\−×÷])\s*(.+)$/);
        var opMap = { '+': 'add', '−': 'subtract', '×': 'multiply', '÷': 'divide' };
        if (m) {
          $('calcA').value = m[1].trim();
          $('calcB').value = m[3].trim();
          var op = opMap[m[2]] || 'add';
          $('calcOperation').value = op;
          qa('.op-btn', $('operationGrid')).forEach(function (btn) {
            btn.classList.toggle('active', btn.getAttribute('data-op') === op);
          });
        }
      }
      showToast('Values loaded from history. Click Calculate to run again.', 'info');
    });
  }

  // -------------------- Init --------------------
  document.addEventListener('DOMContentLoaded', function () {
    initTheme();
    initSidebar();
    initTopbarDate();
    initMiniCalc();

    // Page-specific initializers are also called via inline scripts,
    // but we safely support both.
    if ($('calcForm')) { initCalculatorPage(); applyCalculatorReuse(); }
    if ($('unitForm')) { initUnitConverterPage(); }
    if ($('currencyForm')) { initCurrencyPage(); }
    if ($('historyTableBody')) { initHistoryPage(); }
  });

  // Expose for inline page scripts (safe no-op if already init'd)
  window.CalcVerse = window.CalcVerse || {};
  window.CalcVerse.initCalculatorPage = function () { /* initialized on DOMContentLoaded */ };
  window.CalcVerse.initUnitConverterPage = function () { /* initialized on DOMContentLoaded */ };
  window.CalcVerse.initCurrencyPage = function () { /* initialized on DOMContentLoaded */ };
  window.CalcVerse.initHistoryPage = function () { /* initialized on DOMContentLoaded */ };
})();
