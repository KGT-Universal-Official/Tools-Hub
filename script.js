/* KGT Studio Tools - Plain Vanilla JavaScript (zero build step, zero uploads) */
(function (global) {
  'use strict';

  /* =========================================================================
   * 1. PURE CORE LOGIC (testable in Node via global.KGT_CORE / module.exports)
   * ========================================================================= */
  var UNIT_DEFS = {
    length: {
      label: 'Length',
      base: 'm',
      units: {
        mm: { label: 'Millimeter (mm)', factor: 0.001 },
        cm: { label: 'Centimeter (cm)', factor: 0.01 },
        m: { label: 'Meter (m)', factor: 1 },
        km: { label: 'Kilometer (km)', factor: 1000 },
        in: { label: 'Inch (in)', factor: 0.0254 },
        ft: { label: 'Foot (ft)', factor: 0.3048 },
        yd: { label: 'Yard (yd)', factor: 0.9144 },
        mi: { label: 'Mile (mi)', factor: 1609.344 }
      }
    },
    weight: {
      label: 'Weight',
      base: 'kg',
      units: {
        mg: { label: 'Milligram (mg)', factor: 0.000001 },
        g: { label: 'Gram (g)', factor: 0.001 },
        kg: { label: 'Kilogram (kg)', factor: 1 },
        t: { label: 'Metric Ton (t)', factor: 1000 },
        oz: { label: 'Ounce (oz)', factor: 0.028349523125 },
        lb: { label: 'Pound (lb)', factor: 0.45359237 }
      }
    },
    temperature: {
      label: 'Temperature',
      base: 'c',
      units: {
        c: { label: 'Celsius (°C)' },
        f: { label: 'Fahrenheit (°F)' },
        k: { label: 'Kelvin (K)' }
      }
    },
    area: {
      label: 'Area',
      base: 'sqm',
      units: {
        sqm: { label: 'Square Meter (m²)', factor: 1 },
        sqkm: { label: 'Square Kilometer (km²)', factor: 1000000 },
        sqft: { label: 'Square Foot (ft²)', factor: 0.09290304 },
        sqyd: { label: 'Square Yard (yd²)', factor: 0.83612736 },
        acre: { label: 'Acre', factor: 4046.8564224 },
        ha: { label: 'Hectare (ha)', factor: 10000 }
      }
    },
    volume: {
      label: 'Volume',
      base: 'l',
      units: {
        ml: { label: 'Milliliter (mL)', factor: 0.001 },
        l: { label: 'Liter (L)', factor: 1 },
        cum: { label: 'Cubic Meter (m³)', factor: 1000 },
        tsp: { label: 'Teaspoon (US)', factor: 0.00492892 },
        tbsp: { label: 'Tablespoon (US)', factor: 0.0147868 },
        cup: { label: 'Cup (US)', factor: 0.236588 },
        gal: { label: 'Gallon (US)', factor: 3.785411784 }
      }
    },
    data: {
      label: 'Data Storage',
      base: 'mb',
      units: {
        b: { label: 'Byte (B)', factor: 1 / (1024 * 1024) },
        kb: { label: 'Kilobyte (KB)', factor: 1 / 1024 },
        mb: { label: 'Megabyte (MB)', factor: 1 },
        gb: { label: 'Gigabyte (GB)', factor: 1024 },
        tb: { label: 'Terabyte (TB)', factor: 1024 * 1024 }
      }
    },
    speed: {
      label: 'Speed',
      base: 'mps',
      units: {
        mps: { label: 'Meters/sec (m/s)', factor: 1 },
        kmph: { label: 'Kilometers/hr (km/h)', factor: 1 / 3.6 },
        mph: { label: 'Miles/hr (mph)', factor: 0.44704 },
        knot: { label: 'Knot (kn)', factor: 0.514444 }
      }
    },
    time: {
      label: 'Time',
      base: 's',
      units: {
        ms: { label: 'Millisecond (ms)', factor: 0.001 },
        s: { label: 'Second (s)', factor: 1 },
        min: { label: 'Minute (min)', factor: 60 },
        hr: { label: 'Hour (hr)', factor: 3600 },
        day: { label: 'Day (d)', factor: 86400 },
        wk: { label: 'Week (wk)', factor: 604800 }
      }
    }
  };

  function calcGST(amount, rate, mode) {
    var a = Number(amount);
    var r = Number(rate);
    if (!isFinite(a) || a < 0) return { error: 'Enter a valid positive amount.' };
    if (!isFinite(r) || r < 0 || r > 100) return { error: 'Enter a GST rate between 0 and 100%.' };
    var base, gst, total;
    if (mode === 'remove') {
      base = a / (1 + r / 100);
      gst = a - base;
      total = a;
    } else {
      base = a;
      gst = a * (r / 100);
      total = a + gst;
    }
    return { base: base, gst: gst, cgst: gst / 2, sgst: gst / 2, total: total, rate: r, mode: mode };
  }

  function calcEMI(principal, annualRate, months) {
    var p = Number(principal);
    var rAnnual = Number(annualRate);
    var n = Math.round(Number(months));
    if (!isFinite(p) || p <= 0) return { error: 'Enter a loan amount greater than 0.' };
    if (!isFinite(rAnnual) || rAnnual < 0 || rAnnual > 60) return { error: 'Enter an interest rate between 0 and 60%.' };
    if (!isFinite(n) || n <= 0 || n > 600) return { error: 'Enter a tenure between 1 and 600 months.' };
    var r = rAnnual / 12 / 100;
    var emi = r === 0 ? p / n : (p * r * Math.pow(1 + r, n)) / (Math.pow(1 + r, n) - 1);
    var totalPayment = emi * n;
    var totalInterest = Math.max(0, totalPayment - p);
    var yearly = [];
    var balance = p;
    var yPrincipal = 0;
    var yInterest = 0;
    for (var m = 1; m <= n; m++) {
      var interestM = balance * r;
      var principalM = Math.min(balance, emi - interestM);
      balance = Math.max(0, balance - principalM);
      yPrincipal += principalM;
      yInterest += interestM;
      if (m % 12 === 0 || m === n) {
        yearly.push({
          year: Math.ceil(m / 12),
          principal: yPrincipal,
          interest: yInterest,
          balance: balance
        });
        yPrincipal = 0;
        yInterest = 0;
      }
    }
    return { emi: emi, principal: p, totalInterest: totalInterest, totalPayment: totalPayment, months: n, yearly: yearly };
  }

  function calcSIP(monthlyInvestment, annualRate, years) {
    var p = Number(monthlyInvestment);
    var rAnnual = Number(annualRate);
    var y = Number(years);
    if (!isFinite(p) || p <= 0) return { error: 'Enter a monthly investment greater than 0.' };
    if (!isFinite(rAnnual) || rAnnual < 0 || rAnnual > 50) return { error: 'Enter an expected return between 0 and 50%.' };
    if (!isFinite(y) || y <= 0 || y > 50) return { error: 'Enter a time period between 1 and 50 years.' };
    var n = Math.round(y * 12);
    var i = rAnnual / 12 / 100;
    var invested = p * n;
    var futureValue = i === 0 ? invested : p * ((Math.pow(1 + i, n) - 1) / i) * (1 + i);
    var returns = Math.max(0, futureValue - invested);
    var yearly = [];
    for (var yr = 1; yr <= Math.ceil(y); yr++) {
      var mCount = Math.min(n, yr * 12);
      var invY = p * mCount;
      var valY = i === 0 ? invY : p * ((Math.pow(1 + i, mCount) - 1) / i) * (1 + i);
      yearly.push({ year: yr, invested: invY, returns: Math.max(0, valY - invY), value: valY });
    }
    return { invested: invested, returns: returns, total: futureValue, months: n, yearly: yearly };
  }

  function calcDiscount(price, discountPct, taxPct) {
    var orig = Number(price);
    var disc = Number(discountPct);
    var tax = Number(taxPct || 0);
    if (!isFinite(orig) || orig < 0) return { error: 'Enter a valid price.' };
    if (!isFinite(disc) || disc < 0 || disc > 100) return { error: 'Discount must be between 0 and 100%.' };
    if (!isFinite(tax) || tax < 0 || tax > 100) return { error: 'Tax must be between 0 and 100%.' };
    var saved = orig * (disc / 100);
    var afterDisc = orig - saved;
    var taxAmt = afterDisc * (tax / 100);
    return { original: orig, saved: saved, afterDiscount: afterDisc, taxAmount: taxAmt, final: afterDisc + taxAmt };
  }

  function calcDateDiff(startStr, endStr) {
    if (!startStr || !endStr) return { error: 'Please select both dates.' };
    var s = startStr.split('-').map(Number);
    var e = endStr.split('-').map(Number);
    var d1 = new Date(Date.UTC(s[0], s[1] - 1, s[2]));
    var d2 = new Date(Date.UTC(e[0], e[1] - 1, e[2]));
    if (isNaN(d1.getTime()) || isNaN(d2.getTime())) return { error: 'Invalid date selected.' };
    if (d2 < d1) return { error: 'End date must be on or after the start date.' };
    var years = d2.getUTCFullYear() - d1.getUTCFullYear();
    var months = d2.getUTCMonth() - d1.getUTCMonth();
    var days = d2.getUTCDate() - d1.getUTCDate();
    if (days < 0) {
      months -= 1;
      var prevMonthDays = new Date(Date.UTC(d2.getUTCFullYear(), d2.getUTCMonth(), 0)).getUTCDate();
      days += prevMonthDays;
    }
    if (months < 0) {
      years -= 1;
      months += 12;
    }
    var totalDays = Math.round((d2.getTime() - d1.getTime()) / 86400000);
    var nextBday = new Date(Date.UTC(d2.getUTCFullYear(), d1.getUTCMonth(), d1.getUTCDate()));
    if (nextBday < d2) {
      nextBday = new Date(Date.UTC(d2.getUTCFullYear() + 1, d1.getUTCMonth(), d1.getUTCDate()));
    }
    var daysToNext = Math.round((nextBday.getTime() - d2.getTime()) / 86400000);
    var weekdayNames = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
    return {
      years: years,
      months: months,
      days: days,
      totalMonths: years * 12 + months,
      totalWeeks: Math.floor(totalDays / 7),
      remWeekDays: totalDays % 7,
      totalDays: totalDays,
      totalHours: totalDays * 24,
      daysToNextBirthday: daysToNext,
      nextBirthdayWeekday: weekdayNames[nextBday.getUTCDay()]
    };
  }

  function analyzeText(text) {
    var str = String(text || '');
    var trimmed = str.trim();
    var words = trimmed ? trimmed.split(/\s+/).filter(Boolean).length : 0;
    var chars = str.length;
    var charsNoSpaces = str.replace(/\s/g, '').length;
    var sentences = trimmed ? trimmed.split(/[.!?]+/).filter(function (s) { return s.trim().length > 0; }).length : 0;
    var paragraphs = trimmed ? trimmed.split(/\n\s*\n/).filter(function (p) { return p.trim().length > 0; }).length : 0;
    var readMinutes = words > 0 ? Math.max(1, Math.ceil(words / 200)) : 0;
    return { words: words, chars: chars, charsNoSpaces: charsNoSpaces, sentences: sentences, paragraphs: paragraphs, readMinutes: readMinutes };
  }

  function convertTextCase(text, mode) {
    var s = String(text || '');
    if (mode === 'upper') return s.toUpperCase();
    if (mode === 'lower') return s.toLowerCase();
    if (mode === 'title') {
      return s.toLowerCase().replace(/\b\w/g, function (c) { return c.toUpperCase(); });
    }
    if (mode === 'sentence') {
      return s.toLowerCase().replace(/(^\s*[a-z]|[.!?]\s+[a-z])/g, function (c) { return c.toUpperCase(); });
    }
    if (mode === 'spaces') {
      return s.replace(/[ \t]+/g, ' ').replace(/\n{3,}/g, '\n\n').trim();
    }
    if (mode === 'oneline') {
      return s.replace(/\s+/g, ' ').trim();
    }
    return s;
  }

  function parsePageRanges(rangeStr, totalPages) {
    var max = Number(totalPages);
    if (!max || max < 1) return { error: 'Load a valid PDF first.' };
    var cleaned = String(rangeStr || '').trim();
    if (!cleaned) return { error: 'Enter page numbers such as 1, 3-5, 8.' };
    var parts = cleaned.split(',');
    var pages = [];
    var seen = {};
    for (var i = 0; i < parts.length; i++) {
      var part = parts[i].trim();
      if (!part) continue;
      if (/^\d+$/.test(part)) {
        var single = Number(part);
        if (single < 1 || single > max) return { error: 'Page ' + single + ' is out of range (1–' + max + ').' };
        if (!seen[single]) { seen[single] = true; pages.push(single); }
      } else if (/^\d+\s*-\s*\d+$/.test(part)) {
        var bounds = part.split('-').map(function (v) { return Number(v.trim()); });
        var from = bounds[0];
        var to = bounds[1];
        if (from < 1 || to < 1 || from > max || to > max) {
          return { error: 'Range ' + part + ' is out of range (1–' + max + ').' };
        }
        var step = from <= to ? 1 : -1;
        for (var p = from; step > 0 ? p <= to : p >= to; p += step) {
          if (!seen[p]) { seen[p] = true; pages.push(p); }
        }
      } else {
        return { error: 'Invalid entry "' + part + '". Use numbers and dashes like 1, 3-5.' };
      }
    }
    if (pages.length === 0) return { error: 'No valid pages found.' };
    return { pages: pages };
  }

  function buildQRPayload(mode, data) {
    if (mode === 'url') {
      var url = String(data.url || '').trim();
      if (!url) return { error: 'Enter a website link.' };
      if (!/^https?:\/\//i.test(url)) url = 'https://' + url;
      return { payload: url };
    }
    if (mode === 'text') {
      var text = String(data.text || '').trim();
      if (!text) return { error: 'Enter some text to encode.' };
      return { payload: text };
    }
    if (mode === 'wifi') {
      var ssid = String(data.ssid || '').trim();
      if (!ssid) return { error: 'Enter the WiFi network name (SSID).' };
      var enc = data.encryption || 'WPA';
      var pw = String(data.password || '');
      var esc = function (v) { return v.replace(/([\\;,:"])/g, '\\$1'); };
      return {
        payload: 'WIFI:T:' + enc + ';S:' + esc(ssid) + ';' + (enc !== 'nopass' ? 'P:' + esc(pw) + ';' : '') + (data.hidden ? 'H:true;' : '') + ';'
      };
    }
    if (mode === 'upi') {
      var pa = String(data.upiId || '').trim();
      if (!pa || pa.indexOf('@') < 1) return { error: 'Enter a valid UPI ID (for example: shop@upi).' };
      var params = ['pa=' + encodeURIComponent(pa)];
      var pn = String(data.name || '').trim();
      var am = String(data.amount || '').trim();
      var tn = String(data.note || '').trim();
      if (pn) params.push('pn=' + encodeURIComponent(pn));
      if (am) {
        var amtNum = Number(am);
        if (!isFinite(amtNum) || amtNum <= 0) return { error: 'Enter a valid positive amount.' };
        params.push('am=' + encodeURIComponent(amtNum.toFixed(2)));
      }
      if (tn) params.push('tn=' + encodeURIComponent(tn));
      params.push('cu=INR');
      return { payload: 'upi://pay?' + params.join('&') };
    }
    return { error: 'Unsupported QR type.' };
  }

  function convertUnit(value, category, fromKey, toKey) {
    var num = Number(value);
    if (!isFinite(num)) return { error: 'Enter a valid number.' };
    var cat = UNIT_DEFS[category];
    if (!cat || !cat.units[fromKey] || !cat.units[toKey]) return { error: 'Invalid unit selection.' };
    if (category === 'temperature') {
      var c;
      if (fromKey === 'c') c = num;
      else if (fromKey === 'f') c = (num - 32) * 5 / 9;
      else c = num - 273.15;
      var out;
      if (toKey === 'c') out = c;
      else if (toKey === 'f') out = c * 9 / 5 + 32;
      else out = c + 273.15;
      return { value: out };
    }
    var baseVal = num * cat.units[fromKey].factor;
    return { value: baseVal / cat.units[toKey].factor };
  }

  function evaluatePasswordStrength(length, poolSize) {
    var len = Math.max(0, Number(length) || 0);
    var pool = Math.max(1, Number(poolSize) || 1);
    var entropy = Math.round(len * Math.log2(pool));
    if (entropy < 40) return { entropy: entropy, label: 'Weak', pct: 25, color: '#dc2626' };
    if (entropy < 60) return { entropy: entropy, label: 'Fair', pct: 50, color: '#d97706' };
    if (entropy < 80) return { entropy: entropy, label: 'Strong', pct: 75, color: '#0284c7' };
    return { entropy: entropy, label: 'Very Strong', pct: 100, color: '#059669' };
  }

  function calcInvoiceTotals(items, discountVal, discountType, taxPct) {
    var subtotal = 0;
    for (var i = 0; i < items.length; i++) {
      var qty = Number(items[i].qty) || 0;
      var rate = Number(items[i].rate) || 0;
      subtotal += qty * rate;
    }
    var dVal = Math.max(0, Number(discountVal) || 0);
    var discount = discountType === 'fixed' ? Math.min(subtotal, dVal) : Math.min(subtotal, subtotal * (Math.min(100, dVal) / 100));
    var taxable = Math.max(0, subtotal - discount);
    var taxRate = Math.max(0, Math.min(100, Number(taxPct) || 0));
    var tax = taxable * (taxRate / 100);
    return { subtotal: subtotal, discount: discount, taxable: taxable, taxRate: taxRate, tax: tax, grandTotal: taxable + tax };
  }

  function calcMarksPercentage(subjects) {
    var totalObtained = 0;
    var totalMax = 0;
    var validCount = 0;
    var list = Array.isArray(subjects) ? subjects : [];
    for (var i = 0; i < list.length; i++) {
      var obt = Number(list[i].obtained);
      var mx = Number(list[i].max);
      if (isFinite(obt) && isFinite(mx) && mx > 0) {
        totalObtained += Math.max(0, obt);
        totalMax += mx;
        validCount++;
      }
    }
    var percentage = totalMax > 0 ? (totalObtained / totalMax) * 100 : 0;
    var grade = 'Fail';
    if (percentage >= 90) grade = 'A+';
    else if (percentage >= 80) grade = 'A';
    else if (percentage >= 70) grade = 'B+';
    else if (percentage >= 60) grade = 'B';
    else if (percentage >= 50) grade = 'C';
    else if (percentage >= 33) grade = 'D';
    return {
      validCount: validCount,
      totalObtained: totalObtained,
      totalMax: totalMax,
      percentage: percentage,
      grade: totalMax > 0 ? grade : '—'
    };
  }

  function cgpaToPercent(cgpa, multiplier) {
    var c = Number(cgpa);
    var m = Number(multiplier);
    if (!isFinite(c) || c < 0) return { valid: false, percentage: 0, multiplier: 9.5 };
    var mult = isFinite(m) && m > 0 ? m : 9.5;
    return { valid: true, percentage: Math.min(100, c * mult), multiplier: mult };
  }

  function percentToCgpa(percent, divisor) {
    var p = Number(percent);
    var d = Number(divisor);
    if (!isFinite(p) || p < 0) return { valid: false, cgpa: 0, divisor: 9.5 };
    var div = isFinite(d) && d > 0 ? d : 9.5;
    return { valid: true, cgpa: Math.min(10, p / div), divisor: div };
  }

  function calcTypingStats(typedText, targetText, elapsedSeconds) {
    var typed = String(typedText || '');
    var target = String(targetText || '');
    var secs = Math.max(0, Number(elapsedSeconds) || 0);
    var errors = 0;
    var correct = 0;
    for (var i = 0; i < typed.length; i++) {
      if (i < target.length && typed[i] === target[i]) correct++;
      else errors++;
    }
    var accuracy = typed.length > 0 ? (correct / typed.length) * 100 : 100;
    var minutes = secs > 0 ? secs / 60 : 0;
    var grossWpm = minutes > 0 ? (typed.length / 5) / minutes : 0;
    var netWpm = minutes > 0 ? Math.max(0, (correct / 5) / minutes) : 0;
    return {
      typedChars: typed.length,
      correctChars: correct,
      errors: errors,
      accuracy: accuracy,
      grossWpm: Math.round(grossWpm),
      wpm: Math.round(netWpm)
    };
  }

  // Solve 8x8 linear system (Ax = b) via Gaussian elimination for perspective homography
  function solveLinear8(A, b) {
    var n = 8;
    var M = [];
    for (var i = 0; i < n; i++) {
      M.push(A[i].slice().concat([b[i]]));
    }
    for (var col = 0; col < n; col++) {
      var pivot = col;
      var maxVal = Math.abs(M[col][col]);
      for (var row = col + 1; row < n; row++) {
        var v = Math.abs(M[row][col]);
        if (v > maxVal) { maxVal = v; pivot = row; }
      }
      if (maxVal < 1e-10) return null;
      if (pivot !== col) {
        var tmp = M[col]; M[col] = M[pivot]; M[pivot] = tmp;
      }
      var div = M[col][col];
      for (var j = col; j <= n; j++) M[col][j] /= div;
      for (var r = 0; r < n; r++) {
        if (r === col) continue;
        var factor = M[r][col];
        for (var c = col; c <= n; c++) M[r][c] -= factor * M[col][c];
      }
    }
    var x = [];
    for (var k = 0; k < n; k++) x.push(M[k][n]);
    return x;
  }

  // Computes 3x3 homography mapping src quad [(x,y)x4] to dst quad [(x,y)x4]
  function computeHomography(src, dst) {
    if (!src || !dst || src.length !== 4 || dst.length !== 4) return null;
    var A = [];
    var b = [];
    for (var i = 0; i < 4; i++) {
      var sx = src[i].x, sy = src[i].y;
      var dx = dst[i].x, dy = dst[i].y;
      A.push([sx, sy, 1, 0, 0, 0, -dx * sx, -dx * sy]);
      b.push(dx);
      A.push([0, 0, 0, sx, sy, 1, -dy * sx, -dy * sy]);
      b.push(dy);
    }
    var h = solveLinear8(A, b);
    if (!h) return null;
    return [h[0], h[1], h[2], h[3], h[4], h[5], h[6], h[7], 1];
  }

  function applyHomography(H, x, y) {
    var denom = H[6] * x + H[7] * y + H[8];
    if (Math.abs(denom) < 1e-10) return { x: x, y: y };
    return {
      x: (H[0] * x + H[1] * y + H[2]) / denom,
      y: (H[3] * x + H[4] * y + H[5]) / denom
    };
  }

  // Pure collage cell calculator returning exact pixel rects inside canvas dimensions
  function calcCollageCells(layoutId, width, height, pad, gap) {
    var p = Math.max(0, Number(pad) || 0);
    var g = Math.max(0, Number(gap) || 0);
    var innerW = Math.max(10, width - p * 2);
    var innerH = Math.max(10, height - p * 2);
    var cells = [];

    function grid(cols, rows) {
      var cw = (innerW - g * (cols - 1)) / cols;
      var ch = (innerH - g * (rows - 1)) / rows;
      for (var r = 0; r < rows; r++) {
        for (var c = 0; c < cols; c++) {
          cells.push({ x: p + c * (cw + g), y: p + r * (ch + g), w: cw, h: ch });
        }
      }
    }

    if (layoutId === '2-side') grid(2, 1);
    else if (layoutId === '2-stack') grid(1, 2);
    else if (layoutId === '3-cols') grid(3, 1);
    else if (layoutId === '3-hero-left') {
      var lw = (innerW - g) * 0.58;
      var rw = innerW - g - lw;
      var rh = (innerH - g) / 2;
      cells.push({ x: p, y: p, w: lw, h: innerH });
      cells.push({ x: p + lw + g, y: p, w: rw, h: rh });
      cells.push({ x: p + lw + g, y: p + rh + g, w: rw, h: rh });
    } else if (layoutId === '3-hero-top') {
      var th = (innerH - g) * 0.58;
      var bh = innerH - g - th;
      var bw = (innerW - g) / 2;
      cells.push({ x: p, y: p, w: innerW, h: th });
      cells.push({ x: p, y: p + th + g, w: bw, h: bh });
      cells.push({ x: p + bw + g, y: p + th + g, w: bw, h: bh });
    } else if (layoutId === '4-grid') grid(2, 2);
    else if (layoutId === '4-hero-left') {
      var wL = (innerW - g) * 0.6;
      var wR = innerW - g - wL;
      var hR = (innerH - g * 2) / 3;
      cells.push({ x: p, y: p, w: wL, h: innerH });
      cells.push({ x: p + wL + g, y: p, w: wR, h: hR });
      cells.push({ x: p + wL + g, y: p + hR + g, w: wR, h: hR });
      cells.push({ x: p + wL + g, y: p + (hR + g) * 2, w: wR, h: hR });
    } else if (layoutId === '4-strip') grid(4, 1);
    else if (layoutId === '6-3x2') grid(3, 2);
    else if (layoutId === '6-2x3') grid(2, 3);
    else if (layoutId === '9-grid') grid(3, 3);
    else grid(2, 2);

    return cells;
  }

  var KGT_CORE = {
    UNIT_DEFS: UNIT_DEFS,
    calcGST: calcGST,
    calcEMI: calcEMI,
    calcSIP: calcSIP,
    calcDiscount: calcDiscount,
    calcDateDiff: calcDateDiff,
    analyzeText: analyzeText,
    convertTextCase: convertTextCase,
    parsePageRanges: parsePageRanges,
    buildQRPayload: buildQRPayload,
    convertUnit: convertUnit,
    evaluatePasswordStrength: evaluatePasswordStrength,
    calcInvoiceTotals: calcInvoiceTotals,
    calcMarksPercentage: calcMarksPercentage,
    cgpaToPercent: cgpaToPercent,
    percentToCgpa: percentToCgpa,
    calcTypingStats: calcTypingStats,
    computeHomography: computeHomography,
    applyHomography: applyHomography,
    calcCollageCells: calcCollageCells
  };

  if (typeof module !== 'undefined' && module.exports) {
    module.exports = KGT_CORE;
  }
  global.KGT_CORE = KGT_CORE;

  // Stop here when imported in Node for unit tests (no DOM)
  if (typeof document === 'undefined' || typeof window === 'undefined') {
    return;
  }

  /* =========================================================================
   * 2. HELPERS, STORAGE, ICONS & TOOL REGISTRY
   * ========================================================================= */
  var STORAGE_KEYS = {
    theme: 'kgt-theme',
    favs: 'kgt-favourites',
    recent: 'kgt-recent',
    todos: 'kgt-todos',
    notes: 'kgt-notes',
    pomo: 'kgt-pomo-today',
    invoiceShop: 'kgt-invoice-shop',
    resume: 'kgt-resume-draft',
    typingBest: 'kgt-typing-best',
    creditLedger: 'kgt-credit-ledger-v1'
  };

  var ICONS = {
    compress: '<path d="M4 14h6v6M20 10h-6V4M14 10l7-7M3 21l7-7"/>',
    crop: '<path d="M6 2v14a2 2 0 0 0 2 2h14"/><path d="M18 22V8a2 2 0 0 0-2-2H2"/>',
    convert: '<polyline points="17 1 21 5 17 9"/><path d="M3 11V9a4 4 0 0 1 4-4h14"/><polyline points="7 23 3 19 7 15"/><path d="M21 13v2a4 4 0 0 1-4 4H3"/>',
    exam: '<rect x="3" y="4" width="18" height="16" rx="2"/><circle cx="9" cy="10" r="2"/><path d="M15 8h2M15 12h2M7 16h10"/>',
    passport: '<rect x="3" y="3" width="7" height="8" rx="1"/><rect x="14" y="3" width="7" height="8" rx="1"/><rect x="3" y="13" width="7" height="8" rx="1"/><rect x="14" y="13" width="7" height="8" rx="1"/>',
    imgpdf: '<path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14 2 14 8 20 8"/><rect x="8" y="12" width="8" height="6" rx="1"/>',
    merge: '<path d="M8 6h13M8 12h13M8 18h13M3 6h.01M3 12h.01M3 18h.01"/>',
    split: '<circle cx="6" cy="6" r="3"/><circle cx="6" cy="18" r="3"/><line x1="20" y1="4" x2="8.12" y2="15.88"/><line x1="14.47" y1="14.48" x2="20" y2="20"/><line x1="8.12" y1="8.12" x2="12" y2="12"/>',
    invoice: '<path d="M14 2H6a2 2 0 0 0-2 2v16l4-2 4 2 4-2 4 2V8z"/><line x1="8" y1="10" x2="16" y2="10"/><line x1="8" y1="14" x2="13" y2="14"/>',
    gst: '<line x1="19" y1="5" x2="5" y2="19"/><circle cx="6.5" cy="6.5" r="2.5"/><circle cx="17.5" cy="17.5" r="2.5"/>',
    emi: '<path d="M21.21 15.89A10 10 0 1 1 8 2.83"/><path d="M22 12A10 10 0 0 0 12 2v10z"/>',
    sip: '<polyline points="23 6 13.5 15.5 8.5 10.5 1 18"/><polyline points="17 6 23 6 23 12"/>',
    discount: '<path d="M20.59 13.41l-7.17 7.17a2 2 0 0 1-2.83 0L2 12V2h10l8.59 8.59a2 2 0 0 1 0 2.82z"/><line x1="7" y1="7" x2="7.01" y2="7"/>',
    resume: '<path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14 2 14 8 20 8"/><line x1="8" y1="13" x2="16" y2="13"/><line x1="8" y1="17" x2="14" y2="17"/>',
    calendar: '<rect x="3" y="4" width="18" height="18" rx="2"/><line x1="16" y1="2" x2="16" y2="6"/><line x1="8" y1="2" x2="8" y2="6"/><line x1="3" y1="10" x2="21" y2="10"/>',
    text: '<polyline points="4 7 4 4 20 4 20 7"/><line x1="9" y1="20" x2="15" y2="20"/><line x1="12" y1="4" x2="12" y2="20"/>',
    notes: '<path d="M9 11l3 3L22 4"/><path d="M21 12v7a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11"/>',
    timer: '<circle cx="12" cy="13" r="8"/><path d="M12 9v4l2 2"/><path d="M5 3L2 6M22 6l-3-3M9 2h6"/>',
    qr: '<rect x="3" y="3" width="7" height="7"/><rect x="14" y="3" width="7" height="7"/><rect x="3" y="14" width="7" height="7"/><path d="M14 14h3v3h-3zM18 18h3v3h-3zM14 20h2v1h-2zM20 14h1v3h-1z"/>',
    qrscan: '<path d="M3 7V5a2 2 0 0 1 2-2h2M17 3h2a2 2 0 0 1 2 2v2M21 17v2a2 2 0 0 1-2 2h-2M7 21H5a2 2 0 0 1-2-2v-2"/><line x1="4" y1="12" x2="20" y2="12"/>',
    password: '<rect x="3" y="11" width="18" height="11" rx="2"/><path d="M7 11V7a5 5 0 0 1 10 0v4"/>',
    unit: '<path d="M21 16V8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16z"/>',
    pdfimg: '<path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14 2 14 8 20 8"/><circle cx="10" cy="14" r="2"/><path d="M20 18l-3.5-3.5L12 19"/>',
    watermark: '<path d="M12 2.69l5.66 5.66a8 8 0 1 1-11.31 0z"/><path d="M12 8v5"/><path d="M12 16h.01"/>',
    signature: '<path d="M17 3a2.85 2.83 0 1 1 4 4L7.5 20.5 2 22l1.5-5.5Z"/><path d="M2 22h10"/>',
    ocr: '<path d="M3 7V5a2 2 0 0 1 2-2h2M17 3h2a2 2 0 0 1 2 2v2M21 17v2a2 2 0 0 1-2 2h-2M7 21H5a2 2 0 0 1-2-2v-2"/><path d="M7 10h10M7 14h7"/>',
    cgpa: '<path d="M22 10v6M2 10l10-5 10 5-10 5z"/><path d="M6 12v5c3 3 9 3 12 0v-5"/>',
    typing: '<rect x="2" y="4" width="20" height="16" rx="2"/><path d="M6 8h.01M10 8h.01M14 8h.01M18 8h.01M8 12h.01M12 12h.01M16 12h.01M7 16h10"/>',
    bgchange: '<circle cx="12" cy="8" r="4"/><path d="M4 20a8 8 0 0 1 16 0"/><path d="M19 3l1 2 2 1-2 1-1 2-1-2-2-1 2-1z"/>',
    pdfcompress: '<path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14 2 14 8 20 8"/><path d="M12 11v6"/><polyline points="9 14 12 17 15 14"/>',
    namedate: '<rect x="3" y="3" width="18" height="18" rx="2"/><circle cx="12" cy="9" r="2.5"/><path d="M7.5 15c.9-1.8 2.6-2.5 4.5-2.5s3.6.7 4.5 2.5"/><line x1="3" y1="16.5" x2="21" y2="16.5"/>',
    ledger: '<path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20"/><path d="M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2z"/><line x1="9" y1="7" x2="16" y2="7"/><line x1="9" y1="11" x2="16" y2="11"/>',
    idcard: '<rect x="2" y="5" width="20" height="14" rx="2"/><rect x="5" y="9" width="5" height="6" rx="1"/><line x1="13" y1="10" x2="19" y2="10"/><line x1="13" y1="14" x2="17" y2="14"/>',
    bgremove: '<path d="M12 3a6 6 0 0 0-6 6c0 2.2 1.2 4.1 3 5.2V17a1 1 0 0 0 1 1h4a1 1 0 0 0 1-1v-2.8c1.8-1.1 3-3 3-5.2a6 6 0 0 0-6-6z"/><path d="M3 3l18 18"/><path d="M9 21h6"/>',
    scanner: '<path d="M4 7V5a2 2 0 0 1 2-2h2M16 3h2a2 2 0 0 1 2 2v2M20 17v2a2 2 0 0 1-2 2h-2M8 21H6a2 2 0 0 1-2-2v-2"/><rect x="7" y="7" width="10" height="10" rx="1"/>',
    examkit: '<rect x="3" y="4" width="18" height="16" rx="2"/><path d="M8 9h8M8 13h5"/><circle cx="16" cy="15" r="2"/>',
    collage: '<rect x="3" y="3" width="8" height="10" rx="1"/><rect x="13" y="3" width="8" height="6" rx="1"/><rect x="13" y="11" width="8" height="10" rx="1"/><rect x="3" y="15" width="8" height="6" rx="1"/>',
    camera: '<path d="M23 19a2 2 0 0 1-2 2H3a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h4l2-3h6l2 3h4a2 2 0 0 1 2 2z"/><circle cx="12" cy="13" r="4"/>',
    share: '<circle cx="18" cy="5" r="3"/><circle cx="6" cy="12" r="3"/><circle cx="18" cy="19" r="3"/><line x1="8.59" y1="13.51" x2="15.42" y2="17.49"/><line x1="15.41" y1="6.51" x2="8.59" y2="10.49"/>',
    arrowright: '<line x1="5" y1="12" x2="19" y2="12"/><polyline points="12 5 19 12 12 19"/>',
    cleanmeta: '<path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/><path d="M9 12l2 2 4-4"/><line x1="3" y1="3" x2="21" y2="21"/>'
  };

  function svgIcon(key, size) {
    var s = size || 22;
    return '<svg width="' + s + '" height="' + s + '" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + (ICONS[key] || ICONS.unit) + '</svg>';
  }

  var CATEGORY_LABELS = {
    all: 'All Tools',
    image: 'Image',
    pdf: 'PDF',
    business: 'Business & Money',
    study: 'Study & Daily',
    utilities: 'Utilities'
  };

  var TOOLS = [
    { id: 'ai-metadata-remover', name: 'AI Label & Metadata Remover', cat: 'image', icon: 'cleanmeta', desc: 'Remove AI tags & EXIF metadata from photos.', instructions: 'Upload or paste a photo to strip hidden EXIF, XMP, IPTC, C2PA and AI tags on your device, then download a clean JPG, PNG or WebP.', keywords: 'ai label remover metadata exif xmp iptc c2pa content credentials instagram strip clean remove ai info photo' },
    { id: 'bg-remover', name: 'Remove Photo Background', cat: 'image', icon: 'bgremove', desc: 'Erase photo backgrounds to PNG or a new colour.', instructions: 'Upload or take a photo, let the on-device portrait model remove the background, pick transparent or a solid colour, then download or share. Works best on photos of people.', keywords: 'remove background eraser cutout transparent png portrait selfie mediapipe bg' },
    { id: 'image-compressor', name: 'Image Compressor', cat: 'image', icon: 'compress', desc: 'Shrink JPG, PNG or WebP images to a target KB.', instructions: 'Upload or drop an image, adjust quality or enter a target size in KB, then download or share the smaller file.', keywords: 'compress shrink reduce photo kb size optimize jpg png webp' },
    { id: 'image-resizer', name: 'Image Resizer & Cropper', cat: 'image', icon: 'crop', desc: 'Crop, rotate and resize photos to exact pixels.', instructions: 'Upload a photo, drag the crop box or pick a ratio, set output width and height, and download.', keywords: 'resize crop rotate flip pixels dimensions photo aspect ratio' },
    { id: 'image-converter', name: 'Image Format Converter', cat: 'image', icon: 'convert', desc: 'Convert between JPG, PNG and WebP offline.', instructions: 'Drop one or more images, choose the output format and quality, then download your converted files.', keywords: 'convert jpg jpeg png webp format transparent background' },
    { id: 'exam-photo-resizer', name: 'Exam Photo & Signature Resizer', cat: 'image', icon: 'exam', desc: 'Resize exam photos and signatures under max KB.', instructions: 'Pick an exam preset or enter custom pixels and max KB. Optionally add your name and date strip for exam forms.', keywords: 'exam form ssc upsc passport signature photo kb resize admit card' },
    { id: 'exam-form-kit', name: 'Exam Form Kit', cat: 'image', icon: 'examkit', desc: 'Guided steps for photo, sign, date and PDF.', instructions: 'Follow four simple steps to prepare your exam photo, signature, name and date strip, and a compressed supporting PDF.', keywords: 'exam form kit ssc upsc rrb ibps photo signature name date pdf wizard' },
    { id: 'photo-collage', name: 'Photo Collage Maker', cat: 'image', icon: 'collage', desc: 'Combine photos with layouts and crisp export.', instructions: 'Add two to nine photos, choose a layout, adjust spacing and background colour, then download a high-quality PNG or JPG.', keywords: 'photo collage maker grid layout frame combine pictures' },
    { id: 'passport-sheet', name: 'Passport Photo Sheet Maker', cat: 'image', icon: 'passport', desc: 'Arrange passport photos on a printable A4 page.', instructions: 'Upload a photo, choose photo size and copies per sheet, adjust framing, then download a printable A4 PNG or PDF.', keywords: 'passport photo sheet a4 print grid copies 35x45 2x2' },
    { id: 'photo-name-date', name: 'Photo Name and Date Stamp', cat: 'image', icon: 'namedate', desc: 'Add a white name and date strip below a photo.', instructions: 'Upload a photograph, enter your name and date, adjust strip settings or max file size in KB, then download.', keywords: 'photo name date stamp dop white strip exam form ssc upsc passport kb' },
    { id: 'watermark-tool', name: 'Watermark Photos & PDFs', cat: 'image', icon: 'watermark', desc: 'Stamp text or logo watermarks on files.', instructions: 'Upload a photo or PDF, choose a text or logo watermark, adjust size, opacity and angle, then download.', keywords: 'watermark photo image pdf stamp logo copyright text' },
    { id: 'signature-maker', name: 'Signature Maker', cat: 'image', icon: 'signature', desc: 'Draw a signature and save a transparent PNG.', instructions: 'Draw your signature using mouse, touch or stylus. Adjust ink colour and thickness, then download a transparent PNG or white JPG.', keywords: 'signature sign draw transparent png exam form document pad' },
    { id: 'bg-changer', name: 'Passport BG Colour Changer', cat: 'image', icon: 'bgchange', desc: 'Swap passport background with a touch-up brush.', instructions: 'Upload a portrait photo, pick a background colour (white, blue, grey or custom), adjust tolerance, and refine edges with the Erase or Restore brush.', keywords: 'passport photo background colour changer white blue remove erase brush' },
    { id: 'images-to-pdf', name: 'Images to PDF', cat: 'pdf', icon: 'imgpdf', desc: 'Combine photos into one ordered PDF file.', instructions: 'Add JPG, PNG or WebP images, arrange their order using arrows or drag, choose page settings and build your PDF.', keywords: 'image photo jpg png to pdf convert combine reorder pages' },
    { id: 'doc-scanner', name: 'Document Scanner', cat: 'pdf', icon: 'scanner', desc: 'Crop corners, straighten pages and save PDF.', instructions: 'Capture or upload pages, drag the four corners around the document, straighten and enhance each page, then save everything as one PDF.', keywords: 'document scanner camscan camera crop corners straighten enhance pdf' },
    { id: 'merge-pdf', name: 'Merge PDFs', cat: 'pdf', icon: 'merge', desc: 'Join multiple PDF files into one document.', instructions: 'Drop multiple PDF files, arrange the order you want, and click Merge PDFs to download one file.', keywords: 'merge combine join pdf documents pages' },
    { id: 'split-pdf', name: 'Split PDF / Extract Pages', cat: 'pdf', icon: 'split', desc: 'Extract selected pages or split a PDF.', instructions: 'Upload a PDF, view its total pages, and extract pages like 1, 3-5 or split into individual PDFs.', keywords: 'split extract pages remove pdf range separate' },
    { id: 'pdf-to-images', name: 'PDF to Images', cat: 'pdf', icon: 'pdfimg', desc: 'Turn PDF pages into PNG or JPG images.', instructions: 'Upload a PDF, choose PNG or JPG, pick page range and quality, then download single pages or all pages.', keywords: 'pdf to image jpg png extract convert pages render download' },
    { id: 'pdf-compressor', name: 'PDF Compressor', cat: 'pdf', icon: 'pdfcompress', desc: 'Compress PDFs to a target size in KB.', instructions: 'Upload a PDF and enter your target size in KB. If needed, pages are turned into compressed images to reach smaller sizes.', keywords: 'pdf compress compressor reduce shrink size kb target optimize exam upload' },
    { id: 'id-card-print', name: 'ID Card Print Layout', cat: 'pdf', icon: 'idcard', desc: 'Place front and back ID on A4 at exact size.', instructions: 'Upload the front and back of an ID card, adjust rotation or layout, and download a ready-to-print A4 PDF at exact card size (85.6 × 54 mm).', keywords: 'id card print layout a4 front back 85.6 54 mm aadhaar pan voter license pdf' },
    { id: 'invoice-maker', name: 'Bill & Invoice Maker', cat: 'business', icon: 'invoice', desc: 'Create itemized bills with tax and PDF export.', instructions: 'Enter your shop and customer details, add items with quantity and rate, and download a ready PDF invoice.', keywords: 'bill invoice receipt maker shopkeeper gst tax discount pdf' },
    { id: 'gst-calculator', name: 'GST Calculator', cat: 'business', icon: 'gst', desc: 'Add or remove GST with CGST and SGST split.', instructions: 'Choose Add GST or Remove GST, enter an amount, and pick or type your tax rate.', keywords: 'gst tax cgst sgst inclusive exclusive shopkeeper vat' },
    { id: 'emi-calculator', name: 'EMI Calculator', cat: 'business', icon: 'emi', desc: 'Plan loan EMI, total interest and chart.', instructions: 'Enter your loan amount, yearly interest rate and tenure to see monthly payments and a principal vs interest chart.', keywords: 'emi loan interest bank home car personal chart' },
    { id: 'sip-calculator', name: 'SIP Calculator', cat: 'business', icon: 'sip', desc: 'Estimate future mutual fund SIP value.', instructions: 'Adjust monthly investment, expected yearly return and duration to view an estimated projection.', keywords: 'sip mutual fund investment return estimate wealth compounding' },
    { id: 'percentage-calculator', name: 'Percentage & Discount Calculator', cat: 'business', icon: 'discount', desc: 'Find sale prices, savings and percent change.', instructions: 'Select a calculator mode, enter your numbers and view the answer instantly.', keywords: 'percentage discount sale off savings price change ratio' },
    { id: 'credit-ledger', name: 'Customer Credit Ledger', cat: 'business', icon: 'ledger', desc: 'Track credit, payments and PDF statements.', instructions: 'Add customers, record credit given or payments received, export PDF statements, and back up or restore your data from a file. Everything stays on your device.', keywords: 'ledger credit khata udhar shopkeeper customer balance payment statement pdf backup' },
    { id: 'resume-maker', name: 'Resume Maker', cat: 'study', icon: 'resume', desc: 'Build a clean resume and download as PDF.', instructions: 'Fill in your details, education, experience and skills. Watch the live preview update and download your PDF.', keywords: 'resume cv biodata job maker pdf preview' },
    { id: 'age-calculator', name: 'Age & Date Difference', cat: 'study', icon: 'calendar', desc: 'Find exact age and days between two dates.', instructions: 'Choose Exact Age or Date Difference, select your dates, and view the full breakdown.', keywords: 'age birthday dob date difference days months years' },
    { id: 'word-counter', name: 'Word Counter & Case Converter', cat: 'study', icon: 'text', desc: 'Count words and switch letter case fast.', instructions: 'Type or paste text to inspect live counts and convert between UPPERCASE, lowercase, Title Case and more.', keywords: 'word counter character sentence reading time uppercase lowercase title case' },
    { id: 'notes-todo', name: 'Notes & To-Do List', cat: 'study', icon: 'notes', desc: 'Save notes and to-dos on your device.', instructions: 'Switch between To-Do List and Quick Notes. Everything is saved automatically in your browser on this device.', keywords: 'notes todo checklist tasks reminder save offline local' },
    { id: 'pomodoro-timer', name: 'Pomodoro Study Timer', cat: 'study', icon: 'timer', desc: 'Focus timer with breaks and gentle chime.', instructions: 'Choose Focus, Short Break or Long Break (or custom minutes), then press Start to begin your session.', keywords: 'pomodoro study timer focus clock countdown break' },
    { id: 'image-ocr', name: 'Image to Text (OCR)', cat: 'study', icon: 'ocr', desc: 'Extract English and Hindi text from images.', instructions: 'Choose English, Hindi or both, upload an image with clear text, and copy or download the extracted text. You can save language packs for offline use.', keywords: 'ocr image to text extract hindi english scan screenshot photo' },
    { id: 'cgpa-calculator', name: 'Marks & CGPA Calculator', cat: 'study', icon: 'cgpa', desc: 'Calculate marks percentage and convert CGPA.', instructions: 'Enter subject marks to find total percentage and grade, or switch tabs to convert between CGPA and percentage with an editable formula.', keywords: 'marks percentage cgpa sgpa grade cbse exam student calculator' },
    { id: 'typing-test', name: 'Typing Speed Test', cat: 'study', icon: 'typing', desc: 'Check typing speed, accuracy and errors.', instructions: 'Choose duration and text style, click the box below and start typing. Your best WPM is saved on your device.', keywords: 'typing speed test wpm accuracy practice exam keyboard' },
    { id: 'qr-generator', name: 'QR Code Generator', cat: 'utilities', icon: 'qr', desc: 'Make QR codes for links, WiFi and UPI.', instructions: 'Pick a QR type, enter the details, pick size or colors, and download a crisp PNG image.', keywords: 'qr code generator link url wifi upi payment png download' },
    { id: 'qr-scanner', name: 'QR Code Scanner', cat: 'utilities', icon: 'qrscan', desc: 'Read QR codes from any uploaded image.', instructions: 'Upload or drop an image containing a QR code. It is decoded privately inside your browser.', keywords: 'qr code scanner read decode image photo upload' },
    { id: 'password-generator', name: 'Strong Password Generator', cat: 'utilities', icon: 'password', desc: 'Generate strong random passwords locally.', instructions: 'Choose password length and character types, then copy one or generate a set of five passwords.', keywords: 'password generator strong random secure key symbols' },
    { id: 'unit-converter', name: 'Unit Converter', cat: 'utilities', icon: 'unit', desc: 'Convert length, weight, data and more.', instructions: 'Select a category, enter a value, and convert instantly across every common unit.', keywords: 'unit converter length weight temperature area volume data speed time' }
  ];

  var TOOL_MAP = {};
  TOOLS.forEach(function (t) { TOOL_MAP[t.id] = t; });

  function escapeHtml(str) {
    return String(str == null ? '' : str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function formatBytes(bytes) {
    var b = Number(bytes) || 0;
    if (b < 1024) return b + ' B';
    if (b < 1024 * 1024) return (b / 1024).toFixed(1) + ' KB';
    return (b / (1024 * 1024)).toFixed(2) + ' MB';
  }

  function formatMoney(num, symbol) {
    var sym = symbol == null ? '₹' : symbol;
    var val = Number(num) || 0;
    var loc = sym === '₹' ? 'en-IN' : 'en-US';
    return sym + val.toLocaleString(loc, { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  }

  function formatNum(num, maxDec) {
    var val = Number(num);
    if (!isFinite(val)) return '0';
    return val.toLocaleString('en-US', { maximumFractionDigits: maxDec == null ? 4 : maxDec });
  }

  function readStore(key, fallback) {
    try {
      var raw = localStorage.getItem(key);
      return raw ? JSON.parse(raw) : fallback;
    } catch (e) {
      return fallback;
    }
  }

  function writeStore(key, value) {
    try {
      localStorage.setItem(key, JSON.stringify(value));
    } catch (e) {}
  }

  function downloadBlob(blob, filename) {
    var url = URL.createObjectURL(blob);
    var a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    setTimeout(function () {
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
    }, 500);
  }

  function canvasToBlob(canvas, mime, quality) {
    return new Promise(function (resolve, reject) {
      canvas.toBlob(function (blob) {
        if (blob) resolve(blob);
        else reject(new Error('Could not encode image.'));
      }, mime, quality);
    });
  }

  function loadImageFromFile(file) {
    return new Promise(function (resolve, reject) {
      if (!file || !/^image\//.test(file.type)) {
        reject(new Error('Please select a valid image file (JPG, PNG or WebP).'));
        return;
      }
      var url = URL.createObjectURL(file);
      var img = new Image();
      img.onload = function () {
        resolve({ img: img, url: url, width: img.naturalWidth, height: img.naturalHeight });
      };
      img.onerror = function () {
        URL.revokeObjectURL(url);
        reject(new Error('Could not read that image file. Try another photo.'));
      };
      img.src = url;
    });
  }

  function compressCanvasToTarget(canvas, mime, targetBytes, initialQuality) {
    var maxQ = initialQuality == null ? 0.92 : initialQuality;
    if (mime === 'image/png' || !targetBytes || targetBytes <= 0) {
      return canvasToBlob(canvas, mime, maxQ).then(function (blob) {
        return { blob: blob, quality: maxQ, scaled: false, width: canvas.width, height: canvas.height };
      });
    }
    function tryScale(workCanvas, scale) {
      var low = 0.08;
      var high = 0.96;
      var best = null;
      var iter = 0;
      function step() {
        var q = iter === 0 ? Math.min(0.96, maxQ) : (low + high) / 2;
        return canvasToBlob(workCanvas, mime, q).then(function (blob) {
          if (blob.size <= targetBytes) {
            best = { blob: blob, quality: q, scaled: scale < 1, width: workCanvas.width, height: workCanvas.height };
            low = q;
          } else {
            high = q;
          }
          iter += 1;
          if (iter < 8 && high - low > 0.02) return step();
          if (best) return best;
          if (scale > 0.25 && Math.max(workCanvas.width, workCanvas.height) > 200) {
            var nextScale = scale * 0.78;
            var sc = document.createElement('canvas');
            sc.width = Math.max(80, Math.round(canvas.width * nextScale));
            sc.height = Math.max(80, Math.round(canvas.height * nextScale));
            var ctx = sc.getContext('2d');
            ctx.fillStyle = '#ffffff';
            if (mime === 'image/jpeg') ctx.fillRect(0, 0, sc.width, sc.height);
            ctx.drawImage(canvas, 0, 0, sc.width, sc.height);
            return tryScale(sc, nextScale);
          }
          return { blob: blob, quality: q, scaled: scale < 1, width: workCanvas.width, height: workCanvas.height };
        });
      }
      return step();
    }
    return tryScale(canvas, 1);
  }

  function showAlert(msg, type) {
    var el = document.getElementById('tool-alert');
    if (!el) return;
    if (!msg) {
      el.hidden = true;
      el.textContent = '';
      el.className = 'tool-alert';
      return;
    }
    el.textContent = msg;
    el.className = 'tool-alert is-' + (type || 'error');
    el.hidden = false;
  }

  var toastTimer = null;
  function showToast(msg) {
    var el = document.getElementById('toast');
    if (!el) return;
    clearTimeout(toastTimer);
    if (!msg) {
      el.hidden = true;
      return;
    }
    el.textContent = msg;
    el.hidden = false;
    toastTimer = setTimeout(function () { el.hidden = true; }, 2600);
  }

  function copyText(text, successMsg) {
    if (!text) return Promise.resolve(false);
    if (navigator.clipboard && navigator.clipboard.writeText) {
      return navigator.clipboard.writeText(text).then(function () {
        showToast(successMsg || 'Copied to clipboard');
        return true;
      }).catch(function () {
        return fallbackCopy(text, successMsg);
      });
    }
    return Promise.resolve(fallbackCopy(text, successMsg));
  }

  function fallbackCopy(text, successMsg) {
    var ta = document.createElement('textarea');
    ta.value = text;
    ta.style.position = 'fixed';
    ta.style.opacity = '0';
    document.body.appendChild(ta);
    ta.select();
    var ok = false;
    try { ok = document.execCommand('copy'); } catch (e) {}
    document.body.removeChild(ta);
    if (ok) showToast(successMsg || 'Copied to clipboard');
    else showToast('Could not copy automatically. Select and copy manually.');
    return ok;
  }

  function shareLink(title, text, url) {
    var targetUrl = url || window.location.href;
    if (navigator.share) {
      return navigator.share({ title: title, text: text, url: targetUrl }).catch(function () {});
    }
    return copyText(targetUrl, 'Link copied to share');
  }

  // Share a generated file (Blob) using the device share menu, falling back to download
  function shareFile(blob, filename, title) {
    if (!blob) return Promise.resolve(false);
    var mime = blob.type || 'application/octet-stream';
    var fileObj = null;
    try {
      fileObj = new File([blob], filename, { type: mime });
    } catch (e) {}
    if (fileObj && navigator.share && navigator.canShare && navigator.canShare({ files: [fileObj] })) {
      return navigator.share({
        title: title || filename,
        files: [fileObj]
      }).then(function () {
        return true;
      }).catch(function (err) {
        if (err && err.name === 'AbortError') return false;
        downloadBlob(blob, filename);
        showToast('Downloaded ' + filename);
        return false;
      });
    }
    downloadBlob(blob, filename);
    showToast('Share not available — downloaded ' + filename);
    return Promise.resolve(false);
  }

  // In-memory tool-to-tool file handoff ("Continue with")
  var pendingHandoff = null;
  function handoffFile(targetToolId, blobOrFile, filename) {
    if (!blobOrFile || !TOOL_MAP[targetToolId]) return;
    var file = blobOrFile;
    if (!(blobOrFile instanceof File)) {
      try {
        file = new File([blobOrFile], filename || 'file', { type: blobOrFile.type || 'application/octet-stream' });
      } catch (e) {
        file = blobOrFile;
      }
    }
    pendingHandoff = { toolId: targetToolId, file: file, name: filename || file.name || 'file' };
    window.location.hash = '#' + targetToolId;
  }

  function peekHandoff(toolId) {
    return pendingHandoff && pendingHandoff.toolId === toolId ? pendingHandoff : null;
  }

  function consumeHandoff(toolId) {
    if (!pendingHandoff || pendingHandoff.toolId !== toolId) return null;
    var item = pendingHandoff;
    pendingHandoff = null;
    return item;
  }

  function renderContinueWith(targetEl, items, shareCfg) {
    if (!targetEl) return;
    var valid = (items || []).filter(function (it) { return it && it.toolId && TOOL_MAP[it.toolId] && typeof it.getFile === 'function'; });
    var hasShare = shareCfg && typeof shareCfg.getFile === 'function';
    if (!valid.length && !hasShare) {
      targetEl.innerHTML = '';
      targetEl.hidden = true;
      return;
    }
    var btns = '';
    if (hasShare) {
      btns += '<button type="button" class="handoff-btn" data-share-res="1">' + svgIcon('share', 14) + '<span>Share</span></button>';
    }
    valid.forEach(function (it, idx) {
      var label = it.label || TOOL_MAP[it.toolId].name;
      btns += '<button type="button" class="handoff-btn" data-handoff-idx="' + idx + '"><span>' + escapeHtml(label) + '</span>' + svgIcon('arrowright', 14) + '</button>';
    });
    targetEl.innerHTML =
      '<div class="result-handoff-bar">' +
        '<div class="result-handoff-label">Continue with</div>' +
        '<div class="result-handoff-btns">' + btns + '</div>' +
      '</div>';
    targetEl.hidden = false;

    if (hasShare) {
      var sb = targetEl.querySelector('[data-share-res]');
      if (sb) sb.addEventListener('click', function () {
        Promise.resolve(shareCfg.getFile()).then(function (res) {
          if (res && res.blob) shareFile(res.blob, res.name || 'kgt-file', res.title || 'KGT Studio Tools');
        });
      });
    }
    targetEl.querySelectorAll('[data-handoff-idx]').forEach(function (b) {
      b.addEventListener('click', function () {
        var item = valid[Number(b.getAttribute('data-handoff-idx'))];
        if (!item) return;
        Promise.resolve(item.getFile()).then(function (res) {
          if (res && res.blob) handoffFile(item.toolId, res.blob, res.name || 'file');
          else showAlert('Generate a result first before continuing.', 'warning');
        });
      });
    });
  }

  // Reusable Before & After Comparison Slider
  function renderCompareSlider(targetEl, beforeUrl, afterUrl, beforeLabel, afterLabel) {
    if (!targetEl || !beforeUrl || !afterUrl) return;
    targetEl.innerHTML =
      '<div class="compare-wrap">' +
        '<div class="compare-stage">' +
          '<img class="compare-img" src="' + escapeHtml(afterUrl) + '" alt="' + escapeHtml(afterLabel || 'After') + '" />' +
          '<div class="compare-overlay" style="clip-path: inset(0 50% 0 0);">' +
            '<img class="compare-img" src="' + escapeHtml(beforeUrl) + '" alt="' + escapeHtml(beforeLabel || 'Before') + '" />' +
          '</div>' +
          '<div class="compare-divider" style="left:50%;"><div class="compare-handle" aria-hidden="true">&#8596;</div></div>' +
          '<span class="compare-badge is-before">' + escapeHtml(beforeLabel || 'Before') + '</span>' +
          '<span class="compare-badge is-after">' + escapeHtml(afterLabel || 'After') + '</span>' +
          '<input type="range" class="compare-range" min="0" max="100" value="50" aria-label="Compare before and after" />' +
        '</div>' +
      '</div>';
    var range = targetEl.querySelector('.compare-range');
    var overlay = targetEl.querySelector('.compare-overlay');
    var divider = targetEl.querySelector('.compare-divider');
    range.addEventListener('input', function () {
      var val = Math.max(0, Math.min(100, Number(range.value)));
      overlay.style.clipPath = 'inset(0 ' + (100 - val) + '% 0 0)';
      divider.style.left = val + '%';
    });
  }

  // Active clipboard paste listener routed to whichever tool's dropzone is mounted
  var activePasteCallback = null;
  function registerPasteHandler(fn) {
    activePasteCallback = fn;
  }
  document.addEventListener('paste', function (e) {
    if (!activePasteCallback || !currentToolId) return;
    var items = e.clipboardData && e.clipboardData.items;
    if (!items || !items.length) return;
    var imgFiles = [];
    for (var i = 0; i < items.length; i++) {
      if (items[i].type && items[i].type.indexOf('image/') === 0) {
        var f = items[i].getAsFile();
        if (f) imgFiles.push(f);
      }
    }
    if (imgFiles.length) {
      e.preventDefault();
      showToast('Pasted image from clipboard');
      activePasteCallback(imgFiles);
    }
  });

  function prefersReducedMotion() {
    return !!(global.matchMedia && global.matchMedia('(prefers-reduced-motion: reduce)').matches);
  }

  function isTypingInField() {
    var ae = document.activeElement;
    if (!ae) return false;
    var tag = (ae.tagName || '').toUpperCase();
    if (tag === 'TEXTAREA') return true;
    if (tag === 'INPUT') {
      var t = String(ae.type || 'text').toLowerCase();
      return ['text', 'search', 'number', 'email', 'url', 'tel', 'password', 'date', 'time', 'datetime-local', 'month'].indexOf(t) >= 0;
    }
    return ae.isContentEditable === true;
  }

  function getSafeScrollBounds() {
    var header = document.getElementById('site-header');
    var headerH = header ? header.getBoundingClientRect().height : 56;
    var bottomNav = document.querySelector('.mobile-bottom-nav');
    var bottomH = 0;
    if (bottomNav && global.getComputedStyle(bottomNav).display !== 'none') {
      bottomH = bottomNav.getBoundingClientRect().height || 64;
    }
    return {
      top: Math.round(headerH + 16),
      bottom: Math.round(window.innerHeight - bottomH - 16)
    };
  }

  var activeScrollToken = 0;
  var activeScrollRetryTimer = null;

  function scrollToSection(elOrSelector, opts) {
    var options = opts || {};
    var el = typeof elOrSelector === 'string' ? document.querySelector(elOrSelector) : elOrSelector;
    if (!el || el.hidden) return;
    if (!options.force && isTypingInField()) return;

    var token = ++activeScrollToken;
    if (activeScrollRetryTimer) {
      clearTimeout(activeScrollRetryTimer);
      activeScrollRetryTimer = null;
    }

    function computeTarget(node) {
      var rect = node.getBoundingClientRect();
      if (rect.width === 0 && rect.height === 0) return null;
      var bounds = getSafeScrollBounds();
      var cs = global.getComputedStyle ? global.getComputedStyle(node) : null;
      var cssMarginTop = cs ? parseFloat(cs.scrollMarginTop) : 0;
      var topOffset = (cssMarginTop && cssMarginTop > bounds.top) ? Math.round(cssMarginTop) : bounds.top;
      return { rect: rect, topOffset: topOffset, bottomClear: bounds.bottom };
    }

    function performScroll(node, isRetry) {
      if (token !== activeScrollToken || !node || node.hidden || !document.body.contains(node)) return false;
      if (!options.force && isTypingInField()) return false;
      var info = computeTarget(node);
      if (!info) return false;
      var rect = info.rect;
      var minVis = Math.min(rect.height, 140);
      var alreadyVisible = rect.top >= info.topOffset && rect.top <= (info.bottomClear - minVis);
      if (!options.always && alreadyVisible) {
        return true;
      }
      if (isRetry && alreadyVisible) {
        return true;
      }
      var maxScroll = Math.max(0, document.documentElement.scrollHeight - window.innerHeight);
      var targetY = Math.max(0, Math.min(maxScroll, window.pageYOffset + rect.top - info.topOffset));
      var behavior = prefersReducedMotion() ? 'auto' : (options.behavior || 'smooth');
      try {
        window.scrollTo({ top: targetY, behavior: behavior });
      } catch (e) {
        window.scrollTo(0, targetY);
      }
      return true;
    }

    var raf = global.requestAnimationFrame || function (cb) { return setTimeout(cb, 16); };
    raf(function () {
      raf(function () {
        if (token !== activeScrollToken) return;
        var before = el.getBoundingClientRect();
        performScroll(el, false);
        if (options.retry !== false) {
          var delay = typeof options.retryDelay === 'number' ? options.retryDelay : 260;
          activeScrollRetryTimer = setTimeout(function () {
            activeScrollRetryTimer = null;
            if (token !== activeScrollToken || !el || el.hidden || !document.body.contains(el)) return;
            var after = el.getBoundingClientRect();
            var heightShifted = Math.abs(after.height - before.height) > 24;
            var bounds = getSafeScrollBounds();
            var stillOutOfView = after.top < bounds.top - 8 || after.top > bounds.bottom - Math.min(after.height, 140);
            if (heightShifted || stillOutOfView) {
              performScroll(el, true);
            }
          }, delay);
        }
      });
    });
  }

  function scrollToResult(el, opts) {
    scrollToSection(el, opts);
  }

  function wireDropzone(zoneEl, inputEl, onFiles, opts) {
    if (!zoneEl || !inputEl) return;
    var options = opts || {};
    var accept = (inputEl.getAttribute('accept') || '').toLowerCase();
    var isImageAccept = accept.indexOf('image') >= 0;

    zoneEl.addEventListener('click', function (e) {
      if (e.target.closest('.camera-btn') || e.target.closest('.upload-device-btn') || e.target === inputEl || e.target.getAttribute('data-cam-input') === '1') return;
      inputEl.click();
    });
    zoneEl.addEventListener('keydown', function (e) {
      if (e.target.closest && (e.target.closest('.camera-btn') || e.target.closest('.upload-device-btn'))) return;
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        inputEl.click();
      }
    });
    function dispatchFiles(fileList) {
      if (!fileList || !fileList.length) return;
      onFiles(fileList);
      if (options.scrollTarget) {
        var tgt = typeof options.scrollTarget === 'function' ? options.scrollTarget() : options.scrollTarget;
        if (tgt) scrollToSection(tgt);
      }
    }

    inputEl.addEventListener('change', function () {
      if (inputEl.files && inputEl.files.length) {
        dispatchFiles(Array.prototype.slice.call(inputEl.files));
      }
      inputEl.value = '';
    });

    // Explicit "Upload from your device" button (opens gallery/file picker reliably)
    var uploadBtn = zoneEl.querySelector('.upload-device-btn');
    if (uploadBtn) {
      uploadBtn.addEventListener('click', function (e) {
        e.stopPropagation();
        inputEl.click();
      });
    }

    // Camera input button (added inside makeDropzoneHtml for image dropzones)
    var camBtn = zoneEl.querySelector('.camera-btn');
    var camInput = zoneEl.querySelector('[data-cam-input="1"]');
    if (camBtn && camInput) {
      camBtn.addEventListener('click', function (e) {
        e.stopPropagation();
        camInput.click();
      });
      camInput.addEventListener('change', function () {
        if (camInput.files && camInput.files.length) {
          dispatchFiles(Array.prototype.slice.call(camInput.files));
        }
        camInput.value = '';
      });
    }

    ['dragenter', 'dragover'].forEach(function (evt) {
      zoneEl.addEventListener(evt, function (e) {
        e.preventDefault();
        zoneEl.classList.add('is-dragover');
      });
    });
    ['dragleave', 'drop'].forEach(function (evt) {
      zoneEl.addEventListener(evt, function (e) {
        e.preventDefault();
        zoneEl.classList.remove('is-dragover');
      });
    });
    zoneEl.addEventListener('drop', function (e) {
      if (e.dataTransfer && e.dataTransfer.files && e.dataTransfer.files.length) {
        dispatchFiles(Array.prototype.slice.call(e.dataTransfer.files));
      }
    });

    // Register clipboard paste handler for image dropzones (unless explicitly disabled)
    if (isImageAccept && options.paste !== false) {
      registerPasteHandler(dispatchFiles);
    }

    // Automatically consume any pending tool-to-tool handoff file targeting this tool
    if (options.acceptHandoff !== false && currentToolId) {
      var h = peekHandoff(currentToolId);
      if (h) {
        var fType = (h.file.type || '').toLowerCase();
        var wantsPdf = accept.indexOf('pdf') >= 0;
        var isPdf = fType === 'application/pdf' || /\.pdf$/i.test(h.name);
        var match = (isPdf && wantsPdf) || (!isPdf && isImageAccept);
        if (match) {
          var consumed = consumeHandoff(currentToolId);
          setTimeout(function () {
            showToast('Loaded ' + consumed.name);
            onFiles([consumed.file]);
          }, 40);
        }
      }
    }
  }

  function makeDropzoneHtml(id, title, sub, accept, multiple) {
    var isImg = String(accept || '').toLowerCase().indexOf('image') >= 0;
    var uploadIcon = '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="17 8 12 3 7 8"/><line x1="12" y1="3" x2="12" y2="15"/></svg>';
    return (
      '<div class="dropzone" id="' + id + '-zone" role="button" tabindex="0" aria-label="' + escapeHtml(title) + '">' +
        '<div class="dropzone-icon"><svg width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="17 8 12 3 7 8"/><line x1="12" y1="3" x2="12" y2="15"/></svg></div>' +
        '<p class="dropzone-title">' + escapeHtml(title) + '</p>' +
        '<p class="dropzone-sub">' + escapeHtml(sub) + '</p>' +
        '<div class="dropzone-actions">' +
          '<button type="button" class="upload-device-btn">' + uploadIcon + '<span>Upload from your device</span></button>' +
          (isImg
            ? '<button type="button" class="camera-btn">' + svgIcon('camera', 16) + '<span>Use camera</span></button>'
            : '') +
        '</div>' +
        (isImg
          ? '<p class="dropzone-paste-hint">Drag &amp; drop, browse, or paste an image (Ctrl+V)</p>' +
            '<input type="file" data-cam-input="1" accept="image/*" capture="environment" style="display:none" />'
          : '<p class="dropzone-paste-hint">Drag &amp; drop or choose ' + (multiple ? 'files' : 'a file') + ' from your device</p>') +
        '<input type="file" id="' + id + '-input" accept="' + escapeHtml(accept) + '"' + (multiple ? ' multiple' : '') + ' />' +
      '</div>'
    );
  }

  function renderDonutSvg(partA, partB, colorA, colorB, centerLabel, centerValue) {
    var total = Math.max(0.0001, (Number(partA) || 0) + (Number(partB) || 0));
    var pctA = Math.max(0, Math.min(1, (Number(partA) || 0) / total));
    var r = 74;
    var circ = 2 * Math.PI * r;
    var dashA = pctA * circ;
    var dashB = circ - dashA;
    return (
      '<div class="donut-wrap">' +
        '<svg viewBox="0 0 190 190" width="190" height="190" aria-hidden="true">' +
          '<circle cx="95" cy="95" r="' + r + '" fill="none" stroke="' + colorB + '" stroke-width="24" />' +
          '<circle cx="95" cy="95" r="' + r + '" fill="none" stroke="' + colorA + '" stroke-width="24" stroke-dasharray="' + dashA.toFixed(2) + ' ' + dashB.toFixed(2) + '" transform="rotate(-90 95 95)" />' +
        '</svg>' +
        '<div class="donut-center"><small>' + escapeHtml(centerLabel) + '</small><strong>' + escapeHtml(centerValue) + '</strong></div>' +
      '</div>'
    );
  }

  function ensureLib(name, label) {
    if (name === 'PDFLib' && global.PDFLib) return global.PDFLib;
    if (name === 'jspdf' && global.jspdf && global.jspdf.jsPDF) return global.jspdf.jsPDF;
    if (name === 'qrcode' && typeof global.qrcode === 'function') return global.qrcode;
    if (name === 'jsQR' && typeof global.jsQR === 'function') return global.jsQR;
    if (name === 'pdfjsLib' && global.pdfjsLib) return global.pdfjsLib;
    if (name === 'Tesseract' && global.Tesseract) return global.Tesseract;
    showAlert(label + ' library is not loaded yet. Check your internet connection once so it can be cached for offline use, then refresh.', 'error');
    return null;
  }

  function todayISO() {
    var d = new Date();
    var y = d.getFullYear();
    var m = String(d.getMonth() + 1).padStart(2, '0');
    var day = String(d.getDate()).padStart(2, '0');
    return y + '-' + m + '-' + day;
  }

  var RENDERERS = {};
  var activeCleanup = null;
  var currentToolId = null;

  global.__KGT_INTERNAL = {
    TOOLS: TOOLS,
    TOOL_MAP: TOOL_MAP,
    CATEGORY_LABELS: CATEGORY_LABELS,
    STORAGE_KEYS: STORAGE_KEYS,
    RENDERERS: RENDERERS,
    svgIcon: svgIcon,
    escapeHtml: escapeHtml,
    formatBytes: formatBytes,
    formatMoney: formatMoney,
    formatNum: formatNum,
    readStore: readStore,
    writeStore: writeStore,
    downloadBlob: downloadBlob,
    canvasToBlob: canvasToBlob,
    loadImageFromFile: loadImageFromFile,
    compressCanvasToTarget: compressCanvasToTarget,
    showAlert: showAlert,
    showToast: showToast,
    copyText: copyText,
    shareLink: shareLink,
    shareFile: shareFile,
    handoffFile: handoffFile,
    peekHandoff: peekHandoff,
    consumeHandoff: consumeHandoff,
    renderContinueWith: renderContinueWith,
    renderCompareSlider: renderCompareSlider,
    registerPasteHandler: registerPasteHandler,
    scrollToSection: scrollToSection,
    scrollToResult: scrollToResult,
    wireDropzone: wireDropzone,
    makeDropzoneHtml: makeDropzoneHtml,
    renderDonutSvg: renderDonutSvg,
    ensureLib: ensureLib,
    todayISO: todayISO,
    setCleanup: function (fn) { activeCleanup = fn; },
    getCleanup: function () { return activeCleanup; },
    getCurrentToolId: function () { return currentToolId; },
    setCurrentToolId: function (id) { currentToolId = id; }
  };
})(typeof window !== 'undefined' ? window : globalThis);

/* =========================================================================
 * 3. IMAGE TOOLS (1 - 5)
 * ========================================================================= */
(function (global) {
  'use strict';
  if (typeof document === 'undefined' || !global.__KGT_INTERNAL) return;
  var K = global.__KGT_INTERNAL;
  var R = K.RENDERERS;

  // 1. Image Compressor
  R['image-compressor'] = function (container) {
    var state = { file: null, imgObj: null, resultBlob: null, resultUrl: null };
    container.innerHTML =
      '<div class="stack">' +
        K.makeDropzoneHtml('ic', 'Drop an image here or tap to choose', 'Supports JPG, PNG and WebP. Processed locally on your device.', 'image/jpeg,image/png,image/webp', false) +
        '<div id="ic-controls" hidden>' +
          '<div class="form-grid cols-3">' +
            '<div class="field">' +
              '<label class="field-label" for="ic-format">Output format</label>' +
              '<select id="ic-format" class="select">' +
                '<option value="image/jpeg">JPG (smallest, photos)</option>' +
                '<option value="image/webp">WebP (modern, sharp)</option>' +
              '</select>' +
            '</div>' +
            '<div class="field">' +
              '<label class="field-label" for="ic-quality">Quality <span id="ic-quality-val" class="field-hint">80%</span></label>' +
              '<input type="range" id="ic-quality" class="range-input" min="10" max="100" value="80" />' +
            '</div>' +
            '<div class="field">' +
              '<label class="field-label" for="ic-target-kb">Target max KB <span class="field-hint">(optional)</span></label>' +
              '<input type="number" id="ic-target-kb" class="input input-mono" min="5" max="20000" placeholder="e.g. 100" />' +
            '</div>' +
          '</div>' +
          '<div class="btn-row" style="margin-top:12px">' +
            '<button type="button" class="btn btn-primary" id="ic-run-btn">Compress Image</button>' +
            '<button type="button" class="btn btn-secondary" id="ic-download-btn" disabled>Download Compressed</button>' +
          '</div>' +
          '<div class="stats-grid cols-3" id="ic-stats" style="margin-top:16px"></div>' +
          '<div id="ic-compare" style="margin-top:16px"></div>' +
          '<div id="ic-handoff" hidden></div>' +
          '<div class="preview-grid" style="margin-top:16px">' +
            '<div class="preview-box"><img id="ic-before-img" alt="Original image preview" /><span class="preview-caption" id="ic-before-cap">Original</span></div>' +
            '<div class="preview-box"><img id="ic-after-img" alt="Compressed image preview" /><span class="preview-caption" id="ic-after-cap">Compressed</span></div>' +
          '</div>' +
        '</div>' +
      '</div>';

    var controls = container.querySelector('#ic-controls');
    var fmtEl = container.querySelector('#ic-format');
    var qEl = container.querySelector('#ic-quality');
    var qVal = container.querySelector('#ic-quality-val');
    var targetEl = container.querySelector('#ic-target-kb');
    var runBtn = container.querySelector('#ic-run-btn');
    var dlBtn = container.querySelector('#ic-download-btn');
    var statsEl = container.querySelector('#ic-stats');
    var beforeImg = container.querySelector('#ic-before-img');
    var afterImg = container.querySelector('#ic-after-img');
    var beforeCap = container.querySelector('#ic-before-cap');
    var afterCap = container.querySelector('#ic-after-cap');

    function cleanupUrls() {
      if (state.imgObj && state.imgObj.url) URL.revokeObjectURL(state.imgObj.url);
      if (state.resultUrl) URL.revokeObjectURL(state.resultUrl);
      state.imgObj = null;
      state.resultUrl = null;
    }

    function runCompress() {
      if (!state.imgObj) return;
      K.showAlert('');
      var mime = fmtEl.value;
      var quality = Number(qEl.value) / 100;
      var targetKB = Number(targetEl.value);
      var targetBytes = targetKB > 0 ? targetKB * 1024 : 0;

      var canvas = document.createElement('canvas');
      canvas.width = state.imgObj.width;
      canvas.height = state.imgObj.height;
      var ctx = canvas.getContext('2d');
      if (mime === 'image/jpeg') {
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(0, 0, canvas.width, canvas.height);
      }
      ctx.drawImage(state.imgObj.img, 0, 0);

      runBtn.disabled = true;
      runBtn.textContent = 'Compressing...';
      K.compressCanvasToTarget(canvas, mime, targetBytes, quality).then(function (res) {
        if (state.resultUrl) URL.revokeObjectURL(state.resultUrl);
        state.resultBlob = res.blob;
        state.resultUrl = URL.createObjectURL(res.blob);
        afterImg.src = state.resultUrl;
        var savedBytes = state.file.size - res.blob.size;
        var pct = state.file.size > 0 ? Math.round((savedBytes / state.file.size) * 100) : 0;
        afterCap.textContent = 'Compressed: ' + K.formatBytes(res.blob.size) + ' (' + res.width + '×' + res.height + ')';
        statsEl.innerHTML =
          '<div class="stat-box"><div class="stat-label">Before size</div><div class="stat-value">' + K.formatBytes(state.file.size) + '</div><div class="stat-sub">' + state.imgObj.width + '×' + state.imgObj.height + ' px</div></div>' +
          '<div class="stat-box is-highlight"><div class="stat-label">After size</div><div class="stat-value">' + K.formatBytes(res.blob.size) + '</div><div class="stat-sub">' + res.width + '×' + res.height + ' px</div></div>' +
          '<div class="stat-box"><div class="stat-label">Size change</div><div class="stat-value">' + (savedBytes >= 0 ? '-' + pct + '%' : '+' + Math.abs(pct) + '%') + '</div><div class="stat-sub">' + (savedBytes >= 0 ? 'Saved ' + K.formatBytes(savedBytes) : 'Larger than original') + '</div></div>';
        dlBtn.disabled = false;
        var icExt = mime === 'image/webp' ? 'webp' : 'jpg';
        var icBase = (state.file && state.file.name ? state.file.name.replace(/\.[^.]+$/, '') : 'image');
        var icOutName = icBase + '-compressed.' + icExt;
        K.renderCompareSlider(container.querySelector('#ic-compare'), state.imgObj.url, state.resultUrl, 'Original', 'Compressed');
        var getIcFile = function () { return state.resultBlob ? { blob: state.resultBlob, name: icOutName, title: 'Compressed image' } : null; };
        K.renderContinueWith(container.querySelector('#ic-handoff'), [
          { toolId: 'photo-name-date', label: 'Name & Date', getFile: getIcFile },
          { toolId: 'exam-photo-resizer', label: 'Exam Photo', getFile: getIcFile },
          { toolId: 'images-to-pdf', label: 'Images to PDF', getFile: getIcFile },
          { toolId: 'watermark-tool', label: 'Watermark', getFile: getIcFile }
        ], { getFile: getIcFile });
        if (targetBytes > 0 && res.blob.size > targetBytes) {
          K.showAlert('Closest achievable size is ' + K.formatBytes(res.blob.size) + '. Try lowering dimensions or using a larger target KB.', 'warning');
        } else if (res.scaled) {
          K.showAlert('Image dimensions were gently reduced to fit under ' + targetKB + ' KB.', 'success');
        }
        K.scrollToSection(container.querySelector('#ic-compare'));
      }).catch(function (err) {
        K.showAlert(err.message || 'Could not compress image.', 'error');
      }).finally(function () {
        runBtn.disabled = false;
        runBtn.textContent = 'Compress Image';
      });
    }

    K.wireDropzone(container.querySelector('#ic-zone'), container.querySelector('#ic-input'), function (files) {
      K.showAlert('');
      controls.hidden = false;
      K.scrollToSection(controls);
      K.loadImageFromFile(files[0]).then(function (imgObj) {
        cleanupUrls();
        state.file = files[0];
        state.imgObj = imgObj;
        beforeImg.src = imgObj.url;
        beforeCap.textContent = 'Original: ' + K.formatBytes(files[0].size) + ' (' + imgObj.width + '×' + imgObj.height + ')';
        controls.hidden = false;
        runCompress();
      }).catch(function (err) {
        K.showAlert(err.message, 'error');
      });
    });

    qEl.addEventListener('input', function () { qVal.textContent = qEl.value + '%'; });
    qEl.addEventListener('change', runCompress);
    fmtEl.addEventListener('change', runCompress);
    runBtn.addEventListener('click', runCompress);
    dlBtn.addEventListener('click', function () {
      if (!state.resultBlob) return;
      var ext = fmtEl.value === 'image/webp' ? 'webp' : 'jpg';
      var base = (state.file && state.file.name ? state.file.name.replace(/\.[^.]+$/, '') : 'image');
      K.downloadBlob(state.resultBlob, base + '-compressed.' + ext);
    });
    K.setCleanup(cleanupUrls);
  };

  // 2. Image Resizer & Cropper (with interactive pointer/touch crop box)
  R['image-resizer'] = function (container) {
    var state = {
      file: null, imgObj: null, rotation: 0, flipH: false,
      ratio: 0, crop: { x: 0.1, y: 0.1, w: 0.8, h: 0.8 },
      dispW: 0, dispH: 0, workCanvas: null, resultBlob: null
    };
    container.innerHTML =
      '<div class="stack">' +
        K.makeDropzoneHtml('ir', 'Drop an image to crop and resize', 'Drag the crop box corners on phone or desktop. Supports JPG, PNG, WebP.', 'image/jpeg,image/png,image/webp', false) +
        '<div id="ir-controls" hidden>' +
          '<div class="split-layout wide-left">' +
            '<div class="stack">' +
              '<div class="preset-row" id="ir-ratios">' +
                '<button type="button" class="preset-btn is-active" data-ratio="0">Free</button>' +
                '<button type="button" class="preset-btn" data-ratio="1">1:1</button>' +
                '<button type="button" class="preset-btn" data-ratio="1.3333">4:3</button>' +
                '<button type="button" class="preset-btn" data-ratio="0.75">3:4</button>' +
                '<button type="button" class="preset-btn" data-ratio="1.7778">16:9</button>' +
                '<button type="button" class="preset-btn" data-ratio="0.7778">Passport 35:45</button>' +
              '</div>' +
              '<div class="preview-box" style="padding:10px">' +
                '<div class="crop-stage" id="ir-stage">' +
                  '<canvas id="ir-canvas"></canvas>' +
                  '<div class="crop-rect" id="ir-rect">' +
                    '<div class="crop-handle" data-dir="nw" aria-label="Resize top left"></div>' +
                    '<div class="crop-handle" data-dir="ne" aria-label="Resize top right"></div>' +
                    '<div class="crop-handle" data-dir="sw" aria-label="Resize bottom left"></div>' +
                    '<div class="crop-handle" data-dir="se" aria-label="Resize bottom right"></div>' +
                  '</div>' +
                '</div>' +
              '</div>' +
              '<div class="btn-row">' +
                '<button type="button" class="btn btn-secondary btn-sm" id="ir-rot-l">Rotate Left 90°</button>' +
                '<button type="button" class="btn btn-secondary btn-sm" id="ir-rot-r">Rotate Right 90°</button>' +
                '<button type="button" class="btn btn-secondary btn-sm" id="ir-flip">Flip Horizontal</button>' +
              '</div>' +
            '</div>' +
            '<div class="stack">' +
              '<div class="form-grid cols-2">' +
                '<div class="field"><label class="field-label" for="ir-w">Output Width (px)</label><input type="number" id="ir-w" class="input input-mono" min="16" max="8000" /></div>' +
                '<div class="field"><label class="field-label" for="ir-h">Output Height (px)</label><input type="number" id="ir-h" class="input input-mono" min="16" max="8000" /></div>' +
              '</div>' +
              '<label class="checkbox-row"><input type="checkbox" id="ir-lock" checked /> Keep crop aspect ratio</label>' +
              '<div class="form-grid cols-2">' +
                '<div class="field"><label class="field-label" for="ir-fmt">Format</label><select id="ir-fmt" class="select"><option value="image/jpeg">JPG</option><option value="image/png">PNG</option><option value="image/webp">WebP</option></select></div>' +
                '<div class="field"><label class="field-label" for="ir-q">Quality <span id="ir-q-val" class="field-hint">90%</span></label><input type="range" id="ir-q" class="range-input" min="20" max="100" value="90" /></div>' +
              '</div>' +
              '<div class="stat-box"><div class="stat-label">Selected crop area</div><div class="stat-value" id="ir-crop-info">—</div></div>' +
              '<div class="btn-row">' +
                '<button type="button" class="btn btn-primary btn-block" id="ir-download-btn">Crop, Resize &amp; Download</button>' +
              '</div>' +
            '</div>' +
          '</div>' +
        '</div>' +
      '</div>';

    var controls = container.querySelector('#ir-controls');
    var canvas = container.querySelector('#ir-canvas');
    var rectEl = container.querySelector('#ir-rect');
    var wEl = container.querySelector('#ir-w');
    var hEl = container.querySelector('#ir-h');
    var lockEl = container.querySelector('#ir-lock');
    var fmtEl = container.querySelector('#ir-fmt');
    var qEl = container.querySelector('#ir-q');
    var qVal = container.querySelector('#ir-q-val');
    var cropInfo = container.querySelector('#ir-crop-info');

    function rebuildSource() {
      if (!state.imgObj) return;
      var img = state.imgObj.img;
      var swapped = state.rotation % 180 !== 0;
      var sw = swapped ? img.naturalHeight : img.naturalWidth;
      var sh = swapped ? img.naturalWidth : img.naturalHeight;
      var wc = document.createElement('canvas');
      wc.width = sw;
      wc.height = sh;
      var wctx = wc.getContext('2d');
      wctx.translate(sw / 2, sh / 2);
      wctx.rotate(state.rotation * Math.PI / 180);
      if (state.flipH) wctx.scale(-1, 1);
      wctx.drawImage(img, -img.naturalWidth / 2, -img.naturalHeight / 2);
      state.workCanvas = wc;

      var maxW = Math.min(540, Math.max(240, (container.clientWidth || 500) - 48));
      var maxH = 380;
      var scale = Math.min(maxW / sw, maxH / sh, 1);
      canvas.width = Math.max(1, Math.round(sw * scale));
      canvas.height = Math.max(1, Math.round(sh * scale));
      canvas.getContext('2d').drawImage(wc, 0, 0, canvas.width, canvas.height);
      state.dispW = canvas.width;
      state.dispH = canvas.height;
      applyRatioReset();
    }

    function applyRatioReset() {
      if (!state.workCanvas) return;
      if (!state.ratio) {
        state.crop = { x: 0.05, y: 0.05, w: 0.9, h: 0.9 };
      } else {
        var imgRatio = state.workCanvas.width / state.workCanvas.height;
        var cw, ch;
        if (imgRatio > state.ratio) {
          ch = 0.86;
          cw = (ch * state.ratio) / imgRatio;
        } else {
          cw = 0.86;
          ch = (cw * imgRatio) / state.ratio;
        }
        state.crop = { x: (1 - cw) / 2, y: (1 - ch) / 2, w: cw, h: ch };
      }
      updateRectUI(true);
    }

    function updateRectUI(syncInputs) {
      if (!state.workCanvas) return;
      var c = state.crop;
      rectEl.style.left = (c.x * 100) + '%';
      rectEl.style.top = (c.y * 100) + '%';
      rectEl.style.width = (c.w * 100) + '%';
      rectEl.style.height = (c.h * 100) + '%';
      var pxW = Math.max(1, Math.round(c.w * state.workCanvas.width));
      var pxH = Math.max(1, Math.round(c.h * state.workCanvas.height));
      cropInfo.textContent = pxW + ' × ' + pxH + ' px';
      if (syncInputs) {
        wEl.value = pxW;
        hEl.value = pxH;
      }
    }

    // Drag & handle resize via Pointer Events
    var drag = null;
    rectEl.addEventListener('pointerdown', function (e) {
      e.preventDefault();
      var dir = e.target.getAttribute('data-dir') || 'move';
      rectEl.setPointerCapture(e.pointerId);
      drag = {
        dir: dir,
        startX: e.clientX,
        startY: e.clientY,
        orig: { x: state.crop.x, y: state.crop.y, w: state.crop.w, h: state.crop.h },
        bounds: canvas.getBoundingClientRect()
      };
    });
    rectEl.addEventListener('pointermove', function (e) {
      if (!drag || !drag.bounds.width || !drag.bounds.height) return;
      var dx = (e.clientX - drag.startX) / drag.bounds.width;
      var dy = (e.clientY - drag.startY) / drag.bounds.height;
      var o = drag.orig;
      var minS = 0.08;
      var x = o.x, y = o.y, w = o.w, h = o.h;
      if (drag.dir === 'move') {
        x = Math.max(0, Math.min(1 - w, o.x + dx));
        y = Math.max(0, Math.min(1 - h, o.y + dy));
      } else {
        if (drag.dir.indexOf('w') >= 0) {
          var nx = Math.max(0, Math.min(o.x + o.w - minS, o.x + dx));
          w = o.w + (o.x - nx);
          x = nx;
        }
        if (drag.dir.indexOf('e') >= 0) {
          w = Math.max(minS, Math.min(1 - o.x, o.w + dx));
        }
        if (drag.dir.indexOf('n') >= 0) {
          var ny = Math.max(0, Math.min(o.y + o.h - minS, o.y + dy));
          h = o.h + (o.y - ny);
          y = ny;
        }
        if (drag.dir.indexOf('s') >= 0) {
          h = Math.max(minS, Math.min(1 - o.y, o.h + dy));
        }
        if (state.ratio > 0 && state.workCanvas) {
          var imgR = state.workCanvas.width / state.workCanvas.height;
          var targetH = (w * imgR) / state.ratio;
          if (y + targetH <= 1 && targetH >= minS) {
            h = targetH;
          } else {
            h = Math.min(1 - y, Math.max(minS, targetH));
            w = (h * state.ratio) / imgR;
          }
          w = Math.min(1 - x, w);
        }
      }
      state.crop = { x: x, y: y, w: w, h: h };
      updateRectUI(true);
    });
    ['pointerup', 'pointercancel'].forEach(function (ev) {
      rectEl.addEventListener(ev, function () { drag = null; });
    });

    container.querySelector('#ir-ratios').addEventListener('click', function (e) {
      var btn = e.target.closest('.preset-btn');
      if (!btn) return;
      container.querySelectorAll('#ir-ratios .preset-btn').forEach(function (b) { b.classList.remove('is-active'); });
      btn.classList.add('is-active');
      state.ratio = Number(btn.getAttribute('data-ratio')) || 0;
      applyRatioReset();
    });

    container.querySelector('#ir-rot-l').addEventListener('click', function () { state.rotation = (state.rotation + 270) % 360; rebuildSource(); });
    container.querySelector('#ir-rot-r').addEventListener('click', function () { state.rotation = (state.rotation + 90) % 360; rebuildSource(); });
    container.querySelector('#ir-flip').addEventListener('click', function () { state.flipH = !state.flipH; rebuildSource(); });

    wEl.addEventListener('input', function () {
      if (!lockEl.checked || !state.workCanvas) return;
      var cr = (state.crop.w * state.workCanvas.width) / Math.max(1, state.crop.h * state.workCanvas.height);
      var w = Number(wEl.value);
      if (w > 0) hEl.value = Math.max(1, Math.round(w / cr));
    });
    hEl.addEventListener('input', function () {
      if (!lockEl.checked || !state.workCanvas) return;
      var cr = (state.crop.w * state.workCanvas.width) / Math.max(1, state.crop.h * state.workCanvas.height);
      var h = Number(hEl.value);
      if (h > 0) wEl.value = Math.max(1, Math.round(h * cr));
    });
    qEl.addEventListener('input', function () { qVal.textContent = qEl.value + '%'; });

    container.querySelector('#ir-download-btn').addEventListener('click', function () {
      if (!state.workCanvas) return;
      var outW = Math.round(Number(wEl.value));
      var outH = Math.round(Number(hEl.value));
      if (!outW || !outH || outW < 1 || outH < 1 || outW > 8000 || outH > 8000) {
        K.showAlert('Enter output width and height between 1 and 8000 pixels.', 'error');
        return;
      }
      K.showAlert('');
      var sx = state.crop.x * state.workCanvas.width;
      var sy = state.crop.y * state.workCanvas.height;
      var sw = state.crop.w * state.workCanvas.width;
      var sh = state.crop.h * state.workCanvas.height;
      var out = document.createElement('canvas');
      out.width = outW;
      out.height = outH;
      var octx = out.getContext('2d');
      var mime = fmtEl.value;
      if (mime === 'image/jpeg') {
        octx.fillStyle = '#ffffff';
        octx.fillRect(0, 0, outW, outH);
      }
      octx.drawImage(state.workCanvas, sx, sy, sw, sh, 0, 0, outW, outH);
      K.canvasToBlob(out, mime, Number(qEl.value) / 100).then(function (blob) {
        var ext = mime === 'image/png' ? 'png' : (mime === 'image/webp' ? 'webp' : 'jpg');
        var base = state.file.name.replace(/\.[^.]+$/, '');
        K.downloadBlob(blob, base + '-' + outW + 'x' + outH + '.' + ext);
        K.showToast('Saved ' + outW + '×' + outH + ' image (' + K.formatBytes(blob.size) + ')');
      }).catch(function (err) {
        K.showAlert(err.message, 'error');
      });
    });

    K.wireDropzone(container.querySelector('#ir-zone'), container.querySelector('#ir-input'), function (files) {
      K.showAlert('');
      controls.hidden = false;
      K.scrollToSection(controls);
      K.loadImageFromFile(files[0]).then(function (imgObj) {
        if (state.imgObj && state.imgObj.url) URL.revokeObjectURL(state.imgObj.url);
        state.file = files[0];
        state.imgObj = imgObj;
        state.rotation = 0;
        state.flipH = false;
        controls.hidden = false;
        rebuildSource();
        K.scrollToSection(controls);
      }).catch(function (err) {
        K.showAlert(err.message, 'error');
      });
    });

    K.setCleanup(function () {
      if (state.imgObj && state.imgObj.url) URL.revokeObjectURL(state.imgObj.url);
    });
  };

  // 3. Image Format Converter (JPG, PNG, WebP)
  R['image-converter'] = function (container) {
    var items = [];
    container.innerHTML =
      '<div class="stack">' +
        K.makeDropzoneHtml('cv', 'Drop one or more images to convert', 'Convert between JPG, PNG and WebP privately in your browser.', 'image/jpeg,image/png,image/webp,image/gif,image/bmp', true) +
        '<div class="form-grid cols-3">' +
          '<div class="field"><label class="field-label" for="cv-fmt">Convert to</label><select id="cv-fmt" class="select"><option value="image/jpeg">JPG (.jpg)</option><option value="image/png">PNG (.png)</option><option value="image/webp">WebP (.webp)</option></select></div>' +
          '<div class="field"><label class="field-label" for="cv-q">Quality <span id="cv-q-val" class="field-hint">90%</span></label><input type="range" id="cv-q" class="range-input" min="15" max="100" value="90" /></div>' +
          '<div class="field"><label class="field-label" for="cv-bg">JPG background color</label><input type="color" id="cv-bg" class="color-input" value="#ffffff" /></div>' +
        '</div>' +
        '<div class="btn-row">' +
          '<button type="button" class="btn btn-primary" id="cv-convert-btn" disabled>Convert All</button>' +
          '<button type="button" class="btn btn-secondary" id="cv-clear-btn" hidden>Clear List</button>' +
        '</div>' +
        '<div class="file-list" id="cv-list"></div>' +
      '</div>';

    var fmtEl = container.querySelector('#cv-fmt');
    var qEl = container.querySelector('#cv-q');
    var qVal = container.querySelector('#cv-q-val');
    var bgEl = container.querySelector('#cv-bg');
    var convertBtn = container.querySelector('#cv-convert-btn');
    var clearBtn = container.querySelector('#cv-clear-btn');
    var listEl = container.querySelector('#cv-list');

    function renderList() {
      convertBtn.disabled = items.length === 0;
      clearBtn.hidden = items.length === 0;
      if (!items.length) { listEl.innerHTML = ''; return; }
      listEl.innerHTML = items.map(function (it, idx) {
        return (
          '<div class="file-item">' +
            '<img class="file-thumb" src="' + it.thumb + '" alt="' + K.escapeHtml(it.file.name) + '" />' +
            '<div class="file-info">' +
              '<div class="file-name">' + K.escapeHtml(it.file.name) + '</div>' +
              '<div class="file-meta">' + K.formatBytes(it.file.size) + (it.outBlob ? ' &rarr; ' + K.formatBytes(it.outBlob.size) + ' (.' + it.outExt + ')' : ' &middot; Ready') + '</div>' +
            '</div>' +
            '<div class="file-actions">' +
              (it.outBlob ? '<button type="button" class="btn btn-primary btn-sm" data-dl="' + idx + '">Download</button>' : '') +
              '<button type="button" class="mini-btn is-danger" data-rm="' + idx + '" aria-label="Remove file">&times;</button>' +
            '</div>' +
          '</div>'
        );
      }).join('');
    }

    function revokeAll() {
      items.forEach(function (it) {
        if (it.thumb) URL.revokeObjectURL(it.thumb);
      });
      items = [];
    }

    K.wireDropzone(container.querySelector('#cv-zone'), container.querySelector('#cv-input'), function (files) {
      K.showAlert('');
      var added = 0;
      K.scrollToSection(listEl);
      Promise.all(files.map(function (f) {
        return K.loadImageFromFile(f).then(function (imgObj) {
          items.push({ file: f, imgObj: imgObj, thumb: imgObj.url, outBlob: null, outExt: '' });
          added++;
        }).catch(function () {});
      })).then(function () {
        if (added === 0) K.showAlert('No supported image files were added. Choose JPG, PNG or WebP.', 'error');
        renderList();
        if (added > 0) K.scrollToSection(listEl, { always: true });
      });
    });

    qEl.addEventListener('input', function () { qVal.textContent = qEl.value + '%'; });
    clearBtn.addEventListener('click', function () { revokeAll(); renderList(); });

    listEl.addEventListener('click', function (e) {
      var dl = e.target.closest('[data-dl]');
      var rm = e.target.closest('[data-rm]');
      if (dl) {
        var item = items[Number(dl.getAttribute('data-dl'))];
        if (item && item.outBlob) {
          K.downloadBlob(item.outBlob, item.file.name.replace(/\.[^.]+$/, '') + '.' + item.outExt);
        }
      } else if (rm) {
        var idx = Number(rm.getAttribute('data-rm'));
        if (items[idx]) URL.revokeObjectURL(items[idx].thumb);
        items.splice(idx, 1);
        renderList();
      }
    });

    convertBtn.addEventListener('click', function () {
      if (!items.length) return;
      K.showAlert('');
      var mime = fmtEl.value;
      var ext = mime === 'image/png' ? 'png' : (mime === 'image/webp' ? 'webp' : 'jpg');
      var q = Number(qEl.value) / 100;
      var bg = bgEl.value;
      convertBtn.disabled = true;
      convertBtn.textContent = 'Converting...';
      Promise.all(items.map(function (it) {
        var c = document.createElement('canvas');
        c.width = it.imgObj.width;
        c.height = it.imgObj.height;
        var ctx = c.getContext('2d');
        if (mime === 'image/jpeg') {
          ctx.fillStyle = bg;
          ctx.fillRect(0, 0, c.width, c.height);
        }
        ctx.drawImage(it.imgObj.img, 0, 0);
        return K.canvasToBlob(c, mime, q).then(function (blob) {
          it.outBlob = blob;
          it.outExt = ext;
        });
      })).then(function () {
        renderList();
        K.showAlert('Converted ' + items.length + ' image(s) to ' + ext.toUpperCase() + '. Tap Download on each file.', 'success');
        K.scrollToSection(listEl);
      }).catch(function (err) {
        K.showAlert(err.message || 'Conversion failed.', 'error');
      }).finally(function () {
        convertBtn.disabled = false;
        convertBtn.textContent = 'Convert All';
      });
    });
    K.setCleanup(revokeAll);
  };

  // 4. Exam Form Photo & Signature Resizer
  R['exam-photo-resizer'] = function (container) {
    var state = { file: null, imgObj: null, resultBlob: null, resultUrl: null };
    container.innerHTML =
      '<div class="stack">' +
        '<div class="preset-row" id="ep-presets">' +
          '<button type="button" class="preset-btn is-active" data-w="200" data-h="230" data-kb="50">SSC / UPSC Photo (200×230, 50 KB)</button>' +
          '<button type="button" class="preset-btn" data-w="413" data-h="531" data-kb="100">Passport Photo (413×531, 100 KB)</button>' +
          '<button type="button" class="preset-btn" data-w="140" data-h="60" data-kb="20">Signature (140×60, 20 KB)</button>' +
          '<button type="button" class="preset-btn" data-w="240" data-h="80" data-kb="30">Exam Signature (240×80, 30 KB)</button>' +
        '</div>' +
        K.makeDropzoneHtml('ep', 'Drop photo or signature here', 'Resize to exact dimensions and keep strictly under the required KB limit.', 'image/jpeg,image/png,image/webp', false) +
        '<div class="form-grid cols-4">' +
          '<div class="field"><label class="field-label" for="ep-w">Width (px)</label><input type="number" id="ep-w" class="input input-mono" value="200" min="30" max="4000" /></div>' +
          '<div class="field"><label class="field-label" for="ep-h">Height (px)</label><input type="number" id="ep-h" class="input input-mono" value="230" min="30" max="4000" /></div>' +
          '<div class="field"><label class="field-label" for="ep-kb">Max size (KB)</label><input type="number" id="ep-kb" class="input input-mono" value="50" min="5" max="5000" /></div>' +
          '<div class="field"><label class="field-label" for="ep-fit">Fit mode</label><select id="ep-fit" class="select"><option value="cover">Fill frame (crop)</option><option value="contain">Fit all (white bg)</option></select></div>' +
        '</div>' +
        '<div class="form-grid cols-2">' +
          '<div class="field"><label class="field-label" for="ep-name">Name strip <span class="field-hint">(optional)</span></label><input type="text" id="ep-name" class="input" placeholder="e.g. RAHUL SHARMA" /></div>' +
          '<div class="field"><label class="field-label" for="ep-date">Date on photo <span class="field-hint">(optional)</span></label><input type="text" id="ep-date" class="input" placeholder="e.g. DOP: 28-12-2026" /></div>' +
        '</div>' +
        '<div class="btn-row">' +
          '<button type="button" class="btn btn-primary" id="ep-run-btn" disabled>Generate Exam Image</button>' +
          '<button type="button" class="btn btn-secondary" id="ep-dl-btn" disabled>Download JPG</button>' +
        '</div>' +
        '<div id="ep-result" hidden>' +
          '<div class="preview-box">' +
            '<img id="ep-preview" alt="Resized exam photo preview" />' +
            '<span class="preview-caption" id="ep-cap"></span>' +
          '</div>' +
        '</div>' +
      '</div>';

    var wEl = container.querySelector('#ep-w');
    var hEl = container.querySelector('#ep-h');
    var kbEl = container.querySelector('#ep-kb');
    var fitEl = container.querySelector('#ep-fit');
    var nameEl = container.querySelector('#ep-name');
    var dateEl = container.querySelector('#ep-date');
    var runBtn = container.querySelector('#ep-run-btn');
    var dlBtn = container.querySelector('#ep-dl-btn');
    var resultWrap = container.querySelector('#ep-result');
    var preview = container.querySelector('#ep-preview');
    var cap = container.querySelector('#ep-cap');

    function generate() {
      if (!state.imgObj) return;
      var w = Math.round(Number(wEl.value));
      var h = Math.round(Number(hEl.value));
      var maxKB = Number(kbEl.value);
      if (!w || !h || w < 30 || h < 30 || w > 4000 || h > 4000) {
        K.showAlert('Enter width and height between 30 and 4000 px.', 'error');
        return;
      }
      if (!maxKB || maxKB < 5) {
        K.showAlert('Enter a maximum file size of at least 5 KB.', 'error');
        return;
      }
      K.showAlert('');
      var canvas = document.createElement('canvas');
      canvas.width = w;
      canvas.height = h;
      var ctx = canvas.getContext('2d');
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(0, 0, w, h);

      var nameTxt = nameEl.value.trim();
      var dateTxt = dateEl.value.trim();
      var stripH = (nameTxt || dateTxt) ? Math.max(24, Math.round(h * (nameTxt && dateTxt ? 0.2 : 0.13))) : 0;
      var drawH = h - stripH;

      var iw = state.imgObj.width;
      var ih = state.imgObj.height;
      if (fitEl.value === 'cover') {
        var scale = Math.max(w / iw, drawH / ih);
        var dw = iw * scale, dh = ih * scale;
        ctx.drawImage(state.imgObj.img, (w - dw) / 2, (drawH - dh) / 2, dw, dh);
      } else {
        var scaleC = Math.min(w / iw, drawH / ih);
        var cw = iw * scaleC, ch = ih * scaleC;
        ctx.drawImage(state.imgObj.img, (w - cw) / 2, (drawH - ch) / 2, cw, ch);
      }

      if (stripH > 0) {
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(0, drawH, w, stripH);
        ctx.fillStyle = '#0f172a';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        var fontSize = Math.max(9, Math.min(18, Math.round(stripH * (nameTxt && dateTxt ? 0.34 : 0.48))));
        ctx.font = '700 ' + fontSize + 'px Arial, sans-serif';
        if (nameTxt && dateTxt) {
          ctx.fillText(nameTxt, w / 2, drawH + stripH * 0.34, w - 8);
          ctx.font = '600 ' + Math.max(8, Math.round(fontSize * 0.9)) + 'px Arial, sans-serif';
          ctx.fillText(dateTxt, w / 2, drawH + stripH * 0.72, w - 8);
        } else {
          ctx.fillText(nameTxt || dateTxt, w / 2, drawH + stripH / 2, w - 8);
        }
      }

      K.compressCanvasToTarget(canvas, 'image/jpeg', maxKB * 1024, 0.94).then(function (res) {
        if (state.resultUrl) URL.revokeObjectURL(state.resultUrl);
        state.resultBlob = res.blob;
        state.resultUrl = URL.createObjectURL(res.blob);
        preview.src = state.resultUrl;
        resultWrap.hidden = false;
        dlBtn.disabled = false;
        var ok = res.blob.size <= maxKB * 1024;
        cap.textContent = res.width + '×' + res.height + ' px · ' + K.formatBytes(res.blob.size) + (ok ? ' (fits under ' + maxKB + ' KB)' : ' (over ' + maxKB + ' KB)');
        var epHandoff = container.querySelector('#ep-handoff');
        if (!epHandoff) {
          epHandoff = document.createElement('div');
          epHandoff.id = 'ep-handoff';
          resultWrap.appendChild(epHandoff);
        }
        var getEpFile = function () { return state.resultBlob ? { blob: state.resultBlob, name: 'exam-photo-' + wEl.value + 'x' + hEl.value + '.jpg', title: 'Exam photo' } : null; };
        K.renderContinueWith(epHandoff, [
          { toolId: 'photo-name-date', label: 'Name & Date', getFile: getEpFile },
          { toolId: 'passport-sheet', label: 'Passport Sheet', getFile: getEpFile },
          { toolId: 'images-to-pdf', label: 'Images to PDF', getFile: getEpFile }
        ], { getFile: getEpFile });
        K.showAlert(ok ? 'Ready! File is ' + K.formatBytes(res.blob.size) + ' and fits under ' + maxKB + ' KB.' : 'Could not fit below ' + maxKB + ' KB. Increase the KB limit slightly.', ok ? 'success' : 'warning');
        K.scrollToSection(resultWrap);
      }).catch(function (err) {
        K.showAlert(err.message, 'error');
      });
    }

    container.querySelector('#ep-presets').addEventListener('click', function (e) {
      var btn = e.target.closest('.preset-btn');
      if (!btn) return;
      container.querySelectorAll('#ep-presets .preset-btn').forEach(function (b) { b.classList.remove('is-active'); });
      btn.classList.add('is-active');
      wEl.value = btn.getAttribute('data-w');
      hEl.value = btn.getAttribute('data-h');
      kbEl.value = btn.getAttribute('data-kb');
      if (state.imgObj) generate();
    });

    K.wireDropzone(container.querySelector('#ep-zone'), container.querySelector('#ep-input'), function (files) {
      resultWrap.hidden = false;
      K.scrollToSection(resultWrap);
      K.loadImageFromFile(files[0]).then(function (imgObj) {
        if (state.imgObj && state.imgObj.url) URL.revokeObjectURL(state.imgObj.url);
        state.file = files[0];
        state.imgObj = imgObj;
        runBtn.disabled = false;
        generate();
      }).catch(function (err) {
        K.showAlert(err.message, 'error');
      });
    });

    runBtn.addEventListener('click', generate);
    dlBtn.addEventListener('click', function () {
      if (!state.resultBlob) return;
      K.downloadBlob(state.resultBlob, 'exam-photo-' + wEl.value + 'x' + hEl.value + '.jpg');
    });
    K.setCleanup(function () {
      if (state.imgObj && state.imgObj.url) URL.revokeObjectURL(state.imgObj.url);
      if (state.resultUrl) URL.revokeObjectURL(state.resultUrl);
    });
  };

  // 5. Passport Photo Sheet Maker (A4 printable grid)
  R['passport-sheet'] = function (container) {
    var state = { imgObj: null };
    var A4_W = 2480, A4_H = 3508; // 300 DPI A4
    var MM_TO_PX = 300 / 25.4;

    container.innerHTML =
      '<div class="split-layout wide-right">' +
        '<div class="stack">' +
          K.makeDropzoneHtml('ps', 'Drop passport photo here', 'Builds a 300 DPI A4 sheet ready to print at home or a photo shop.', 'image/jpeg,image/png,image/webp', false) +
          '<div class="form-grid cols-2">' +
            '<div class="field"><label class="field-label" for="ps-size">Photo size</label>' +
              '<select id="ps-size" class="select">' +
                '<option value="35x45">35×45 mm (India / EU / UK)</option>' +
                '<option value="50.8x50.8">2×2 inch (US / Visa)</option>' +
                '<option value="30x40">30×40 mm (Small)</option>' +
              '</select>' +
            '</div>' +
            '<div class="field"><label class="field-label" for="ps-copies">Copies on A4</label>' +
              '<select id="ps-copies" class="select">' +
                '<option value="auto">Auto fill page</option>' +
                '<option value="4">4 copies</option>' +
                '<option value="6">6 copies</option>' +
                '<option value="8" selected>8 copies</option>' +
                '<option value="12">12 copies</option>' +
                '<option value="16">16 copies</option>' +
                '<option value="20">20 copies</option>' +
                '<option value="25">25 copies</option>' +
                '<option value="30">30 copies</option>' +
              '</select>' +
            '</div>' +
          '</div>' +
          '<div class="form-grid cols-2">' +
            '<div class="field"><label class="field-label" for="ps-zoom">Zoom <span id="ps-zoom-val" class="field-hint">100%</span></label><input type="range" id="ps-zoom" class="range-input" min="100" max="200" value="100" /></div>' +
            '<div class="field"><label class="field-label" for="ps-oy">Vertical position</label><input type="range" id="ps-oy" class="range-input" min="-50" max="50" value="0" /></div>' +
          '</div>' +
          '<div class="form-grid cols-2">' +
            '<div class="field"><label class="field-label" for="ps-bg">Background tint</label><input type="color" id="ps-bg" class="color-input" value="#ffffff" /></div>' +
            '<div class="field" style="justify-content:flex-end"><label class="checkbox-row"><input type="checkbox" id="ps-borders" checked /> Show cut lines</label></div>' +
          '</div>' +
          '<div class="btn-row">' +
            '<button type="button" class="btn btn-primary" id="ps-dl-png" disabled>Download A4 PNG</button>' +
            '<button type="button" class="btn btn-secondary" id="ps-dl-pdf" disabled>Download A4 PDF</button>' +
          '</div>' +
        '</div>' +
        '<div class="preview-box">' +
          '<canvas id="ps-canvas" width="496" height="702" style="box-shadow:0 4px 18px rgba(0,0,0,0.12)"></canvas>' +
          '<span class="preview-caption" id="ps-cap">Upload a photo to preview your printable A4 sheet.</span>' +
        '</div>' +
      '</div>';

    var sizeEl = container.querySelector('#ps-size');
    var copiesEl = container.querySelector('#ps-copies');
    var zoomEl = container.querySelector('#ps-zoom');
    var zoomVal = container.querySelector('#ps-zoom-val');
    var oyEl = container.querySelector('#ps-oy');
    var bgEl = container.querySelector('#ps-bg');
    var borderEl = container.querySelector('#ps-borders');
    var previewCanvas = container.querySelector('#ps-canvas');
    var cap = container.querySelector('#ps-cap');
    var pngBtn = container.querySelector('#ps-dl-png');
    var pdfBtn = container.querySelector('#ps-dl-pdf');

    function drawSheet(targetCanvas, scaleFactor) {
      var cw = Math.round(A4_W * scaleFactor);
      var ch = Math.round(A4_H * scaleFactor);
      targetCanvas.width = cw;
      targetCanvas.height = ch;
      var ctx = targetCanvas.getContext('2d');
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(0, 0, cw, ch);
      if (!state.imgObj) return 0;

      var dims = sizeEl.value.split('x').map(Number);
      var pw = dims[0] * MM_TO_PX * scaleFactor;
      var ph = dims[1] * MM_TO_PX * scaleFactor;
      var margin = 10 * MM_TO_PX * scaleFactor;
      var gap = 4 * MM_TO_PX * scaleFactor;

      var maxCols = Math.max(1, Math.floor((cw - margin * 2 + gap) / (pw + gap)));
      var maxRows = Math.max(1, Math.floor((ch - margin * 2 + gap) / (ph + gap)));
      var maxCopies = maxCols * maxRows;
      var requested = copiesEl.value === 'auto' ? maxCopies : Math.min(maxCopies, Number(copiesEl.value));

      var img = state.imgObj.img;
      var zoom = Number(zoomEl.value) / 100;
      var oyPct = Number(oyEl.value) / 100;
      var bg = bgEl.value;
      var drawBorders = borderEl.checked;

      var placed = 0;
      for (var r = 0; r < maxRows && placed < requested; r++) {
        for (var c = 0; c < maxCols && placed < requested; c++) {
          var x = margin + c * (pw + gap);
          var y = margin + r * (ph + gap);
          ctx.save();
          ctx.fillStyle = bg;
          ctx.fillRect(x, y, pw, ph);
          ctx.beginPath();
          ctx.rect(x, y, pw, ph);
          ctx.clip();

          var scale = Math.max(pw / img.naturalWidth, ph / img.naturalHeight) * zoom;
          var dw = img.naturalWidth * scale;
          var dh = img.naturalHeight * scale;
          var ix = x + (pw - dw) / 2;
          var iy = y + (ph - dh) / 2 + oyPct * (ph * 0.4);
          ctx.drawImage(img, ix, iy, dw, dh);
          ctx.restore();

          if (drawBorders) {
            ctx.strokeStyle = '#64748b';
            ctx.lineWidth = Math.max(1, 1.5 * scaleFactor);
            ctx.strokeRect(x, y, pw, ph);
          }
          placed++;
        }
      }
      return placed;
    }

    function refreshPreview() {
      zoomVal.textContent = zoomEl.value + '%';
      var placed = drawSheet(previewCanvas, 0.22);
      if (state.imgObj) {
        cap.textContent = placed + ' photos arranged on A4 (210×297 mm, 300 DPI export).';
      }
    }

    K.wireDropzone(container.querySelector('#ps-zone'), container.querySelector('#ps-input'), function (files) {
      K.scrollToSection(previewCanvas);
      K.loadImageFromFile(files[0]).then(function (imgObj) {
        if (state.imgObj && state.imgObj.url) URL.revokeObjectURL(state.imgObj.url);
        state.imgObj = imgObj;
        pngBtn.disabled = false;
        pdfBtn.disabled = false;
        refreshPreview();
        K.scrollToSection(previewCanvas);
      }).catch(function (err) {
        K.showAlert(err.message, 'error');
      });
    });

    [sizeEl, copiesEl, zoomEl, oyEl, bgEl, borderEl].forEach(function (el) {
      el.addEventListener('input', refreshPreview);
      el.addEventListener('change', refreshPreview);
    });

    pngBtn.addEventListener('click', function () {
      if (!state.imgObj) return;
      var hi = document.createElement('canvas');
      drawSheet(hi, 1);
      K.canvasToBlob(hi, 'image/png', 1).then(function (blob) {
        K.downloadBlob(blob, 'passport-photo-sheet-a4.png');
        K.showToast('A4 PNG sheet downloaded');
      });
    });

    pdfBtn.addEventListener('click', function () {
      if (!state.imgObj) return;
      var jsPDF = K.ensureLib('jspdf', 'PDF generator');
      if (!jsPDF) return;
      var hi = document.createElement('canvas');
      drawSheet(hi, 0.8);
      var dataUrl = hi.toDataURL('image/jpeg', 0.94);
      var doc = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' });
      doc.addImage(dataUrl, 'JPEG', 0, 0, 210, 297);
      doc.save('passport-photo-sheet-a4.pdf');
      K.showToast('A4 PDF sheet downloaded');
    });

    K.setCleanup(function () {
      if (state.imgObj && state.imgObj.url) URL.revokeObjectURL(state.imgObj.url);
    });
  };
})(typeof window !== 'undefined' ? window : globalThis);

/* =========================================================================
 * 4. PDF TOOLS (6 - 8)
 * ========================================================================= */
(function (global) {
  'use strict';
  if (typeof document === 'undefined' || !global.__KGT_INTERNAL) return;
  var K = global.__KGT_INTERNAL;
  var R = K.RENDERERS;
  var C = global.KGT_CORE;

  // 6. Images to PDF with reordering
  R['images-to-pdf'] = function (container) {
    var items = [];
    var dragIdx = -1;
    container.innerHTML =
      '<div class="stack">' +
        K.makeDropzoneHtml('i2p', 'Drop images to combine into PDF', 'Supports JPG, PNG and WebP. Use arrows or drag items to reorder pages.', 'image/jpeg,image/png,image/webp', true) +
        '<div class="form-grid cols-3">' +
          '<div class="field"><label class="field-label" for="i2p-size">Page size</label><select id="i2p-size" class="select"><option value="a4">A4 (210×297 mm)</option><option value="letter">Letter (8.5×11 in)</option><option value="fit">Fit to each image</option></select></div>' +
          '<div class="field"><label class="field-label" for="i2p-orient">Orientation</label><select id="i2p-orient" class="select"><option value="portrait">Portrait</option><option value="landscape">Landscape</option></select></div>' +
          '<div class="field"><label class="field-label" for="i2p-margin">Margin</label><select id="i2p-margin" class="select"><option value="18">Small (6 mm)</option><option value="0">No margin</option><option value="36">Normal (12 mm)</option></select></div>' +
        '</div>' +
        '<div class="file-list" id="i2p-list"></div>' +
        '<div class="btn-row">' +
          '<button type="button" class="btn btn-primary" id="i2p-build-btn" disabled>Create &amp; Download PDF</button>' +
          '<button type="button" class="btn btn-secondary" id="i2p-clear-btn" hidden>Clear All</button>' +
        '</div>' +
      '</div>';

    var listEl = container.querySelector('#i2p-list');
    var buildBtn = container.querySelector('#i2p-build-btn');
    var clearBtn = container.querySelector('#i2p-clear-btn');

    function renderList() {
      buildBtn.disabled = items.length === 0;
      clearBtn.hidden = items.length === 0;
      listEl.innerHTML = items.map(function (it, idx) {
        return (
          '<div class="file-item" draggable="true" data-idx="' + idx + '">' +
            '<img class="file-thumb" src="' + it.url + '" alt="' + K.escapeHtml(it.file.name) + '" />' +
            '<div class="file-info">' +
              '<div class="file-name">' + (idx + 1) + '. ' + K.escapeHtml(it.file.name) + '</div>' +
              '<div class="file-meta">' + it.width + '×' + it.height + ' px &middot; ' + K.formatBytes(it.file.size) + '</div>' +
            '</div>' +
            '<div class="file-actions">' +
              '<button type="button" class="mini-btn" data-move="-1" data-idx="' + idx + '" aria-label="Move up"' + (idx === 0 ? ' disabled' : '') + '>&uarr;</button>' +
              '<button type="button" class="mini-btn" data-move="1" data-idx="' + idx + '" aria-label="Move down"' + (idx === items.length - 1 ? ' disabled' : '') + '>&darr;</button>' +
              '<button type="button" class="mini-btn is-danger" data-rm="' + idx + '" aria-label="Remove image">&times;</button>' +
            '</div>' +
          '</div>'
        );
      }).join('');
    }

    function clearItems() {
      items.forEach(function (it) { if (it.url) URL.revokeObjectURL(it.url); });
      items = [];
      renderList();
    }

    K.wireDropzone(container.querySelector('#i2p-zone'), container.querySelector('#i2p-input'), function (files) {
      K.showAlert('');
      var added = 0;
      if (!items.length) {
        listEl.innerHTML = '<div class="empty-inline">Adding ' + files.length + ' image' + (files.length === 1 ? '' : 's') + '...</div>';
      }
      K.scrollToSection(listEl, { always: true });
      Promise.all(files.map(function (f) {
        return K.loadImageFromFile(f).then(function (imgObj) {
          items.push({ file: f, img: imgObj.img, url: imgObj.url, width: imgObj.width, height: imgObj.height });
          added++;
          renderList();
        }).catch(function () {});
      })).then(function () {
        if (!items.length) K.showAlert('No supported image files found. Select JPG, PNG or WebP.', 'error');
        renderList();
        if (added > 0) K.scrollToSection(listEl, { always: true });
      });
    });

    listEl.addEventListener('click', function (e) {
      var mv = e.target.closest('[data-move]');
      var rm = e.target.closest('[data-rm]');
      if (mv) {
        var i = Number(mv.getAttribute('data-idx'));
        var j = i + Number(mv.getAttribute('data-move'));
        if (j >= 0 && j < items.length) {
          var tmp = items[i]; items[i] = items[j]; items[j] = tmp;
          renderList();
        }
      } else if (rm) {
        var r = Number(rm.getAttribute('data-rm'));
        if (items[r]) URL.revokeObjectURL(items[r].url);
        items.splice(r, 1);
        renderList();
      }
    });

    listEl.addEventListener('dragstart', function (e) {
      var row = e.target.closest('.file-item');
      if (!row) return;
      dragIdx = Number(row.getAttribute('data-idx'));
      row.classList.add('is-dragging');
    });
    listEl.addEventListener('dragend', function () {
      dragIdx = -1;
      listEl.querySelectorAll('.is-dragging').forEach(function (el) { el.classList.remove('is-dragging'); });
    });
    listEl.addEventListener('dragover', function (e) { e.preventDefault(); });
    listEl.addEventListener('drop', function (e) {
      e.preventDefault();
      var target = e.target.closest('.file-item');
      if (!target || dragIdx < 0) return;
      var dropIdx = Number(target.getAttribute('data-idx'));
      if (dropIdx !== dragIdx) {
        var moved = items.splice(dragIdx, 1)[0];
        items.splice(dropIdx, 0, moved);
        renderList();
      }
    });

    clearBtn.addEventListener('click', clearItems);

    buildBtn.addEventListener('click', function () {
      var PDFLib = K.ensureLib('PDFLib', 'PDF');
      if (!PDFLib || !items.length) return;
      K.showAlert('');
      buildBtn.disabled = true;
      buildBtn.textContent = 'Building PDF...';

      var sizeMode = container.querySelector('#i2p-size').value;
      var orient = container.querySelector('#i2p-orient').value;
      var margin = Number(container.querySelector('#i2p-margin').value) || 0;

      PDFLib.PDFDocument.create().then(function (pdfDoc) {
        var chain = Promise.resolve();
        items.forEach(function (it) {
          chain = chain.then(function () {
            var isPng = it.file.type === 'image/png';
            var promiseBytes;
            if (isPng || it.file.type === 'image/jpeg') {
              promiseBytes = it.file.arrayBuffer().then(function (buf) {
                return { buf: buf, isPng: isPng };
              });
            } else {
              var c = document.createElement('canvas');
              c.width = it.width;
              c.height = it.height;
              c.getContext('2d').drawImage(it.img, 0, 0);
              promiseBytes = K.canvasToBlob(c, 'image/jpeg', 0.92).then(function (b) {
                return b.arrayBuffer().then(function (buf) { return { buf: buf, isPng: false }; });
              });
            }
            return promiseBytes.then(function (data) {
              return data.isPng ? pdfDoc.embedPng(data.buf) : pdfDoc.embedJpg(data.buf);
            }).then(function (embedded) {
              var pw, ph;
              if (sizeMode === 'fit') {
                pw = embedded.width;
                ph = embedded.height;
              } else {
                var base = sizeMode === 'letter' ? [612, 792] : [595.28, 841.89];
                pw = orient === 'landscape' ? base[1] : base[0];
                ph = orient === 'landscape' ? base[0] : base[1];
              }
              var page = pdfDoc.addPage([pw, ph]);
              var availW = Math.max(10, pw - margin * 2);
              var availH = Math.max(10, ph - margin * 2);
              var sc = Math.min(availW / embedded.width, availH / embedded.height);
              var dw = embedded.width * sc;
              var dh = embedded.height * sc;
              page.drawImage(embedded, {
                x: (pw - dw) / 2,
                y: (ph - dh) / 2,
                width: dw,
                height: dh
              });
            });
          });
        });
        return chain.then(function () { return pdfDoc.save(); });
      }).then(function (pdfBytes) {
        var blob = new Blob([pdfBytes], { type: 'application/pdf' });
        K.downloadBlob(blob, 'images-to-pdf.pdf');
        K.showAlert('PDF created with ' + items.length + ' page(s) (' + K.formatBytes(blob.size) + ').', 'success');
      }).catch(function (err) {
        K.showAlert('Could not build PDF: ' + (err.message || 'Unknown error'), 'error');
      }).finally(function () {
        buildBtn.disabled = items.length === 0;
        buildBtn.textContent = 'Create & Download PDF';
      });
    });

    K.setCleanup(function () { items.forEach(function (it) { if (it.url) URL.revokeObjectURL(it.url); }); });
  };

  // 7. Merge PDFs
  R['merge-pdf'] = function (container) {
    var items = [];
    container.innerHTML =
      '<div class="stack">' +
        K.makeDropzoneHtml('mpdf', 'Drop PDF files here to merge', 'Add 2 or more PDF files. Reorder them before merging.', 'application/pdf', true) +
        '<div class="file-list" id="mpdf-list"></div>' +
        '<div class="btn-row">' +
          '<button type="button" class="btn btn-primary" id="mpdf-merge-btn" disabled>Merge &amp; Download PDF</button>' +
          '<button type="button" class="btn btn-secondary" id="mpdf-clear-btn" hidden>Clear All</button>' +
        '</div>' +
      '</div>';

    var listEl = container.querySelector('#mpdf-list');
    var mergeBtn = container.querySelector('#mpdf-merge-btn');
    var clearBtn = container.querySelector('#mpdf-clear-btn');

    function renderList() {
      mergeBtn.disabled = items.length < 2;
      clearBtn.hidden = items.length === 0;
      listEl.innerHTML = items.map(function (it, idx) {
        return (
          '<div class="file-item">' +
            '<div class="tool-icon" data-cat="pdf" style="width:40px;height:40px">' + K.svgIcon('merge', 18) + '</div>' +
            '<div class="file-info">' +
              '<div class="file-name">' + (idx + 1) + '. ' + K.escapeHtml(it.file.name) + '</div>' +
              '<div class="file-meta">' + it.pages + ' page(s) &middot; ' + K.formatBytes(it.file.size) + '</div>' +
            '</div>' +
            '<div class="file-actions">' +
              '<button type="button" class="mini-btn" data-move="-1" data-idx="' + idx + '" aria-label="Move up"' + (idx === 0 ? ' disabled' : '') + '>&uarr;</button>' +
              '<button type="button" class="mini-btn" data-move="1" data-idx="' + idx + '" aria-label="Move down"' + (idx === items.length - 1 ? ' disabled' : '') + '>&darr;</button>' +
              '<button type="button" class="mini-btn is-danger" data-rm="' + idx + '" aria-label="Remove PDF">&times;</button>' +
            '</div>' +
          '</div>'
        );
      }).join('');
    }

    K.wireDropzone(container.querySelector('#mpdf-zone'), container.querySelector('#mpdf-input'), function (files) {
      var PDFLib = K.ensureLib('PDFLib', 'PDF');
      if (!PDFLib) return;
      K.showAlert('');
      var failed = 0;
      var added = 0;
      if (!items.length) {
        listEl.innerHTML = '<div class="empty-inline">Reading ' + files.length + ' PDF' + (files.length === 1 ? '' : 's') + '...</div>';
      }
      K.scrollToSection(listEl, { always: true });
      Promise.all(files.map(function (f) {
        return f.arrayBuffer().then(function (buf) {
          return PDFLib.PDFDocument.load(buf).then(function (doc) {
            items.push({ file: f, buffer: buf, pages: doc.getPageCount() });
            added++;
            renderList();
          });
        }).catch(function () { failed++; });
      })).then(function () {
        if (failed > 0) K.showAlert(failed + ' file(s) could not be read. Make sure they are valid, unencrypted PDFs.', 'warning');
        renderList();
        if (added > 0) K.scrollToSection(listEl, { always: true });
      });
    });

    listEl.addEventListener('click', function (e) {
      var mv = e.target.closest('[data-move]');
      var rm = e.target.closest('[data-rm]');
      if (mv) {
        var i = Number(mv.getAttribute('data-idx'));
        var j = i + Number(mv.getAttribute('data-move'));
        if (j >= 0 && j < items.length) {
          var tmp = items[i]; items[i] = items[j]; items[j] = tmp;
          renderList();
        }
      } else if (rm) {
        items.splice(Number(rm.getAttribute('data-rm')), 1);
        renderList();
      }
    });

    clearBtn.addEventListener('click', function () { items = []; renderList(); K.showAlert(''); });

    mergeBtn.addEventListener('click', function () {
      var PDFLib = K.ensureLib('PDFLib', 'PDF');
      if (!PDFLib || items.length < 2) return;
      K.showAlert('');
      mergeBtn.disabled = true;
      mergeBtn.textContent = 'Merging...';
      PDFLib.PDFDocument.create().then(function (merged) {
        var chain = Promise.resolve();
        var totalPages = 0;
        items.forEach(function (it) {
          chain = chain.then(function () {
            return PDFLib.PDFDocument.load(it.buffer).then(function (src) {
              return merged.copyPages(src, src.getPageIndices());
            }).then(function (copied) {
              copied.forEach(function (p) { merged.addPage(p); totalPages++; });
            });
          });
        });
        return chain.then(function () { return merged.save(); }).then(function (bytes) {
          var blob = new Blob([bytes], { type: 'application/pdf' });
          K.downloadBlob(blob, 'merged-document.pdf');
          K.showAlert('Merged ' + items.length + ' PDFs (' + totalPages + ' pages, ' + K.formatBytes(blob.size) + ').', 'success');
          K.scrollToSection(document.getElementById('tool-alert'));
        });
      }).catch(function (err) {
        K.showAlert('Merge failed: ' + (err.message || 'Check that PDFs are not password-protected.'), 'error');
      }).finally(function () {
        mergeBtn.disabled = items.length < 2;
        mergeBtn.textContent = 'Merge & Download PDF';
      });
    });
  };

  // 8. Split PDF / Extract Pages
  R['split-pdf'] = function (container) {
    var state = { file: null, buffer: null, totalPages: 0 };
    container.innerHTML =
      '<div class="stack">' +
        K.makeDropzoneHtml('spdf', 'Drop a PDF file to split or extract pages', 'Unencrypted PDFs are parsed directly inside your browser.', 'application/pdf', false) +
        '<div id="spdf-panel" class="stack" hidden>' +
          '<div class="stats-grid cols-2">' +
            '<div class="stat-box"><div class="stat-label">Loaded file</div><div class="stat-value" id="spdf-name" style="font-size:15px">—</div></div>' +
            '<div class="stat-box is-highlight"><div class="stat-label">Total pages</div><div class="stat-value" id="spdf-total">0</div></div>' +
          '</div>' +
          '<div class="seg-tabs" id="spdf-modes">' +
            '<button type="button" class="seg-btn is-active" data-mode="extract">Extract selected pages</button>' +
            '<button type="button" class="seg-btn" data-mode="individual">Split into separate pages</button>' +
          '</div>' +
          '<div id="spdf-extract-box" class="stack">' +
            '<div class="field">' +
              '<label class="field-label" for="spdf-range">Pages to extract <span class="field-hint">Example: 1, 3-5, 8</span></label>' +
              '<input type="text" id="spdf-range" class="input input-mono" placeholder="e.g. 1-2, 4" />' +
            '</div>' +
            '<div class="btn-row">' +
              '<button type="button" class="btn btn-primary" id="spdf-extract-btn">Extract &amp; Download PDF</button>' +
            '</div>' +
          '</div>' +
          '<div id="spdf-ind-box" class="stack" hidden>' +
            '<p class="field-hint" style="margin:0;font-size:13.5px">Click any page below to download it as its own single-page PDF.</p>' +
            '<div class="preset-row" id="spdf-page-buttons"></div>' +
          '</div>' +
        '</div>' +
      '</div>';

    var panel = container.querySelector('#spdf-panel');
    var nameEl = container.querySelector('#spdf-name');
    var totalEl = container.querySelector('#spdf-total');
    var rangeEl = container.querySelector('#spdf-range');
    var extractBox = container.querySelector('#spdf-extract-box');
    var indBox = container.querySelector('#spdf-ind-box');
    var pageBtns = container.querySelector('#spdf-page-buttons');

    function extractPages(pagesArray, outName) {
      var PDFLib = K.ensureLib('PDFLib', 'PDF');
      if (!PDFLib || !state.buffer) return;
      Promise.all([PDFLib.PDFDocument.load(state.buffer), PDFLib.PDFDocument.create()]).then(function (pair) {
        var src = pair[0], out = pair[1];
        var indices = pagesArray.map(function (p) { return p - 1; });
        return out.copyPages(src, indices).then(function (copied) {
          copied.forEach(function (p) { out.addPage(p); });
          return out.save();
        });
      }).then(function (bytes) {
        var blob = new Blob([bytes], { type: 'application/pdf' });
        K.downloadBlob(blob, outName);
        K.showAlert('Saved ' + pagesArray.length + ' page(s) to ' + outName + ' (' + K.formatBytes(blob.size) + ').', 'success');
      }).catch(function (err) {
        K.showAlert('Could not split PDF: ' + (err.message || 'Unknown error'), 'error');
      });
    }

    K.wireDropzone(container.querySelector('#spdf-zone'), container.querySelector('#spdf-input'), function (files) {
      var PDFLib = K.ensureLib('PDFLib', 'PDF');
      if (!PDFLib) return;
      var f = files[0];
      K.showAlert('');
      nameEl.textContent = f.name;
      totalEl.textContent = '...';
      panel.hidden = false;
      K.scrollToSection(panel, { always: true });
      f.arrayBuffer().then(function (buf) {
        return PDFLib.PDFDocument.load(buf).then(function (doc) {
          state.file = f;
          state.buffer = buf;
          state.totalPages = doc.getPageCount();
          nameEl.textContent = f.name;
          totalEl.textContent = String(state.totalPages);
          rangeEl.value = state.totalPages >= 2 ? '1-' + Math.min(2, state.totalPages) : '1';
          pageBtns.innerHTML = '';
          for (var p = 1; p <= Math.min(state.totalPages, 120); p++) {
            pageBtns.innerHTML += '<button type="button" class="btn btn-secondary btn-sm" data-page="' + p + '">Page ' + p + '</button>';
          }
          if (state.totalPages > 120) {
            pageBtns.innerHTML += '<span class="field-hint">Showing first 120 pages. Use Extract range for later pages.</span>';
          }
          panel.hidden = false;
          K.scrollToSection(panel);
        });
      }).catch(function () {
        panel.hidden = true;
        K.showAlert('Could not open that PDF. Make sure it is a valid, unencrypted PDF file.', 'error');
      });
    });

    container.querySelector('#spdf-modes').addEventListener('click', function (e) {
      var btn = e.target.closest('.seg-btn');
      if (!btn) return;
      container.querySelectorAll('#spdf-modes .seg-btn').forEach(function (b) { b.classList.remove('is-active'); });
      btn.classList.add('is-active');
      var mode = btn.getAttribute('data-mode');
      extractBox.hidden = mode !== 'extract';
      indBox.hidden = mode !== 'individual';
    });

    container.querySelector('#spdf-extract-btn').addEventListener('click', function () {
      var parsed = C.parsePageRanges(rangeEl.value, state.totalPages);
      if (parsed.error) { K.showAlert(parsed.error, 'error'); return; }
      K.showAlert('');
      var base = state.file.name.replace(/\.pdf$/i, '');
      extractPages(parsed.pages, base + '-pages.pdf');
    });

    pageBtns.addEventListener('click', function (e) {
      var btn = e.target.closest('[data-page]');
      if (!btn) return;
      var p = Number(btn.getAttribute('data-page'));
      var base = state.file.name.replace(/\.pdf$/i, '');
      extractPages([p], base + '-page-' + p + '.pdf');
    });
  };
})(typeof window !== 'undefined' ? window : globalThis);

/* =========================================================================
 * 5. BUSINESS & MONEY TOOLS (9 - 13)
 * ========================================================================= */
(function (global) {
  'use strict';
  if (typeof document === 'undefined' || !global.__KGT_INTERNAL) return;
  var K = global.__KGT_INTERNAL;
  var R = K.RENDERERS;
  var C = global.KGT_CORE;

  // 9. Bill & Invoice Maker
  R['invoice-maker'] = function (container) {
    var savedShop = K.readStore(K.STORAGE_KEYS.invoiceShop, {});
    var state = {
      shopName: savedShop.shopName || 'KGT General Store',
      shopAddr: savedShop.shopAddr || 'Main Market Road, City',
      shopPhone: savedShop.shopPhone || '',
      shopGst: savedShop.shopGst || '',
      custName: 'Walk-in Customer',
      custAddr: '',
      custPhone: '',
      invNo: 'INV-' + new Date().getFullYear() + '-001',
      invDate: K.todayISO(),
      currency: savedShop.currency || '₹',
      discountVal: 0,
      discountType: 'percent',
      taxPct: 18,
      notes: savedShop.notes || 'Thank you for your business!',
      items: [
        { name: 'Notebook Pack', qty: 2, rate: 120 },
        { name: 'Ball Pen Box', qty: 1, rate: 80 }
      ]
    };

    container.innerHTML =
      '<div class="split-layout wide-right">' +
        '<div class="stack">' +
          '<div class="form-grid cols-2">' +
            '<div class="field"><label class="field-label" for="inv-shop">Your shop / business</label><input id="inv-shop" class="input" value="' + K.escapeHtml(state.shopName) + '" /></div>' +
            '<div class="field"><label class="field-label" for="inv-gst">GST / Tax ID (optional)</label><input id="inv-gst" class="input" value="' + K.escapeHtml(state.shopGst) + '" /></div>' +
            '<div class="field"><label class="field-label" for="inv-addr">Business address</label><input id="inv-addr" class="input" value="' + K.escapeHtml(state.shopAddr) + '" /></div>' +
            '<div class="field"><label class="field-label" for="inv-phone">Business phone</label><input id="inv-phone" class="input" value="' + K.escapeHtml(state.shopPhone) + '" /></div>' +
          '</div>' +
          '<div class="divider"></div>' +
          '<div class="form-grid cols-2">' +
            '<div class="field"><label class="field-label" for="inv-cust">Customer name</label><input id="inv-cust" class="input" value="' + K.escapeHtml(state.custName) + '" /></div>' +
            '<div class="field"><label class="field-label" for="inv-cphone">Customer phone</label><input id="inv-cphone" class="input" value="' + K.escapeHtml(state.custPhone) + '" /></div>' +
            '<div class="field"><label class="field-label" for="inv-no">Invoice number</label><input id="inv-no" class="input input-mono" value="' + K.escapeHtml(state.invNo) + '" /></div>' +
            '<div class="field"><label class="field-label" for="inv-date">Date</label><input type="date" id="inv-date" class="input" value="' + state.invDate + '" /></div>' +
          '</div>' +
          '<div class="divider"></div>' +
          '<div class="field-label">Items <button type="button" class="btn btn-secondary btn-sm" id="inv-add-item">+ Add item</button></div>' +
          '<div id="inv-items" class="stack" style="gap:8px"></div>' +
          '<div class="form-grid cols-3">' +
            '<div class="field"><label class="field-label" for="inv-disc">Discount</label><input type="number" id="inv-disc" class="input input-mono" min="0" value="0" /></div>' +
            '<div class="field"><label class="field-label" for="inv-disc-type">Discount type</label><select id="inv-disc-type" class="select"><option value="percent">Percent (%)</option><option value="fixed">Fixed amount</option></select></div>' +
            '<div class="field"><label class="field-label" for="inv-tax">Tax / GST (%)</label><input type="number" id="inv-tax" class="input input-mono" min="0" max="100" value="18" /></div>' +
          '</div>' +
          '<div class="form-grid cols-2">' +
            '<div class="field"><label class="field-label" for="inv-curr">Currency</label><select id="inv-curr" class="select"><option value="₹">INR (₹)</option><option value="$">USD ($)</option><option value="€">EUR (€)</option><option value="£">GBP (£)</option></select></div>' +
            '<div class="field"><label class="field-label" for="inv-notes">Footer note</label><input id="inv-notes" class="input" value="' + K.escapeHtml(state.notes) + '" /></div>' +
          '</div>' +
          '<div class="btn-row">' +
            '<button type="button" class="btn btn-primary" id="inv-pdf-btn">Download PDF Invoice</button>' +
            '<button type="button" class="btn btn-secondary" id="inv-print-btn">Print</button>' +
          '</div>' +
        '</div>' +
        '<div class="paper-preview" id="inv-preview"></div>' +
      '</div>';

    container.querySelector('#inv-curr').value = state.currency;
    var itemsWrap = container.querySelector('#inv-items');
    var previewEl = container.querySelector('#inv-preview');

    function pdfMoney(num) {
      var prefix = state.currency === '₹' ? 'Rs. ' : state.currency;
      return prefix + Number(num || 0).toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
    }

    function saveShop() {
      K.writeStore(K.STORAGE_KEYS.invoiceShop, {
        shopName: state.shopName,
        shopAddr: state.shopAddr,
        shopPhone: state.shopPhone,
        shopGst: state.shopGst,
        currency: state.currency,
        notes: state.notes
      });
    }

    function renderItemInputs() {
      itemsWrap.innerHTML = state.items.map(function (it, idx) {
        return (
          '<div class="inv-item-editor" data-i="' + idx + '">' +
            '<input class="input inv-item-name" data-f="name" placeholder="Item name" value="' + K.escapeHtml(it.name) + '" />' +
            '<input type="number" class="input input-mono" data-f="qty" min="0" step="any" placeholder="Qty" value="' + it.qty + '" aria-label="Quantity" />' +
            '<input type="number" class="input input-mono" data-f="rate" min="0" step="any" placeholder="Rate" value="' + it.rate + '" aria-label="Rate" />' +
            '<button type="button" class="mini-btn is-danger" data-rm="' + idx + '" aria-label="Remove item">&times;</button>' +
          '</div>'
        );
      }).join('');
    }

    function renderPreview() {
      var t = C.calcInvoiceTotals(state.items, state.discountVal, state.discountType, state.taxPct);
      var rows = state.items.map(function (it) {
        var amt = (Number(it.qty) || 0) * (Number(it.rate) || 0);
        return '<tr><td>' + K.escapeHtml(it.name || 'Item') + '</td><td class="num">' + K.formatNum(it.qty, 2) + '</td><td class="num">' + K.formatMoney(it.rate, state.currency) + '</td><td class="num">' + K.formatMoney(amt, state.currency) + '</td></tr>';
      }).join('');
      previewEl.innerHTML =
        '<div class="inv-head">' +
          '<div>' +
            '<div class="inv-brand">' + K.escapeHtml(state.shopName || 'Your Business') + '</div>' +
            '<div class="inv-meta">' + K.escapeHtml(state.shopAddr) + (state.shopPhone ? ' &middot; ' + K.escapeHtml(state.shopPhone) : '') + '</div>' +
            (state.shopGst ? '<div class="inv-meta">GST/Tax ID: ' + K.escapeHtml(state.shopGst) + '</div>' : '') +
          '</div>' +
          '<div style="text-align:right">' +
            '<h3>INVOICE</h3>' +
            '<div class="inv-meta">#' + K.escapeHtml(state.invNo) + '</div>' +
            '<div class="inv-meta">Date: ' + K.escapeHtml(state.invDate) + '</div>' +
          '</div>' +
        '</div>' +
        '<div style="margin-bottom:10px"><strong>Bill To:</strong> ' + K.escapeHtml(state.custName || 'Customer') + (state.custPhone ? ' (' + K.escapeHtml(state.custPhone) + ')' : '') + '</div>' +
        '<table class="inv-table"><thead><tr><th>Item</th><th class="num">Qty</th><th class="num">Rate</th><th class="num">Amount</th></tr></thead><tbody>' + rows + '</tbody></table>' +
        '<div class="inv-totals">' +
          '<div class="inv-total-row"><span>Subtotal</span><span>' + K.formatMoney(t.subtotal, state.currency) + '</span></div>' +
          (t.discount > 0 ? '<div class="inv-total-row"><span>Discount</span><span>-' + K.formatMoney(t.discount, state.currency) + '</span></div>' : '') +
          (t.taxRate > 0 ? '<div class="inv-total-row"><span>Tax (' + t.taxRate + '%)</span><span>' + K.formatMoney(t.tax, state.currency) + '</span></div>' : '') +
          '<div class="inv-total-row grand"><span>Total</span><span>' + K.formatMoney(t.grandTotal, state.currency) + '</span></div>' +
        '</div>' +
        (state.notes ? '<p style="margin:18px 0 0;padding-top:10px;border-top:1px solid #e2e8f0;font-size:12px;color:#475569">' + K.escapeHtml(state.notes) + '</p>' : '');
    }

    var fieldBind = {
      'inv-shop': 'shopName', 'inv-gst': 'shopGst', 'inv-addr': 'shopAddr', 'inv-phone': 'shopPhone',
      'inv-cust': 'custName', 'inv-cphone': 'custPhone', 'inv-no': 'invNo', 'inv-date': 'invDate',
      'inv-disc': 'discountVal', 'inv-disc-type': 'discountType', 'inv-tax': 'taxPct',
      'inv-curr': 'currency', 'inv-notes': 'notes'
    };
    Object.keys(fieldBind).forEach(function (id) {
      var el = container.querySelector('#' + id);
      el.addEventListener('input', function () {
        state[fieldBind[id]] = el.value;
        saveShop();
        renderPreview();
      });
      el.addEventListener('change', function () {
        state[fieldBind[id]] = el.value;
        saveShop();
        renderPreview();
      });
    });

    itemsWrap.addEventListener('input', function (e) {
      var row = e.target.closest('.inv-item-editor');
      if (!row) return;
      var i = Number(row.getAttribute('data-i'));
      var f = e.target.getAttribute('data-f');
      if (state.items[i] && f) {
        state.items[i][f] = e.target.value;
        renderPreview();
      }
    });
    itemsWrap.addEventListener('click', function (e) {
      var rm = e.target.closest('[data-rm]');
      if (!rm) return;
      if (state.items.length === 1) { K.showToast('Keep at least one item row.'); return; }
      state.items.splice(Number(rm.getAttribute('data-rm')), 1);
      renderItemInputs();
      renderPreview();
    });
    container.querySelector('#inv-add-item').addEventListener('click', function () {
      state.items.push({ name: '', qty: 1, rate: 0 });
      renderItemInputs();
      renderPreview();
    });

    container.querySelector('#inv-print-btn').addEventListener('click', function () { window.print(); });
    container.querySelector('#inv-pdf-btn').addEventListener('click', function () {
      var jsPDF = K.ensureLib('jspdf', 'PDF generator');
      if (!jsPDF) return;
      var t = C.calcInvoiceTotals(state.items, state.discountVal, state.discountType, state.taxPct);
      var doc = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' });
      var y = 18;
      doc.setFontSize(18); doc.setTextColor(2, 132, 199);
      doc.text(String(state.shopName || 'Invoice'), 14, y);
      doc.setFontSize(16); doc.setTextColor(15, 23, 42);
      doc.text('INVOICE', 196, y, { align: 'right' });
      y += 6;
      doc.setFontSize(9.5); doc.setTextColor(71, 85, 105);
      if (state.shopAddr) { doc.text(state.shopAddr, 14, y); y += 4.5; }
      if (state.shopPhone) { doc.text('Phone: ' + state.shopPhone, 14, y); y += 4.5; }
      if (state.shopGst) { doc.text('GST/Tax ID: ' + state.shopGst, 14, y); y += 4.5; }
      doc.text('Invoice #: ' + state.invNo, 196, 24, { align: 'right' });
      doc.text('Date: ' + state.invDate, 196, 28.5, { align: 'right' });
      y = Math.max(y + 4, 38);
      doc.setDrawColor(2, 132, 199); doc.setLineWidth(0.7); doc.line(14, y, 196, y); y += 8;
      doc.setFontSize(10); doc.setTextColor(15, 23, 42);
      doc.text('Bill To: ' + (state.custName || 'Customer') + (state.custPhone ? ' (' + state.custPhone + ')' : ''), 14, y);
      y += 10;
      doc.setFillColor(241, 245, 249); doc.rect(14, y - 5.5, 182, 8, 'F');
      doc.setFont(undefined, 'bold');
      doc.text('Item', 16, y);
      doc.text('Qty', 120, y, { align: 'right' });
      doc.text('Rate', 155, y, { align: 'right' });
      doc.text('Amount', 194, y, { align: 'right' });
      doc.setFont(undefined, 'normal');
      y += 8;
      state.items.forEach(function (it) {
        if (y > 265) { doc.addPage(); y = 20; }
        var amt = (Number(it.qty) || 0) * (Number(it.rate) || 0);
        doc.text(String(it.name || 'Item').slice(0, 52), 16, y);
        doc.text(String(it.qty || 0), 120, y, { align: 'right' });
        doc.text(pdfMoney(it.rate), 155, y, { align: 'right' });
        doc.text(pdfMoney(amt), 194, y, { align: 'right' });
        doc.setDrawColor(226, 232, 240); doc.setLineWidth(0.2); doc.line(14, y + 2.5, 196, y + 2.5);
        y += 8;
      });
      y += 4;
      doc.text('Subtotal:', 152, y, { align: 'right' }); doc.text(pdfMoney(t.subtotal), 194, y, { align: 'right' }); y += 6;
      if (t.discount > 0) {
        doc.text('Discount:', 152, y, { align: 'right' }); doc.text('-' + pdfMoney(t.discount), 194, y, { align: 'right' }); y += 6;
      }
      if (t.taxRate > 0) {
        doc.text('Tax (' + t.taxRate + '%):', 152, y, { align: 'right' }); doc.text(pdfMoney(t.tax), 194, y, { align: 'right' }); y += 6;
      }
      doc.setDrawColor(15, 23, 42); doc.setLineWidth(0.5); doc.line(125, y - 2, 196, y - 2); y += 3;
      doc.setFontSize(12); doc.setFont(undefined, 'bold'); doc.setTextColor(2, 132, 199);
      doc.text('Total:', 152, y, { align: 'right' }); doc.text(pdfMoney(t.grandTotal), 194, y, { align: 'right' });
      if (state.notes) {
        doc.setFont(undefined, 'normal'); doc.setFontSize(9); doc.setTextColor(100, 116, 139);
        doc.text(state.notes, 14, Math.min(280, y + 18));
      }
      doc.save((state.invNo || 'invoice').replace(/[^\w-]/g, '_') + '.pdf');
      K.showToast('PDF invoice downloaded');
    });

    renderItemInputs();
    renderPreview();
  };

  // 10. GST Calculator
  R['gst-calculator'] = function (container) {
    var mode = 'add';
    container.innerHTML =
      '<div class="stack">' +
        '<div class="seg-tabs" id="gst-mode">' +
          '<button type="button" class="seg-btn is-active" data-m="add">Add GST (Exclusive)</button>' +
          '<button type="button" class="seg-btn" data-m="remove">Remove GST (Inclusive)</button>' +
        '</div>' +
        '<div class="form-grid cols-3">' +
          '<div class="field"><label class="field-label" for="gst-amt">Amount</label><input type="number" id="gst-amt" class="input input-mono" value="1000" min="0" step="any" /></div>' +
          '<div class="field"><label class="field-label" for="gst-rate">GST Rate (%)</label><input type="number" id="gst-rate" class="input input-mono" value="18" min="0" max="100" step="any" /></div>' +
          '<div class="field"><label class="field-label" for="gst-curr">Currency</label><select id="gst-curr" class="select"><option value="₹">INR (₹)</option><option value="$">USD ($)</option><option value="€">EUR (€)</option><option value="£">GBP (£)</option></select></div>' +
        '</div>' +
        '<div class="preset-row" id="gst-presets">' +
          '<button type="button" class="preset-btn" data-r="5">5%</button>' +
          '<button type="button" class="preset-btn" data-r="12">12%</button>' +
          '<button type="button" class="preset-btn is-active" data-r="18">18%</button>' +
          '<button type="button" class="preset-btn" data-r="28">28%</button>' +
        '</div>' +
        '<div class="stats-grid cols-4" id="gst-stats"></div>' +
        '<div class="ratio-bar" id="gst-bar" aria-hidden="true"></div>' +
        '<div class="btn-row"><button type="button" class="btn btn-secondary" id="gst-copy">Copy Summary</button></div>' +
      '</div>';

    var amtEl = container.querySelector('#gst-amt');
    var rateEl = container.querySelector('#gst-rate');
    var currEl = container.querySelector('#gst-curr');
    var statsEl = container.querySelector('#gst-stats');
    var barEl = container.querySelector('#gst-bar');
    var lastSummary = '';

    function calc() {
      var res = C.calcGST(amtEl.value, rateEl.value, mode);
      if (res.error) { K.showAlert(res.error, 'error'); return; }
      K.showAlert('');
      var sym = currEl.value;
      statsEl.innerHTML =
        '<div class="stat-box"><div class="stat-label">Base amount</div><div class="stat-value">' + K.formatMoney(res.base, sym) + '</div></div>' +
        '<div class="stat-box"><div class="stat-label">CGST (' + K.formatNum(res.rate / 2, 2) + '%)</div><div class="stat-value">' + K.formatMoney(res.cgst, sym) + '</div></div>' +
        '<div class="stat-box"><div class="stat-label">SGST (' + K.formatNum(res.rate / 2, 2) + '%)</div><div class="stat-value">' + K.formatMoney(res.sgst, sym) + '</div></div>' +
        '<div class="stat-box is-highlight"><div class="stat-label">Total amount</div><div class="stat-value">' + K.formatMoney(res.total, sym) + '</div><div class="stat-sub">Total GST: ' + K.formatMoney(res.gst, sym) + '</div></div>';
      var basePct = res.total > 0 ? (res.base / res.total) * 100 : 100;
      barEl.innerHTML = '<div class="ratio-seg-a" style="width:' + basePct.toFixed(1) + '%"></div><div class="ratio-seg-c" style="width:' + (100 - basePct).toFixed(1) + '%"></div>';
      lastSummary = 'Base: ' + K.formatMoney(res.base, sym) + ' | GST (' + res.rate + '%): ' + K.formatMoney(res.gst, sym) + ' | Total: ' + K.formatMoney(res.total, sym);
    }

    container.querySelector('#gst-mode').addEventListener('click', function (e) {
      var b = e.target.closest('.seg-btn');
      if (!b) return;
      container.querySelectorAll('#gst-mode .seg-btn').forEach(function (x) { x.classList.remove('is-active'); });
      b.classList.add('is-active');
      mode = b.getAttribute('data-m');
      calc();
      K.scrollToSection(statsEl);
    });
    container.querySelector('#gst-presets').addEventListener('click', function (e) {
      var b = e.target.closest('.preset-btn');
      if (!b) return;
      container.querySelectorAll('#gst-presets .preset-btn').forEach(function (x) { x.classList.remove('is-active'); });
      b.classList.add('is-active');
      rateEl.value = b.getAttribute('data-r');
      calc();
      K.scrollToSection(statsEl);
    });
    [amtEl, rateEl, currEl].forEach(function (el) { el.addEventListener('input', calc); el.addEventListener('change', calc); });
    container.querySelector('#gst-copy').addEventListener('click', function () { K.copyText(lastSummary, 'GST summary copied'); });
    calc();
  };

  // 11. EMI Calculator
  R['emi-calculator'] = function (container) {
    var tenureUnit = 'months';
    container.innerHTML =
      '<div class="stack">' +
        '<div class="split-layout wide-left">' +
          '<div class="stack">' +
            '<div class="field"><label class="field-label" for="emi-amt">Loan Amount (₹)</label><input type="number" id="emi-amt" class="input input-mono" value="500000" min="1000" max="100000000" /><input type="range" id="emi-amt-r" class="range-input" min="10000" max="5000000" step="10000" value="500000" /></div>' +
            '<div class="field"><label class="field-label" for="emi-rate">Interest Rate (% per year)</label><input type="number" id="emi-rate" class="input input-mono" value="9" min="0" max="60" step="0.1" /><input type="range" id="emi-rate-r" class="range-input" min="1" max="24" step="0.1" value="9" /></div>' +
            '<div class="field">' +
              '<div class="field-label"><label for="emi-ten">Tenure</label><div class="seg-tabs" id="emi-unit"><button type="button" class="seg-btn is-active" data-u="months">Months</button><button type="button" class="seg-btn" data-u="years">Years</button></div></div>' +
              '<input type="number" id="emi-ten" class="input input-mono" value="60" min="1" max="600" />' +
              '<input type="range" id="emi-ten-r" class="range-input" min="6" max="360" step="1" value="60" />' +
            '</div>' +
            '<div class="stats-grid cols-2" id="emi-stats"></div>' +
          '</div>' +
          '<div class="chart-panel" id="emi-chart"></div>' +
        '</div>' +
        '<div class="table-wrap"><table class="data-table"><thead><tr><th>Year</th><th class="num">Principal Paid</th><th class="num">Interest Paid</th><th class="num">Balance Left</th></tr></thead><tbody id="emi-table"></tbody></table></div>' +
      '</div>';

    var amtEl = container.querySelector('#emi-amt');
    var amtR = container.querySelector('#emi-amt-r');
    var rateEl = container.querySelector('#emi-rate');
    var rateR = container.querySelector('#emi-rate-r');
    var tenEl = container.querySelector('#emi-ten');
    var tenR = container.querySelector('#emi-ten-r');
    var statsEl = container.querySelector('#emi-stats');
    var chartEl = container.querySelector('#emi-chart');
    var tableEl = container.querySelector('#emi-table');

    function calc() {
      var months = tenureUnit === 'years' ? Number(tenEl.value) * 12 : Number(tenEl.value);
      var res = C.calcEMI(amtEl.value, rateEl.value, months);
      if (res.error) { K.showAlert(res.error, 'error'); return; }
      K.showAlert('');
      statsEl.innerHTML =
        '<div class="stat-box is-highlight"><div class="stat-label">Monthly EMI</div><div class="stat-value">' + K.formatMoney(res.emi, '₹') + '</div></div>' +
        '<div class="stat-box"><div class="stat-label">Total Interest</div><div class="stat-value">' + K.formatMoney(res.totalInterest, '₹') + '</div></div>' +
        '<div class="stat-box"><div class="stat-label">Principal Amount</div><div class="stat-value">' + K.formatMoney(res.principal, '₹') + '</div></div>' +
        '<div class="stat-box"><div class="stat-label">Total Payment</div><div class="stat-value">' + K.formatMoney(res.totalPayment, '₹') + '</div></div>';
      chartEl.innerHTML =
        K.renderDonutSvg(res.principal, res.totalInterest, '#0284c7', '#f59e0b', 'Monthly EMI', K.formatMoney(res.emi, '₹')) +
        '<div class="legend-row">' +
          '<span class="legend-item"><span class="legend-swatch" style="background:#0284c7"></span>Principal (' + Math.round((res.principal / res.totalPayment) * 100) + '%)</span>' +
          '<span class="legend-item"><span class="legend-swatch" style="background:#f59e0b"></span>Interest (' + Math.round((res.totalInterest / res.totalPayment) * 100) + '%)</span>' +
        '</div>';
      tableEl.innerHTML = res.yearly.map(function (row) {
        return '<tr><td>Year ' + row.year + '</td><td class="num">' + K.formatMoney(row.principal, '₹') + '</td><td class="num">' + K.formatMoney(row.interest, '₹') + '</td><td class="num">' + K.formatMoney(row.balance, '₹') + '</td></tr>';
      }).join('');
    }

    function sync(num, rng) {
      num.addEventListener('input', function () { rng.value = num.value; calc(); });
      rng.addEventListener('input', function () { num.value = rng.value; calc(); });
    }
    sync(amtEl, amtR);
    sync(rateEl, rateR);
    sync(tenEl, tenR);

    container.querySelector('#emi-unit').addEventListener('click', function (e) {
      var b = e.target.closest('.seg-btn');
      if (!b) return;
      var next = b.getAttribute('data-u');
      if (next === tenureUnit) return;
      container.querySelectorAll('#emi-unit .seg-btn').forEach(function (x) { x.classList.remove('is-active'); });
      b.classList.add('is-active');
      if (next === 'years') {
        tenEl.value = Math.max(1, Math.round(Number(tenEl.value) / 12));
        tenR.min = 1; tenR.max = 30; tenR.value = tenEl.value;
      } else {
        tenEl.value = Math.max(1, Math.round(Number(tenEl.value) * 12));
        tenR.min = 6; tenR.max = 360; tenR.value = tenEl.value;
      }
      tenureUnit = next;
      calc();
      K.scrollToSection(statsEl);
    });
    calc();
  };

  // 12. SIP Calculator (clearly labelled as an estimate)
  R['sip-calculator'] = function (container) {
    container.innerHTML =
      '<div class="stack">' +
        '<div class="estimate-note">Estimate only: This SIP calculator projects future value using your expected return rate. Actual mutual fund returns depend on market performance and are not guaranteed.</div>' +
        '<div class="split-layout wide-left">' +
          '<div class="stack">' +
            '<div class="field"><label class="field-label" for="sip-amt">Monthly Investment (₹)</label><input type="number" id="sip-amt" class="input input-mono" value="5000" min="100" /><input type="range" id="sip-amt-r" class="range-input" min="500" max="100000" step="500" value="5000" /></div>' +
            '<div class="field"><label class="field-label" for="sip-rate">Expected Return (% per year, estimate)</label><input type="number" id="sip-rate" class="input input-mono" value="12" min="0" max="50" step="0.5" /><input type="range" id="sip-rate-r" class="range-input" min="1" max="30" step="0.5" value="12" /></div>' +
            '<div class="field"><label class="field-label" for="sip-years">Time Period (Years)</label><input type="number" id="sip-years" class="input input-mono" value="10" min="1" max="50" /><input type="range" id="sip-years-r" class="range-input" min="1" max="40" step="1" value="10" /></div>' +
            '<div class="stats-grid cols-3" id="sip-stats"></div>' +
          '</div>' +
          '<div class="chart-panel" id="sip-chart"></div>' +
        '</div>' +
        '<div class="table-wrap"><table class="data-table"><thead><tr><th>Year</th><th class="num">Total Invested</th><th class="num">Estimated Returns</th><th class="num">Estimated Value</th></tr></thead><tbody id="sip-table"></tbody></table></div>' +
      '</div>';

    var amtEl = container.querySelector('#sip-amt');
    var amtR = container.querySelector('#sip-amt-r');
    var rateEl = container.querySelector('#sip-rate');
    var rateR = container.querySelector('#sip-rate-r');
    var yrEl = container.querySelector('#sip-years');
    var yrR = container.querySelector('#sip-years-r');
    var statsEl = container.querySelector('#sip-stats');
    var chartEl = container.querySelector('#sip-chart');
    var tableEl = container.querySelector('#sip-table');

    function calc() {
      var res = C.calcSIP(amtEl.value, rateEl.value, yrEl.value);
      if (res.error) { K.showAlert(res.error, 'error'); return; }
      K.showAlert('');
      statsEl.innerHTML =
        '<div class="stat-box"><div class="stat-label">Total invested</div><div class="stat-value">' + K.formatMoney(res.invested, '₹') + '</div></div>' +
        '<div class="stat-box"><div class="stat-label">Estimated returns</div><div class="stat-value">' + K.formatMoney(res.returns, '₹') + '</div></div>' +
        '<div class="stat-box is-highlight"><div class="stat-label">Estimated total</div><div class="stat-value">' + K.formatMoney(res.total, '₹') + '</div></div>';
      chartEl.innerHTML =
        K.renderDonutSvg(res.invested, res.returns, '#0284c7', '#059669', 'Est. value', K.formatMoney(res.total, '₹')) +
        '<div class="legend-row">' +
          '<span class="legend-item"><span class="legend-swatch" style="background:#0284c7"></span>Invested (' + Math.round((res.invested / res.total) * 100) + '%)</span>' +
          '<span class="legend-item"><span class="legend-swatch" style="background:#059669"></span>Est. Returns (' + Math.round((res.returns / res.total) * 100) + '%)</span>' +
        '</div>';
      tableEl.innerHTML = res.yearly.map(function (r) {
        return '<tr><td>Year ' + r.year + '</td><td class="num">' + K.formatMoney(r.invested, '₹') + '</td><td class="num">' + K.formatMoney(r.returns, '₹') + '</td><td class="num">' + K.formatMoney(r.value, '₹') + '</td></tr>';
      }).join('');
    }
    [[amtEl, amtR], [rateEl, rateR], [yrEl, yrR]].forEach(function (pair) {
      pair[0].addEventListener('input', function () { pair[1].value = pair[0].value; calc(); });
      pair[1].addEventListener('input', function () { pair[0].value = pair[1].value; calc(); });
    });
    calc();
  };

  // 13. Percentage & Discount Calculator
  R['percentage-calculator'] = function (container) {
    var mode = 'discount';
    container.innerHTML =
      '<div class="stack">' +
        '<div class="seg-tabs" id="pct-tabs">' +
          '<button type="button" class="seg-btn is-active" data-m="discount">Discount Price</button>' +
          '<button type="button" class="seg-btn" data-m="of">X% of Y</button>' +
          '<button type="button" class="seg-btn" data-m="what">What % is X of Y</button>' +
          '<button type="button" class="seg-btn" data-m="change">% Change</button>' +
        '</div>' +
        '<div id="pct-body" class="stack"></div>' +
        '<div id="pct-result" class="stats-grid cols-3"></div>' +
      '</div>';

    var bodyEl = container.querySelector('#pct-body');
    var resEl = container.querySelector('#pct-result');

    function renderMode() {
      K.showAlert('');
      if (mode === 'discount') {
        bodyEl.innerHTML =
          '<div class="form-grid cols-3">' +
            '<div class="field"><label class="field-label" for="p-orig">Original price</label><input type="number" id="p-orig" class="input input-mono" value="2000" min="0" step="any" /></div>' +
            '<div class="field"><label class="field-label" for="p-disc">Discount (%)</label><input type="number" id="p-disc" class="input input-mono" value="20" min="0" max="100" step="any" /></div>' +
            '<div class="field"><label class="field-label" for="p-tax">Extra tax % (optional)</label><input type="number" id="p-tax" class="input input-mono" value="0" min="0" max="100" step="any" /></div>' +
          '</div>';
      } else if (mode === 'of') {
        bodyEl.innerHTML =
          '<div class="form-grid cols-2">' +
            '<div class="field"><label class="field-label" for="p-x">Percentage (%)</label><input type="number" id="p-x" class="input input-mono" value="15" step="any" /></div>' +
            '<div class="field"><label class="field-label" for="p-y">Of number</label><input type="number" id="p-y" class="input input-mono" value="800" step="any" /></div>' +
          '</div>';
      } else if (mode === 'what') {
        bodyEl.innerHTML =
          '<div class="form-grid cols-2">' +
            '<div class="field"><label class="field-label" for="p-x">Part value (X)</label><input type="number" id="p-x" class="input input-mono" value="420" step="any" /></div>' +
            '<div class="field"><label class="field-label" for="p-y">Total value (Y)</label><input type="number" id="p-y" class="input input-mono" value="500" step="any" /></div>' +
          '</div>';
      } else {
        bodyEl.innerHTML =
          '<div class="form-grid cols-2">' +
            '<div class="field"><label class="field-label" for="p-x">Old value</label><input type="number" id="p-x" class="input input-mono" value="100" step="any" /></div>' +
            '<div class="field"><label class="field-label" for="p-y">New value</label><input type="number" id="p-y" class="input input-mono" value="125" step="any" /></div>' +
          '</div>';
      }
      bodyEl.querySelectorAll('input').forEach(function (inp) { inp.addEventListener('input', update); });
      update();
    }

    function update() {
      if (mode === 'discount') {
        var d = C.calcDiscount(bodyEl.querySelector('#p-orig').value, bodyEl.querySelector('#p-disc').value, bodyEl.querySelector('#p-tax').value);
        if (d.error) { K.showAlert(d.error, 'error'); resEl.innerHTML = ''; return; }
        K.showAlert('');
        resEl.innerHTML =
          '<div class="stat-box is-highlight"><div class="stat-label">Final price</div><div class="stat-value">' + K.formatNum(d.final, 2) + '</div></div>' +
          '<div class="stat-box"><div class="stat-label">You save</div><div class="stat-value">' + K.formatNum(d.saved, 2) + '</div></div>' +
          '<div class="stat-box"><div class="stat-label">Tax added</div><div class="stat-value">' + K.formatNum(d.taxAmount, 2) + '</div></div>';
      } else if (mode === 'of') {
        var x = Number(bodyEl.querySelector('#p-x').value);
        var y = Number(bodyEl.querySelector('#p-y').value);
        var out = (x / 100) * y;
        resEl.innerHTML = '<div class="stat-box is-highlight"><div class="stat-label">' + K.formatNum(x, 2) + '% of ' + K.formatNum(y, 2) + '</div><div class="stat-value">' + K.formatNum(out, 4) + '</div></div>';
      } else if (mode === 'what') {
        var part = Number(bodyEl.querySelector('#p-x').value);
        var tot = Number(bodyEl.querySelector('#p-y').value);
        if (!tot) { K.showAlert('Total value cannot be 0.', 'error'); resEl.innerHTML = ''; return; }
        K.showAlert('');
        resEl.innerHTML = '<div class="stat-box is-highlight"><div class="stat-label">Percentage</div><div class="stat-value">' + K.formatNum((part / tot) * 100, 2) + '%</div></div>';
      } else {
        var a = Number(bodyEl.querySelector('#p-x').value);
        var b = Number(bodyEl.querySelector('#p-y').value);
        if (!a) { K.showAlert('Old value cannot be 0.', 'error'); resEl.innerHTML = ''; return; }
        K.showAlert('');
        var diff = b - a;
        var pct = (diff / Math.abs(a)) * 100;
        resEl.innerHTML =
          '<div class="stat-box is-highlight"><div class="stat-label">' + (diff >= 0 ? 'Increase' : 'Decrease') + '</div><div class="stat-value">' + (pct > 0 ? '+' : '') + K.formatNum(pct, 2) + '%</div></div>' +
          '<div class="stat-box"><div class="stat-label">Difference</div><div class="stat-value">' + (diff > 0 ? '+' : '') + K.formatNum(diff, 2) + '</div></div>';
      }
    }

    container.querySelector('#pct-tabs').addEventListener('click', function (e) {
      var b = e.target.closest('.seg-btn');
      if (!b) return;
      container.querySelectorAll('#pct-tabs .seg-btn').forEach(function (x) { x.classList.remove('is-active'); });
      b.classList.add('is-active');
      mode = b.getAttribute('data-m');
      renderMode();
      K.scrollToSection(resEl);
    });
    renderMode();
  };
})(typeof window !== 'undefined' ? window : globalThis);

/* =========================================================================
 * 6. STUDY & DAILY USE TOOLS (14 - 18)
 * ========================================================================= */
(function (global) {
  'use strict';
  if (typeof document === 'undefined' || !global.__KGT_INTERNAL) return;
  var K = global.__KGT_INTERNAL;
  var R = K.RENDERERS;
  var C = global.KGT_CORE;

  // 14. Resume Maker with live preview and PDF download
  R['resume-maker'] = function (container) {
    var emptyData = {
      name: '',
      title: '',
      email: '',
      phone: '',
      location: '',
      website: '',
      accent: '#2563EB',
      summary: '',
      skills: '',
      languages: '',
      education: [],
      experience: []
    };
    var saved = K.readStore(K.STORAGE_KEYS.resume, null);
    var isLegacySample = saved && saved.name === 'Aarav Patel' && saved.email === 'aarav@example.com';
    var state = (saved && !isLegacySample && saved.name !== undefined) ? saved : emptyData;

    container.innerHTML =
      '<div class="resume-layout">' +
        '<div class="stack">' +
          '<div class="resume-form-grid cols-2">' +
            '<div class="field"><label class="field-label" for="res-name">Full name</label><input id="res-name" class="input" placeholder="Your full name" value="' + K.escapeHtml(state.name) + '" /></div>' +
            '<div class="field"><label class="field-label" for="res-title">Job title</label><input id="res-title" class="input" placeholder="e.g. Sales Executive, Accountant" value="' + K.escapeHtml(state.title) + '" /></div>' +
            '<div class="field"><label class="field-label" for="res-phone">Phone</label><input id="res-phone" class="input" type="tel" placeholder="e.g. +91 98765 43210" value="' + K.escapeHtml(state.phone) + '" /></div>' +
            '<div class="field"><label class="field-label" for="res-loc">City / Location</label><input id="res-loc" class="input" placeholder="e.g. Jaipur, India" value="' + K.escapeHtml(state.location) + '" /></div>' +
          '</div>' +
          '<div class="field"><label class="field-label" for="res-email">Email</label><input id="res-email" class="input" type="email" placeholder="you@example.com" value="' + K.escapeHtml(state.email) + '" /></div>' +
          '<div class="resume-form-grid cols-2">' +
            '<div class="field"><label class="field-label" for="res-web">Portfolio / LinkedIn (optional)</label><input id="res-web" class="input" placeholder="linkedin.com/in/yourname" value="' + K.escapeHtml(state.website) + '" /></div>' +
            '<div class="field"><label class="field-label" for="res-accent">Accent colour</label>' +
              '<select id="res-accent" class="select">' +
                '<option value="#2563EB">Blue</option>' +
                '<option value="#0f172a">Classic Slate</option>' +
                '<option value="#0f766e">Deep Teal</option>' +
                '<option value="#9f1239">Burgundy</option>' +
              '</select>' +
            '</div>' +
          '</div>' +
          '<div class="field"><label class="field-label" for="res-sum">Summary / Objective</label><textarea id="res-sum" class="textarea" style="min-height:84px" placeholder="Write 2–3 lines about your background and career goal...">' + K.escapeHtml(state.summary) + '</textarea></div>' +
          '<div class="field-label" style="width:100%;justify-content:space-between"><span>Experience</span><button type="button" class="btn btn-secondary btn-sm" id="res-add-exp">+ Add role</button></div>' +
          '<div id="res-exp-list" class="stack" style="gap:10px"></div>' +
          '<div class="field-label" style="width:100%;justify-content:space-between"><span>Education</span><button type="button" class="btn btn-secondary btn-sm" id="res-add-edu">+ Add degree</button></div>' +
          '<div id="res-edu-list" class="stack" style="gap:10px"></div>' +
          '<div class="field"><label class="field-label" for="res-skills">Skills <span class="field-hint">Comma separated</span></label><input id="res-skills" class="input" placeholder="e.g. MS Excel, Tally, Customer Support, Communication" value="' + K.escapeHtml(state.skills) + '" /></div>' +
          '<div class="field"><label class="field-label" for="res-lang">Languages / Achievements</label><input id="res-lang" class="input" placeholder="e.g. English, Hindi — District Cricket Captain" value="' + K.escapeHtml(state.languages) + '" /></div>' +
          '<div class="btn-row">' +
            '<button type="button" class="btn btn-primary" id="res-pdf-btn">Download PDF Resume</button>' +
            '<button type="button" class="btn btn-secondary" id="res-print-btn">Print</button>' +
          '</div>' +
        '</div>' +
        '<div class="paper-preview resume-paper" id="res-preview"></div>' +
      '</div>';

    container.querySelector('#res-accent').value = state.accent || '#2563EB';
    var expList = container.querySelector('#res-exp-list');
    var eduList = container.querySelector('#res-edu-list');
    var preview = container.querySelector('#res-preview');

    function save() { K.writeStore(K.STORAGE_KEYS.resume, state); }

    function renderRepeaters() {
      expList.innerHTML = state.experience.map(function (ex, i) {
        return (
          '<div class="repeater-card" data-exp="' + i + '">' +
            '<div class="form-grid cols-2">' +
              '<input class="input" data-f="role" placeholder="Job role" value="' + K.escapeHtml(ex.role) + '" />' +
              '<input class="input" data-f="company" placeholder="Company" value="' + K.escapeHtml(ex.company) + '" />' +
            '</div>' +
            '<input class="input" data-f="dates" placeholder="Dates (e.g. 2023 - Present)" value="' + K.escapeHtml(ex.dates) + '" />' +
            '<textarea class="textarea" data-f="details" placeholder="Key work done..." style="min-height:64px">' + K.escapeHtml(ex.details) + '</textarea>' +
            '<button type="button" class="btn btn-danger btn-sm" data-rm-exp="' + i + '" style="align-self:flex-start">Remove</button>' +
          '</div>'
        );
      }).join('');

      eduList.innerHTML = state.education.map(function (ed, i) {
        return (
          '<div class="repeater-card" data-edu="' + i + '">' +
            '<div class="form-grid cols-2">' +
              '<input class="input" data-f="degree" placeholder="Degree / Course" value="' + K.escapeHtml(ed.degree) + '" />' +
              '<input class="input" data-f="school" placeholder="School / College" value="' + K.escapeHtml(ed.school) + '" />' +
              '<input class="input" data-f="year" placeholder="Year" value="' + K.escapeHtml(ed.year) + '" />' +
              '<input class="input" data-f="grade" placeholder="Marks / Grade" value="' + K.escapeHtml(ed.grade) + '" />' +
            '</div>' +
            '<button type="button" class="btn btn-danger btn-sm" data-rm-edu="' + i + '" style="align-self:flex-start">Remove</button>' +
          '</div>'
        );
      }).join('');
    }

    function renderPreview() {
      preview.style.setProperty('--res-accent', state.accent || '#0284c7');
      var contacts = [state.email, state.phone, state.location, state.website].filter(Boolean).map(function (c) {
        return '<span>' + K.escapeHtml(c) + '</span>';
      }).join('');
      var expHtml = state.experience.filter(function (e) { return e.role || e.company; }).map(function (e) {
        return (
          '<div class="resume-entry">' +
            '<div class="resume-entry-head"><span>' + K.escapeHtml(e.role) + '</span><span>' + K.escapeHtml(e.dates) + '</span></div>' +
            '<div class="resume-entry-sub">' + K.escapeHtml(e.company) + '</div>' +
            (e.details ? '<div class="resume-entry-body">' + K.escapeHtml(e.details) + '</div>' : '') +
          '</div>'
        );
      }).join('');
      var eduHtml = state.education.filter(function (e) { return e.degree || e.school; }).map(function (e) {
        return (
          '<div class="resume-entry">' +
            '<div class="resume-entry-head"><span>' + K.escapeHtml(e.degree) + '</span><span>' + K.escapeHtml(e.year) + '</span></div>' +
            '<div class="resume-entry-sub">' + K.escapeHtml(e.school) + (e.grade ? ' &middot; ' + K.escapeHtml(e.grade) : '') + '</div>' +
          '</div>'
        );
      }).join('');

      preview.innerHTML =
        '<div class="resume-header">' +
          '<div class="resume-name">' + K.escapeHtml(state.name || 'Your Name') + '</div>' +
          (state.title ? '<div class="resume-role">' + K.escapeHtml(state.title) + '</div>' : '') +
          '<div class="resume-contacts">' + contacts + '</div>' +
        '</div>' +
        (state.summary ? '<div class="resume-sec"><h4 class="resume-sec-title">Summary</h4><div class="resume-entry-body">' + K.escapeHtml(state.summary) + '</div></div>' : '') +
        (expHtml ? '<div class="resume-sec"><h4 class="resume-sec-title">Experience</h4>' + expHtml + '</div>' : '') +
        (eduHtml ? '<div class="resume-sec"><h4 class="resume-sec-title">Education</h4>' + eduHtml + '</div>' : '') +
        (state.skills ? '<div class="resume-sec"><h4 class="resume-sec-title">Skills</h4><div class="resume-entry-body">' + K.escapeHtml(state.skills) + '</div></div>' : '') +
        (state.languages ? '<div class="resume-sec"><h4 class="resume-sec-title">Languages &amp; Achievements</h4><div class="resume-entry-body">' + K.escapeHtml(state.languages) + '</div></div>' : '');
    }

    var bind = {
      'res-name': 'name', 'res-title': 'title', 'res-email': 'email', 'res-phone': 'phone',
      'res-loc': 'location', 'res-web': 'website', 'res-accent': 'accent',
      'res-sum': 'summary', 'res-skills': 'skills', 'res-lang': 'languages'
    };
    Object.keys(bind).forEach(function (id) {
      var el = container.querySelector('#' + id);
      el.addEventListener('input', function () { state[bind[id]] = el.value; save(); renderPreview(); });
      el.addEventListener('change', function () { state[bind[id]] = el.value; save(); renderPreview(); });
    });

    expList.addEventListener('input', function (e) {
      var card = e.target.closest('[data-exp]');
      if (!card) return;
      var i = Number(card.getAttribute('data-exp'));
      var f = e.target.getAttribute('data-f');
      if (state.experience[i] && f) { state.experience[i][f] = e.target.value; save(); renderPreview(); }
    });
    expList.addEventListener('click', function (e) {
      var rm = e.target.closest('[data-rm-exp]');
      if (!rm) return;
      state.experience.splice(Number(rm.getAttribute('data-rm-exp')), 1);
      save(); renderRepeaters(); renderPreview();
    });
    eduList.addEventListener('input', function (e) {
      var card = e.target.closest('[data-edu]');
      if (!card) return;
      var i = Number(card.getAttribute('data-edu'));
      var f = e.target.getAttribute('data-f');
      if (state.education[i] && f) { state.education[i][f] = e.target.value; save(); renderPreview(); }
    });
    eduList.addEventListener('click', function (e) {
      var rm = e.target.closest('[data-rm-edu]');
      if (!rm) return;
      state.education.splice(Number(rm.getAttribute('data-rm-edu')), 1);
      save(); renderRepeaters(); renderPreview();
    });

    container.querySelector('#res-add-exp').addEventListener('click', function () {
      state.experience.push({ role: '', company: '', dates: '', details: '' });
      save(); renderRepeaters(); renderPreview();
    });
    container.querySelector('#res-add-edu').addEventListener('click', function () {
      state.education.push({ degree: '', school: '', year: '', grade: '' });
      save(); renderRepeaters(); renderPreview();
    });
    container.querySelector('#res-print-btn').addEventListener('click', function () { window.print(); });

    container.querySelector('#res-pdf-btn').addEventListener('click', function () {
      var jsPDF = K.ensureLib('jspdf', 'PDF generator');
      if (!jsPDF) return;
      var hex = state.accent || '#0284c7';
      var r = parseInt(hex.slice(1, 3), 16), g = parseInt(hex.slice(3, 5), 16), b = parseInt(hex.slice(5, 7), 16);
      var doc = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' });
      var y = 18;
      var ensurePage = function (need) { if (y + need > 280) { doc.addPage(); y = 18; } };

      doc.setFontSize(22); doc.setFont(undefined, 'bold'); doc.setTextColor(15, 23, 42);
      doc.text(state.name || 'Your Name', 15, y); y += 6.5;
      if (state.title) {
        doc.setFontSize(12); doc.setFont(undefined, 'bold'); doc.setTextColor(r, g, b);
        doc.text(state.title, 15, y); y += 5.5;
      }
      var contactLine = [state.email, state.phone, state.location, state.website].filter(Boolean).join('  |  ');
      if (contactLine) {
        doc.setFontSize(9.5); doc.setFont(undefined, 'normal'); doc.setTextColor(71, 85, 105);
        var cl = doc.splitTextToSize(contactLine, 180);
        doc.text(cl, 15, y); y += cl.length * 4.5 + 2;
      }
      doc.setDrawColor(r, g, b); doc.setLineWidth(0.7); doc.line(15, y, 195, y); y += 7;

      function sectionHeader(label) {
        ensurePage(14);
        doc.setFontSize(10.5); doc.setFont(undefined, 'bold'); doc.setTextColor(r, g, b);
        doc.text(label.toUpperCase(), 15, y); y += 2;
        doc.setDrawColor(226, 232, 240); doc.setLineWidth(0.3); doc.line(15, y, 195, y); y += 5;
        doc.setTextColor(30, 41, 59); doc.setFont(undefined, 'normal'); doc.setFontSize(10);
      }

      if (state.summary) {
        sectionHeader('Summary');
        var sl = doc.splitTextToSize(state.summary, 180);
        ensurePage(sl.length * 4.8);
        doc.text(sl, 15, y); y += sl.length * 4.8 + 4;
      }
      var validExp = state.experience.filter(function (e) { return e.role || e.company; });
      if (validExp.length) {
        sectionHeader('Experience');
        validExp.forEach(function (ex) {
          ensurePage(16);
          doc.setFont(undefined, 'bold'); doc.setTextColor(15, 23, 42);
          doc.text(ex.role || '', 15, y);
          if (ex.dates) doc.text(ex.dates, 195, y, { align: 'right' });
          y += 4.6;
          doc.setFont(undefined, 'normal'); doc.setTextColor(71, 85, 105);
          if (ex.company) { doc.text(ex.company, 15, y); y += 4.6; }
          if (ex.details) {
            doc.setTextColor(30, 41, 59);
            var dl = doc.splitTextToSize(ex.details, 180);
            ensurePage(dl.length * 4.6);
            doc.text(dl, 15, y); y += dl.length * 4.6;
          }
          y += 3.5;
        });
      }
      var validEdu = state.education.filter(function (e) { return e.degree || e.school; });
      if (validEdu.length) {
        sectionHeader('Education');
        validEdu.forEach(function (ed) {
          ensurePage(12);
          doc.setFont(undefined, 'bold'); doc.setTextColor(15, 23, 42);
          doc.text(ed.degree || '', 15, y);
          if (ed.year) doc.text(ed.year, 195, y, { align: 'right' });
          y += 4.6;
          doc.setFont(undefined, 'normal'); doc.setTextColor(71, 85, 105);
          doc.text([ed.school, ed.grade].filter(Boolean).join('  •  '), 15, y); y += 6.5;
        });
      }
      if (state.skills) {
        sectionHeader('Skills');
        var skl = doc.splitTextToSize(state.skills, 180);
        doc.text(skl, 15, y); y += skl.length * 4.8 + 4;
      }
      if (state.languages) {
        sectionHeader('Languages & Achievements');
        var ll = doc.splitTextToSize(state.languages, 180);
        doc.text(ll, 15, y);
      }
      doc.save((state.name || 'resume').toLowerCase().replace(/[^\w]+/g, '-') + '-resume.pdf');
      K.showToast('Resume PDF downloaded');
    });

    renderRepeaters();
    renderPreview();
  };

  // 15. Age & Date Difference Calculator
  R['age-calculator'] = function (container) {
    var mode = 'age';
    container.innerHTML =
      '<div class="stack">' +
        '<div class="seg-tabs" id="age-mode">' +
          '<button type="button" class="seg-btn is-active" data-m="age">Exact Age</button>' +
          '<button type="button" class="seg-btn" data-m="diff">Date Difference</button>' +
        '</div>' +
        '<div class="form-grid cols-2">' +
          '<div class="field"><label class="field-label" for="age-start" id="age-start-lbl">Date of Birth</label><input type="date" id="age-start" class="input" value="2000-01-15" /></div>' +
          '<div class="field"><label class="field-label" for="age-end" id="age-end-lbl">Calculate age on</label><input type="date" id="age-end" class="input" value="' + K.todayISO() + '" /></div>' +
        '</div>' +
        '<div id="age-results" class="stats-grid cols-3"></div>' +
      '</div>';

    var startEl = container.querySelector('#age-start');
    var endEl = container.querySelector('#age-end');
    var startLbl = container.querySelector('#age-start-lbl');
    var endLbl = container.querySelector('#age-end-lbl');
    var resEl = container.querySelector('#age-results');

    function calc() {
      var res = C.calcDateDiff(startEl.value, endEl.value);
      if (res.error) { K.showAlert(res.error, 'error'); resEl.innerHTML = ''; return; }
      K.showAlert('');
      var html =
        '<div class="stat-box is-highlight"><div class="stat-label">' + (mode === 'age' ? 'Exact age' : 'Difference') + '</div><div class="stat-value">' + res.years + ' yrs ' + res.months + ' mo ' + res.days + ' d</div></div>' +
        '<div class="stat-box"><div class="stat-label">Total days</div><div class="stat-value">' + K.formatNum(res.totalDays, 0) + '</div><div class="stat-sub">' + K.formatNum(res.totalHours, 0) + ' hours</div></div>' +
        '<div class="stat-box"><div class="stat-label">Total weeks</div><div class="stat-value">' + K.formatNum(res.totalWeeks, 0) + ' wks</div><div class="stat-sub">+ ' + res.remWeekDays + ' day(s)</div></div>' +
        '<div class="stat-box"><div class="stat-label">Total months</div><div class="stat-value">' + K.formatNum(res.totalMonths, 0) + ' mo</div><div class="stat-sub">+ ' + res.days + ' day(s)</div></div>';
      if (mode === 'age') {
        html += '<div class="stat-box"><div class="stat-label">Next birthday</div><div class="stat-value">' + res.daysToNextBirthday + ' days</div><div class="stat-sub">Falls on ' + res.nextBirthdayWeekday + '</div></div>';
      }
      resEl.innerHTML = html;
    }

    container.querySelector('#age-mode').addEventListener('click', function (e) {
      var b = e.target.closest('.seg-btn');
      if (!b) return;
      container.querySelectorAll('#age-mode .seg-btn').forEach(function (x) { x.classList.remove('is-active'); });
      b.classList.add('is-active');
      mode = b.getAttribute('data-m');
      startLbl.textContent = mode === 'age' ? 'Date of Birth' : 'Start Date';
      endLbl.textContent = mode === 'age' ? 'Calculate age on' : 'End Date';
      calc();
      K.scrollToSection(resEl);
    });
    startEl.addEventListener('input', calc);
    endEl.addEventListener('input', calc);
    calc();
  };

  // 16. Word Counter & Text Case Converter
  R['word-counter'] = function (container) {
    container.innerHTML =
      '<div class="stack">' +
        '<div class="stats-grid cols-4" id="wc-stats"></div>' +
        '<div class="field"><label class="field-label" for="wc-text">Type or paste your text</label><textarea id="wc-text" class="textarea" style="min-height:190px" placeholder="Start typing or paste text here..."></textarea></div>' +
        '<div class="preset-row" id="wc-cases">' +
          '<button type="button" class="preset-btn" data-case="upper">UPPERCASE</button>' +
          '<button type="button" class="preset-btn" data-case="lower">lowercase</button>' +
          '<button type="button" class="preset-btn" data-case="title">Title Case</button>' +
          '<button type="button" class="preset-btn" data-case="sentence">Sentence case</button>' +
          '<button type="button" class="preset-btn" data-case="spaces">Clean extra spaces</button>' +
          '<button type="button" class="preset-btn" data-case="oneline">Remove line breaks</button>' +
        '</div>' +
        '<div class="btn-row">' +
          '<button type="button" class="btn btn-primary" id="wc-copy">Copy Text</button>' +
          '<button type="button" class="btn btn-secondary" id="wc-dl">Download .txt</button>' +
          '<button type="button" class="btn btn-secondary" id="wc-clear">Clear Text</button>' +
        '</div>' +
      '</div>';

    var ta = container.querySelector('#wc-text');
    var statsEl = container.querySelector('#wc-stats');

    function update() {
      var st = C.analyzeText(ta.value);
      statsEl.innerHTML =
        '<div class="stat-box is-highlight"><div class="stat-label">Words</div><div class="stat-value">' + st.words + '</div></div>' +
        '<div class="stat-box"><div class="stat-label">Characters</div><div class="stat-value">' + st.chars + '</div><div class="stat-sub">' + st.charsNoSpaces + ' without spaces</div></div>' +
        '<div class="stat-box"><div class="stat-label">Sentences</div><div class="stat-value">' + st.sentences + '</div><div class="stat-sub">' + st.paragraphs + ' paragraph(s)</div></div>' +
        '<div class="stat-box"><div class="stat-label">Reading time</div><div class="stat-value">' + (st.readMinutes ? '~' + st.readMinutes + ' min' : '0 min') + '</div></div>';
    }

    ta.addEventListener('input', update);
    container.querySelector('#wc-cases').addEventListener('click', function (e) {
      var b = e.target.closest('[data-case]');
      if (!b) return;
      ta.value = C.convertTextCase(ta.value, b.getAttribute('data-case'));
      update();
    });
    container.querySelector('#wc-copy').addEventListener('click', function () {
      if (!ta.value) { K.showToast('Nothing to copy yet.'); return; }
      K.copyText(ta.value, 'Text copied');
    });
    container.querySelector('#wc-dl').addEventListener('click', function () {
      if (!ta.value) { K.showToast('Type some text first.'); return; }
      K.downloadBlob(new Blob([ta.value], { type: 'text/plain;charset=utf-8' }), 'text-document.txt');
    });
    container.querySelector('#wc-clear').addEventListener('click', function () { ta.value = ''; update(); ta.focus(); });
    update();
  };

  // 17. Notes & To-Do List (localStorage)
  R['notes-todo'] = function (container) {
    var todos = K.readStore(K.STORAGE_KEYS.todos, []);
    var notes = K.readStore(K.STORAGE_KEYS.notes, []);
    var tab = 'todo';
    var todoFilter = 'all';
    var selectedNoteId = notes.length ? notes[0].id : null;

    container.innerHTML =
      '<div class="stack">' +
        '<div class="seg-tabs" id="nt-tabs">' +
          '<button type="button" class="seg-btn is-active" data-t="todo">To-Do List</button>' +
          '<button type="button" class="seg-btn" data-t="notes">Quick Notes</button>' +
        '</div>' +
        '<div id="nt-todo-panel" class="stack">' +
          '<form id="nt-todo-form" class="form-grid cols-3" style="align-items:end">' +
            '<div class="field" style="grid-column:span 2 / span 2"><label class="field-label" for="nt-todo-in">New task</label><input id="nt-todo-in" class="input" placeholder="e.g. Print exam admit card" required /></div>' +
            '<div class="field"><label class="field-label" for="nt-todo-pri">Priority</label><select id="nt-todo-pri" class="select"><option value="medium">Medium</option><option value="high">High</option><option value="low">Low</option></select></div>' +
            '<div class="btn-row" style="grid-column:1 / -1"><button type="submit" class="btn btn-primary">Add Task</button><button type="button" class="btn btn-secondary btn-sm" id="nt-clear-done">Clear Completed</button></div>' +
          '</form>' +
          '<div class="preset-row" id="nt-todo-filters">' +
            '<button type="button" class="preset-btn is-active" data-f="all">All</button>' +
            '<button type="button" class="preset-btn" data-f="active">Active</button>' +
            '<button type="button" class="preset-btn" data-f="done">Completed</button>' +
          '</div>' +
          '<div id="nt-todo-list" class="stack" style="gap:8px"></div>' +
        '</div>' +
        '<div id="nt-notes-panel" class="stack" hidden>' +
          '<div class="btn-row">' +
            '<button type="button" class="btn btn-primary btn-sm" id="nt-new-note">+ New Note</button>' +
            '<button type="button" class="btn btn-secondary btn-sm" id="nt-dl-note">Download Selected .txt</button>' +
          '</div>' +
          '<div class="split-layout wide-right">' +
            '<div id="nt-note-list" class="stack" style="gap:8px"></div>' +
            '<div class="stack" id="nt-note-editor">' +
              '<div class="field"><label class="field-label" for="nt-note-title">Note title</label><input id="nt-note-title" class="input" placeholder="Untitled note" /></div>' +
              '<div class="field"><label class="field-label" for="nt-note-body">Content</label><textarea id="nt-note-body" class="textarea" style="min-height:220px" placeholder="Write your note here..."></textarea></div>' +
              '<button type="button" class="btn btn-danger btn-sm" id="nt-del-note" style="align-self:flex-start">Delete Note</button>' +
            '</div>' +
          '</div>' +
        '</div>' +
      '</div>';

    var todoPanel = container.querySelector('#nt-todo-panel');
    var notesPanel = container.querySelector('#nt-notes-panel');
    var todoListEl = container.querySelector('#nt-todo-list');
    var noteListEl = container.querySelector('#nt-note-list');
    var noteTitleEl = container.querySelector('#nt-note-title');
    var noteBodyEl = container.querySelector('#nt-note-body');
    var noteEditor = container.querySelector('#nt-note-editor');

    function renderTodos() {
      var filtered = todos.filter(function (t) {
        if (todoFilter === 'active') return !t.done;
        if (todoFilter === 'done') return t.done;
        return true;
      });
      if (!filtered.length) {
        todoListEl.innerHTML = '<div class="empty-state" style="padding:24px"><p class="empty-title">No tasks here</p><p class="empty-text">Add a task above. Everything stays saved on this device.</p></div>';
        return;
      }
      todoListEl.innerHTML = filtered.map(function (t) {
        return (
          '<div class="todo-item" data-id="' + K.escapeHtml(t.id) + '">' +
            '<input type="checkbox" data-toggle="' + K.escapeHtml(t.id) + '"' + (t.done ? ' checked' : '') + ' aria-label="Mark task complete" />' +
            '<div class="todo-text' + (t.done ? ' is-done' : '') + '">' +
              '<div>' + K.escapeHtml(t.text) + '</div>' +
              '<span class="priority-tag ' + K.escapeHtml(t.priority) + '">' + K.escapeHtml(t.priority.charAt(0).toUpperCase() + t.priority.slice(1)) + ' priority</span>' +
            '</div>' +
            '<button type="button" class="mini-btn is-danger" data-del="' + K.escapeHtml(t.id) + '" aria-label="Delete task">&times;</button>' +
          '</div>'
        );
      }).join('');
    }

    function renderNotes() {
      if (!notes.length) {
        noteListEl.innerHTML = '<div class="empty-state" style="padding:20px"><p class="empty-title">No notes yet</p><p class="empty-text">Tap + New Note to start writing.</p></div>';
        noteEditor.hidden = true;
        return;
      }
      noteEditor.hidden = false;
      var active = notes.find(function (n) { return n.id === selectedNoteId; }) || notes[0];
      selectedNoteId = active.id;
      noteListEl.innerHTML = notes.map(function (n) {
        return (
          '<button type="button" class="note-card' + (n.id === active.id ? ' is-selected' : '') + '" data-nid="' + K.escapeHtml(n.id) + '" style="text-align:left;cursor:pointer">' +
            '<strong style="font-size:14px">' + K.escapeHtml(n.title || 'Untitled note') + '</strong>' +
            '<span class="field-hint" style="white-space:nowrap;overflow:hidden;text-overflow:ellipsis">' + K.escapeHtml((n.body || 'Empty note').slice(0, 60)) + '</span>' +
          '</button>'
        );
      }).join('');
      if (document.activeElement !== noteTitleEl) noteTitleEl.value = active.title || '';
      if (document.activeElement !== noteBodyEl) noteBodyEl.value = active.body || '';
    }

    container.querySelector('#nt-tabs').addEventListener('click', function (e) {
      var b = e.target.closest('.seg-btn');
      if (!b) return;
      container.querySelectorAll('#nt-tabs .seg-btn').forEach(function (x) { x.classList.remove('is-active'); });
      b.classList.add('is-active');
      tab = b.getAttribute('data-t');
      todoPanel.hidden = tab !== 'todo';
      notesPanel.hidden = tab !== 'notes';
      if (tab === 'notes') renderNotes();
    });

    container.querySelector('#nt-todo-form').addEventListener('submit', function (e) {
      e.preventDefault();
      var inp = container.querySelector('#nt-todo-in');
      var txt = inp.value.trim();
      if (!txt) return;
      todos.unshift({ id: 't' + Date.now(), text: txt, priority: container.querySelector('#nt-todo-pri').value, done: false });
      K.writeStore(K.STORAGE_KEYS.todos, todos);
      inp.value = '';
      renderTodos();
    });

    container.querySelector('#nt-todo-filters').addEventListener('click', function (e) {
      var b = e.target.closest('[data-f]');
      if (!b) return;
      container.querySelectorAll('#nt-todo-filters .preset-btn').forEach(function (x) { x.classList.remove('is-active'); });
      b.classList.add('is-active');
      todoFilter = b.getAttribute('data-f');
      renderTodos();
    });

    todoListEl.addEventListener('change', function (e) {
      var id = e.target.getAttribute('data-toggle');
      if (!id) return;
      todos.forEach(function (t) { if (t.id === id) t.done = e.target.checked; });
      K.writeStore(K.STORAGE_KEYS.todos, todos);
      renderTodos();
    });
    todoListEl.addEventListener('click', function (e) {
      var del = e.target.closest('[data-del]');
      if (!del) return;
      var id = del.getAttribute('data-del');
      todos = todos.filter(function (t) { return t.id !== id; });
      K.writeStore(K.STORAGE_KEYS.todos, todos);
      renderTodos();
    });
    container.querySelector('#nt-clear-done').addEventListener('click', function () {
      todos = todos.filter(function (t) { return !t.done; });
      K.writeStore(K.STORAGE_KEYS.todos, todos);
      renderTodos();
    });

    container.querySelector('#nt-new-note').addEventListener('click', function () {
      var id = 'n' + Date.now();
      notes.unshift({ id: id, title: 'New Note', body: '' });
      selectedNoteId = id;
      K.writeStore(K.STORAGE_KEYS.notes, notes);
      renderNotes();
      noteTitleEl.focus();
    });
    noteListEl.addEventListener('click', function (e) {
      var card = e.target.closest('[data-nid]');
      if (!card) return;
      selectedNoteId = card.getAttribute('data-nid');
      renderNotes();
    });
    function saveActiveNote() {
      var active = notes.find(function (n) { return n.id === selectedNoteId; });
      if (!active) return;
      active.title = noteTitleEl.value;
      active.body = noteBodyEl.value;
      K.writeStore(K.STORAGE_KEYS.notes, notes);
      renderNotes();
    }
    noteTitleEl.addEventListener('input', saveActiveNote);
    noteBodyEl.addEventListener('input', saveActiveNote);
    container.querySelector('#nt-del-note').addEventListener('click', function () {
      notes = notes.filter(function (n) { return n.id !== selectedNoteId; });
      selectedNoteId = notes.length ? notes[0].id : null;
      K.writeStore(K.STORAGE_KEYS.notes, notes);
      renderNotes();
    });
    container.querySelector('#nt-dl-note').addEventListener('click', function () {
      var active = notes.find(function (n) { return n.id === selectedNoteId; });
      if (!active) return;
      K.downloadBlob(new Blob([active.title + '\n\n' + active.body], { type: 'text/plain;charset=utf-8' }), (active.title || 'note').replace(/[^\w-]+/g, '_') + '.txt');
    });

    renderTodos();
  };

  // 18. Pomodoro Study Timer
  R['pomodoro-timer'] = function (container) {
    var todayKey = K.todayISO();
    var pomoSaved = K.readStore(K.STORAGE_KEYS.pomo, { date: todayKey, count: 0 });
    if (pomoSaved.date !== todayKey) pomoSaved = { date: todayKey, count: 0 };

    var modes = { focus: { label: 'Focus Session', min: 25 }, short: { label: 'Short Break', min: 5 }, long: { label: 'Long Break', min: 15 } };
    var currentMode = 'focus';
    var totalSec = 25 * 60;
    var leftSec = totalSec;
    var timerId = null;
    var r = 104;
    var circ = 2 * Math.PI * r;

    container.innerHTML =
      '<div class="pomo-wrap">' +
        '<div class="seg-tabs" id="pm-modes">' +
          '<button type="button" class="seg-btn is-active" data-m="focus">Focus (25m)</button>' +
          '<button type="button" class="seg-btn" data-m="short">Short Break (5m)</button>' +
          '<button type="button" class="seg-btn" data-m="long">Long Break (15m)</button>' +
        '</div>' +
        '<div class="pomo-ring-wrap">' +
          '<svg viewBox="0 0 240 240" width="240" height="240" aria-hidden="true">' +
            '<circle cx="120" cy="120" r="' + r + '" fill="none" stroke="var(--surface-muted)" stroke-width="14" />' +
            '<circle id="pm-progress" cx="120" cy="120" r="' + r + '" fill="none" stroke="var(--accent)" stroke-width="14" stroke-linecap="round" stroke-dasharray="' + circ.toFixed(2) + '" stroke-dashoffset="0" transform="rotate(-90 120 120)" />' +
          '</svg>' +
          '<div class="pomo-time">' +
            '<div class="pomo-digits" id="pm-digits">25:00</div>' +
            '<div class="pomo-mode-label" id="pm-label">Focus Session</div>' +
          '</div>' +
        '</div>' +
        '<div class="btn-row">' +
          '<button type="button" class="btn btn-primary" id="pm-start">Start</button>' +
          '<button type="button" class="btn btn-secondary" id="pm-reset">Reset</button>' +
        '</div>' +
        '<div class="form-grid cols-2" style="width:100%;max-width:480px">' +
          '<div class="field"><label class="field-label" for="pm-custom">Custom minutes</label><input type="number" id="pm-custom" class="input input-mono" min="1" max="180" value="25" /></div>' +
          '<div class="field"><label class="field-label" for="pm-task">Current goal</label><input type="text" id="pm-task" class="input" placeholder="e.g. Revise Chapter 4" /></div>' +
        '</div>' +
        '<div class="stat-box" style="text-align:center;min-width:220px"><div class="stat-label">Focus sessions completed today</div><div class="stat-value" id="pm-count">' + pomoSaved.count + '</div></div>' +
        '<label class="checkbox-row"><input type="checkbox" id="pm-sound" checked /> Play gentle chime when done</label>' +
      '</div>';

    var digitsEl = container.querySelector('#pm-digits');
    var labelEl = container.querySelector('#pm-label');
    var progEl = container.querySelector('#pm-progress');
    var startBtn = container.querySelector('#pm-start');
    var customEl = container.querySelector('#pm-custom');
    var countEl = container.querySelector('#pm-count');
    var soundEl = container.querySelector('#pm-sound');

    function playChime() {
      if (!soundEl.checked) return;
      try {
        var AudioCtx = window.AudioContext || window.webkitAudioContext;
        var ctx = new AudioCtx();
        var osc = ctx.createOscillator();
        var gain = ctx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(660, ctx.currentTime);
        gain.gain.setValueAtTime(0.18, ctx.currentTime);
        gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.9);
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start();
        osc.stop(ctx.currentTime + 0.9);
      } catch (e) {}
    }

    function render() {
      var m = Math.floor(leftSec / 60);
      var s = leftSec % 60;
      digitsEl.textContent = String(m).padStart(2, '0') + ':' + String(s).padStart(2, '0');
      labelEl.textContent = modes[currentMode].label;
      var frac = totalSec > 0 ? leftSec / totalSec : 0;
      progEl.setAttribute('stroke-dashoffset', String(circ * (1 - frac)));
      startBtn.textContent = timerId ? 'Pause' : 'Start';
    }

    function stop() {
      if (timerId) { clearInterval(timerId); timerId = null; }
      render();
    }

    function setMode(m) {
      stop();
      currentMode = m;
      totalSec = modes[m].min * 60;
      leftSec = totalSec;
      customEl.value = modes[m].min;
      render();
    }

    startBtn.addEventListener('click', function () {
      if (timerId) { stop(); return; }
      if (leftSec <= 0) leftSec = totalSec;
      timerId = setInterval(function () {
        leftSec--;
        if (leftSec <= 0) {
          leftSec = 0;
          stop();
          playChime();
          if (currentMode === 'focus') {
            pomoSaved.count += 1;
            K.writeStore(K.STORAGE_KEYS.pomo, pomoSaved);
            countEl.textContent = String(pomoSaved.count);
            K.showAlert('Focus session complete! Take a short break.', 'success');
          } else {
            K.showAlert('Break finished! Ready for your next session?', 'success');
          }
        }
        render();
      }, 1000);
      render();
    });

    container.querySelector('#pm-reset').addEventListener('click', function () { stop(); leftSec = totalSec; K.showAlert(''); render(); });
    container.querySelector('#pm-modes').addEventListener('click', function (e) {
      var b = e.target.closest('.seg-btn');
      if (!b) return;
      container.querySelectorAll('#pm-modes .seg-btn').forEach(function (x) { x.classList.remove('is-active'); });
      b.classList.add('is-active');
      setMode(b.getAttribute('data-m'));
    });
    customEl.addEventListener('change', function () {
      var mins = Math.max(1, Math.min(180, Math.round(Number(customEl.value) || 25)));
      customEl.value = mins;
      stop();
      totalSec = mins * 60;
      leftSec = totalSec;
      render();
    });

    K.setCleanup(stop);
    render();
  };
})(typeof window !== 'undefined' ? window : globalThis);

/* =========================================================================
 * 7. UTILITIES (19 - 22)
 * ========================================================================= */
(function (global) {
  'use strict';
  if (typeof document === 'undefined' || !global.__KGT_INTERNAL) return;
  var K = global.__KGT_INTERNAL;
  var R = K.RENDERERS;
  var C = global.KGT_CORE;

  // 19. QR Code Generator (Link, Text, WiFi, UPI ID)
  R['qr-generator'] = function (container) {
    var mode = 'url';
    container.innerHTML =
      '<div class="split-layout wide-left">' +
        '<div class="stack">' +
          '<div class="seg-tabs" id="qr-tabs">' +
            '<button type="button" class="seg-btn is-active" data-m="url">Link / URL</button>' +
            '<button type="button" class="seg-btn" data-m="text">Plain Text</button>' +
            '<button type="button" class="seg-btn" data-m="wifi">WiFi</button>' +
            '<button type="button" class="seg-btn" data-m="upi">UPI ID</button>' +
          '</div>' +
          '<div id="qr-fields" class="stack"></div>' +
          '<div class="form-grid cols-3">' +
            '<div class="field"><label class="field-label" for="qr-size">PNG Size</label><select id="qr-size" class="select"><option value="256">256 × 256 px</option><option value="512" selected>512 × 512 px</option><option value="1024">1024 × 1024 px</option></select></div>' +
            '<div class="field"><label class="field-label" for="qr-fg">QR Color</label><input type="color" id="qr-fg" class="color-input" value="#0f172a" /></div>' +
            '<div class="field"><label class="field-label" for="qr-bg">Background</label><input type="color" id="qr-bg" class="color-input" value="#ffffff" /></div>' +
          '</div>' +
          '<div class="btn-row">' +
            '<button type="button" class="btn btn-primary" id="qr-gen-btn">Generate QR Code</button>' +
            '<button type="button" class="btn btn-secondary" id="qr-dl-btn" disabled>Download PNG</button>' +
            '<button type="button" class="btn btn-secondary" id="qr-share-btn" disabled>Share</button>' +
          '</div>' +
        '</div>' +
        '<div class="preview-box">' +
          '<div class="qr-canvas-box is-empty" id="qr-canvas-box"><p class="qr-empty-note" id="qr-empty-note">Enter details to generate your QR code</p><canvas id="qr-canvas" width="256" height="256"></canvas></div>' +
          '<div class="code-box" id="qr-payload-box" hidden></div>' +
        '</div>' +
      '</div>';

    var fieldsEl = container.querySelector('#qr-fields');
    var canvas = container.querySelector('#qr-canvas');
    var canvasBox = container.querySelector('#qr-canvas-box');
    var emptyNote = container.querySelector('#qr-empty-note');
    var dlBtn = container.querySelector('#qr-dl-btn');
    var shareBtn = container.querySelector('#qr-share-btn');
    var payloadBox = container.querySelector('#qr-payload-box');
    var sizeEl = container.querySelector('#qr-size');
    var fgEl = container.querySelector('#qr-fg');
    var bgEl = container.querySelector('#qr-bg');

    function renderFields() {
      if (mode === 'url') {
        fieldsEl.innerHTML = '<div class="field"><label class="field-label" for="qr-url">Website link</label><input id="qr-url" class="input" placeholder="https://example.com" /></div>';
      } else if (mode === 'text') {
        fieldsEl.innerHTML = '<div class="field"><label class="field-label" for="qr-text">Text message</label><textarea id="qr-text" class="textarea" placeholder="Write any message, address or note..."></textarea></div>';
      } else if (mode === 'wifi') {
        fieldsEl.innerHTML =
          '<div class="form-grid cols-2">' +
            '<div class="field"><label class="field-label" for="qr-ssid">WiFi name (SSID)</label><input id="qr-ssid" class="input" placeholder="MyHomeWiFi" /></div>' +
            '<div class="field"><label class="field-label" for="qr-enc">Security</label><select id="qr-enc" class="select"><option value="WPA">WPA / WPA2</option><option value="WEP">WEP</option><option value="nopass">No password</option></select></div>' +
          '</div>' +
          '<div class="field"><label class="field-label" for="qr-pw">WiFi password</label><input id="qr-pw" class="input" placeholder="Enter password" /></div>' +
          '<label class="checkbox-row"><input type="checkbox" id="qr-hidden" /> Hidden network</label>';
      } else {
        fieldsEl.innerHTML =
          '<div class="form-grid cols-2">' +
            '<div class="field"><label class="field-label" for="qr-upi">UPI ID</label><input id="qr-upi" class="input input-mono" placeholder="shopname@upi" /></div>' +
            '<div class="field"><label class="field-label" for="qr-pn">Payee / Shop name</label><input id="qr-pn" class="input" placeholder="KGT Store" /></div>' +
            '<div class="field"><label class="field-label" for="qr-am">Amount ₹ (optional)</label><input type="number" id="qr-am" class="input input-mono" min="1" step="any" placeholder="Leave blank for any amount" /></div>' +
            '<div class="field"><label class="field-label" for="qr-tn">Note (optional)</label><input id="qr-tn" class="input" placeholder="Bill payment" /></div>' +
          '</div>';
      }
      fieldsEl.querySelectorAll('input, textarea, select').forEach(function (el) {
        el.addEventListener('input', function () { generate(true); });
        el.addEventListener('change', function () { generate(true); });
      });
    }

    function readData() {
      if (mode === 'url') return { url: (container.querySelector('#qr-url') || {}).value || '' };
      if (mode === 'text') return { text: (container.querySelector('#qr-text') || {}).value || '' };
      if (mode === 'wifi') {
        return {
          ssid: (container.querySelector('#qr-ssid') || {}).value || '',
          encryption: (container.querySelector('#qr-enc') || {}).value || 'WPA',
          password: (container.querySelector('#qr-pw') || {}).value || '',
          hidden: !!(container.querySelector('#qr-hidden') || {}).checked
        };
      }
      return {
        upiId: (container.querySelector('#qr-upi') || {}).value || '',
        name: (container.querySelector('#qr-pn') || {}).value || '',
        amount: (container.querySelector('#qr-am') || {}).value || '',
        note: (container.querySelector('#qr-tn') || {}).value || ''
      };
    }

    function generate(silent) {
      var res = C.buildQRPayload(mode, readData());
      if (res.error) {
        dlBtn.disabled = true;
        shareBtn.disabled = true;
        payloadBox.hidden = true;
        if (canvasBox) canvasBox.classList.add('is-empty');
        if (emptyNote) emptyNote.hidden = false;
        if (!silent) K.showAlert(res.error, 'error');
        return;
      }
      var qrcodeFn = K.ensureLib('qrcode', 'QR generator');
      if (!qrcodeFn) return;
      K.showAlert('');
      try {
        var qr = qrcodeFn(0, 'M');
        qr.addData(res.payload);
        qr.make();
        var count = qr.getModuleCount();
        var quiet = 4;
        var outSize = Number(sizeEl.value) || 512;
        canvas.width = outSize;
        canvas.height = outSize;
        var ctx = canvas.getContext('2d');
        ctx.fillStyle = bgEl.value;
        ctx.fillRect(0, 0, outSize, outSize);
        var cell = outSize / (count + quiet * 2);
        ctx.fillStyle = fgEl.value;
        for (var r = 0; r < count; r++) {
          for (var c = 0; c < count; c++) {
            if (qr.isDark(r, c)) {
              ctx.fillRect(Math.floor((c + quiet) * cell), Math.floor((r + quiet) * cell), Math.ceil(cell), Math.ceil(cell));
            }
          }
        }
        if (canvasBox) canvasBox.classList.remove('is-empty');
        if (emptyNote) emptyNote.hidden = true;
        payloadBox.textContent = res.payload;
        payloadBox.hidden = false;
        dlBtn.disabled = false;
        shareBtn.disabled = false;
      } catch (err) {
        dlBtn.disabled = true;
        shareBtn.disabled = true;
        K.showAlert('Text is too long for a standard QR code.', 'error');
      }
    }

    container.querySelector('#qr-tabs').addEventListener('click', function (e) {
      var b = e.target.closest('.seg-btn');
      if (!b) return;
      container.querySelectorAll('#qr-tabs .seg-btn').forEach(function (x) { x.classList.remove('is-active'); });
      b.classList.add('is-active');
      mode = b.getAttribute('data-m');
      K.showAlert('');
      renderFields();
      generate(true);
    });
    [sizeEl, fgEl, bgEl].forEach(function (el) { el.addEventListener('change', function () { generate(true); }); });
    container.querySelector('#qr-gen-btn').addEventListener('click', function () {
      generate(false);
      K.scrollToSection(container.querySelector('#qr-canvas-box'), { force: true });
    });
    dlBtn.addEventListener('click', function () {
      K.canvasToBlob(canvas, 'image/png', 1).then(function (blob) {
        K.downloadBlob(blob, 'kgt-qr-' + mode + '.png');
        K.showToast('QR code PNG downloaded');
      });
    });
    shareBtn.addEventListener('click', function () {
      K.canvasToBlob(canvas, 'image/png', 1).then(function (blob) {
        K.shareFile(blob, 'kgt-qr-' + mode + '.png', 'QR Code');
      });
    });

    renderFields();
    generate(true);
  };

  // 20. QR Code Scanner from uploaded image
  R['qr-scanner'] = function (container) {
    var lastText = '';
    container.innerHTML =
      '<div class="stack">' +
        K.makeDropzoneHtml('qrs', 'Drop a QR code image or tap to upload', 'Reads JPG, PNG or WebP screenshots locally on your device.', 'image/jpeg,image/png,image/webp', false) +
        '<div id="qrs-result-wrap" class="stack" hidden>' +
          '<div class="split-layout">' +
            '<div class="preview-box"><img id="qrs-img" alt="Uploaded QR image" /><span class="preview-caption" id="qrs-type"></span></div>' +
            '<div class="stack">' +
              '<div class="field-label">Decoded content</div>' +
              '<div class="code-box" id="qrs-output"></div>' +
              '<div class="btn-row">' +
                '<button type="button" class="btn btn-primary" id="qrs-copy-btn">Copy Result</button>' +
                '<a id="qrs-open-link" class="btn btn-secondary" target="_blank" rel="noopener noreferrer" hidden>Open Link</a>' +
              '</div>' +
            '</div>' +
          '</div>' +
        '</div>' +
      '</div>';

    var wrap = container.querySelector('#qrs-result-wrap');
    var imgEl = container.querySelector('#qrs-img');
    var outEl = container.querySelector('#qrs-output');
    var typeEl = container.querySelector('#qrs-type');
    var openLink = container.querySelector('#qrs-open-link');
    var currentUrl = null;

    function scanImage(img) {
      var jsQR = K.ensureLib('jsQR', 'QR scanner');
      if (!jsQR) return null;
      var scales = [1, 0.75, 0.5, 1.5];
      var maxDim = Math.max(img.naturalWidth, img.naturalHeight);
      for (var i = 0; i < scales.length; i++) {
        var s = scales[i];
        var w = Math.max(60, Math.round(img.naturalWidth * s));
        var h = Math.max(60, Math.round(img.naturalHeight * s));
        if (Math.max(w, h) > 1600) {
          var clamp = 1600 / Math.max(w, h);
          w = Math.round(w * clamp);
          h = Math.round(h * clamp);
        }
        var c = document.createElement('canvas');
        c.width = w; c.height = h;
        var ctx = c.getContext('2d', { willReadFrequently: true });
        ctx.drawImage(img, 0, 0, w, h);
        var data = ctx.getImageData(0, 0, w, h);
        var code = jsQR(data.data, w, h, { inversionAttempts: 'attemptBoth' });
        if (code && code.data) return code.data;
        if (maxDim < 200 && i === 1) break;
      }
      return null;
    }

    K.wireDropzone(container.querySelector('#qrs-zone'), container.querySelector('#qrs-input'), function (files) {
      K.showAlert('');
      wrap.hidden = false;
      outEl.textContent = 'Scanning QR code...';
      typeEl.textContent = 'Processing locally on your device';
      openLink.hidden = true;
      K.scrollToSection(wrap, { always: true });
      K.loadImageFromFile(files[0]).then(function (imgObj) {
        if (currentUrl) URL.revokeObjectURL(currentUrl);
        currentUrl = imgObj.url;
        imgEl.src = imgObj.url;
        wrap.hidden = false;
        var decoded = scanImage(imgObj.img);
        if (!decoded) {
          lastText = '';
          outEl.textContent = 'No QR code detected in this image.';
          typeEl.textContent = 'Try a clearer, closer or higher-contrast photo.';
          openLink.hidden = true;
          K.showAlert('Could not find a readable QR code in that image. Make sure the whole square code is clear and well lit.', 'warning');
          K.scrollToSection(wrap);
          return;
        }
        lastText = decoded;
        outEl.textContent = decoded;
        if (/^https?:\/\//i.test(decoded)) {
          typeEl.textContent = 'Detected: Website link';
          openLink.href = decoded;
          openLink.hidden = false;
        } else if (/^WIFI:/i.test(decoded)) {
          typeEl.textContent = 'Detected: WiFi network';
          openLink.hidden = true;
        } else if (/^upi:\/\//i.test(decoded)) {
          typeEl.textContent = 'Detected: UPI payment code';
          openLink.hidden = true;
        } else {
          typeEl.textContent = 'Detected: Text data';
          openLink.hidden = true;
        }
        K.showAlert('QR code decoded successfully!', 'success');
        K.scrollToSection(wrap);
      }).catch(function (err) {
        K.showAlert(err.message, 'error');
      });
    });

    container.querySelector('#qrs-copy-btn').addEventListener('click', function () {
      if (!lastText) return;
      K.copyText(lastText, 'Decoded text copied');
    });
    K.setCleanup(function () { if (currentUrl) URL.revokeObjectURL(currentUrl); });
  };

  // 21. Strong Password Generator (crypto.getRandomValues)
  R['password-generator'] = function (container) {
    container.innerHTML =
      '<div class="stack">' +
        '<div class="pw-output-box">' +
          '<div class="pw-value" id="pw-val">—</div>' +
          '<button type="button" class="btn btn-primary btn-sm" id="pw-copy">Copy</button>' +
        '</div>' +
        '<div>' +
          '<div class="field-label" style="margin-bottom:6px"><span id="pw-strength-lbl">Strength</span><span id="pw-entropy" class="field-hint"></span></div>' +
          '<div class="strength-meter"><div class="strength-fill" id="pw-strength-fill"></div></div>' +
        '</div>' +
        '<div class="field"><label class="field-label" for="pw-len">Password length <strong id="pw-len-val">16</strong></label><input type="range" id="pw-len" class="range-input" min="6" max="64" value="16" /></div>' +
        '<div class="form-grid cols-2">' +
          '<label class="checkbox-row"><input type="checkbox" id="pw-upper" checked /> Uppercase (A–Z)</label>' +
          '<label class="checkbox-row"><input type="checkbox" id="pw-lower" checked /> Lowercase (a–z)</label>' +
          '<label class="checkbox-row"><input type="checkbox" id="pw-num" checked /> Numbers (0–9)</label>' +
          '<label class="checkbox-row"><input type="checkbox" id="pw-sym" checked /> Symbols (!@#$%&amp;*)</label>' +
          '<label class="checkbox-row"><input type="checkbox" id="pw-no-amb" /> Avoid similar (0 O 1 l I)</label>' +
        '</div>' +
        '<div class="btn-row">' +
          '<button type="button" class="btn btn-primary" id="pw-gen">Generate New</button>' +
          '<button type="button" class="btn btn-secondary" id="pw-bulk">Generate 5 Options</button>' +
        '</div>' +
        '<div id="pw-bulk-list" class="stack" style="gap:8px" hidden></div>' +
      '</div>';

    var valEl = container.querySelector('#pw-val');
    var lenEl = container.querySelector('#pw-len');
    var lenVal = container.querySelector('#pw-len-val');
    var fillEl = container.querySelector('#pw-strength-fill');
    var lblEl = container.querySelector('#pw-strength-lbl');
    var entEl = container.querySelector('#pw-entropy');
    var bulkEl = container.querySelector('#pw-bulk-list');

    function getCharset() {
      var upper = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';
      var lower = 'abcdefghijklmnopqrstuvwxyz';
      var nums = '0123456789';
      var syms = '!@#$%^&*()-_=+[]{}:;,.?';
      var noAmb = container.querySelector('#pw-no-amb').checked;
      var strip = function (s) { return noAmb ? s.replace(/[0O1lI]/g, '') : s; };
      var sets = [];
      if (container.querySelector('#pw-upper').checked) sets.push(strip(upper));
      if (container.querySelector('#pw-lower').checked) sets.push(strip(lower));
      if (container.querySelector('#pw-num').checked) sets.push(strip(nums));
      if (container.querySelector('#pw-sym').checked) sets.push(syms);
      return sets.filter(Boolean);
    }

    function secureRandomInt(max) {
      var arr = new Uint32Array(1);
      var limit = Math.floor(0x100000000 / max) * max;
      do {
        (window.crypto || window.msCrypto).getRandomValues(arr);
      } while (arr[0] >= limit);
      return arr[0] % max;
    }

    function makeOne(len, sets) {
      var pool = sets.join('');
      var chars = [];
      for (var s = 0; s < sets.length && chars.length < len; s++) {
        chars.push(sets[s][secureRandomInt(sets[s].length)]);
      }
      while (chars.length < len) {
        chars.push(pool[secureRandomInt(pool.length)]);
      }
      // Fisher-Yates shuffle
      for (var i = chars.length - 1; i > 0; i--) {
        var j = secureRandomInt(i + 1);
        var tmp = chars[i]; chars[i] = chars[j]; chars[j] = tmp;
      }
      return chars.join('');
    }

    function generateSingle() {
      var sets = getCharset();
      if (!sets.length) {
        K.showAlert('Select at least one character type.', 'error');
        valEl.textContent = '—';
        return;
      }
      K.showAlert('');
      var len = Number(lenEl.value);
      lenVal.textContent = String(len);
      var pw = makeOne(len, sets);
      valEl.textContent = pw;
      var st = C.evaluatePasswordStrength(len, sets.join('').length);
      lblEl.textContent = 'Strength: ' + st.label;
      entEl.textContent = '~' + st.entropy + ' bits';
      fillEl.style.width = st.pct + '%';
      fillEl.style.background = st.color;
    }

    container.querySelector('#pw-gen').addEventListener('click', function () {
      generateSingle();
      K.scrollToSection(valEl.closest('.pw-output-box') || valEl, { force: true });
    });
    lenEl.addEventListener('input', generateSingle);
    container.querySelectorAll('input[type="checkbox"]').forEach(function (cb) { cb.addEventListener('change', generateSingle); });
    container.querySelector('#pw-copy').addEventListener('click', function () {
      if (valEl.textContent && valEl.textContent !== '—') K.copyText(valEl.textContent, 'Password copied');
    });
    container.querySelector('#pw-bulk').addEventListener('click', function () {
      var sets = getCharset();
      if (!sets.length) { K.showAlert('Select at least one character type.', 'error'); return; }
      var len = Number(lenEl.value);
      bulkEl.hidden = false;
      var rows = '';
      for (var i = 0; i < 5; i++) {
        var p = makeOne(len, sets);
        rows += '<div class="pw-output-box" style="padding:10px 12px"><span class="pw-value" style="font-size:14px">' + K.escapeHtml(p) + '</span><button type="button" class="btn btn-secondary btn-sm" data-cp="' + K.escapeHtml(p) + '">Copy</button></div>';
      }
      bulkEl.innerHTML = rows;
      K.scrollToSection(bulkEl, { force: true });
    });
    bulkEl.addEventListener('click', function (e) {
      var b = e.target.closest('[data-cp]');
      if (b) K.copyText(b.getAttribute('data-cp'), 'Password copied');
    });

    generateSingle();
  };

  // 22. Unit Converter
  R['unit-converter'] = function (container) {
    var catKeys = Object.keys(C.UNIT_DEFS);
    var cat = 'length';
    container.innerHTML =
      '<div class="stack">' +
        '<div class="preset-row" id="uc-cats">' +
          catKeys.map(function (k, idx) {
            return '<button type="button" class="preset-btn' + (idx === 0 ? ' is-active' : '') + '" data-cat="' + k + '">' + K.escapeHtml(C.UNIT_DEFS[k].label) + '</button>';
          }).join('') +
        '</div>' +
        '<div class="form-grid cols-3" style="align-items:end">' +
          '<div class="field"><label class="field-label" for="uc-val">Value</label><input type="number" id="uc-val" class="input input-mono" value="1" step="any" /></div>' +
          '<div class="field"><label class="field-label" for="uc-from">From</label><select id="uc-from" class="select"></select></div>' +
          '<div class="field"><label class="field-label" for="uc-to">To</label><select id="uc-to" class="select"></select></div>' +
        '</div>' +
        '<div class="btn-row"><button type="button" class="btn btn-secondary btn-sm" id="uc-swap">Swap Units</button></div>' +
        '<div class="stat-box is-highlight"><div class="stat-label" id="uc-out-lbl">Converted result</div><div class="stat-value" id="uc-out">—</div></div>' +
        '<div class="table-wrap"><table class="data-table"><thead><tr><th>Unit</th><th class="num">Equivalent Value</th></tr></thead><tbody id="uc-all"></tbody></table></div>' +
      '</div>';

    var valEl = container.querySelector('#uc-val');
    var fromEl = container.querySelector('#uc-from');
    var toEl = container.querySelector('#uc-to');
    var outLbl = container.querySelector('#uc-out-lbl');
    var outEl = container.querySelector('#uc-out');
    var allEl = container.querySelector('#uc-all');

    function populateUnits() {
      var units = C.UNIT_DEFS[cat].units;
      var keys = Object.keys(units);
      var opts = keys.map(function (k) { return '<option value="' + k + '">' + K.escapeHtml(units[k].label) + '</option>'; }).join('');
      fromEl.innerHTML = opts;
      toEl.innerHTML = opts;
      if (keys.length >= 2) {
        fromEl.value = cat === 'length' ? 'm' : (cat === 'weight' ? 'kg' : keys[0]);
        toEl.value = cat === 'length' ? 'ft' : (cat === 'weight' ? 'lb' : keys[1]);
      }
      convert();
    }

    function convert() {
      var val = valEl.value;
      var res = C.convertUnit(val, cat, fromEl.value, toEl.value);
      if (res.error) { K.showAlert(res.error, 'error'); return; }
      K.showAlert('');
      var units = C.UNIT_DEFS[cat].units;
      outLbl.textContent = K.formatNum(val, 6) + ' ' + units[fromEl.value].label + ' =';
      outEl.textContent = K.formatNum(res.value, 6) + ' ' + units[toEl.value].label;
      allEl.innerHTML = Object.keys(units).map(function (k) {
        var r = C.convertUnit(val, cat, fromEl.value, k);
        return '<tr><td>' + K.escapeHtml(units[k].label) + '</td><td class="num">' + K.formatNum(r.value, 6) + '</td></tr>';
      }).join('');
    }

    container.querySelector('#uc-cats').addEventListener('click', function (e) {
      var b = e.target.closest('[data-cat]');
      if (!b) return;
      container.querySelectorAll('#uc-cats .preset-btn').forEach(function (x) { x.classList.remove('is-active'); });
      b.classList.add('is-active');
      cat = b.getAttribute('data-cat');
      populateUnits();
    });
    container.querySelector('#uc-swap').addEventListener('click', function () {
      var tmp = fromEl.value; fromEl.value = toEl.value; toEl.value = tmp; convert();
    });
    [valEl, fromEl, toEl].forEach(function (el) { el.addEventListener('input', convert); el.addEventListener('change', convert); });
    populateUnits();
  };
})(typeof window !== 'undefined' ? window : globalThis);

/* =========================================================================
 * 7B. NEW TOOLS: PDF TO IMAGES, WATERMARK, SIGNATURE, OCR, CGPA, TYPING, BG
 * ========================================================================= */
(function (global) {
  'use strict';
  if (typeof document === 'undefined' || !global.__KGT_INTERNAL) return;
  var K = global.__KGT_INTERNAL;
  var C = global.KGT_CORE;
  var R = K.RENDERERS;

  var PDF_WORKER_URL = 'https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.worker.min.js';
  var OCR_WORKER_URL = 'https://cdn.jsdelivr.net/npm/tesseract.js@5.1.1/dist/worker.min.js';
  var OCR_CORE_URL = 'https://cdn.jsdelivr.net/npm/tesseract.js-core@5.1.1/tesseract-core.wasm.js';
  var OCR_LANG_BASE = 'https://tessdata.projectnaptha.com/4.0.0';

  function baseFileName(name) {
    return String(name || 'file').replace(/\.[^.]+$/, '').replace(/[^a-zA-Z0-9_-]+/g, '-').slice(0, 48) || 'file';
  }

  function hexToRgb01(hex) {
    var clean = String(hex || '#000000').replace('#', '');
    if (clean.length === 3) clean = clean[0] + clean[0] + clean[1] + clean[1] + clean[2] + clean[2];
    var n = parseInt(clean, 16);
    if (!isFinite(n)) n = 0;
    return { r: ((n >> 16) & 255) / 255, g: ((n >> 8) & 255) / 255, b: (n & 255) / 255 };
  }

  // 23. PDF to Images
  R['pdf-to-images'] = function (container) {
    var state = { file: null, arrayBuf: null, pdfDoc: null, totalPages: 0, results: [], cancelled: false };

    container.innerHTML =
      '<div class="stack">' +
        K.makeDropzoneHtml('p2i-drop', 'Drop a PDF file here or tap to browse', 'Convert every page or chosen pages into PNG or JPG images', 'application/pdf,.pdf', false) +
        '<div id="p2i-controls" hidden class="stack">' +
          '<div class="stats-grid cols-3">' +
            '<div class="stat-box"><div class="stat-label">File</div><div class="stat-value" id="p2i-fname" style="font-size:15px">—</div></div>' +
            '<div class="stat-box"><div class="stat-label">Total Pages</div><div class="stat-value" id="p2i-pages">0</div></div>' +
            '<div class="stat-box"><div class="stat-label">Size</div><div class="stat-value" id="p2i-fsize">0 KB</div></div>' +
          '</div>' +
          '<div class="form-grid cols-3">' +
            '<div class="field">' +
              '<label class="field-label" for="p2i-fmt">Image Format</label>' +
              '<select id="p2i-fmt" class="select"><option value="png">PNG (Sharp text)</option><option value="jpeg">JPG (Smaller size)</option></select>' +
            '</div>' +
            '<div class="field">' +
              '<label class="field-label" for="p2i-scale">Quality / Scale</label>' +
              '<select id="p2i-scale" class="select"><option value="1">Normal (1x)</option><option value="1.5" selected>High (1.5x)</option><option value="2">Print Ready (2x)</option></select>' +
            '</div>' +
            '<div class="field">' +
              '<label class="field-label" for="p2i-range">Pages <span class="field-hint">e.g. all or 1, 3-5</span></label>' +
              '<input type="text" id="p2i-range" class="input" value="all" placeholder="all or 1, 3-5" />' +
            '</div>' +
          '</div>' +
          '<div class="btn-row">' +
            '<button type="button" class="btn btn-primary" id="p2i-convert-btn">Convert to Images</button>' +
            '<button type="button" class="btn btn-secondary" id="p2i-dl-all-btn" hidden>Download All Pages</button>' +
          '</div>' +
          '<div class="progress-wrap" id="p2i-progress-wrap" hidden>' +
            '<div class="field-label"><span id="p2i-progress-label">Rendering pages...</span><span id="p2i-progress-pct">0%</span></div>' +
            '<div class="progress-bar"><div class="progress-fill" id="p2i-progress-fill"></div></div>' +
          '</div>' +
          '<div class="pdf-pages-grid" id="p2i-grid"></div>' +
        '</div>' +
      '</div>';

    var controls = container.querySelector('#p2i-controls');
    var fnameEl = container.querySelector('#p2i-fname');
    var pagesEl = container.querySelector('#p2i-pages');
    var fsizeEl = container.querySelector('#p2i-fsize');
    var fmtEl = container.querySelector('#p2i-fmt');
    var scaleEl = container.querySelector('#p2i-scale');
    var rangeEl = container.querySelector('#p2i-range');
    var convertBtn = container.querySelector('#p2i-convert-btn');
    var dlAllBtn = container.querySelector('#p2i-dl-all-btn');
    var progWrap = container.querySelector('#p2i-progress-wrap');
    var progLabel = container.querySelector('#p2i-progress-label');
    var progPct = container.querySelector('#p2i-progress-pct');
    var progFill = container.querySelector('#p2i-progress-fill');
    var gridEl = container.querySelector('#p2i-grid');

    function clearResults() {
      state.results.forEach(function (r) { if (r.url) URL.revokeObjectURL(r.url); });
      state.results = [];
      gridEl.innerHTML = '';
      dlAllBtn.hidden = true;
    }

    K.setCleanup(function () {
      state.cancelled = true;
      clearResults();
      if (state.pdfDoc && state.pdfDoc.destroy) { try { state.pdfDoc.destroy(); } catch (e) {} }
    });

    K.wireDropzone(container.querySelector('#p2i-drop-zone'), container.querySelector('#p2i-drop-input'), function (files) {
      var file = files[0];
      if (!file) return;
      if (!/\.pdf$/i.test(file.name) && file.type !== 'application/pdf') {
        K.showAlert('Please choose a valid PDF file.', 'error');
        return;
      }
      var pdfjsLib = K.ensureLib('pdfjsLib', 'PDF reader');
      if (!pdfjsLib) return;
      pdfjsLib.GlobalWorkerOptions.workerSrc = PDF_WORKER_URL;
      K.showAlert('');
      clearResults();
      state.file = file;
      fnameEl.textContent = file.name.length > 22 ? file.name.slice(0, 19) + '...' : file.name;
      pagesEl.textContent = '...';
      fsizeEl.textContent = K.formatBytes(file.size);
      controls.hidden = false;
      K.scrollToSection(controls, { always: true });
      file.arrayBuffer().then(function (buf) {
        state.arrayBuf = buf;
        return pdfjsLib.getDocument({ data: new Uint8Array(buf.slice(0)) }).promise;
      }).then(function (doc) {
        if (state.cancelled) return;
        if (state.pdfDoc && state.pdfDoc.destroy) { try { state.pdfDoc.destroy(); } catch (e) {} }
        state.pdfDoc = doc;
        state.totalPages = doc.numPages;
        fnameEl.textContent = file.name.length > 22 ? file.name.slice(0, 19) + '...' : file.name;
        pagesEl.textContent = String(doc.numPages);
        fsizeEl.textContent = K.formatBytes(file.size);
        controls.hidden = false;
        rangeEl.value = 'all';
        K.showToast('PDF loaded (' + doc.numPages + ' page' + (doc.numPages === 1 ? '' : 's') + ')');
        K.scrollToSection(controls);
      }).catch(function () {
        K.showAlert('Could not open this PDF. It may be corrupted or password-protected.', 'error');
      });
    });

    convertBtn.addEventListener('click', function () {
      if (!state.pdfDoc) return;
      var rawRange = (rangeEl.value || '').trim().toLowerCase();
      var pageNums = [];
      if (!rawRange || rawRange === 'all') {
        for (var p = 1; p <= state.totalPages; p++) pageNums.push(p);
      } else {
        var parsed = C.parsePageRanges(rawRange, state.totalPages);
        if (parsed.error) { K.showAlert(parsed.error, 'error'); return; }
        parsed.pages.forEach(function (num) { pageNums.push(num); });
      }
      if (!pageNums.length) {
        K.showAlert('Enter a valid page range such as "all" or "1, 3-5".', 'error');
        return;
      }

      K.showAlert('');
      clearResults();
      var fmt = fmtEl.value;
      var mime = fmt === 'jpeg' ? 'image/jpeg' : 'image/png';
      var ext = fmt === 'jpeg' ? 'jpg' : 'png';
      var scale = Number(scaleEl.value) || 1.5;
      var prefix = baseFileName(state.file.name);

      convertBtn.disabled = true;
      progWrap.hidden = false;
      progFill.style.width = '0%';
      progPct.textContent = '0%';
      progLabel.textContent = 'Rendering 0 of ' + pageNums.length + '...';

      var i = 0;
      function renderNext() {
        if (state.cancelled) return;
        if (i >= pageNums.length) {
          convertBtn.disabled = false;
          progLabel.textContent = 'Done! Converted ' + pageNums.length + ' page' + (pageNums.length === 1 ? '' : 's') + '.';
          dlAllBtn.hidden = pageNums.length < 2;
          K.showAlert('Converted ' + pageNums.length + ' page' + (pageNums.length === 1 ? '' : 's') + ' to ' + ext.toUpperCase() + '.', 'success');
          return;
        }
        var pageNo = pageNums[i];
        state.pdfDoc.getPage(pageNo).then(function (page) {
          var viewport = page.getViewport({ scale: scale });
          var canvas = document.createElement('canvas');
          canvas.width = Math.round(viewport.width);
          canvas.height = Math.round(viewport.height);
          var ctx = canvas.getContext('2d');
          ctx.fillStyle = '#ffffff';
          ctx.fillRect(0, 0, canvas.width, canvas.height);
          return page.render({ canvasContext: ctx, viewport: viewport }).promise.then(function () {
            return K.canvasToBlob(canvas, mime, fmt === 'jpeg' ? 0.92 : undefined);
          });
        }).then(function (blob) {
          if (state.cancelled) return;
          var url = URL.createObjectURL(blob);
          var outName = prefix + '-page-' + pageNo + '.' + ext;
          state.results.push({ pageNo: pageNo, blob: blob, url: url, name: outName });

          var card = document.createElement('div');
          card.className = 'pdf-page-card';
          card.innerHTML =
            '<img src="' + url + '" alt="PDF page ' + pageNo + '" loading="lazy" />' +
            '<div class="field-label" style="width:100%"><span>Page ' + pageNo + '</span><span class="field-hint">' + K.formatBytes(blob.size) + '</span></div>' +
            '<button type="button" class="btn btn-secondary btn-sm btn-block" data-dl-idx="' + (state.results.length - 1) + '">Download</button>';
          gridEl.appendChild(card);

          i++;
          var pct = Math.round((i / pageNums.length) * 100);
          progFill.style.width = pct + '%';
          progPct.textContent = pct + '%';
          progLabel.textContent = 'Rendering ' + i + ' of ' + pageNums.length + '...';
          setTimeout(renderNext, 20);
        }).catch(function () {
          convertBtn.disabled = false;
          K.showAlert('Failed to render page ' + pageNo + '. Try a lower scale.', 'error');
        });
      }
      renderNext();
      K.scrollToSection(gridEl);
    });

    gridEl.addEventListener('click', function (e) {
      var btn = e.target.closest('[data-dl-idx]');
      if (!btn) return;
      var item = state.results[Number(btn.getAttribute('data-dl-idx'))];
      if (item) K.downloadBlob(item.blob, item.name);
    });

    dlAllBtn.addEventListener('click', function () {
      if (!state.results.length) return;
      state.results.forEach(function (item, idx) {
        setTimeout(function () { K.downloadBlob(item.blob, item.name); }, idx * 240);
      });
      K.showToast('Downloading ' + state.results.length + ' images...');
    });
  };

  // 24. Watermark Photos & PDFs
  R['watermark-tool'] = function (container) {
    var state = { file: null, isPdf: false, imgObj: null, pdfBytes: null, logoImg: null, logoBytes: null, logoMime: '', mode: 'text' };

    container.innerHTML =
      '<div class="stack">' +
        K.makeDropzoneHtml('wm-drop', 'Drop a photo or PDF here or tap to browse', 'Add a text or logo watermark to images and PDFs on your device', 'image/*,application/pdf,.pdf', false) +
        '<div id="wm-controls" hidden class="split-layout wide-right">' +
          '<div class="stack">' +
            '<div class="seg-tabs" role="tablist">' +
              '<button type="button" class="seg-btn is-active" data-wm-mode="text">Text Watermark</button>' +
              '<button type="button" class="seg-btn" data-wm-mode="logo">Logo Image</button>' +
            '</div>' +
            '<div id="wm-text-opts" class="stack">' +
              '<div class="field">' +
                '<label class="field-label" for="wm-text">Watermark Text</label>' +
                '<input type="text" id="wm-text" class="input" value="KGT Studio" placeholder="Enter watermark text" />' +
              '</div>' +
              '<div class="form-grid cols-2">' +
                '<div class="field">' +
                  '<label class="field-label" for="wm-color">Colour</label>' +
                  '<input type="color" id="wm-color" class="color-input" value="#0f172a" />' +
                '</div>' +
                '<div class="field">' +
                  '<label class="field-label" for="wm-size">Size <span id="wm-size-val" class="field-hint">40</span></label>' +
                  '<input type="range" id="wm-size" class="range-input" min="12" max="120" value="40" />' +
                '</div>' +
              '</div>' +
            '</div>' +
            '<div id="wm-logo-opts" class="stack" hidden>' +
              '<div class="field">' +
                '<label class="field-label" for="wm-logo-file">Upload Logo (PNG / JPG)</label>' +
                '<input type="file" id="wm-logo-file" class="input" accept="image/png,image/jpeg,image/webp" />' +
              '</div>' +
              '<div class="field">' +
                '<label class="field-label" for="wm-logo-scale">Logo Width % <span id="wm-logo-scale-val" class="field-hint">24%</span></label>' +
                '<input type="range" id="wm-logo-scale" class="range-input" min="5" max="70" value="24" />' +
              '</div>' +
            '</div>' +
            '<div class="form-grid cols-2">' +
              '<div class="field">' +
                '<label class="field-label" for="wm-opacity">Opacity <span id="wm-opacity-val" class="field-hint">35%</span></label>' +
                '<input type="range" id="wm-opacity" class="range-input" min="5" max="100" value="35" />' +
              '</div>' +
              '<div class="field">' +
                '<label class="field-label" for="wm-angle">Angle <span id="wm-angle-val" class="field-hint">-30°</span></label>' +
                '<input type="range" id="wm-angle" class="range-input" min="-60" max="60" value="-30" />' +
              '</div>' +
            '</div>' +
            '<div class="field">' +
              '<label class="field-label" for="wm-pos">Position</label>' +
              '<select id="wm-pos" class="select">' +
                '<option value="center">Center</option>' +
                '<option value="tile">Repeated Diagonal Tile</option>' +
                '<option value="bottom-right">Bottom Right</option>' +
                '<option value="bottom-left">Bottom Left</option>' +
                '<option value="top-right">Top Right</option>' +
                '<option value="top-left">Top Left</option>' +
              '</select>' +
            '</div>' +
            '<button type="button" class="btn btn-primary btn-block" id="wm-download-btn">Download Watermarked File</button>' +
          '</div>' +
          '<div class="preview-box">' +
            '<canvas id="wm-canvas" hidden></canvas>' +
            '<div id="wm-pdf-info" class="stack" hidden style="text-align:center;padding:24px 12px">' +
              '<strong id="wm-pdf-name" style="font-size:16px">PDF ready</strong>' +
              '<p class="field-hint" style="margin:0">Adjust your watermark settings and click Download to stamp every page of the PDF privately.</p>' +
            '</div>' +
            '<span class="preview-caption" id="wm-caption">Live preview</span>' +
          '</div>' +
        '</div>' +
      '</div>';

    var controls = container.querySelector('#wm-controls');
    var canvas = container.querySelector('#wm-canvas');
    var pdfInfo = container.querySelector('#wm-pdf-info');
    var pdfNameEl = container.querySelector('#wm-pdf-name');
    var captionEl = container.querySelector('#wm-caption');
    var textOpts = container.querySelector('#wm-text-opts');
    var logoOpts = container.querySelector('#wm-logo-opts');
    var textEl = container.querySelector('#wm-text');
    var colorEl = container.querySelector('#wm-color');
    var sizeEl = container.querySelector('#wm-size');
    var sizeVal = container.querySelector('#wm-size-val');
    var logoInput = container.querySelector('#wm-logo-file');
    var logoScaleEl = container.querySelector('#wm-logo-scale');
    var logoScaleVal = container.querySelector('#wm-logo-scale-val');
    var opacityEl = container.querySelector('#wm-opacity');
    var opacityVal = container.querySelector('#wm-opacity-val');
    var angleEl = container.querySelector('#wm-angle');
    var angleVal = container.querySelector('#wm-angle-val');
    var posEl = container.querySelector('#wm-pos');
    var dlBtn = container.querySelector('#wm-download-btn');

    function renderImagePreview() {
      if (state.isPdf || !state.imgObj) return;
      var img = state.imgObj.img;
      var maxSide = 1800;
      var scale = Math.min(1, maxSide / Math.max(img.naturalWidth, img.naturalHeight));
      var w = Math.max(1, Math.round(img.naturalWidth * scale));
      var h = Math.max(1, Math.round(img.naturalHeight * scale));
      canvas.width = w;
      canvas.height = h;
      var ctx = canvas.getContext('2d');
      ctx.clearRect(0, 0, w, h);
      ctx.drawImage(img, 0, 0, w, h);

      var alpha = (Number(opacityEl.value) || 35) / 100;
      var angle = (Number(angleEl.value) || 0) * (Math.PI / 180);
      var pos = posEl.value;
      ctx.save();
      ctx.globalAlpha = alpha;

      function getCoords(itemW, itemH, margin) {
        if (pos === 'bottom-right') return { x: w - itemW / 2 - margin, y: h - itemH / 2 - margin };
        if (pos === 'bottom-left') return { x: itemW / 2 + margin, y: h - itemH / 2 - margin };
        if (pos === 'top-right') return { x: w - itemW / 2 - margin, y: itemH / 2 + margin };
        if (pos === 'top-left') return { x: itemW / 2 + margin, y: itemH / 2 + margin };
        return { x: w / 2, y: h / 2 };
      }

      if (state.mode === 'text') {
        var text = (textEl.value || '').trim();
        if (text) {
          var fontSize = Math.max(12, Math.round((Number(sizeEl.value) || 40) * (w / 700)));
          ctx.font = '700 ' + fontSize + 'px "Plus Jakarta Sans", system-ui, sans-serif';
          ctx.fillStyle = colorEl.value || '#0f172a';
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          var metrics = ctx.measureText(text);
          if (pos === 'tile') {
            var stepX = Math.max(metrics.width + fontSize * 2.2, w / 3.2);
            var stepY = Math.max(fontSize * 3.5, h / 4);
            for (var ty = -h * 0.2; ty < h * 1.25; ty += stepY) {
              for (var tx = -w * 0.2; tx < w * 1.25; tx += stepX) {
                ctx.save();
                ctx.translate(tx, ty);
                ctx.rotate(angle);
                ctx.fillText(text, 0, 0);
                ctx.restore();
              }
            }
          } else {
            var pt = getCoords(metrics.width, fontSize, Math.round(w * 0.04));
            ctx.translate(pt.x, pt.y);
            ctx.rotate(angle);
            ctx.fillText(text, 0, 0);
          }
        }
      } else if (state.logoImg) {
        var lw = Math.max(20, Math.round(w * ((Number(logoScaleEl.value) || 24) / 100)));
        var lh = Math.max(20, Math.round((state.logoImg.naturalHeight / state.logoImg.naturalWidth) * lw));
        if (pos === 'tile') {
          var sx = lw * 1.8;
          var sy = lh * 2.2;
          for (var ly = lh / 2; ly < h + lh; ly += sy) {
            for (var lx = lw / 2; lx < w + lw; lx += sx) {
              ctx.save();
              ctx.translate(lx, ly);
              ctx.rotate(angle);
              ctx.drawImage(state.logoImg, -lw / 2, -lh / 2, lw, lh);
              ctx.restore();
            }
          }
        } else {
          var lp = getCoords(lw, lh, Math.round(w * 0.04));
          ctx.translate(lp.x, lp.y);
          ctx.rotate(angle);
          ctx.drawImage(state.logoImg, -lw / 2, -lh / 2, lw, lh);
        }
      }
      ctx.restore();
      captionEl.textContent = img.naturalWidth + ' × ' + img.naturalHeight + ' px • Live preview';
    }

    function syncLabels() {
      sizeVal.textContent = sizeEl.value;
      logoScaleVal.textContent = logoScaleEl.value + '%';
      opacityVal.textContent = opacityEl.value + '%';
      angleVal.textContent = angleEl.value + '°';
      renderImagePreview();
    }

    container.querySelectorAll('[data-wm-mode]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        state.mode = btn.getAttribute('data-wm-mode');
        container.querySelectorAll('[data-wm-mode]').forEach(function (b) { b.classList.toggle('is-active', b === btn); });
        textOpts.hidden = state.mode !== 'text';
        logoOpts.hidden = state.mode !== 'logo';
        renderImagePreview();
      });
    });

    [textEl, colorEl, sizeEl, logoScaleEl, opacityEl, angleEl, posEl].forEach(function (el) {
      el.addEventListener('input', syncLabels);
      el.addEventListener('change', syncLabels);
    });

    logoInput.addEventListener('change', function () {
      var f = logoInput.files && logoInput.files[0];
      if (!f) return;
      state.logoMime = f.type;
      f.arrayBuffer().then(function (buf) {
        state.logoBytes = buf;
        return K.loadImageFromFile(f);
      }).then(function (obj) {
        state.logoImg = obj.img;
        renderImagePreview();
      }).catch(function () {
        K.showAlert('Could not read the logo image file.', 'error');
      });
    });

    K.wireDropzone(container.querySelector('#wm-drop-zone'), container.querySelector('#wm-drop-input'), function (files) {
      var f = files[0];
      if (!f) return;
      K.showAlert('');
      state.file = f;
      state.isPdf = f.type === 'application/pdf' || /\.pdf$/i.test(f.name);
      controls.hidden = false;
      K.scrollToSection(controls, { always: true });
      if (state.isPdf) {
        f.arrayBuffer().then(function (buf) {
          state.pdfBytes = buf;
          controls.hidden = false;
          canvas.hidden = true;
          pdfInfo.hidden = false;
          pdfNameEl.textContent = f.name + ' (' + K.formatBytes(f.size) + ')';
          captionEl.textContent = 'PDF mode • Watermark stamps every page';
          dlBtn.textContent = 'Download Watermarked PDF';
          K.scrollToSection(controls);
        }).catch(function () {
          K.showAlert('Could not read this PDF file.', 'error');
        });
      } else {
        K.loadImageFromFile(f).then(function (obj) {
          state.imgObj = obj;
          controls.hidden = false;
          canvas.hidden = false;
          pdfInfo.hidden = true;
          dlBtn.textContent = 'Download Watermarked Image';
          renderImagePreview();
          K.scrollToSection(controls);
        }).catch(function () {
          K.showAlert('Please upload a valid image (JPG, PNG, WebP) or PDF file.', 'error');
        });
      }
    });

    dlBtn.addEventListener('click', function () {
      if (!state.file) return;
      var outBase = baseFileName(state.file.name);
      if (!state.isPdf) {
        if (state.mode === 'logo' && !state.logoImg) {
          K.showAlert('Please upload a logo image first, or switch to Text Watermark.', 'error');
          return;
        }
        var mime = state.file.type === 'image/jpeg' ? 'image/jpeg' : 'image/png';
        var ext = mime === 'image/jpeg' ? 'jpg' : 'png';
        K.canvasToBlob(canvas, mime, 0.92).then(function (blob) {
          K.downloadBlob(blob, outBase + '-watermarked.' + ext);
          K.showToast('Watermarked image downloaded');
        });
        return;
      }

      var PDFLib = K.ensureLib('PDFLib', 'PDF');
      if (!PDFLib || !state.pdfBytes) return;
      if (state.mode === 'logo' && !state.logoBytes) {
        K.showAlert('Please upload a PNG or JPG logo image first.', 'error');
        return;
      }
      dlBtn.disabled = true;
      PDFLib.PDFDocument.load(state.pdfBytes.slice(0), { ignoreEncryption: true }).then(function (pdfDoc) {
        var pages = pdfDoc.getPages();
        var opacity = (Number(opacityEl.value) || 35) / 100;
        var angleDeg = Number(angleEl.value) || 0;
        var pos = posEl.value;

        var embedPromise = state.mode === 'text'
          ? pdfDoc.embedFont(PDFLib.StandardFonts.HelveticaBold)
          : (state.logoMime === 'image/png' ? pdfDoc.embedPng(state.logoBytes.slice(0)) : pdfDoc.embedJpg(state.logoBytes.slice(0)));

        return embedPromise.then(function (asset) {
          pages.forEach(function (page) {
            var dims = page.getSize();
            var pw = dims.width;
            var ph = dims.height;
            if (state.mode === 'text') {
              var text = (textEl.value || '').trim();
              if (!text) return;
              var fs = Math.max(12, Math.round((Number(sizeEl.value) || 40) * (pw / 595)));
              var rgb = hexToRgb01(colorEl.value);
              var tw = asset.widthOfTextAtSize(text, fs);
              if (pos === 'tile') {
                for (var y = fs; y < ph; y += Math.max(120, fs * 3.5)) {
                  for (var x = 20; x < pw; x += Math.max(180, tw + 60)) {
                    page.drawText(text, { x: x, y: y, size: fs, font: asset, color: PDFLib.rgb(rgb.r, rgb.g, rgb.b), opacity: opacity, rotate: PDFLib.degrees(-angleDeg) });
                  }
                }
              } else {
                var tx = pw / 2 - tw / 2;
                var ty = ph / 2 - fs / 2;
                if (pos === 'bottom-right') { tx = pw - tw - 28; ty = 28; }
                else if (pos === 'bottom-left') { tx = 28; ty = 28; }
                else if (pos === 'top-right') { tx = pw - tw - 28; ty = ph - fs - 28; }
                else if (pos === 'top-left') { tx = 28; ty = ph - fs - 28; }
                page.drawText(text, { x: tx, y: ty, size: fs, font: asset, color: PDFLib.rgb(rgb.r, rgb.g, rgb.b), opacity: opacity, rotate: PDFLib.degrees(-angleDeg) });
              }
            } else {
              var lw = Math.max(24, pw * ((Number(logoScaleEl.value) || 24) / 100));
              var lh = (asset.height / asset.width) * lw;
              if (pos === 'tile') {
                for (var ly = 24; ly < ph; ly += lh * 2.1) {
                  for (var lx = 24; lx < pw; lx += lw * 1.7) {
                    page.drawImage(asset, { x: lx, y: ly, width: lw, height: lh, opacity: opacity, rotate: PDFLib.degrees(-angleDeg) });
                  }
                }
              } else {
                var ix = pw / 2 - lw / 2;
                var iy = ph / 2 - lh / 2;
                if (pos === 'bottom-right') { ix = pw - lw - 24; iy = 24; }
                else if (pos === 'bottom-left') { ix = 24; iy = 24; }
                else if (pos === 'top-right') { ix = pw - lw - 24; iy = ph - lh - 24; }
                else if (pos === 'top-left') { ix = 24; iy = ph - lh - 24; }
                page.drawImage(asset, { x: ix, y: iy, width: lw, height: lh, opacity: opacity, rotate: PDFLib.degrees(-angleDeg) });
              }
            }
          });
          return pdfDoc.save();
        });
      }).then(function (bytes) {
        K.downloadBlob(new Blob([bytes], { type: 'application/pdf' }), outBase + '-watermarked.pdf');
        K.showAlert('Watermarked PDF downloaded successfully.', 'success');
      }).catch(function () {
        K.showAlert('Could not watermark this PDF. For logo mode, please use a PNG or JPG logo.', 'error');
      }).finally(function () {
        dlBtn.disabled = false;
      });
    });
  };

  // 25. Signature Maker (draw & download transparent PNG)
  R['signature-maker'] = function (container) {
    var strokes = [];
    var activeStroke = null;
    var inkColor = '#0f172a';
    var inkSize = 3.5;

    container.innerHTML =
      '<div class="stack">' +
        '<div class="form-grid cols-2">' +
          '<div class="field">' +
            '<span class="field-label">Ink Colour</span>' +
            '<div class="swatch-row">' +
              '<button type="button" class="swatch-btn is-active" data-sig-color="#0f172a"><span class="swatch-dot" style="background:#0f172a"></span>Black</button>' +
              '<button type="button" class="swatch-btn" data-sig-color="#1d4ed8"><span class="swatch-dot" style="background:#1d4ed8"></span>Royal Blue</button>' +
              '<button type="button" class="swatch-btn" data-sig-color="#1e3a8a"><span class="swatch-dot" style="background:#1e3a8a"></span>Navy</button>' +
              '<input type="color" id="sig-custom-color" class="color-input" value="#0f172a" style="width:46px;height:38px;padding:2px" aria-label="Custom ink colour" />' +
            '</div>' +
          '</div>' +
          '<div class="field">' +
            '<label class="field-label" for="sig-width">Pen Thickness <span id="sig-width-val" class="field-hint">3.5 px</span></label>' +
            '<input type="range" id="sig-width" class="range-input" min="1.5" max="9" step="0.5" value="3.5" />' +
          '</div>' +
        '</div>' +
        '<div class="sig-pad-wrap">' +
          '<canvas id="sig-canvas" width="900" height="320" aria-label="Signature drawing pad"></canvas>' +
        '</div>' +
        '<div class="btn-row" style="justify-content:space-between">' +
          '<label class="checkbox-row"><input type="checkbox" id="sig-trim" checked /> Auto-trim extra empty space</label>' +
          '<div class="btn-row">' +
            '<button type="button" class="btn btn-secondary btn-sm" id="sig-undo-btn" disabled>Undo</button>' +
            '<button type="button" class="btn btn-danger btn-sm" id="sig-clear-btn">Clear</button>' +
          '</div>' +
        '</div>' +
        '<div class="btn-row">' +
          '<button type="button" class="btn btn-primary" id="sig-dl-png">Download Transparent PNG</button>' +
          '<button type="button" class="btn btn-secondary" id="sig-dl-jpg">Download White JPG</button>' +
        '</div>' +
      '</div>';

    var canvas = container.querySelector('#sig-canvas');
    var ctx = canvas.getContext('2d', { willReadFrequently: true });
    var undoBtn = container.querySelector('#sig-undo-btn');
    var clearBtn = container.querySelector('#sig-clear-btn');
    var widthEl = container.querySelector('#sig-width');
    var widthVal = container.querySelector('#sig-width-val');
    var customColor = container.querySelector('#sig-custom-color');
    var trimEl = container.querySelector('#sig-trim');

    function redraw() {
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      strokes.forEach(function (st) {
        if (!st.pts.length) return;
        ctx.save();
        ctx.strokeStyle = st.color;
        ctx.fillStyle = st.color;
        ctx.lineWidth = st.size;
        ctx.lineCap = 'round';
        ctx.lineJoin = 'round';
        if (st.pts.length === 1) {
          ctx.beginPath();
          ctx.arc(st.pts[0].x, st.pts[0].y, st.size / 2, 0, Math.PI * 2);
          ctx.fill();
        } else {
          ctx.beginPath();
          ctx.moveTo(st.pts[0].x, st.pts[0].y);
          for (var i = 1; i < st.pts.length; i++) {
            ctx.lineTo(st.pts[i].x, st.pts[i].y);
          }
          ctx.stroke();
        }
        ctx.restore();
      });
      undoBtn.disabled = strokes.length === 0;
    }

    function getPos(e) {
      var rect = canvas.getBoundingClientRect();
      return {
        x: (e.clientX - rect.left) * (canvas.width / rect.width),
        y: (e.clientY - rect.top) * (canvas.height / rect.height)
      };
    }

    canvas.addEventListener('pointerdown', function (e) {
      e.preventDefault();
      if (canvas.setPointerCapture) { try { canvas.setPointerCapture(e.pointerId); } catch (err) {} }
      activeStroke = { color: inkColor, size: inkSize, pts: [getPos(e)] };
      strokes.push(activeStroke);
      redraw();
    });
    canvas.addEventListener('pointermove', function (e) {
      if (!activeStroke) return;
      e.preventDefault();
      activeStroke.pts.push(getPos(e));
      redraw();
    });
    function endStroke() { activeStroke = null; }
    canvas.addEventListener('pointerup', endStroke);
    canvas.addEventListener('pointercancel', endStroke);

    container.querySelectorAll('[data-sig-color]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        inkColor = btn.getAttribute('data-sig-color');
        customColor.value = inkColor;
        container.querySelectorAll('[data-sig-color]').forEach(function (b) { b.classList.toggle('is-active', b === btn); });
      });
    });
    customColor.addEventListener('input', function () {
      inkColor = customColor.value;
      container.querySelectorAll('[data-sig-color]').forEach(function (b) { b.classList.remove('is-active'); });
    });
    widthEl.addEventListener('input', function () {
      inkSize = Number(widthEl.value) || 3.5;
      widthVal.textContent = inkSize + ' px';
    });
    undoBtn.addEventListener('click', function () { strokes.pop(); redraw(); });
    clearBtn.addEventListener('click', function () { strokes = []; redraw(); K.showAlert(''); });

    function exportCanvas(asJpg) {
      if (!strokes.length) {
        K.showAlert('Please draw your signature first before downloading.', 'error');
        return;
      }
      K.showAlert('');
      var src = canvas;
      if (trimEl.checked) {
        var imgData = ctx.getImageData(0, 0, canvas.width, canvas.height).data;
        var minX = canvas.width, minY = canvas.height, maxX = 0, maxY = 0, found = false;
        for (var y = 0; y < canvas.height; y++) {
          for (var x = 0; x < canvas.width; x++) {
            if (imgData[(y * canvas.width + x) * 4 + 3] > 8) {
              if (x < minX) minX = x;
              if (y < minY) minY = y;
              if (x > maxX) maxX = x;
              if (y > maxY) maxY = y;
              found = true;
            }
          }
        }
        if (found) {
          var pad = 20;
          var cx = Math.max(0, minX - pad);
          var cy = Math.max(0, minY - pad);
          var cw = Math.min(canvas.width - cx, (maxX - minX) + pad * 2);
          var ch = Math.min(canvas.height - cy, (maxY - minY) + pad * 2);
          var tmp = document.createElement('canvas');
          tmp.width = cw;
          tmp.height = ch;
          var tctx = tmp.getContext('2d');
          if (asJpg) { tctx.fillStyle = '#ffffff'; tctx.fillRect(0, 0, cw, ch); }
          tctx.drawImage(canvas, cx, cy, cw, ch, 0, 0, cw, ch);
          src = tmp;
        }
      } else if (asJpg) {
        var flat = document.createElement('canvas');
        flat.width = canvas.width; flat.height = canvas.height;
        var fctx = flat.getContext('2d');
        fctx.fillStyle = '#ffffff'; fctx.fillRect(0, 0, flat.width, flat.height);
        fctx.drawImage(canvas, 0, 0);
        src = flat;
      }

      K.canvasToBlob(src, asJpg ? 'image/jpeg' : 'image/png', 0.95).then(function (blob) {
        K.downloadBlob(blob, asJpg ? 'signature-white.jpg' : 'signature-transparent.png');
        K.showToast(asJpg ? 'White JPG signature saved' : 'Transparent PNG signature saved');
      });
    }

    container.querySelector('#sig-dl-png').addEventListener('click', function () { exportCanvas(false); });
    container.querySelector('#sig-dl-jpg').addEventListener('click', function () { exportCanvas(true); });
  };

  // 26. Image to Text (OCR) — English & Hindi
  R['image-ocr'] = function (container) {
    var state = { file: null, imgUrl: null, worker: null, running: false };

    container.innerHTML =
      '<div class="stack">' +
        '<div class="form-grid cols-2">' +
          '<div class="field">' +
            '<label class="field-label" for="ocr-lang">Language</label>' +
            '<select id="ocr-lang" class="select">' +
              '<option value="eng">English</option>' +
              '<option value="hin">Hindi</option>' +
              '<option value="eng+hin">English + Hindi</option>' +
            '</select>' +
          '</div>' +
          '<div class="field">' +
            '<span class="field-label">Offline Support</span>' +
            '<button type="button" class="btn btn-secondary" id="ocr-cache-btn">Save English &amp; Hindi Packs Offline</button>' +
          '</div>' +
        '</div>' +
        K.makeDropzoneHtml('ocr-drop', 'Drop a photo or screenshot with text', 'Runs privately on your device — English and Hindi supported', 'image/*', false) +
        '<div id="ocr-work" hidden class="split-layout">' +
          '<div class="stack">' +
            '<div class="preview-box">' +
              '<img id="ocr-preview" alt="Uploaded OCR image preview" />' +
              '<span class="preview-caption" id="ocr-caption"></span>' +
            '</div>' +
            '<button type="button" class="btn btn-primary btn-block" id="ocr-run-btn">Extract Text</button>' +
            '<div class="progress-wrap" id="ocr-prog-wrap" hidden>' +
              '<div class="field-label"><span id="ocr-prog-label">Preparing reader...</span><span id="ocr-prog-pct">0%</span></div>' +
              '<div class="progress-bar"><div class="progress-fill" id="ocr-prog-fill"></div></div>' +
            '</div>' +
          '</div>' +
          '<div class="stack">' +
            '<div class="field">' +
              '<label class="field-label" for="ocr-output">Extracted Text <span id="ocr-count" class="field-hint">0 words</span></label>' +
              '<textarea id="ocr-output" class="textarea" rows="11" placeholder="Extracted text will appear here. You can edit it before copying or downloading." style="min-height:240px;font-family:inherit"></textarea>' +
            '</div>' +
            '<div class="btn-row">' +
              '<button type="button" class="btn btn-secondary" id="ocr-copy-btn">Copy Text</button>' +
              '<button type="button" class="btn btn-secondary" id="ocr-dl-btn">Download .txt</button>' +
            '</div>' +
          '</div>' +
        '</div>' +
      '</div>';

    var langEl = container.querySelector('#ocr-lang');
    var cacheBtn = container.querySelector('#ocr-cache-btn');
    var workEl = container.querySelector('#ocr-work');
    var previewImg = container.querySelector('#ocr-preview');
    var captionEl = container.querySelector('#ocr-caption');
    var runBtn = container.querySelector('#ocr-run-btn');
    var progWrap = container.querySelector('#ocr-prog-wrap');
    var progLabel = container.querySelector('#ocr-prog-label');
    var progPct = container.querySelector('#ocr-prog-pct');
    var progFill = container.querySelector('#ocr-prog-fill');
    var outputEl = container.querySelector('#ocr-output');
    var countEl = container.querySelector('#ocr-count');

    function updateWordCount() {
      var stats = C.analyzeText(outputEl.value);
      countEl.textContent = stats.words + ' word' + (stats.words === 1 ? '' : 's') + ' • ' + stats.chars + ' chars';
    }
    outputEl.addEventListener('input', updateWordCount);

    K.setCleanup(function () {
      if (state.imgUrl) { URL.revokeObjectURL(state.imgUrl); state.imgUrl = null; }
      if (state.worker && state.worker.terminate) { try { state.worker.terminate(); } catch (e) {} state.worker = null; }
    });

    cacheBtn.addEventListener('click', function () {
      var urls = [OCR_LANG_BASE + '/eng.traineddata.gz', OCR_LANG_BASE + '/hin.traineddata.gz'];
      if (navigator.serviceWorker && navigator.serviceWorker.controller) {
        cacheBtn.disabled = true;
        cacheBtn.textContent = 'Saving offline packs...';
        navigator.serviceWorker.controller.postMessage({ type: 'CACHE_OCR_LANGS', urls: urls });
        K.showToast('Downloading English & Hindi OCR packs...');
        setTimeout(function () {
          cacheBtn.disabled = false;
          cacheBtn.textContent = 'Save English & Hindi Packs Offline';
        }, 6000);
      } else if ('caches' in window) {
        cacheBtn.disabled = true;
        cacheBtn.textContent = 'Saving offline packs...';
        caches.open('kgt-studio-tools-v9').then(function (cache) {
          return Promise.all(urls.map(function (u) {
            return fetch(u).then(function (res) { if (res.ok) return cache.put(u, res); });
          }));
        }).then(function () {
          K.showAlert('English and Hindi OCR packs are saved on your device for offline use.', 'success');
        }).catch(function () {
          K.showAlert('Could not download OCR packs right now. Check your internet connection and try again.', 'error');
        }).finally(function () {
          cacheBtn.disabled = false;
          cacheBtn.textContent = 'Save English & Hindi Packs Offline';
        });
      } else {
        K.showAlert('Your browser does not support offline caching.', 'warning');
      }
    });

    K.wireDropzone(container.querySelector('#ocr-drop-zone'), container.querySelector('#ocr-drop-input'), function (files) {
      var f = files[0];
      if (!f || !/^image\//i.test(f.type)) {
        K.showAlert('Please upload a valid image file (JPG, PNG, WebP).', 'error');
        return;
      }
      K.showAlert('');
      if (state.imgUrl) URL.revokeObjectURL(state.imgUrl);
      state.file = f;
      state.imgUrl = URL.createObjectURL(f);
      previewImg.src = state.imgUrl;
      captionEl.textContent = f.name + ' (' + K.formatBytes(f.size) + ')';
      workEl.hidden = false;
      K.scrollToSection(workEl, { always: true });
    });

    runBtn.addEventListener('click', function () {
      if (!state.file || state.running) return;
      var Tesseract = K.ensureLib('Tesseract', 'OCR');
      if (!Tesseract) return;
      K.showAlert('');
      state.running = true;
      runBtn.disabled = true;
      progWrap.hidden = false;
      progFill.style.width = '5%';
      progPct.textContent = '5%';
      progLabel.textContent = 'Loading language model...';

      var lang = langEl.value;
      Tesseract.createWorker(lang, 1, {
        workerPath: OCR_WORKER_URL,
        corePath: OCR_CORE_URL,
        langPath: OCR_LANG_BASE,
        logger: function (m) {
          if (!m) return;
          if (typeof m.progress === 'number') {
            var p = Math.round(m.progress * 100);
            progFill.style.width = p + '%';
            progPct.textContent = p + '%';
          }
          if (m.status) {
            progLabel.textContent = m.status.charAt(0).toUpperCase() + m.status.slice(1) + '...';
          }
        }
      }).then(function (worker) {
        state.worker = worker;
        return worker.recognize(state.imgUrl).then(function (ret) {
          outputEl.value = (ret && ret.data && ret.data.text ? ret.data.text : '').trim();
          updateWordCount();
          progFill.style.width = '100%';
          progPct.textContent = '100%';
          progLabel.textContent = 'Finished reading text.';
          K.showAlert(outputEl.value ? 'Text extracted successfully.' : 'No readable text was found. Try a clearer, well-lit image.', outputEl.value ? 'success' : 'warning');
          K.scrollToSection(outputEl, { force: true });
          return worker.terminate();
        });
      }).then(function () {
        state.worker = null;
      }).catch(function () {
        K.showAlert('Could not read the image. If you are offline, connect once and click "Save English & Hindi Packs Offline".', 'error');
      }).finally(function () {
        state.running = false;
        runBtn.disabled = false;
      });
    });

    container.querySelector('#ocr-copy-btn').addEventListener('click', function () {
      if (!outputEl.value.trim()) { K.showAlert('There is no text to copy yet.', 'warning'); return; }
      K.copyText(outputEl.value, 'Extracted text copied');
    });
    container.querySelector('#ocr-dl-btn').addEventListener('click', function () {
      if (!outputEl.value.trim()) { K.showAlert('There is no text to download yet.', 'warning'); return; }
      K.downloadBlob(new Blob([outputEl.value], { type: 'text/plain;charset=utf-8' }), (state.file ? baseFileName(state.file.name) : 'extracted') + '-text.txt');
      K.showToast('Text file downloaded');
    });
  };

  // 27. Marks Percentage & CGPA Calculator
  R['cgpa-calculator'] = function (container) {
    var mode = 'marks';
    var subjects = [
      { name: 'Mathematics', obtained: '', max: '100' },
      { name: 'Science', obtained: '', max: '100' },
      { name: 'English', obtained: '', max: '100' },
      { name: 'Social Science', obtained: '', max: '100' },
      { name: 'Hindi', obtained: '', max: '100' }
    ];

    container.innerHTML =
      '<div class="stack">' +
        '<div class="seg-tabs" role="tablist">' +
          '<button type="button" class="seg-btn is-active" data-cg-tab="marks">Marks Percentage</button>' +
          '<button type="button" class="seg-btn" data-cg-tab="c2p">CGPA → %</button>' +
          '<button type="button" class="seg-btn" data-cg-tab="p2c">% → CGPA</button>' +
        '</div>' +
        '<div id="cg-marks-panel" class="stack">' +
          '<div id="cg-rows" class="stack" style="gap:10px"></div>' +
          '<div class="btn-row">' +
            '<button type="button" class="btn btn-secondary btn-sm" id="cg-add-row">+ Add Subject</button>' +
            '<button type="button" class="btn btn-secondary btn-sm" id="cg-sample-btn">Load Sample Marks</button>' +
          '</div>' +
          '<div class="stats-grid cols-4">' +
            '<div class="stat-box"><div class="stat-label">Obtained</div><div class="stat-value" id="cg-obt">0</div></div>' +
            '<div class="stat-box"><div class="stat-label">Max Marks</div><div class="stat-value" id="cg-max">0</div></div>' +
            '<div class="stat-box is-highlight"><div class="stat-label">Percentage</div><div class="stat-value" id="cg-pct">0.00%</div></div>' +
            '<div class="stat-box"><div class="stat-label">Grade</div><div class="stat-value" id="cg-grade">—</div></div>' +
          '</div>' +
        '</div>' +
        '<div id="cg-c2p-panel" class="stack" hidden>' +
          '<div class="form-grid cols-2">' +
            '<div class="field">' +
              '<label class="field-label" for="cg-in-cgpa">Enter CGPA (0 – 10)</label>' +
              '<input type="number" id="cg-in-cgpa" class="input input-mono" step="0.01" min="0" max="10" value="8.4" />' +
            '</div>' +
            '<div class="field">' +
              '<label class="field-label" for="cg-mult">Multiplier <span class="field-hint">CBSE default: 9.5</span></label>' +
              '<input type="number" id="cg-mult" class="input input-mono" step="0.1" min="1" max="20" value="9.5" />' +
            '</div>' +
          '</div>' +
          '<div class="preset-row">' +
            '<button type="button" class="preset-btn is-active" data-mult="9.5">CBSE (× 9.5)</button>' +
            '<button type="button" class="preset-btn" data-mult="10">Scale 10 (× 10)</button>' +
            '<button type="button" class="preset-btn" data-mult="9">× 9.0</button>' +
          '</div>' +
          '<div class="stats-grid cols-2">' +
            '<div class="stat-box is-highlight"><div class="stat-label">Estimated Percentage</div><div class="stat-value" id="cg-out-pct">79.80%</div></div>' +
            '<div class="stat-box"><div class="stat-label">Formula Used</div><div class="stat-value" id="cg-c2p-formula" style="font-size:15px">8.4 × 9.5</div></div>' +
          '</div>' +
        '</div>' +
        '<div id="cg-p2c-panel" class="stack" hidden>' +
          '<div class="form-grid cols-2">' +
            '<div class="field">' +
              '<label class="field-label" for="cg-in-pct">Enter Percentage (0 – 100)</label>' +
              '<input type="number" id="cg-in-pct" class="input input-mono" step="0.01" min="0" max="100" value="80" />' +
            '</div>' +
            '<div class="field">' +
              '<label class="field-label" for="cg-div">Divisor <span class="field-hint">CBSE default: 9.5</span></label>' +
              '<input type="number" id="cg-div" class="input input-mono" step="0.1" min="1" max="20" value="9.5" />' +
            '</div>' +
          '</div>' +
          '<div class="preset-row">' +
            '<button type="button" class="preset-btn is-active" data-div="9.5">CBSE (÷ 9.5)</button>' +
            '<button type="button" class="preset-btn" data-div="10">Scale 10 (÷ 10)</button>' +
            '<button type="button" class="preset-btn" data-div="9">÷ 9.0</button>' +
          '</div>' +
          '<div class="stats-grid cols-2">' +
            '<div class="stat-box is-highlight"><div class="stat-label">Estimated CGPA</div><div class="stat-value" id="cg-out-cgpa">8.42</div></div>' +
            '<div class="stat-box"><div class="stat-label">Formula Used</div><div class="stat-value" id="cg-p2c-formula" style="font-size:15px">80 ÷ 9.5</div></div>' +
          '</div>' +
        '</div>' +
      '</div>';

    var rowsEl = container.querySelector('#cg-rows');
    var obtEl = container.querySelector('#cg-obt');
    var maxEl = container.querySelector('#cg-max');
    var pctEl = container.querySelector('#cg-pct');
    var gradeEl = container.querySelector('#cg-grade');

    function calcMarks() {
      var res = C.calcMarksPercentage(subjects);
      var overMax = subjects.some(function (s) {
        return s.obtained !== '' && s.max !== '' && Number(s.obtained) > Number(s.max);
      });
      if (overMax) K.showAlert('One or more subjects have obtained marks higher than maximum marks.', 'warning');
      else K.showAlert('');
      obtEl.textContent = K.formatNum(res.totalObtained, 2);
      maxEl.textContent = K.formatNum(res.totalMax, 2);
      pctEl.textContent = res.totalMax > 0 ? res.percentage.toFixed(2) + '%' : '0.00%';
      gradeEl.textContent = res.grade;
    }

    function renderRows() {
      rowsEl.innerHTML = subjects.map(function (s, idx) {
        return (
          '<div class="form-grid cols-4" style="align-items:end;grid-template-columns:1.5fr 1fr 1fr auto">' +
            '<div class="field"><label class="field-label">Subject ' + (idx + 1) + '</label><input type="text" class="input" data-sidx="' + idx + '" data-sf="name" value="' + K.escapeHtml(s.name) + '" placeholder="Subject name" /></div>' +
            '<div class="field"><label class="field-label">Obtained</label><input type="number" class="input input-mono" data-sidx="' + idx + '" data-sf="obtained" min="0" step="0.5" value="' + K.escapeHtml(s.obtained) + '" placeholder="0" /></div>' +
            '<div class="field"><label class="field-label">Max</label><input type="number" class="input input-mono" data-sidx="' + idx + '" data-sf="max" min="1" step="1" value="' + K.escapeHtml(s.max) + '" placeholder="100" /></div>' +
            '<button type="button" class="btn btn-danger btn-sm" data-sdel="' + idx + '" aria-label="Remove subject" style="min-height:44px">×</button>' +
          '</div>'
        );
      }).join('');
      calcMarks();
    }

    rowsEl.addEventListener('input', function (e) {
      var idx = e.target.getAttribute('data-sidx');
      var field = e.target.getAttribute('data-sf');
      if (idx == null || !field) return;
      subjects[Number(idx)][field] = e.target.value;
      calcMarks();
    });
    rowsEl.addEventListener('click', function (e) {
      var btn = e.target.closest('[data-sdel]');
      if (!btn) return;
      if (subjects.length <= 1) { K.showToast('Keep at least one subject row'); return; }
      subjects.splice(Number(btn.getAttribute('data-sdel')), 1);
      renderRows();
    });
    container.querySelector('#cg-add-row').addEventListener('click', function () {
      subjects.push({ name: 'Subject ' + (subjects.length + 1), obtained: '', max: '100' });
      renderRows();
    });
    container.querySelector('#cg-sample-btn').addEventListener('click', function () {
      subjects = [
        { name: 'Mathematics', obtained: '88', max: '100' },
        { name: 'Science', obtained: '91', max: '100' },
        { name: 'English', obtained: '84', max: '100' },
        { name: 'Social Science', obtained: '79', max: '100' },
        { name: 'Hindi', obtained: '86', max: '100' }
      ];
      renderRows();
    });

    var inCgpa = container.querySelector('#cg-in-cgpa');
    var multEl = container.querySelector('#cg-mult');
    var outPct = container.querySelector('#cg-out-pct');
    var c2pFormula = container.querySelector('#cg-c2p-formula');
    function calcC2P() {
      var res = C.cgpaToPercent(inCgpa.value, multEl.value);
      outPct.textContent = res.valid ? res.percentage.toFixed(2) + '%' : '—';
      c2pFormula.textContent = res.valid ? (Number(inCgpa.value) + ' × ' + res.multiplier) : '—';
    }
    inCgpa.addEventListener('input', calcC2P);
    multEl.addEventListener('input', calcC2P);
    container.querySelectorAll('[data-mult]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        multEl.value = btn.getAttribute('data-mult');
        container.querySelectorAll('[data-mult]').forEach(function (b) { b.classList.toggle('is-active', b === btn); });
        calcC2P();
      });
    });

    var inPct = container.querySelector('#cg-in-pct');
    var divEl = container.querySelector('#cg-div');
    var outCgpa = container.querySelector('#cg-out-cgpa');
    var p2cFormula = container.querySelector('#cg-p2c-formula');
    function calcP2C() {
      var res = C.percentToCgpa(inPct.value, divEl.value);
      outCgpa.textContent = res.valid ? res.cgpa.toFixed(2) : '—';
      p2cFormula.textContent = res.valid ? (Number(inPct.value) + ' ÷ ' + res.divisor) : '—';
    }
    inPct.addEventListener('input', calcP2C);
    divEl.addEventListener('input', calcP2C);
    container.querySelectorAll('[data-div]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        divEl.value = btn.getAttribute('data-div');
        container.querySelectorAll('[data-div]').forEach(function (b) { b.classList.toggle('is-active', b === btn); });
        calcP2C();
      });
    });

    container.querySelectorAll('[data-cg-tab]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        mode = btn.getAttribute('data-cg-tab');
        container.querySelectorAll('[data-cg-tab]').forEach(function (b) { b.classList.toggle('is-active', b === btn); });
        container.querySelector('#cg-marks-panel').hidden = mode !== 'marks';
        container.querySelector('#cg-c2p-panel').hidden = mode !== 'c2p';
        container.querySelector('#cg-p2c-panel').hidden = mode !== 'p2c';
        K.showAlert('');
      });
    });

    renderRows();
    calcC2P();
    calcP2C();
  };

  // 28. Typing Speed Test
  R['typing-test'] = function (container) {
    var PACKS = {
      simple: [
        'Practice typing every day to build speed and accuracy. Keep your fingers relaxed and look at the screen instead of the keys.',
        'Good tools save time for students, shopkeepers and office workers. Clear focus and steady rhythm help you type with fewer errors.'
      ],
      paragraph: [
        'Technology is most useful when it feels simple, fast and respectful of your privacy. Working directly in your browser keeps everyday documents safely on your own device without uploading anything to external servers.',
        'Preparing for competitive exams or job applications often requires resized photos, merged PDF files and clean resumes. Having all essential utilities in one reliable place makes daily tasks calm and effortless.'
      ],
      symbols: [
        'Invoice #2045: Qty 12 @ Rs. 450.00 = Rs. 5,400.00 (GST 18%: +972.00). Ref: KGT-2026/08! Call 98765-43210.',
        'Code check: total = (a * 1.18) - 25.50; email: support@example.com | 50% off [valid till 31/12/2026].'
      ]
    };

    var duration = 60;
    var packKey = 'simple';
    var targetText = PACKS.simple[0];
    var timeLeft = duration;
    var started = false;
    var finished = false;
    var timerId = null;
    var startMs = 0;
    var bestWpm = Number(K.readStore(K.STORAGE_KEYS.typingBest, 0)) || 0;

    container.innerHTML =
      '<div class="stack">' +
        '<div class="form-grid cols-2">' +
          '<div class="field">' +
            '<span class="field-label">Duration</span>' +
            '<div class="preset-row">' +
              '<button type="button" class="preset-btn" data-tt-dur="30">30s</button>' +
              '<button type="button" class="preset-btn is-active" data-tt-dur="60">60s</button>' +
              '<button type="button" class="preset-btn" data-tt-dur="120">120s</button>' +
            '</div>' +
          '</div>' +
          '<div class="field">' +
            '<label class="field-label" for="tt-pack">Text Style</label>' +
            '<select id="tt-pack" class="select">' +
              '<option value="simple">Simple English</option>' +
              '<option value="paragraph">Long Paragraphs</option>' +
              '<option value="symbols">Numbers &amp; Symbols</option>' +
            '</select>' +
          '</div>' +
        '</div>' +
        '<div class="stats-grid cols-4">' +
          '<div class="stat-box is-highlight"><div class="stat-label">WPM</div><div class="stat-value" id="tt-wpm">0</div></div>' +
          '<div class="stat-box"><div class="stat-label">Accuracy</div><div class="stat-value" id="tt-acc">100%</div></div>' +
          '<div class="stat-box"><div class="stat-label">Time Left</div><div class="stat-value" id="tt-time">60s</div></div>' +
          '<div class="stat-box"><div class="stat-label">Best WPM</div><div class="stat-value" id="tt-best">' + bestWpm + '</div></div>' +
        '</div>' +
        '<div class="typing-stage" id="tt-stage" aria-live="polite"></div>' +
        '<div class="field">' +
          '<label class="field-label" for="tt-input">Type the text above <span class="field-hint">Timer starts on your first key</span></label>' +
          '<textarea id="tt-input" class="textarea input-mono" rows="4" spellcheck="false" autocomplete="off" autocapitalize="off" autocorrect="off" placeholder="Click here and start typing..."></textarea>' +
        '</div>' +
        '<div class="btn-row">' +
          '<button type="button" class="btn btn-primary" id="tt-restart-btn">Restart Test</button>' +
          '<button type="button" class="btn btn-secondary" id="tt-new-btn">New Text</button>' +
        '</div>' +
      '</div>';

    var stageEl = container.querySelector('#tt-stage');
    var inputEl = container.querySelector('#tt-input');
    var wpmEl = container.querySelector('#tt-wpm');
    var accEl = container.querySelector('#tt-acc');
    var timeEl = container.querySelector('#tt-time');
    var bestEl = container.querySelector('#tt-best');
    var packEl = container.querySelector('#tt-pack');

    function pickText(next) {
      var arr = PACKS[packKey] || PACKS.simple;
      if (next && arr.length > 1) {
        var idx = arr.indexOf(targetText);
        targetText = arr[(idx + 1) % arr.length];
      } else {
        targetText = arr[0];
      }
    }

    function renderStage(typed) {
      var out = [];
      for (var i = 0; i < targetText.length; i++) {
        var ch = K.escapeHtml(targetText[i]);
        if (i < typed.length) {
          out.push('<span class="' + (typed[i] === targetText[i] ? 'char-ok' : 'char-err') + '">' + ch + '</span>');
        } else if (i === typed.length && !finished) {
          out.push('<span class="char-cur">' + ch + '</span>');
        } else {
          out.push('<span class="char-pending">' + ch + '</span>');
        }
      }
      stageEl.innerHTML = out.join('');
    }

    function stopTimer() {
      if (timerId) { clearInterval(timerId); timerId = null; }
    }

    function updateMetrics() {
      var elapsed = started ? Math.max(0.5, (Date.now() - startMs) / 1000) : 0;
      if (finished) elapsed = Math.max(1, duration - timeLeft);
      var st = C.calcTypingStats(inputEl.value, targetText, elapsed);
      wpmEl.textContent = String(st.wpm);
      accEl.textContent = st.accuracy.toFixed(0) + '%';
      return st;
    }

    function finishTest() {
      if (finished) return;
      finished = true;
      stopTimer();
      inputEl.disabled = true;
      var st = updateMetrics();
      renderStage(inputEl.value);
      var msg = 'Test complete! Speed: ' + st.wpm + ' WPM • Accuracy: ' + st.accuracy.toFixed(1) + '% • Errors: ' + st.errors;
      if (st.wpm > bestWpm && st.typedChars >= 10) {
        bestWpm = st.wpm;
        K.writeStore(K.STORAGE_KEYS.typingBest, bestWpm);
        bestEl.textContent = String(bestWpm);
        msg += ' • New personal best!';
      }
      K.showAlert(msg, 'success');
    }

    function resetTest(switchText) {
      stopTimer();
      if (switchText) pickText(true);
      started = false;
      finished = false;
      timeLeft = duration;
      inputEl.value = '';
      inputEl.disabled = false;
      timeEl.textContent = timeLeft + 's';
      wpmEl.textContent = '0';
      accEl.textContent = '100%';
      K.showAlert('');
      renderStage('');
    }

    K.setCleanup(stopTimer);

    inputEl.addEventListener('input', function () {
      if (finished) return;
      if (!started && inputEl.value.length > 0) {
        started = true;
        startMs = Date.now();
        timerId = setInterval(function () {
          timeLeft = Math.max(0, duration - Math.floor((Date.now() - startMs) / 1000));
          timeEl.textContent = timeLeft + 's';
          updateMetrics();
          if (timeLeft <= 0) finishTest();
        }, 250);
      }
      renderStage(inputEl.value);
      updateMetrics();
      if (inputEl.value.length >= targetText.length) finishTest();
    });

    container.querySelectorAll('[data-tt-dur]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        duration = Number(btn.getAttribute('data-tt-dur')) || 60;
        container.querySelectorAll('[data-tt-dur]').forEach(function (b) { b.classList.toggle('is-active', b === btn); });
        resetTest(false);
      });
    });
    packEl.addEventListener('change', function () {
      packKey = packEl.value;
      pickText(false);
      resetTest(false);
    });
    container.querySelector('#tt-restart-btn').addEventListener('click', function () { resetTest(false); inputEl.focus(); });
    container.querySelector('#tt-new-btn').addEventListener('click', function () { resetTest(true); inputEl.focus(); });

    resetTest(false);
  };

  // 29. Passport Photo Background Colour Changer (with manual touch-up brush)
  R['bg-changer'] = function (container) {
    var state = {
      img: null,
      w: 0,
      h: 0,
      origData: null,
      mask: null,
      undoStack: [],
      bgHex: '#cfe8ff',
      sampleRgb: { r: 240, g: 240, b: 240 },
      brushMode: 'erase',
      brushSize: 22,
      painting: false
    };

    container.innerHTML =
      '<div class="stack">' +
        K.makeDropzoneHtml('bg-drop', 'Drop a passport or portrait photo here', 'Swap the background colour and touch up edges with the manual brush', 'image/*', false) +
        '<div id="bg-work" hidden class="split-layout wide-right">' +
          '<div class="stack">' +
            '<div class="field">' +
              '<span class="field-label">New Background Colour</span>' +
              '<div class="swatch-row">' +
                '<button type="button" class="swatch-btn" data-bg-col="#ffffff"><span class="swatch-dot" style="background:#ffffff"></span>White</button>' +
                '<button type="button" class="swatch-btn is-active" data-bg-col="#cfe8ff"><span class="swatch-dot" style="background:#cfe8ff"></span>Sky Blue</button>' +
                '<button type="button" class="swatch-btn" data-bg-col="#93c5fd"><span class="swatch-dot" style="background:#93c5fd"></span>Light Blue</button>' +
                '<button type="button" class="swatch-btn" data-bg-col="#e5e7eb"><span class="swatch-dot" style="background:#e5e7eb"></span>Light Grey</button>' +
                '<button type="button" class="swatch-btn" data-bg-col="#1e3a8a"><span class="swatch-dot" style="background:#1e3a8a"></span>Navy</button>' +
                '<input type="color" id="bg-custom-col" class="color-input" value="#cfe8ff" style="width:46px;height:38px;padding:2px" aria-label="Custom background colour" />' +
              '</div>' +
            '</div>' +
            '<div class="form-grid cols-2">' +
              '<div class="field">' +
                '<label class="field-label" for="bg-tol">Tolerance <span id="bg-tol-val" class="field-hint">38</span></label>' +
                '<input type="range" id="bg-tol" class="range-input" min="5" max="120" value="38" />' +
              '</div>' +
              '<div class="field">' +
                '<label class="field-label" for="bg-feather">Edge Softness <span id="bg-feather-val" class="field-hint">1</span></label>' +
                '<input type="range" id="bg-feather" class="range-input" min="0" max="3" value="1" />' +
              '</div>' +
            '</div>' +
            '<div class="btn-row">' +
              '<button type="button" class="btn btn-secondary btn-sm" id="bg-auto-btn">Auto-Replace Background</button>' +
              '<button type="button" class="btn btn-secondary btn-sm" id="bg-undo-btn" disabled>Undo</button>' +
            '</div>' +
            '<div class="divider"></div>' +
            '<div class="field">' +
              '<span class="field-label">Manual Touch-Up Brush</span>' +
              '<div class="seg-tabs" role="tablist">' +
                '<button type="button" class="seg-btn is-active" data-brush="erase">Erase BG</button>' +
                '<button type="button" class="seg-btn" data-brush="restore">Restore Photo</button>' +
                '<button type="button" class="seg-btn" data-brush="pick">Pick BG Colour</button>' +
              '</div>' +
            '</div>' +
            '<div class="field">' +
              '<label class="field-label" for="bg-brush-size">Brush Size <span id="bg-brush-val" class="field-hint">22 px</span></label>' +
              '<input type="range" id="bg-brush-size" class="range-input" min="6" max="64" value="22" />' +
            '</div>' +
            '<div class="btn-row">' +
              '<button type="button" class="btn btn-primary" id="bg-dl-png">Download PNG</button>' +
              '<button type="button" class="btn btn-secondary" id="bg-dl-jpg">Download JPG</button>' +
            '</div>' +
          '</div>' +
          '<div class="stack">' +
            '<div class="bg-stage-wrap">' +
              '<canvas id="bg-canvas" aria-label="Passport photo background editor canvas"></canvas>' +
            '</div>' +
            '<span class="preview-caption" id="bg-caption">Use Erase BG to paint new background, or Restore Photo to bring back hair/shoulders.</span>' +
          '</div>' +
        '</div>' +
      '</div>';

    var workEl = container.querySelector('#bg-work');
    var canvas = container.querySelector('#bg-canvas');
    var ctx = canvas.getContext('2d', { willReadFrequently: true });
    var tolEl = container.querySelector('#bg-tol');
    var tolVal = container.querySelector('#bg-tol-val');
    var featherEl = container.querySelector('#bg-feather');
    var featherVal = container.querySelector('#bg-feather-val');
    var brushSizeEl = container.querySelector('#bg-brush-size');
    var brushVal = container.querySelector('#bg-brush-val');
    var customCol = container.querySelector('#bg-custom-col');
    var undoBtn = container.querySelector('#bg-undo-btn');

    function hexToRgb255(hex) {
      var clean = String(hex || '#ffffff').replace('#', '');
      if (clean.length === 3) clean = clean[0] + clean[0] + clean[1] + clean[1] + clean[2] + clean[2];
      var n = parseInt(clean, 16);
      if (!isFinite(n)) n = 0xffffff;
      return { r: (n >> 16) & 255, g: (n >> 8) & 255, b: n & 255 };
    }

    function pushUndo() {
      if (!state.mask) return;
      state.undoStack.push(new Uint8ClampedArray(state.mask));
      if (state.undoStack.length > 15) state.undoStack.shift();
      undoBtn.disabled = false;
    }

    function renderComposite() {
      if (!state.origData || !state.mask) return;
      var w = state.w, h = state.h;
      var out = ctx.createImageData(w, h);
      var dst = out.data;
      var src = state.origData;
      var bg = hexToRgb255(state.bgHex);
      var feather = Number(featherEl.value) || 0;

      for (var y = 0; y < h; y++) {
        for (var x = 0; x < w; x++) {
          var p = y * w + x;
          var idx = p * 4;
          var m = state.mask[p]; // 0 = foreground photo, 255 = replaced background
          if (feather > 0 && m > 0 && m < 255) {
            // already blended
          } else if (feather > 0) {
            var sum = 0, cnt = 0;
            var r = feather;
            for (var dy = -r; dy <= r; dy++) {
              var ny = y + dy;
              if (ny < 0 || ny >= h) continue;
              for (var dx = -r; dx <= r; dx++) {
                var nx = x + dx;
                if (nx < 0 || nx >= w) continue;
                sum += state.mask[ny * w + nx];
                cnt++;
              }
            }
            m = cnt ? sum / cnt : m;
          }
          var t = m / 255;
          dst[idx] = Math.round(src[idx] * (1 - t) + bg.r * t);
          dst[idx + 1] = Math.round(src[idx + 1] * (1 - t) + bg.g * t);
          dst[idx + 2] = Math.round(src[idx + 2] * (1 - t) + bg.b * t);
          dst[idx + 3] = 255;
        }
      }
      ctx.putImageData(out, 0, 0);
    }

    function runAutoFloodFill() {
      if (!state.origData) return;
      var w = state.w, h = state.h;
      var src = state.origData;
      var tol = Number(tolEl.value) || 38;
      var tolSq = tol * tol * 3;
      var ref = state.sampleRgb;
      var newMask = new Uint8ClampedArray(w * h);
      var visited = new Uint8Array(w * h);
      var queue = [];

      function pushIfMatch(x, y) {
        if (x < 0 || y < 0 || x >= w || y >= h) return;
        var p = y * w + x;
        if (visited[p]) return;
        visited[p] = 1;
        var i = p * 4;
        var dr = src[i] - ref.r;
        var dg = src[i + 1] - ref.g;
        var db = src[i + 2] - ref.b;
        if (dr * dr + dg * dg + db * db <= tolSq) {
          newMask[p] = 255;
          queue.push(p);
        }
      }

      for (var x = 0; x < w; x++) { pushIfMatch(x, 0); pushIfMatch(x, h - 1); }
      for (var y = 0; y < h; y++) { pushIfMatch(0, y); pushIfMatch(w - 1, y); }

      var head = 0;
      while (head < queue.length) {
        var cur = queue[head++];
        var cx = cur % w;
        var cy = (cur - cx) / w;
        pushIfMatch(cx + 1, cy);
        pushIfMatch(cx - 1, cy);
        pushIfMatch(cx, cy + 1);
        pushIfMatch(cx, cy - 1);
      }

      state.mask = newMask;
      renderComposite();
    }

    function sampleCorners() {
      var w = state.w, h = state.h, src = state.origData;
      var pts = [
        [2, 2], [w - 3, 2], [Math.floor(w * 0.15), 2], [Math.floor(w * 0.85), 2]
      ];
      var r = 0, g = 0, b = 0, c = 0;
      pts.forEach(function (pt) {
        var x = Math.max(0, Math.min(w - 1, pt[0]));
        var y = Math.max(0, Math.min(h - 1, pt[1]));
        var i = (y * w + x) * 4;
        r += src[i]; g += src[i + 1]; b += src[i + 2]; c++;
      });
      state.sampleRgb = { r: Math.round(r / c), g: Math.round(g / c), b: Math.round(b / c) };
    }

    K.wireDropzone(container.querySelector('#bg-drop-zone'), container.querySelector('#bg-drop-input'), function (files) {
      var f = files[0];
      if (!f || !/^image\//i.test(f.type)) {
        K.showAlert('Please upload a valid photo (JPG, PNG or WebP).', 'error');
        return;
      }
      K.loadImageFromFile(f).then(function (obj) {
        K.showAlert('');
        var img = obj.img;
        var maxSide = 720;
        var scale = Math.min(1, maxSide / Math.max(img.naturalWidth, img.naturalHeight));
        state.w = Math.max(1, Math.round(img.naturalWidth * scale));
        state.h = Math.max(1, Math.round(img.naturalHeight * scale));
        canvas.width = state.w;
        canvas.height = state.h;
        ctx.drawImage(img, 0, 0, state.w, state.h);
        state.origData = new Uint8ClampedArray(ctx.getImageData(0, 0, state.w, state.h).data);
        state.undoStack = [];
        undoBtn.disabled = true;
        sampleCorners();
        workEl.hidden = false;
        runAutoFloodFill();
        K.showToast('Background replaced — refine with brush if needed');
        K.scrollToSection(workEl, { always: true });
      }).catch(function () {
        K.showAlert('Could not load this photo file.', 'error');
      });
    });

    function canvasPoint(e) {
      var rect = canvas.getBoundingClientRect();
      return {
        x: Math.round((e.clientX - rect.left) * (canvas.width / rect.width)),
        y: Math.round((e.clientY - rect.top) * (canvas.height / rect.height))
      };
    }

    function applyBrush(pt) {
      var r = Math.max(2, Math.round(state.brushSize));
      var rSq = r * r;
      var val = state.brushMode === 'erase' ? 255 : 0;
      for (var dy = -r; dy <= r; dy++) {
        var ny = pt.y + dy;
        if (ny < 0 || ny >= state.h) continue;
        for (var dx = -r; dx <= r; dx++) {
          var nx = pt.x + dx;
          if (nx < 0 || nx >= state.w) continue;
          if (dx * dx + dy * dy <= rSq) state.mask[ny * state.w + nx] = val;
        }
      }
      renderComposite();
    }

    canvas.addEventListener('pointerdown', function (e) {
      if (!state.mask) return;
      e.preventDefault();
      var pt = canvasPoint(e);
      if (state.brushMode === 'pick') {
        var i = (Math.max(0, Math.min(state.h - 1, pt.y)) * state.w + Math.max(0, Math.min(state.w - 1, pt.x))) * 4;
        state.sampleRgb = { r: state.origData[i], g: state.origData[i + 1], b: state.origData[i + 2] };
        pushUndo();
        runAutoFloodFill();
        K.showToast('Sampled background colour & re-applied');
        return;
      }
      if (canvas.setPointerCapture) { try { canvas.setPointerCapture(e.pointerId); } catch (err) {} }
      pushUndo();
      state.painting = true;
      applyBrush(pt);
    });
    canvas.addEventListener('pointermove', function (e) {
      if (!state.painting) return;
      e.preventDefault();
      applyBrush(canvasPoint(e));
    });
    function stopPaint() { state.painting = false; }
    canvas.addEventListener('pointerup', stopPaint);
    canvas.addEventListener('pointercancel', stopPaint);

    container.querySelectorAll('[data-bg-col]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        state.bgHex = btn.getAttribute('data-bg-col');
        customCol.value = state.bgHex;
        container.querySelectorAll('[data-bg-col]').forEach(function (b) { b.classList.toggle('is-active', b === btn); });
        renderComposite();
      });
    });
    customCol.addEventListener('input', function () {
      state.bgHex = customCol.value;
      container.querySelectorAll('[data-bg-col]').forEach(function (b) { b.classList.remove('is-active'); });
      renderComposite();
    });
    tolEl.addEventListener('input', function () { tolVal.textContent = tolEl.value; });
    tolEl.addEventListener('change', function () { pushUndo(); runAutoFloodFill(); });
    featherEl.addEventListener('input', function () { featherVal.textContent = featherEl.value; renderComposite(); });
    brushSizeEl.addEventListener('input', function () { state.brushSize = Number(brushSizeEl.value) || 22; brushVal.textContent = state.brushSize + ' px'; });

    container.querySelectorAll('[data-brush]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        state.brushMode = btn.getAttribute('data-brush');
        container.querySelectorAll('[data-brush]').forEach(function (b) { b.classList.toggle('is-active', b === btn); });
      });
    });

    container.querySelector('#bg-auto-btn').addEventListener('click', function () {
      pushUndo();
      sampleCorners();
      runAutoFloodFill();
      K.showToast('Auto-replaced background');
    });
    undoBtn.addEventListener('click', function () {
      if (!state.undoStack.length) return;
      state.mask = state.undoStack.pop();
      undoBtn.disabled = state.undoStack.length === 0;
      renderComposite();
    });

    function downloadBg(asJpg) {
      if (!state.mask) return;
      K.canvasToBlob(canvas, asJpg ? 'image/jpeg' : 'image/png', 0.94).then(function (blob) {
        K.downloadBlob(blob, asJpg ? 'passport-bg-changed.jpg' : 'passport-bg-changed.png');
        K.showToast('Downloaded ' + (asJpg ? 'JPG' : 'PNG') + ' photo');
      });
    }
    container.querySelector('#bg-dl-png').addEventListener('click', function () { downloadBg(false); });
    container.querySelector('#bg-dl-jpg').addEventListener('click', function () { downloadBg(true); });
  };

  // =========================================================================
  // 30. PDF Compressor (target size in KB, lossless pass + raster fallback)
  // =========================================================================
  R['pdf-compressor'] = function (container) {
    var state = { file: null, arrayBuf: null, origBytes: 0, pageCount: 0, resultBlob: null, resultUrl: '', resultName: 'compressed.pdf' };

    container.innerHTML =
      '<div class="stack">' +
        '<div class="notice-banner" role="note">' +
          '<strong>Note:</strong> To hit a smaller target size, text in the compressed PDF may be converted into an image (making text non-selectable).' +
        '</div>' +
        K.makeDropzoneHtml('pdfc-drop', 'Drop a PDF file here or tap to browse', 'Compress a PDF to your target size in KB directly on your device', 'application/pdf,.pdf', false) +
        '<div id="pdfc-controls" hidden class="stack">' +
          '<div class="stats-grid cols-3">' +
            '<div class="stat-box"><div class="stat-label">File</div><div class="stat-value" id="pdfc-fname" style="font-size:14px;word-break:break-word;">—</div></div>' +
            '<div class="stat-box"><div class="stat-label">Original Size</div><div class="stat-value" id="pdfc-orig">0 KB</div></div>' +
            '<div class="stat-box"><div class="stat-label">Pages</div><div class="stat-value" id="pdfc-pages">—</div></div>' +
          '</div>' +
          '<div class="card stack">' +
            '<div class="field">' +
              '<label class="field-label" for="pdfc-target">Target File Size (KB)</label>' +
              '<input type="number" id="pdfc-target" class="input" min="10" max="50000" step="1" value="200" inputmode="numeric" />' +
            '</div>' +
            '<div class="btn-row" id="pdfc-presets">' +
              '<button type="button" class="preset-btn" data-kb="100">100 KB</button>' +
              '<button type="button" class="preset-btn is-active" data-kb="200">200 KB</button>' +
              '<button type="button" class="preset-btn" data-kb="300">300 KB</button>' +
              '<button type="button" class="preset-btn" data-kb="500">500 KB</button>' +
              '<button type="button" class="preset-btn" data-kb="1024">1 MB</button>' +
            '</div>' +
            '<div class="btn-row">' +
              '<button type="button" class="btn btn-primary" id="pdfc-run-btn">Compress PDF</button>' +
            '</div>' +
            '<div class="progress-wrap" id="pdfc-prog-wrap" hidden>' +
              '<div class="field-label"><span id="pdfc-prog-label">Preparing PDF...</span><span id="pdfc-prog-pct">0%</span></div>' +
              '<div class="progress-bar"><div class="progress-fill" id="pdfc-prog-fill"></div></div>' +
            '</div>' +
          '</div>' +
          '<div id="pdfc-result" hidden class="card stack">' +
            '<div class="stats-grid cols-4">' +
              '<div class="stat-box"><div class="stat-label">Before</div><div class="stat-value" id="pdfc-res-before">—</div></div>' +
              '<div class="stat-box"><div class="stat-label">After</div><div class="stat-value" id="pdfc-res-after">—</div></div>' +
              '<div class="stat-box"><div class="stat-label">Saved</div><div class="stat-value" id="pdfc-res-saved">—</div></div>' +
              '<div class="stat-box"><div class="stat-label">Content</div><div class="stat-value" id="pdfc-res-mode" style="font-size:14px;">—</div></div>' +
            '</div>' +
            '<p class="muted-note" id="pdfc-res-note"></p>' +
            '<div class="btn-row">' +
              '<button type="button" class="btn btn-primary" id="pdfc-dl-btn">Download Compressed PDF</button>' +
            '</div>' +
            '<div id="pdfc-handoff" hidden></div>' +
          '</div>' +
        '</div>' +
      '</div>';

    var controls = container.querySelector('#pdfc-controls');
    var fnameEl = container.querySelector('#pdfc-fname');
    var origEl = container.querySelector('#pdfc-orig');
    var pagesEl = container.querySelector('#pdfc-pages');
    var targetEl = container.querySelector('#pdfc-target');
    var runBtn = container.querySelector('#pdfc-run-btn');
    var progWrap = container.querySelector('#pdfc-prog-wrap');
    var progLabel = container.querySelector('#pdfc-prog-label');
    var progPct = container.querySelector('#pdfc-prog-pct');
    var progFill = container.querySelector('#pdfc-prog-fill');
    var resultEl = container.querySelector('#pdfc-result');
    var resBefore = container.querySelector('#pdfc-res-before');
    var resAfter = container.querySelector('#pdfc-res-after');
    var resSaved = container.querySelector('#pdfc-res-saved');
    var resMode = container.querySelector('#pdfc-res-mode');
    var resNote = container.querySelector('#pdfc-res-note');
    var dlBtn = container.querySelector('#pdfc-dl-btn');

    function setProgress(label, pct) {
      progWrap.hidden = false;
      progLabel.textContent = label;
      var clamped = Math.max(0, Math.min(100, Math.round(pct)));
      progPct.textContent = clamped + '%';
      progFill.style.width = clamped + '%';
    }

    function clearResultUrl() {
      if (state.resultUrl) {
        URL.revokeObjectURL(state.resultUrl);
        state.resultUrl = '';
      }
    }

    K.setCleanup(function () { clearResultUrl(); });

    function loadPdfFile(files) {
      var file = files[0];
      if (!file) return;
      if (!/\.pdf$/i.test(file.name) && file.type !== 'application/pdf') {
        K.showAlert('Please choose a valid PDF file.', 'error');
        return;
      }
      K.showAlert('');
      resultEl.hidden = true;
      progWrap.hidden = true;
      fnameEl.textContent = file.name;
      origEl.textContent = K.formatBytes(file.size);
      pagesEl.textContent = '...';
      controls.hidden = false;
      K.scrollToSection(controls, { always: true });
      file.arrayBuffer().then(function (buf) {
        state.file = file;
        state.arrayBuf = buf;
        state.origBytes = file.size;
        state.resultName = baseFileName(file.name) + '-compressed.pdf';
        fnameEl.textContent = file.name;
        origEl.textContent = K.formatBytes(file.size);
        pagesEl.textContent = '...';
        controls.hidden = false;

        // Suggest sensible default target if file is already smaller than 200 KB
        var fileKB = Math.ceil(file.size / 1024);
        if (fileKB > 20 && Number(targetEl.value) >= fileKB) {
          targetEl.value = String(Math.max(20, Math.round(fileKB * 0.5)));
        }

        if (global.pdfjsLib) {
          global.pdfjsLib.GlobalWorkerOptions.workerSrc = PDF_WORKER_URL;
          global.pdfjsLib.getDocument({ data: buf.slice(0) }).promise.then(function (doc) {
            state.pageCount = doc.numPages;
            pagesEl.textContent = String(doc.numPages);
            doc.destroy();
          }).catch(function () {
            pagesEl.textContent = '?';
          });
        } else {
          pagesEl.textContent = '?';
        }
      }).catch(function () {
        K.showAlert('Could not read that PDF file. Please try another file.', 'error');
      });
    }

    K.wireDropzone(container.querySelector('#pdfc-drop-zone'), container.querySelector('#pdfc-drop-input'), loadPdfFile);

    container.querySelector('#pdfc-presets').addEventListener('click', function (e) {
      var btn = e.target.closest('.preset-btn');
      if (!btn) return;
      container.querySelectorAll('#pdfc-presets .preset-btn').forEach(function (b) { b.classList.remove('is-active'); });
      btn.classList.add('is-active');
      targetEl.value = btn.getAttribute('data-kb');
    });
    targetEl.addEventListener('input', function () {
      var val = String(targetEl.value || '').trim();
      container.querySelectorAll('#pdfc-presets .preset-btn').forEach(function (b) {
        b.classList.toggle('is-active', b.getAttribute('data-kb') === val);
      });
    });

    function buildPdfFromCanvases(pageItems, quality, jsPDF) {
      var doc = null;
      for (var i = 0; i < pageItems.length; i++) {
        var item = pageItems[i];
        var orient = item.widthPt >= item.heightPt ? 'landscape' : 'portrait';
        if (i === 0) {
          doc = new jsPDF({ orientation: orient, unit: 'pt', format: [item.widthPt, item.heightPt], compress: true });
        } else {
          doc.addPage([item.widthPt, item.heightPt], orient);
        }
        var dataUrl = item.canvas.toDataURL('image/jpeg', quality);
        doc.addImage(dataUrl, 'JPEG', 0, 0, item.widthPt, item.heightPt, undefined, 'FAST');
      }
      return doc.output('blob');
    }

    function renderPagesAtScale(pdfDoc, scale) {
      var tasks = [];
      var chain = Promise.resolve();
      for (var p = 1; p <= pdfDoc.numPages; p++) {
        (function (pageNum) {
          chain = chain.then(function () {
            return pdfDoc.getPage(pageNum).then(function (page) {
              var baseVp = page.getViewport({ scale: 1 });
              var vp = page.getViewport({ scale: scale });
              var c = document.createElement('canvas');
              c.width = Math.max(120, Math.round(vp.width));
              c.height = Math.max(120, Math.round(vp.height));
              var ctx = c.getContext('2d');
              ctx.fillStyle = '#ffffff';
              ctx.fillRect(0, 0, c.width, c.height);
              return page.render({ canvasContext: ctx, viewport: vp }).promise.then(function () {
                tasks.push({ canvas: c, widthPt: baseVp.width, heightPt: baseVp.height });
              });
            });
          });
        })(p);
      }
      return chain.then(function () { return tasks; });
    }

    function showResult(blob, isRaster, reachedTarget, targetKB) {
      clearResultUrl();
      state.resultBlob = blob;
      state.resultUrl = URL.createObjectURL(blob);
      var before = state.origBytes;
      var after = blob.size;
      var savedPct = before > 0 ? Math.round(((before - after) / before) * 100) : 0;

      resBefore.textContent = K.formatBytes(before);
      resAfter.textContent = K.formatBytes(after);
      resSaved.textContent = (savedPct >= 0 ? savedPct + '%' : '+' + Math.abs(savedPct) + '%');
      resMode.textContent = isRaster ? 'Image pages' : 'Text kept';
      progWrap.hidden = true;
      resultEl.hidden = false;

      if (reachedTarget) {
        resNote.textContent = isRaster
          ? 'Target reached. Pages were converted into compressed images, so text inside this PDF is not selectable.'
          : 'Target reached using lossless cleanup. Text inside this PDF remains selectable.';
        K.showAlert('Compressed to ' + K.formatBytes(after) + ' (within your ' + targetKB + ' KB target).', 'success');
      } else {
        resNote.textContent = 'Smallest achievable size is ' + K.formatBytes(after) + '. Try increasing the target KB, splitting pages, or removing heavy images.';
        K.showAlert('Could not reach ' + targetKB + ' KB. Smallest compressed file is ' + K.formatBytes(after) + '.', 'warning');
      }
      var getPdfFile = function () { return state.resultBlob ? { blob: state.resultBlob, name: state.resultName, title: 'Compressed PDF' } : null; };
      K.renderContinueWith(container.querySelector('#pdfc-handoff'), [
        { toolId: 'merge-pdf', label: 'Merge PDFs', getFile: getPdfFile },
        { toolId: 'watermark-tool', label: 'Watermark PDF', getFile: getPdfFile },
        { toolId: 'pdf-to-images', label: 'PDF to Images', getFile: getPdfFile }
      ], { getFile: getPdfFile });
      K.scrollToSection(resultEl);
    }

    runBtn.addEventListener('click', function () {
      if (!state.arrayBuf) {
        K.showAlert('Please upload a PDF file first.', 'error');
        return;
      }
      var targetKB = Number(targetEl.value);
      if (!isFinite(targetKB) || targetKB < 5) {
        K.showAlert('Enter a valid target size of at least 5 KB.', 'error');
        return;
      }
      var targetBytes = targetKB * 1024;
      runBtn.disabled = true;
      resultEl.hidden = true;
      K.showAlert('');
      setProgress('Trying lossless optimization...', 10);

      var tryLossless = Promise.resolve(null);
      if (global.PDFLib) {
        tryLossless = global.PDFLib.PDFDocument.load(state.arrayBuf.slice(0), { ignoreEncryption: true })
          .then(function (srcDoc) {
            return global.PDFLib.PDFDocument.create().then(function (outDoc) {
              var indices = srcDoc.getPageIndices();
              return outDoc.copyPages(srcDoc, indices).then(function (copied) {
                copied.forEach(function (pg) { outDoc.addPage(pg); });
                state.pageCount = indices.length;
                pagesEl.textContent = String(indices.length);
                return outDoc.save({ useObjectStreams: true });
              });
            });
          })
          .then(function (bytes) {
            return new Blob([bytes], { type: 'application/pdf' });
          })
          .catch(function () { return null; });
      }

      tryLossless.then(function (losslessBlob) {
        if (losslessBlob && losslessBlob.size <= targetBytes) {
          setProgress('Done', 100);
          showResult(losslessBlob, false, true, targetKB);
          runBtn.disabled = false;
          return;
        }

        // Fall back to rasterizing pages and binary-searching scale/JPEG quality
        var pdfjs = K.ensureLib('pdfjsLib', 'PDF reader');
        var jsPDF = K.ensureLib('jspdf', 'PDF generator');
        if (!pdfjs || !jsPDF) {
          runBtn.disabled = false;
          progWrap.hidden = true;
          return;
        }
        pdfjs.GlobalWorkerOptions.workerSrc = PDF_WORKER_URL;
        setProgress('Loading PDF pages...', 20);

        var smallest = losslessBlob ? { blob: losslessBlob, isRaster: false } : null;

        pdfjs.getDocument({ data: state.arrayBuf.slice(0) }).promise.then(function (pdfDoc) {
          state.pageCount = pdfDoc.numPages;
          pagesEl.textContent = String(pdfDoc.numPages);

          var scales = [1.5, 1.2, 1.0, 0.85, 0.72, 0.6, 0.5, 0.4];
          var bestUnder = null;
          var idx = 0;

          function tryNextScale() {
            if (idx >= scales.length) {
              pdfDoc.destroy();
              setProgress('Done', 100);
              if (bestUnder) {
                showResult(bestUnder, true, true, targetKB);
              } else if (smallest) {
                showResult(smallest.blob, smallest.isRaster, smallest.blob.size <= targetBytes, targetKB);
              } else {
                K.showAlert('Could not compress this PDF. Please try another file.', 'error');
              }
              runBtn.disabled = false;
              return;
            }
            var sc = scales[idx];
            var basePct = 25 + Math.round((idx / scales.length) * 70);
            setProgress('Optimizing pages (scale ' + Math.round(sc * 100) + '%)...', basePct);

            renderPagesAtScale(pdfDoc, sc).then(function (items) {
              var low = 0.22;
              var high = 0.9;
              var bestForScale = null;
              var minBlobForScale = buildPdfFromCanvases(items, low, jsPDF);

              if (!smallest || minBlobForScale.size < smallest.blob.size) {
                smallest = { blob: minBlobForScale, isRaster: true };
              }

              if (minBlobForScale.size <= targetBytes) {
                bestForScale = minBlobForScale;
                var maxBlob = buildPdfFromCanvases(items, high, jsPDF);
                if (maxBlob.size <= targetBytes) {
                  bestForScale = maxBlob;
                } else {
                  for (var step = 0; step < 5; step++) {
                    var mid = (low + high) / 2;
                    var testBlob = buildPdfFromCanvases(items, mid, jsPDF);
                    if (testBlob.size <= targetBytes) {
                      bestForScale = testBlob;
                      low = mid;
                    } else {
                      high = mid;
                    }
                  }
                }
              }

              // Release temporary canvases
              items.forEach(function (it) { it.canvas.width = 0; it.canvas.height = 0; });

              if (bestForScale) {
                bestUnder = bestForScale;
                idx = scales.length; // Stop at highest readable scale that hits target
              } else {
                idx += 1;
              }
              setTimeout(tryNextScale, 15);
            }).catch(function (err) {
              pdfDoc.destroy();
              progWrap.hidden = true;
              runBtn.disabled = false;
              K.showAlert('Error reading PDF pages: ' + (err && err.message ? err.message : 'Unknown error'), 'error');
            });
          }

          tryNextScale();
        }).catch(function () {
          progWrap.hidden = true;
          runBtn.disabled = false;
          K.showAlert('Could not read this PDF. It may be password-protected or corrupted.', 'error');
        });
      });
    });

    dlBtn.addEventListener('click', function () {
      if (!state.resultBlob) return;
      K.downloadBlob(state.resultBlob, state.resultName);
      K.showToast('Downloaded ' + state.resultName);
    });
  };

  // =========================================================================
  // 31. Photo Name and Date Stamp (white strip + optional max KB limit)
  // =========================================================================
  R['photo-name-date'] = function (container) {
    var today = new Date();
    var pad2 = function (n) { return (n < 10 ? '0' : '') + n; };
    var isoToday = today.getFullYear() + '-' + pad2(today.getMonth() + 1) + '-' + pad2(today.getDate());
    var dmyToday = pad2(today.getDate()) + '-' + pad2(today.getMonth() + 1) + '-' + today.getFullYear();

    var state = { imgObj: null, origBytes: 0, fileName: 'photo', resultBlob: null, resultUrl: '' };

    container.innerHTML =
      '<div class="stack">' +
        K.makeDropzoneHtml('pnd-drop', 'Drop a photo here or tap to browse', 'Supports JPG, PNG and WebP. Adds a clean white name and date strip below.', 'image/*', false) +
        '<div id="pnd-controls" hidden class="stack">' +
          '<div class="card stack">' +
            '<div class="form-grid cols-2">' +
              '<div class="field">' +
                '<label class="field-label" for="pnd-name">Full Name</label>' +
                '<input type="text" id="pnd-name" class="input" placeholder="e.g. Aarav Sharma" maxlength="60" />' +
              '</div>' +
              '<div class="field">' +
                '<label class="field-label" for="pnd-date-picker">Pick Date</label>' +
                '<input type="date" id="pnd-date-picker" class="input" value="' + isoToday + '" />' +
              '</div>' +
              '<div class="field">' +
                '<label class="field-label" for="pnd-date-text">Date Text on Photo</label>' +
                '<input type="text" id="pnd-date-text" class="input" value="' + dmyToday + '" placeholder="DD-MM-YYYY" maxlength="32" />' +
              '</div>' +
              '<div class="field">' +
                '<label class="field-label" for="pnd-prefix">Date Label</label>' +
                '<select id="pnd-prefix" class="select">' +
                  '<option value="">None (date only)</option>' +
                  '<option value="DOP: " selected>DOP: (Date of Photo)</option>' +
                  '<option value="Date: ">Date:</option>' +
                '</select>' +
              '</div>' +
              '<div class="field">' +
                '<label class="field-label" for="pnd-strip-size">Strip Height</label>' +
                '<select id="pnd-strip-size" class="select">' +
                  '<option value="compact">Compact</option>' +
                  '<option value="standard" selected>Standard (recommended)</option>' +
                  '<option value="large">Large</option>' +
                '</select>' +
              '</div>' +
              '<div class="field" style="justify-content:center;gap:10px;">' +
                '<label class="checkbox-row"><input type="checkbox" id="pnd-upper" checked /> Uppercase name</label>' +
                '<label class="checkbox-row"><input type="checkbox" id="pnd-divider" checked /> Thin line above strip</label>' +
              '</div>' +
            '</div>' +
            '<div class="stack" style="gap:10px;padding-top:8px;border-top:1px solid var(--border);">' +
              '<label class="checkbox-row"><input type="checkbox" id="pnd-limit-on" /> Limit maximum file size (KB) for JPG download</label>' +
              '<div id="pnd-limit-wrap" hidden class="stack" style="gap:8px;">' +
                '<div class="form-grid cols-2">' +
                  '<div class="field">' +
                    '<label class="field-label" for="pnd-max-kb">Maximum Size (KB)</label>' +
                    '<input type="number" id="pnd-max-kb" class="input" min="5" max="10000" value="50" inputmode="numeric" />' +
                  '</div>' +
                '</div>' +
                '<div class="btn-row" id="pnd-kb-presets">' +
                  '<button type="button" class="preset-btn" data-kb="20">20 KB</button>' +
                  '<button type="button" class="preset-btn is-active" data-kb="50">50 KB</button>' +
                  '<button type="button" class="preset-btn" data-kb="100">100 KB</button>' +
                  '<button type="button" class="preset-btn" data-kb="200">200 KB</button>' +
                '</div>' +
              '</div>' +
            '</div>' +
            '<div class="btn-row">' +
              '<button type="button" class="btn btn-primary" id="pnd-dl-jpg">Download JPG</button>' +
              '<button type="button" class="btn btn-secondary" id="pnd-dl-png">Download PNG</button>' +
            '</div>' +
          '</div>' +
          '<div class="stamp-preview-wrap">' +
            '<div id="pnd-compare" style="width:100%"></div>' +
            '<img id="pnd-preview" alt="Photo with name and date strip preview" hidden />' +
            '<div class="stats-grid cols-3" style="width:100%;">' +
              '<div class="stat-box"><div class="stat-label">Original</div><div class="stat-value" id="pnd-orig-size">—</div></div>' +
              '<div class="stat-box"><div class="stat-label">Output (JPG)</div><div class="stat-value" id="pnd-out-size">—</div></div>' +
              '<div class="stat-box"><div class="stat-label">Dimensions</div><div class="stat-value" id="pnd-dims" style="font-size:15px;">—</div></div>' +
            '</div>' +
            '<div id="pnd-handoff" style="width:100%" hidden></div>' +
          '</div>' +
        '</div>' +
      '</div>';

    var controls = container.querySelector('#pnd-controls');
    var nameEl = container.querySelector('#pnd-name');
    var pickerEl = container.querySelector('#pnd-date-picker');
    var dateTextEl = container.querySelector('#pnd-date-text');
    var prefixEl = container.querySelector('#pnd-prefix');
    var stripSizeEl = container.querySelector('#pnd-strip-size');
    var upperEl = container.querySelector('#pnd-upper');
    var dividerEl = container.querySelector('#pnd-divider');
    var limitOnEl = container.querySelector('#pnd-limit-on');
    var limitWrap = container.querySelector('#pnd-limit-wrap');
    var maxKbEl = container.querySelector('#pnd-max-kb');
    var preview = container.querySelector('#pnd-preview');
    var origSizeEl = container.querySelector('#pnd-orig-size');
    var outSizeEl = container.querySelector('#pnd-out-size');
    var dimsEl = container.querySelector('#pnd-dims');

    var renderToken = 0;

    function buildCanvas() {
      var img = state.imgObj.img;
      var iw = state.imgObj.width;
      var ih = state.imgObj.height;

      var rawName = nameEl.value.trim();
      var nameLine = upperEl.checked ? rawName.toUpperCase() : rawName;
      var dateRaw = dateTextEl.value.trim();
      var dateLine = dateRaw ? (prefixEl.value + dateRaw) : '';
      var lines = [];
      if (nameLine) lines.push(nameLine);
      if (dateLine) lines.push(dateLine);

      var stripFactor = stripSizeEl.value === 'compact' ? 0.14 : (stripSizeEl.value === 'large' ? 0.24 : 0.19);
      if (lines.length === 1) stripFactor *= 0.68;
      var stripH = lines.length > 0 ? Math.max(36, Math.round(Math.max(ih * stripFactor, iw * stripFactor * 0.85))) : 0;

      var c = document.createElement('canvas');
      c.width = iw;
      c.height = ih + stripH;
      var ctx = c.getContext('2d');
      ctx.fillStyle = '#FFFFFF';
      ctx.fillRect(0, 0, c.width, c.height);
      ctx.drawImage(img, 0, 0, iw, ih);

      if (stripH > 0) {
        if (dividerEl.checked) {
          ctx.strokeStyle = '#CBD5E1';
          ctx.lineWidth = Math.max(1, Math.round(ih / 420));
          ctx.beginPath();
          ctx.moveTo(0, ih + 0.5);
          ctx.lineTo(iw, ih + 0.5);
          ctx.stroke();
        }
        ctx.fillStyle = '#0F172A';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        var padX = Math.max(10, Math.round(iw * 0.04));
        var maxTextW = Math.max(40, iw - padX * 2);

        if (lines.length === 2) {
          var fs1 = Math.max(12, Math.round(stripH * 0.34));
          ctx.font = '700 ' + fs1 + 'px Arial, sans-serif';
          while (fs1 > 10 && ctx.measureText(lines[0]).width > maxTextW) {
            fs1 -= 1;
            ctx.font = '700 ' + fs1 + 'px Arial, sans-serif';
          }
          ctx.fillText(lines[0], iw / 2, ih + stripH * 0.35, maxTextW);

          var fs2 = Math.max(11, Math.round(stripH * 0.28));
          ctx.font = '600 ' + fs2 + 'px Arial, sans-serif';
          while (fs2 > 9 && ctx.measureText(lines[1]).width > maxTextW) {
            fs2 -= 1;
            ctx.font = '600 ' + fs2 + 'px Arial, sans-serif';
          }
          ctx.fillText(lines[1], iw / 2, ih + stripH * 0.72, maxTextW);
        } else {
          var fsOnly = Math.max(12, Math.round(stripH * 0.44));
          ctx.font = '700 ' + fsOnly + 'px Arial, sans-serif';
          while (fsOnly > 10 && ctx.measureText(lines[0]).width > maxTextW) {
            fsOnly -= 1;
            ctx.font = '700 ' + fsOnly + 'px Arial, sans-serif';
          }
          ctx.fillText(lines[0], iw / 2, ih + stripH / 2, maxTextW);
        }
      }
      return c;
    }

    function updatePreview() {
      if (!state.imgObj) return;
      var myToken = ++renderToken;
      var canvas = buildCanvas();
      var limitOn = limitOnEl.checked;
      var maxKB = Number(maxKbEl.value);
      var targetBytes = (limitOn && isFinite(maxKB) && maxKB >= 5) ? maxKB * 1024 : 0;

      K.compressCanvasToTarget(canvas, 'image/jpeg', targetBytes, 0.92).then(function (res) {
        if (myToken !== renderToken) return;
        if (state.resultUrl) URL.revokeObjectURL(state.resultUrl);
        state.resultBlob = res.blob;
        state.resultUrl = URL.createObjectURL(res.blob);
        preview.src = state.resultUrl;
        origSizeEl.textContent = K.formatBytes(state.origBytes);
        outSizeEl.textContent = K.formatBytes(res.blob.size);
        dimsEl.textContent = res.width + ' × ' + res.height + ' px';
        K.renderCompareSlider(container.querySelector('#pnd-compare'), state.imgObj.url, state.resultUrl, 'Original', 'Stamped');
        var getPndFile = function () { return state.resultBlob ? { blob: state.resultBlob, name: state.fileName + '-name-date.jpg', title: 'Exam photo with name and date' } : null; };
        K.renderContinueWith(container.querySelector('#pnd-handoff'), [
          { toolId: 'exam-photo-resizer', label: 'Exam Photo', getFile: getPndFile },
          { toolId: 'passport-sheet', label: 'Passport Sheet', getFile: getPndFile },
          { toolId: 'images-to-pdf', label: 'Images to PDF', getFile: getPndFile }
        ], { getFile: getPndFile });

        if (targetBytes > 0) {
          if (res.blob.size <= targetBytes) {
            K.showAlert('Ready: ' + K.formatBytes(res.blob.size) + ' fits under your ' + maxKB + ' KB limit.', 'success');
          } else {
            K.showAlert('Could not fit under ' + maxKB + ' KB. Smallest output is ' + K.formatBytes(res.blob.size) + '. Increase the KB limit slightly.', 'warning');
          }
        } else {
          K.showAlert('');
        }
        K.scrollToSection(container.querySelector('#pnd-compare'));
      });
    }

    K.setCleanup(function () {
      if (state.resultUrl) URL.revokeObjectURL(state.resultUrl);
    });

    K.wireDropzone(container.querySelector('#pnd-drop-zone'), container.querySelector('#pnd-drop-input'), function (files) {
      var file = files[0];
      if (!file) return;
      controls.hidden = false;
      K.scrollToSection(controls, { always: true });
      K.loadImageFromFile(file).then(function (imgObj) {
        state.imgObj = imgObj;
        state.origBytes = file.size;
        state.fileName = baseFileName(file.name);
        controls.hidden = false;
        K.showAlert('');
        updatePreview();
      }).catch(function (err) {
        K.showAlert(err.message, 'error');
      });
    });

    pickerEl.addEventListener('change', function () {
      if (!pickerEl.value) return;
      var parts = pickerEl.value.split('-');
      if (parts.length === 3) {
        dateTextEl.value = parts[2] + '-' + parts[1] + '-' + parts[0];
      }
      updatePreview();
    });

    limitOnEl.addEventListener('change', function () {
      limitWrap.hidden = !limitOnEl.checked;
      updatePreview();
    });

    container.querySelector('#pnd-kb-presets').addEventListener('click', function (e) {
      var btn = e.target.closest('.preset-btn');
      if (!btn) return;
      container.querySelectorAll('#pnd-kb-presets .preset-btn').forEach(function (b) { b.classList.remove('is-active'); });
      btn.classList.add('is-active');
      maxKbEl.value = btn.getAttribute('data-kb');
      updatePreview();
    });

    [nameEl, dateTextEl, prefixEl, stripSizeEl, upperEl, dividerEl, maxKbEl].forEach(function (el) {
      el.addEventListener('input', updatePreview);
      el.addEventListener('change', updatePreview);
    });
    maxKbEl.addEventListener('input', function () {
      var val = String(maxKbEl.value || '').trim();
      container.querySelectorAll('#pnd-kb-presets .preset-btn').forEach(function (b) {
        b.classList.toggle('is-active', b.getAttribute('data-kb') === val);
      });
    });

    container.querySelector('#pnd-dl-jpg').addEventListener('click', function () {
      if (!state.resultBlob) return;
      K.downloadBlob(state.resultBlob, state.fileName + '-name-date.jpg');
      K.showToast('Downloaded JPG photo');
    });

    container.querySelector('#pnd-dl-png').addEventListener('click', function () {
      if (!state.imgObj) return;
      var canvas = buildCanvas();
      K.canvasToBlob(canvas, 'image/png', 1).then(function (blob) {
        K.downloadBlob(blob, state.fileName + '-name-date.png');
        K.showToast('Downloaded PNG photo (' + K.formatBytes(blob.size) + ')');
      });
    });
  };

  // =========================================================================
  // 32. Customer Credit Ledger (on-device khata + PDF statement + JSON backup)
  // =========================================================================
  R['credit-ledger'] = function (container) {
    var today = new Date();
    var pad2 = function (n) { return (n < 10 ? '0' : '') + n; };
    var isoToday = today.getFullYear() + '-' + pad2(today.getMonth() + 1) + '-' + pad2(today.getDate());

    function loadLedger() {
      var raw = K.readStore(K.STORAGE_KEYS.creditLedger, null);
      if (!raw || typeof raw !== 'object' || !Array.isArray(raw.customers)) {
        return { shopName: '', customers: [] };
      }
      return {
        shopName: String(raw.shopName || ''),
        customers: raw.customers.filter(function (c) { return c && c.id && c.name; })
      };
    }

    function saveLedger() {
      K.writeStore(K.STORAGE_KEYS.creditLedger, ledger);
    }

    function makeId(prefix) {
      return prefix + '_' + Date.now().toString(36) + '_' + Math.random().toString(36).slice(2, 7);
    }

    function customerTotals(c) {
      var credit = 0;
      var payment = 0;
      var lastDate = '';
      (c.entries || []).forEach(function (e) {
        var amt = Number(e.amount) || 0;
        if (e.type === 'credit') credit += amt;
        else if (e.type === 'payment') payment += amt;
        if (e.date && e.date > lastDate) lastDate = e.date;
      });
      return { credit: credit, payment: payment, balance: credit - payment, lastDate: lastDate };
    }

    function pdfMoney(n) {
      var v = Math.abs(Number(n) || 0);
      return 'Rs. ' + v.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
    }

    function sanitizeImportedData(data) {
      if (!data || typeof data !== 'object' || !Array.isArray(data.customers)) return null;
      var cleanCustomers = [];
      for (var i = 0; i < data.customers.length; i++) {
        var c = data.customers[i];
        if (!c || typeof c !== 'object' || !String(c.name || '').trim()) continue;
        var cleanEntries = [];
        if (Array.isArray(c.entries)) {
          for (var j = 0; j < c.entries.length; j++) {
            var en = c.entries[j];
            if (!en || (en.type !== 'credit' && en.type !== 'payment')) continue;
            var amt = Number(en.amount);
            if (!isFinite(amt) || amt <= 0) continue;
            cleanEntries.push({
              id: String(en.id || makeId('e')),
              type: en.type,
              amount: amt,
              date: String(en.date || isoToday).slice(0, 10),
              note: String(en.note || '').slice(0, 120),
              createdAt: String(en.createdAt || new Date().toISOString())
            });
          }
        }
        cleanCustomers.push({
          id: String(c.id || makeId('c')),
          name: String(c.name).trim().slice(0, 80),
          phone: String(c.phone || '').trim().slice(0, 24),
          note: String(c.note || '').trim().slice(0, 120),
          createdAt: String(c.createdAt || new Date().toISOString()),
          entries: cleanEntries
        });
      }
      return { shopName: String(data.shopName || '').trim().slice(0, 80), customers: cleanCustomers };
    }

    var ledger = loadLedger();
    var selectedId = null;
    var searchText = '';
    var statusFilter = 'all';
    var entryType = 'credit';
    var showAddForm = false;
    var showEditCust = false;
    var confirmDeleteCust = false;
    var confirmDeleteEntryId = null;
    var pendingRestore = null;

    function getCustomer(id) {
      for (var i = 0; i < ledger.customers.length; i++) {
        if (ledger.customers[i].id === id) return ledger.customers[i];
      }
      return null;
    }

    function exportAllSummaryPdf() {
      var jsPDF = K.ensureLib('jspdf', 'PDF generator');
      if (!jsPDF) return;
      var doc = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' });
      var shop = ledger.shopName.trim() || 'Customer Credit Ledger';
      var y = 16;

      doc.setFont('helvetica', 'bold');
      doc.setFontSize(16);
      doc.text(shop, 14, y);
      y += 6;
      doc.setFont('helvetica', 'normal');
      doc.setFontSize(9.5);
      doc.setTextColor(100, 116, 139);
      doc.text('All Customers Summary Statement  |  Date: ' + isoToday, 14, y);
      doc.setTextColor(15, 23, 42);
      y += 8;

      var totC = 0, totP = 0;
      ledger.customers.forEach(function (c) {
        var t = customerTotals(c);
        totC += t.credit;
        totP += t.payment;
      });
      var net = totC - totP;

      doc.setFillColor(245, 246, 248);
      doc.roundedRect(14, y, 182, 16, 2, 2, 'F');
      doc.setFontSize(9);
      doc.setFont('helvetica', 'bold');
      doc.text('Total Credit: ' + pdfMoney(totC), 18, y + 10);
      doc.text('Total Received: ' + pdfMoney(totP), 80, y + 10);
      doc.text('Net Balance: ' + pdfMoney(net) + (net > 0 ? ' Due' : net < 0 ? ' Adv' : ''), 140, y + 10);
      y += 24;

      doc.setFontSize(9.5);
      doc.setFillColor(235, 238, 243);
      doc.rect(14, y, 182, 8, 'F');
      doc.text('Customer', 17, y + 5.5);
      doc.text('Phone', 82, y + 5.5);
      doc.text('Credit', 128, y + 5.5, { align: 'right' });
      doc.text('Received', 160, y + 5.5, { align: 'right' });
      doc.text('Balance', 193, y + 5.5, { align: 'right' });
      y += 12;

      doc.setFont('helvetica', 'normal');
      var list = ledger.customers.slice().sort(function (a, b) {
        return a.name.localeCompare(b.name);
      });
      list.forEach(function (c) {
        if (y > 276) {
          doc.addPage();
          y = 18;
        }
        var t = customerTotals(c);
        doc.text(c.name.slice(0, 32), 17, y);
        doc.text((c.phone || '-').slice(0, 18), 82, y);
        doc.text(t.credit.toFixed(2), 128, y, { align: 'right' });
        doc.text(t.payment.toFixed(2), 160, y, { align: 'right' });
        var bLabel = Math.abs(t.balance).toFixed(2) + (t.balance > 0 ? ' Due' : t.balance < 0 ? ' Adv' : '');
        doc.text(bLabel, 193, y, { align: 'right' });
        y += 7;
      });

      doc.save('credit-ledger-summary-' + isoToday + '.pdf');
      K.showToast('Summary PDF downloaded');
    }

    function exportCustomerPdf(c) {
      var jsPDF = K.ensureLib('jspdf', 'PDF generator');
      if (!jsPDF) return;
      var doc = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' });
      var shop = ledger.shopName.trim() || 'Customer Credit Ledger';
      var t = customerTotals(c);
      var y = 16;

      doc.setFont('helvetica', 'bold');
      doc.setFontSize(16);
      doc.text(shop, 14, y);
      y += 6;
      doc.setFont('helvetica', 'normal');
      doc.setFontSize(10);
      doc.setTextColor(100, 116, 139);
      doc.text('Account Statement  |  Generated: ' + isoToday, 14, y);
      doc.setTextColor(15, 23, 42);
      y += 9;

      doc.setFont('helvetica', 'bold');
      doc.setFontSize(12);
      doc.text('Customer: ' + c.name, 14, y);
      y += 5.5;
      doc.setFont('helvetica', 'normal');
      doc.setFontSize(9.5);
      if (c.phone) {
        doc.text('Phone: ' + c.phone, 14, y);
        y += 5;
      }
      if (c.note) {
        doc.text('Note: ' + c.note, 14, y);
        y += 5;
      }
      y += 3;

      doc.setFillColor(245, 246, 248);
      doc.roundedRect(14, y, 182, 16, 2, 2, 'F');
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(9);
      doc.text('Credit Given: ' + pdfMoney(t.credit), 18, y + 10);
      doc.text('Received: ' + pdfMoney(t.payment), 80, y + 10);
      var balTxt = t.balance > 0 ? pdfMoney(t.balance) + ' Due' : (t.balance < 0 ? pdfMoney(t.balance) + ' Adv' : 'Settled (0.00)');
      doc.text('Balance: ' + balTxt, 138, y + 10);
      y += 23;

      doc.setFillColor(235, 238, 243);
      doc.rect(14, y, 182, 8, 'F');
      doc.setFontSize(9);
      doc.text('Date', 17, y + 5.5);
      doc.text('Note / Details', 42, y + 5.5);
      doc.text('Credit (+)', 128, y + 5.5, { align: 'right' });
      doc.text('Paid (-)', 160, y + 5.5, { align: 'right' });
      doc.text('Balance', 193, y + 5.5, { align: 'right' });
      y += 12;

      doc.setFont('helvetica', 'normal');
      var sorted = (c.entries || []).slice().sort(function (a, b) {
        if (a.date !== b.date) return a.date < b.date ? -1 : 1;
        return String(a.createdAt || '').localeCompare(String(b.createdAt || ''));
      });
      var running = 0;
      if (sorted.length === 0) {
        doc.text('No entries recorded yet.', 17, y);
      } else {
        sorted.forEach(function (en) {
          if (y > 276) {
            doc.addPage();
            y = 18;
          }
          var amt = Number(en.amount) || 0;
          if (en.type === 'credit') running += amt;
          else running -= amt;

          doc.text(en.date || '-', 17, y);
          doc.text((en.note || (en.type === 'credit' ? 'Credit given' : 'Payment received')).slice(0, 34), 42, y);
          doc.text(en.type === 'credit' ? amt.toFixed(2) : '-', 128, y, { align: 'right' });
          doc.text(en.type === 'payment' ? amt.toFixed(2) : '-', 160, y, { align: 'right' });
          doc.text(Math.abs(running).toFixed(2) + (running > 0 ? ' Dr' : running < 0 ? ' Cr' : ''), 193, y, { align: 'right' });
          y += 7;
        });
      }

      doc.save(baseFileName(c.name) + '-statement-' + isoToday + '.pdf');
      K.showToast('Statement PDF downloaded');
    }

    function downloadBackup() {
      var payload = {
        app: 'KGT Studio Credit Ledger',
        version: 1,
        exportedAt: new Date().toISOString(),
        shopName: ledger.shopName,
        customers: ledger.customers
      };
      var blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
      K.downloadBlob(blob, 'kgt-credit-ledger-backup-' + isoToday + '.json');
      K.showToast('Backup file downloaded');
    }

    function renderListView() {
      var totalCredit = 0, totalPaid = 0;
      ledger.customers.forEach(function (c) {
        var t = customerTotals(c);
        totalCredit += t.credit;
        totalPaid += t.payment;
      });
      var netDue = totalCredit - totalPaid;

      var q = searchText.trim().toLowerCase();
      var visible = ledger.customers.filter(function (c) {
        var t = customerTotals(c);
        if (statusFilter === 'due' && t.balance <= 0) return false;
        if (statusFilter === 'settled' && t.balance !== 0) return false;
        if (!q) return true;
        return (c.name + ' ' + (c.phone || '') + ' ' + (c.note || '')).toLowerCase().indexOf(q) >= 0;
      }).sort(function (a, b) {
        return customerTotals(b).balance - customerTotals(a).balance || a.name.localeCompare(b.name);
      });

      var restoreConfirmHtml = '';
      if (pendingRestore) {
        restoreConfirmHtml =
          '<div class="inline-confirm inline-confirm-info">' +
            '<span>Restore <strong>' + pendingRestore.customers.length + '</strong> customer(s) from backup?</span>' +
            '<div class="btn-row">' +
              '<button type="button" class="btn btn-primary btn-sm" id="led-restore-merge">Merge</button>' +
              '<button type="button" class="btn btn-secondary btn-sm" id="led-restore-replace">Replace All</button>' +
              '<button type="button" class="btn btn-secondary btn-sm" id="led-restore-cancel">Cancel</button>' +
            '</div>' +
          '</div>';
      }

      var addFormHtml = '';
      if (showAddForm) {
        addFormHtml =
          '<form class="card stack" id="led-add-form">' +
            '<div class="form-grid cols-3">' +
              '<div class="field">' +
                '<label class="field-label" for="led-c-name">Customer Name *</label>' +
                '<input type="text" id="led-c-name" class="input" placeholder="e.g. Ramesh Kumar" maxlength="80" required />' +
              '</div>' +
              '<div class="field">' +
                '<label class="field-label" for="led-c-phone">Phone (optional)</label>' +
                '<input type="tel" id="led-c-phone" class="input" placeholder="e.g. 9876543210" maxlength="24" />' +
              '</div>' +
              '<div class="field">' +
                '<label class="field-label" for="led-c-note">Note (optional)</label>' +
                '<input type="text" id="led-c-note" class="input" placeholder="e.g. Main market shop" maxlength="120" />' +
              '</div>' +
            '</div>' +
            '<div class="btn-row">' +
              '<button type="submit" class="btn btn-primary">Save Customer</button>' +
              '<button type="button" class="btn btn-secondary" id="led-add-cancel">Cancel</button>' +
            '</div>' +
          '</form>';
      }

      var rowsHtml = '';
      if (visible.length === 0) {
        rowsHtml =
          '<div class="empty-state">' +
            '<p class="empty-title">' + (ledger.customers.length === 0 ? 'No customers yet' : 'No matching customers') + '</p>' +
            '<p class="empty-text">' + (ledger.customers.length === 0 ? 'Tap Add Customer to start tracking credit and payments.' : 'Try a different name, phone number or filter.') + '</p>' +
          '</div>';
      } else {
        rowsHtml = '<div class="ledger-list">' + visible.map(function (c) {
          var t = customerTotals(c);
          var cls = t.balance > 0 ? 'is-due' : (t.balance < 0 ? 'is-advance' : 'is-settled');
          var tag = t.balance > 0 ? 'Due' : (t.balance < 0 ? 'Advance' : 'Settled');
          var metaParts = [];
          if (c.phone) metaParts.push(c.phone);
          metaParts.push((c.entries || []).length + ' entr' + ((c.entries || []).length === 1 ? 'y' : 'ies'));
          if (t.lastDate) metaParts.push('Last: ' + t.lastDate);
          return (
            '<button type="button" class="ledger-customer-row" data-cust="' + K.escapeHtml(c.id) + '">' +
              '<div class="ledger-cust-info">' +
                '<div class="ledger-cust-name">' + K.escapeHtml(c.name) + '</div>' +
                '<div class="ledger-cust-meta">' + K.escapeHtml(metaParts.join(' · ')) + '</div>' +
              '</div>' +
              '<div class="ledger-cust-bal">' +
                '<div class="ledger-bal-amt ' + cls + '">' + K.formatMoney(Math.abs(t.balance)) + '</div>' +
                '<div class="ledger-bal-tag ' + cls + '">' + tag + '</div>' +
              '</div>' +
            '</button>'
          );
        }).join('') + '</div>';
      }

      container.innerHTML =
        '<div class="stack">' +
          '<div class="ledger-stats-grid">' +
            '<div class="stat-box"><div class="stat-label">Total Credit Given</div><div class="stat-value is-due">' + K.formatMoney(totalCredit) + '</div></div>' +
            '<div class="stat-box"><div class="stat-label">Total Received</div><div class="stat-value is-settled">' + K.formatMoney(totalPaid) + '</div></div>' +
            '<div class="stat-box"><div class="stat-label">' + (netDue < 0 ? 'Net Advance' : 'Net Outstanding') + '</div><div class="stat-value ' + (netDue > 0 ? 'is-due' : netDue < 0 ? 'is-advance' : 'is-settled') + '">' + K.formatMoney(Math.abs(netDue)) + '</div></div>' +
          '</div>' +
          '<div class="card stack">' +
            '<div class="field">' +
              '<label class="field-label" for="led-shop-name">Shop / Business Name <span class="field-hint">Shown on PDF statements</span></label>' +
              '<input type="text" id="led-shop-name" class="input" value="' + K.escapeHtml(ledger.shopName) + '" placeholder="e.g. Sharma General Store" maxlength="80" />' +
            '</div>' +
            '<div class="ledger-toolbar">' +
              '<input type="search" id="led-search" class="input" value="' + K.escapeHtml(searchText) + '" placeholder="Search customers by name or phone..." />' +
              '<button type="button" class="btn btn-primary" id="led-add-toggle">+ Add Customer</button>' +
            '</div>' +
            '<div class="ledger-filter-row" id="led-filters">' +
              '<button type="button" class="preset-btn' + (statusFilter === 'all' ? ' is-active' : '') + '" data-filter="all">All (' + ledger.customers.length + ')</button>' +
              '<button type="button" class="preset-btn' + (statusFilter === 'due' ? ' is-active' : '') + '" data-filter="due">Due</button>' +
              '<button type="button" class="preset-btn' + (statusFilter === 'settled' ? ' is-active' : '') + '" data-filter="settled">Settled</button>' +
            '</div>' +
          '</div>' +
          addFormHtml +
          restoreConfirmHtml +
          rowsHtml +
          '<div class="card stack">' +
            '<p class="field-label" style="margin:0;">Statements & Backup (saved on this device only)</p>' +
            '<div class="btn-row">' +
              '<button type="button" class="btn btn-secondary" id="led-summary-pdf"' + (ledger.customers.length === 0 ? ' disabled' : '') + '>Download Summary PDF</button>' +
              '<button type="button" class="btn btn-secondary" id="led-backup-btn">Backup Data (.json)</button>' +
              '<button type="button" class="btn btn-secondary" id="led-restore-btn">Restore Backup</button>' +
              '<input type="file" id="led-restore-input" class="file-btn-input" accept="application/json,.json" />' +
            '</div>' +
          '</div>' +
        '</div>';

      var shopInput = container.querySelector('#led-shop-name');
      shopInput.addEventListener('change', function () {
        ledger.shopName = shopInput.value.trim();
        saveLedger();
      });

      var searchEl = container.querySelector('#led-search');
      searchEl.addEventListener('input', function () {
        searchText = searchEl.value;
        renderListView();
        var s2 = container.querySelector('#led-search');
        if (s2) {
          s2.focus();
          s2.setSelectionRange(s2.value.length, s2.value.length);
        }
      });

      container.querySelector('#led-add-toggle').addEventListener('click', function () {
        showAddForm = !showAddForm;
        renderListView();
        var nInput = container.querySelector('#led-c-name');
        if (nInput) nInput.focus();
      });

      var addForm = container.querySelector('#led-add-form');
      if (addForm) {
        addForm.addEventListener('submit', function (e) {
          e.preventDefault();
          var name = container.querySelector('#led-c-name').value.trim();
          if (!name) {
            K.showAlert('Enter a customer name.', 'error');
            return;
          }
          var newCust = {
            id: makeId('c'),
            name: name,
            phone: container.querySelector('#led-c-phone').value.trim(),
            note: container.querySelector('#led-c-note').value.trim(),
            createdAt: new Date().toISOString(),
            entries: []
          };
          ledger.customers.push(newCust);
          saveLedger();
          showAddForm = false;
          K.showAlert('');
          K.showToast('Added ' + name);
          renderListView();
        });
        container.querySelector('#led-add-cancel').addEventListener('click', function () {
          showAddForm = false;
          renderListView();
        });
      }

      container.querySelector('#led-filters').addEventListener('click', function (e) {
        var b = e.target.closest('.preset-btn');
        if (!b) return;
        statusFilter = b.getAttribute('data-filter');
        renderListView();
      });

      container.querySelectorAll('[data-cust]').forEach(function (row) {
        row.addEventListener('click', function () {
          selectedId = row.getAttribute('data-cust');
          showEditCust = false;
          confirmDeleteCust = false;
          confirmDeleteEntryId = null;
          K.showAlert('');
          renderDetailView();
        });
      });

      var sumPdfBtn = container.querySelector('#led-summary-pdf');
      if (sumPdfBtn) sumPdfBtn.addEventListener('click', exportAllSummaryPdf);
      container.querySelector('#led-backup-btn').addEventListener('click', downloadBackup);

      var restoreInput = container.querySelector('#led-restore-input');
      container.querySelector('#led-restore-btn').addEventListener('click', function () {
        restoreInput.click();
      });
      restoreInput.addEventListener('change', function () {
        var file = restoreInput.files && restoreInput.files[0];
        restoreInput.value = '';
        if (!file) return;
        file.text().then(function (txt) {
          var parsed = null;
          try { parsed = JSON.parse(txt); } catch (err) { parsed = null; }
          var clean = sanitizeImportedData(parsed);
          if (!clean) {
            K.showAlert('That file is not a valid Customer Credit Ledger backup.', 'error');
            return;
          }
          pendingRestore = clean;
          K.showAlert('');
          renderListView();
        }).catch(function () {
          K.showAlert('Could not read the backup file.', 'error');
        });
      });

      if (pendingRestore) {
        container.querySelector('#led-restore-cancel').addEventListener('click', function () {
          pendingRestore = null;
          renderListView();
        });
        container.querySelector('#led-restore-replace').addEventListener('click', function () {
          ledger = pendingRestore;
          pendingRestore = null;
          saveLedger();
          K.showToast('Ledger restored from backup');
          renderListView();
        });
        container.querySelector('#led-restore-merge').addEventListener('click', function () {
          var existingIds = {};
          ledger.customers.forEach(function (c) { existingIds[c.id] = c; });
          pendingRestore.customers.forEach(function (imp) {
            if (existingIds[imp.id]) {
              var eMap = {};
              existingIds[imp.id].entries.forEach(function (e) { eMap[e.id] = true; });
              imp.entries.forEach(function (e) {
                if (!eMap[e.id]) existingIds[imp.id].entries.push(e);
              });
            } else {
              ledger.customers.push(imp);
            }
          });
          if (!ledger.shopName && pendingRestore.shopName) {
            ledger.shopName = pendingRestore.shopName;
          }
          pendingRestore = null;
          saveLedger();
          K.showToast('Backup merged with existing data');
          renderListView();
        });
      }
    }

    function renderDetailView() {
      var c = getCustomer(selectedId);
      if (!c) {
        selectedId = null;
        renderListView();
        return;
      }
      var t = customerTotals(c);
      var balCls = t.balance > 0 ? 'is-due' : (t.balance < 0 ? 'is-advance' : 'is-settled');
      var balTag = t.balance > 0 ? 'Outstanding Due' : (t.balance < 0 ? 'Advance Paid' : 'Settled');

      // Compute running balance chronologically, display newest first
      var chrono = (c.entries || []).slice().sort(function (a, b) {
        if (a.date !== b.date) return a.date < b.date ? -1 : 1;
        return String(a.createdAt || '').localeCompare(String(b.createdAt || ''));
      });
      var running = 0;
      var withBal = chrono.map(function (en) {
        var amt = Number(en.amount) || 0;
        running += (en.type === 'credit' ? amt : -amt);
        return { entry: en, runBal: running };
      }).reverse();

      var editFormHtml = '';
      if (showEditCust) {
        editFormHtml =
          '<form class="card stack" id="led-edit-form">' +
            '<div class="form-grid cols-3">' +
              '<div class="field"><label class="field-label" for="led-ec-name">Name *</label><input id="led-ec-name" class="input" value="' + K.escapeHtml(c.name) + '" required maxlength="80" /></div>' +
              '<div class="field"><label class="field-label" for="led-ec-phone">Phone</label><input id="led-ec-phone" class="input" value="' + K.escapeHtml(c.phone || '') + '" maxlength="24" /></div>' +
              '<div class="field"><label class="field-label" for="led-ec-note">Note</label><input id="led-ec-note" class="input" value="' + K.escapeHtml(c.note || '') + '" maxlength="120" /></div>' +
            '</div>' +
            '<div class="btn-row">' +
              '<button type="submit" class="btn btn-primary btn-sm">Save Changes</button>' +
              '<button type="button" class="btn btn-secondary btn-sm" id="led-ec-cancel">Cancel</button>' +
            '</div>' +
          '</form>';
      }

      var delCustHtml = '';
      if (confirmDeleteCust) {
        delCustHtml =
          '<div class="inline-confirm">' +
            '<span>Delete <strong>' + K.escapeHtml(c.name) + '</strong> and all entries?</span>' +
            '<div class="btn-row">' +
              '<button type="button" class="btn btn-primary btn-sm" id="led-dc-yes">Delete</button>' +
              '<button type="button" class="btn btn-secondary btn-sm" id="led-dc-no">Cancel</button>' +
            '</div>' +
          '</div>';
      }

      var entriesHtml = '';
      if (withBal.length === 0) {
        entriesHtml =
          '<div class="empty-state">' +
            '<p class="empty-title">No transactions yet</p>' +
            '<p class="empty-text">Record credit given or a payment received above.</p>' +
          '</div>';
      } else {
        entriesHtml =
          '<div class="ledger-entries-wrap">' +
            '<table class="ledger-table">' +
              '<thead><tr>' +
                '<th>Date & Note</th>' +
                '<th class="ledger-num ledger-col-wide">Credit (+)</th>' +
                '<th class="ledger-num ledger-col-wide">Paid (−)</th>' +
                '<th class="ledger-num ledger-col-compact">Amount</th>' +
                '<th class="ledger-num">Balance</th>' +
                '<th></th>' +
              '</tr></thead>' +
              '<tbody>' +
                withBal.map(function (row) {
                  var en = row.entry;
                  var rb = row.runBal;
                  var rCls = rb > 0 ? 'is-due' : (rb < 0 ? 'is-advance' : 'is-settled');
                  var amtCls = en.type === 'credit' ? 'is-due' : 'is-settled';
                  var amtSign = en.type === 'credit' ? '+' : '−';
                  var noteText = en.note || (en.type === 'credit' ? 'Credit given' : 'Payment received');
                  var actionCell = confirmDeleteEntryId === en.id
                    ? '<button type="button" class="ledger-del-btn" data-del-yes="' + K.escapeHtml(en.id) + '" style="color:var(--danger);border-color:var(--danger);">Yes</button>'
                    : '<button type="button" class="ledger-del-btn" data-del-entry="' + K.escapeHtml(en.id) + '" aria-label="Delete entry">Del</button>';
                  return (
                    '<tr>' +
                      '<td><div class="ledger-entry-date">' + K.escapeHtml(en.date) + '</div><div class="ledger-entry-note">' + K.escapeHtml(noteText) + '</div></td>' +
                      '<td class="ledger-num ledger-col-wide is-due">' + (en.type === 'credit' ? K.formatMoney(en.amount) : '—') + '</td>' +
                      '<td class="ledger-num ledger-col-wide is-settled">' + (en.type === 'payment' ? K.formatMoney(en.amount) : '—') + '</td>' +
                      '<td class="ledger-num ledger-col-compact ' + amtCls + '"><strong>' + amtSign + K.formatMoney(en.amount) + '</strong></td>' +
                      '<td class="ledger-num ' + rCls + '"><strong>' + K.formatMoney(Math.abs(rb)) + '</strong></td>' +
                      '<td class="ledger-num">' + actionCell + '</td>' +
                    '</tr>'
                  );
                }).join('') +
              '</tbody>' +
            '</table>' +
          '</div>';
      }

      container.innerHTML =
        '<div class="stack">' +
          '<div class="ledger-detail-head">' +
            '<div>' +
              '<button type="button" class="btn btn-secondary btn-sm" id="led-back-list">← All Customers</button>' +
              '<h2 class="ledger-detail-title">' + K.escapeHtml(c.name) + '</h2>' +
              ((c.phone || c.note) ? '<p class="ledger-detail-sub">' + K.escapeHtml([c.phone, c.note].filter(Boolean).join(' · ')) + '</p>' : '') +
            '</div>' +
            '<div class="btn-row">' +
              '<button type="button" class="btn btn-secondary btn-sm" id="led-stmt-pdf">Statement PDF</button>' +
              '<button type="button" class="btn btn-secondary btn-sm" id="led-edit-btn">Edit</button>' +
              '<button type="button" class="btn btn-secondary btn-sm" id="led-del-cust-btn">Delete</button>' +
            '</div>' +
          '</div>' +
          editFormHtml +
          delCustHtml +
          '<div class="ledger-stats-grid">' +
            '<div class="stat-box"><div class="stat-label">Credit Given</div><div class="stat-value is-due">' + K.formatMoney(t.credit) + '</div></div>' +
            '<div class="stat-box"><div class="stat-label">Payment Received</div><div class="stat-value is-settled">' + K.formatMoney(t.payment) + '</div></div>' +
            '<div class="stat-box"><div class="stat-label">' + balTag + '</div><div class="stat-value ' + balCls + '">' + K.formatMoney(Math.abs(t.balance)) + '</div></div>' +
          '</div>' +
          '<form class="card stack" id="led-entry-form">' +
            '<div class="ledger-type-switch">' +
              '<button type="button" class="ledger-type-btn is-credit' + (entryType === 'credit' ? ' is-active' : '') + '" data-etype="credit">+ Credit Given</button>' +
              '<button type="button" class="ledger-type-btn is-payment' + (entryType === 'payment' ? ' is-active' : '') + '" data-etype="payment">− Payment Received</button>' +
            '</div>' +
            '<div class="form-grid cols-3">' +
              '<div class="field">' +
                '<label class="field-label" for="led-amt">Amount (₹) *</label>' +
                '<input type="number" id="led-amt" class="input" min="0.01" step="0.01" inputmode="decimal" placeholder="0.00" required />' +
              '</div>' +
              '<div class="field">' +
                '<label class="field-label" for="led-date">Date</label>' +
                '<input type="date" id="led-date" class="input" value="' + isoToday + '" />' +
              '</div>' +
              '<div class="field">' +
                '<label class="field-label" for="led-note">Note (optional)</label>' +
                '<input type="text" id="led-note" class="input" placeholder="e.g. Grocery, UPI, Cash" maxlength="120" />' +
              '</div>' +
            '</div>' +
            '<div class="btn-row">' +
              '<button type="submit" class="btn btn-primary">' + (entryType === 'credit' ? 'Save Credit Given' : 'Save Payment Received') + '</button>' +
            '</div>' +
          '</form>' +
          entriesHtml +
        '</div>';

      container.querySelector('#led-back-list').addEventListener('click', function () {
        selectedId = null;
        K.showAlert('');
        renderListView();
      });

      container.querySelector('#led-stmt-pdf').addEventListener('click', function () {
        exportCustomerPdf(c);
      });

      container.querySelector('#led-edit-btn').addEventListener('click', function () {
        showEditCust = !showEditCust;
        confirmDeleteCust = false;
        renderDetailView();
      });

      container.querySelector('#led-del-cust-btn').addEventListener('click', function () {
        confirmDeleteCust = !confirmDeleteCust;
        showEditCust = false;
        renderDetailView();
      });

      var editForm = container.querySelector('#led-edit-form');
      if (editForm) {
        editForm.addEventListener('submit', function (e) {
          e.preventDefault();
          var newName = container.querySelector('#led-ec-name').value.trim();
          if (!newName) return;
          c.name = newName;
          c.phone = container.querySelector('#led-ec-phone').value.trim();
          c.note = container.querySelector('#led-ec-note').value.trim();
          saveLedger();
          showEditCust = false;
          K.showToast('Customer updated');
          renderDetailView();
        });
        container.querySelector('#led-ec-cancel').addEventListener('click', function () {
          showEditCust = false;
          renderDetailView();
        });
      }

      if (confirmDeleteCust) {
        container.querySelector('#led-dc-yes').addEventListener('click', function () {
          ledger.customers = ledger.customers.filter(function (x) { return x.id !== c.id; });
          saveLedger();
          selectedId = null;
          confirmDeleteCust = false;
          K.showToast('Customer deleted');
          renderListView();
        });
        container.querySelector('#led-dc-no').addEventListener('click', function () {
          confirmDeleteCust = false;
          renderDetailView();
        });
      }

      container.querySelectorAll('[data-etype]').forEach(function (b) {
        b.addEventListener('click', function () {
          entryType = b.getAttribute('data-etype');
          renderDetailView();
        });
      });

      container.querySelector('#led-entry-form').addEventListener('submit', function (e) {
        e.preventDefault();
        var amt = Number(container.querySelector('#led-amt').value);
        if (!isFinite(amt) || amt <= 0) {
          K.showAlert('Enter a valid amount greater than 0.', 'error');
          return;
        }
        c.entries = c.entries || [];
        c.entries.push({
          id: makeId('e'),
          type: entryType,
          amount: Math.round(amt * 100) / 100,
          date: container.querySelector('#led-date').value || isoToday,
          note: container.querySelector('#led-note').value.trim(),
          createdAt: new Date().toISOString()
        });
        saveLedger();
        K.showAlert('');
        K.showToast(entryType === 'credit' ? 'Credit recorded' : 'Payment recorded');
        renderDetailView();
      });

      container.querySelectorAll('[data-del-entry]').forEach(function (b) {
        b.addEventListener('click', function () {
          confirmDeleteEntryId = b.getAttribute('data-del-entry');
          renderDetailView();
        });
      });

      container.querySelectorAll('[data-del-yes]').forEach(function (b) {
        b.addEventListener('click', function () {
          var eid = b.getAttribute('data-del-yes');
          c.entries = (c.entries || []).filter(function (en) { return en.id !== eid; });
          confirmDeleteEntryId = null;
          saveLedger();
          K.showToast('Entry deleted');
          renderDetailView();
        });
      });
    }

    renderListView();
  };

  // =========================================================================
  // 33. ID Card Print Layout (Front + Back at exact 85.6 × 54 mm on A4 PDF)
  // =========================================================================
  R['id-card-print'] = function (container) {
    var A4_W_MM = 210;
    var A4_H_MM = 297;
    var CARD_W_MM = 85.6;
    var CARD_H_MM = 54;

    var state = {
      front: { imgObj: null, rot: 0, url: '' },
      back: { imgObj: null, rot: 0, url: '' }
    };

    container.innerHTML =
      '<div class="stack">' +
        '<div class="idcard-slots">' +
          '<div class="idcard-slot">' +
            '<div class="idcard-slot-head"><h3 class="idcard-slot-title">Front Side (85.6 × 54 mm)</h3><div class="btn-row" id="idc-f-actions" hidden><button type="button" class="btn btn-secondary btn-sm" id="idc-f-rot">Rotate 90°</button><button type="button" class="btn btn-secondary btn-sm" id="idc-f-rem">Remove</button></div></div>' +
            '<div id="idc-f-drop-wrap">' + K.makeDropzoneHtml('idc-f-drop', 'Upload front of ID card', 'JPG, PNG or WebP', 'image/*', false) + '</div>' +
            '<div id="idc-f-thumb-wrap" class="idcard-thumb-box" hidden><img id="idc-f-thumb" alt="ID card front preview" /></div>' +
          '</div>' +
          '<div class="idcard-slot">' +
            '<div class="idcard-slot-head"><h3 class="idcard-slot-title">Back Side (85.6 × 54 mm)</h3><div class="btn-row" id="idc-b-actions" hidden><button type="button" class="btn btn-secondary btn-sm" id="idc-b-rot">Rotate 90°</button><button type="button" class="btn btn-secondary btn-sm" id="idc-b-rem">Remove</button></div></div>' +
            '<div id="idc-b-drop-wrap">' + K.makeDropzoneHtml('idc-b-drop', 'Upload back of ID card', 'JPG, PNG or WebP', 'image/*', false) + '</div>' +
            '<div id="idc-b-thumb-wrap" class="idcard-thumb-box" hidden><img id="idc-b-thumb" alt="ID card back preview" /></div>' +
          '</div>' +
        '</div>' +
        '<div class="card stack">' +
          '<div class="form-grid cols-3">' +
            '<div class="field">' +
              '<label class="field-label" for="idc-layout">Arrangement on A4</label>' +
              '<select id="idc-layout" class="select">' +
                '<option value="side" selected>Side by side</option>' +
                '<option value="stack">Top and bottom</option>' +
              '</select>' +
            '</div>' +
            '<div class="field">' +
              '<label class="field-label" for="idc-position">Vertical Position</label>' +
              '<select id="idc-position" class="select">' +
                '<option value="top" selected>Near top (20 mm margin)</option>' +
                '<option value="center">Center of A4 page</option>' +
              '</select>' +
            '</div>' +
            '<div class="field">' +
              '<label class="field-label" for="idc-fit">Image Fit</label>' +
              '<select id="idc-fit" class="select">' +
                '<option value="contain" selected>Fit whole card (no crop)</option>' +
                '<option value="cover">Fill 85.6 × 54 mm box</option>' +
              '</select>' +
            '</div>' +
          '</div>' +
          '<div class="btn-row" style="gap:16px;">' +
            '<label class="checkbox-row"><input type="checkbox" id="idc-border" checked /> Cut guide border</label>' +
            '<label class="checkbox-row"><input type="checkbox" id="idc-labels" /> Show Front / Back labels</label>' +
          '</div>' +
          '<div class="btn-row">' +
            '<button type="button" class="btn btn-primary" id="idc-dl-pdf">Download A4 PDF</button>' +
          '</div>' +
        '</div>' +
        '<div class="a4-preview-wrap">' +
          '<canvas id="idc-preview" class="a4-preview-canvas" width="630" height="891" aria-label="A4 print layout preview"></canvas>' +
          '<p class="muted-note" style="margin:0;">A4 sheet (210 × 297 mm) · Each card prints at exact 85.6 × 54 mm (100% scale).</p>' +
        '</div>' +
      '</div>';

    var layoutEl = container.querySelector('#idc-layout');
    var posEl = container.querySelector('#idc-position');
    var fitEl = container.querySelector('#idc-fit');
    var borderEl = container.querySelector('#idc-border');
    var labelsEl = container.querySelector('#idc-labels');
    var previewCanvas = container.querySelector('#idc-preview');
    var dlPdfBtn = container.querySelector('#idc-dl-pdf');

    function getPositionsMm() {
      var gap = 12;
      if (layoutEl.value === 'stack') {
        var totalH = CARD_H_MM * 2 + gap;
        var y0 = posEl.value === 'center' ? (A4_H_MM - totalH) / 2 : 20;
        var x = (A4_W_MM - CARD_W_MM) / 2;
        return {
          front: { x: x, y: y0, w: CARD_W_MM, h: CARD_H_MM },
          back: { x: x, y: y0 + CARD_H_MM + gap, w: CARD_W_MM, h: CARD_H_MM }
        };
      }
      var sideGap = 10;
      var totalW = CARD_W_MM * 2 + sideGap;
      var x0 = (A4_W_MM - totalW) / 2;
      var y = posEl.value === 'center' ? (A4_H_MM - CARD_H_MM) / 2 : 20;
      return {
        front: { x: x0, y: y, w: CARD_W_MM, h: CARD_H_MM },
        back: { x: x0 + CARD_W_MM + sideGap, y: y, w: CARD_W_MM, h: CARD_H_MM }
      };
    }

    function renderRotatedCardCanvas(sideObj, outW, outH, fitMode) {
      var c = document.createElement('canvas');
      c.width = outW;
      c.height = outH;
      var ctx = c.getContext('2d');
      ctx.fillStyle = '#FFFFFF';
      ctx.fillRect(0, 0, outW, outH);
      if (!sideObj.imgObj) return c;

      // Rotate original image into temp canvas first
      var rot = ((sideObj.rot % 360) + 360) % 360;
      var sw = sideObj.imgObj.width;
      var sh = sideObj.imgObj.height;
      var swap = rot === 90 || rot === 270;
      var rc = document.createElement('canvas');
      rc.width = swap ? sh : sw;
      rc.height = swap ? sw : sh;
      var rctx = rc.getContext('2d');
      rctx.translate(rc.width / 2, rc.height / 2);
      rctx.rotate((rot * Math.PI) / 180);
      rctx.drawImage(sideObj.imgObj.img, -sw / 2, -sh / 2, sw, sh);

      var scale = fitMode === 'cover'
        ? Math.max(outW / rc.width, outH / rc.height)
        : Math.min(outW / rc.width, outH / rc.height);
      var dw = rc.width * scale;
      var dh = rc.height * scale;
      ctx.drawImage(rc, (outW - dw) / 2, (outH - dh) / 2, dw, dh);
      return c;
    }

    function updatePreview() {
      var pxPerMm = previewCanvas.width / A4_W_MM;
      var ctx = previewCanvas.getContext('2d');
      ctx.fillStyle = '#FFFFFF';
      ctx.fillRect(0, 0, previewCanvas.width, previewCanvas.height);

      var pos = getPositionsMm();
      var fit = fitEl.value;
      var sides = [
        { key: 'front', label: 'Front', rect: pos.front, obj: state.front },
        { key: 'back', label: 'Back', rect: pos.back, obj: state.back }
      ];

      sides.forEach(function (s) {
        var x = s.rect.x * pxPerMm;
        var y = s.rect.y * pxPerMm;
        var w = s.rect.w * pxPerMm;
        var h = s.rect.h * pxPerMm;

        if (s.obj.imgObj) {
          var cardC = renderRotatedCardCanvas(s.obj, Math.round(w), Math.round(h), fit);
          ctx.drawImage(cardC, x, y, w, h);
        } else {
          ctx.fillStyle = '#F5F6F8';
          ctx.fillRect(x, y, w, h);
          ctx.fillStyle = '#6B7280';
          ctx.font = '600 14px Inter, Arial, sans-serif';
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.fillText(s.label + ' (85.6 × 54 mm)', x + w / 2, y + h / 2);
        }

        if (borderEl.checked) {
          ctx.save();
          ctx.strokeStyle = '#94A3B8';
          ctx.lineWidth = 1;
          ctx.setLineDash([4, 3]);
          ctx.strokeRect(x, y, w, h);
          ctx.restore();
        }

        if (labelsEl.checked) {
          ctx.fillStyle = '#6B7280';
          ctx.font = '500 12px Inter, Arial, sans-serif';
          ctx.textAlign = 'center';
          ctx.textBaseline = 'top';
          ctx.fillText(s.label, x + w / 2, y + h + 5);
        }
      });
    }

    function syncSlotUI(sideKey) {
      var prefix = sideKey === 'front' ? 'idc-f' : 'idc-b';
      var obj = state[sideKey];
      var hasImg = Boolean(obj.imgObj);
      container.querySelector('#' + prefix + '-drop-wrap').hidden = hasImg;
      container.querySelector('#' + prefix + '-thumb-wrap').hidden = !hasImg;
      container.querySelector('#' + prefix + '-actions').hidden = !hasImg;
      if (hasImg) {
        var thumb = container.querySelector('#' + prefix + '-thumb');
        var previewC = renderRotatedCardCanvas(obj, 514, 324, fitEl.value);
        thumb.src = previewC.toDataURL('image/jpeg', 0.88);
      }
      updatePreview();
    }

    function bindSide(sideKey) {
      var prefix = sideKey === 'front' ? 'idc-f' : 'idc-b';
      K.wireDropzone(
        container.querySelector('#' + prefix + '-drop-zone'),
        container.querySelector('#' + prefix + '-drop-input'),
        function (files) {
          var file = files[0];
          if (!file) return;
          K.loadImageFromFile(file).then(function (imgObj) {
            state[sideKey].imgObj = imgObj;
            state[sideKey].rot = 0;
            K.showAlert('');
            syncSlotUI(sideKey);
            K.scrollToSection(container.querySelector('#idc-preview'));
          }).catch(function (err) {
            K.showAlert(err.message, 'error');
          });
        }
      );
      container.querySelector('#' + prefix + '-rot').addEventListener('click', function () {
        if (!state[sideKey].imgObj) return;
        state[sideKey].rot = (state[sideKey].rot + 90) % 360;
        syncSlotUI(sideKey);
      });
      container.querySelector('#' + prefix + '-rem').addEventListener('click', function () {
        state[sideKey].imgObj = null;
        state[sideKey].rot = 0;
        syncSlotUI(sideKey);
      });
    }

    bindSide('front');
    bindSide('back');

    [layoutEl, posEl, fitEl, borderEl, labelsEl].forEach(function (el) {
      el.addEventListener('change', function () {
        if (state.front.imgObj) syncSlotUI('front');
        if (state.back.imgObj) syncSlotUI('back');
        updatePreview();
      });
    });

    dlPdfBtn.addEventListener('click', function () {
      if (!state.front.imgObj && !state.back.imgObj) {
        K.showAlert('Upload the front or back of your ID card first.', 'error');
        return;
      }
      var jsPDF = K.ensureLib('jspdf', 'PDF generator');
      if (!jsPDF) return;

      var doc = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' });
      var pos = getPositionsMm();
      var fit = fitEl.value;
      // 300 DPI for exact 85.6 × 54 mm physical card print
      var hiW = Math.round((CARD_W_MM / 25.4) * 300); // 1011 px
      var hiH = Math.round((CARD_H_MM / 25.4) * 300); // 638 px

      var sides = [
        { label: 'Front', rect: pos.front, obj: state.front },
        { label: 'Back', rect: pos.back, obj: state.back }
      ];

      sides.forEach(function (s) {
        if (!s.obj.imgObj) return;
        var hiC = renderRotatedCardCanvas(s.obj, hiW, hiH, fit);
        var dataUrl = hiC.toDataURL('image/jpeg', 0.94);
        doc.addImage(dataUrl, 'JPEG', s.rect.x, s.rect.y, CARD_W_MM, CARD_H_MM);

        if (borderEl.checked) {
          doc.setDrawColor(148, 163, 184);
          doc.setLineWidth(0.25);
          if (doc.setLineDashPattern) doc.setLineDashPattern([1.5, 1.2], 0);
          doc.rect(s.rect.x, s.rect.y, CARD_W_MM, CARD_H_MM);
          if (doc.setLineDashPattern) doc.setLineDashPattern([], 0);
        }
        if (labelsEl.checked) {
          doc.setFont('helvetica', 'normal');
          doc.setFontSize(8.5);
          doc.setTextColor(100, 116, 139);
          doc.text(s.label, s.rect.x + CARD_W_MM / 2, s.rect.y + CARD_H_MM + 4.5, { align: 'center' });
        }
      });

      doc.save('id-card-print-a4.pdf');
      K.showToast('A4 ID card PDF downloaded (85.6 × 54 mm each)');
      if (!state.front.imgObj || !state.back.imgObj) {
        K.showAlert('PDF created with the uploaded side. Upload the other side to print both together.', 'warning');
      }
    });

    updatePreview();
  };

  // =========================================================================
  // 34. Remove Photo Background (on-device MediaPipe Image Segmenter)
  // =========================================================================
  var MP_VISION_URL = 'https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.21/vision_bundle.mjs';
  var MP_WASM_DIR = 'https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.21/wasm';
  var MP_MODEL_URL = 'https://storage.googleapis.com/mediapipe-models/image_segmenter/selfie_segmenter/float16/1/selfie_segmenter.tflite';
  var MP_CACHE_URLS = [
    MP_VISION_URL,
    MP_WASM_DIR + '/vision_wasm_internal.js',
    MP_WASM_DIR + '/vision_wasm_internal.wasm',
    MP_WASM_DIR + '/vision_wasm_nosimd_internal.js',
    MP_WASM_DIR + '/vision_wasm_nosimd_internal.wasm',
    MP_MODEL_URL
  ];
  var mpSegmenterPromise = null;

  function requestCacheBgModel() {
    if (navigator.serviceWorker && navigator.serviceWorker.controller) {
      navigator.serviceWorker.controller.postMessage({
        type: 'CACHE_EXTRA_ASSETS',
        tag: 'bg-model',
        urls: MP_CACHE_URLS
      });
    }
  }

  var tfliteFilterDepth = 0;
  var origConsoleError = null;
  function enterTfliteInfoFilter() {
    if (tfliteFilterDepth === 0 && typeof console !== 'undefined' && typeof console.error === 'function') {
      origConsoleError = console.error;
      console.error = function () {
        var first = arguments.length ? String(arguments[0]) : '';
        if (/^INFO:\s*Created TensorFlow Lite XNNPACK delegate/i.test(first)) {
          if (typeof console.info === 'function') console.info.apply(console, arguments);
          return;
        }
        return origConsoleError.apply(console, arguments);
      };
    }
    tfliteFilterDepth++;
  }
  function exitTfliteInfoFilter() {
    tfliteFilterDepth = Math.max(0, tfliteFilterDepth - 1);
    if (tfliteFilterDepth === 0 && origConsoleError) {
      console.error = origConsoleError;
      origConsoleError = null;
    }
  }

  function loadBgSegmenter(onStatus) {
    if (mpSegmenterPromise) return mpSegmenterPromise;
    mpSegmenterPromise = (async function () {
      if (onStatus) onStatus('Loading on-device portrait model (saved for offline use)...');
      var loadEsm = new Function('u', 'return import(u)');
      var mp = await loadEsm(MP_VISION_URL);
      var vision = await mp.FilesetResolver.forVisionTasks(MP_WASM_DIR);
      enterTfliteInfoFilter();
      try {
        var segmenter = await mp.ImageSegmenter.createFromOptions(vision, {
          baseOptions: {
            modelAssetPath: MP_MODEL_URL,
            delegate: 'CPU'
          },
          runningMode: 'IMAGE',
          outputCategoryMask: false,
          outputConfidenceMasks: true
        });
      } finally {
        exitTfliteInfoFilter();
      }
      requestCacheBgModel();
      return segmenter;
    })().catch(function (err) {
      mpSegmenterPromise = null;
      throw err;
    });
    return mpSegmenterPromise;
  }

  R['bg-remover'] = function (container) {
    var state = {
      file: null,
      imgObj: null,
      maskFloat: null,
      maskW: 0,
      maskH: 0,
      maskIsBg: false,
      bgMode: 'transparent',
      bgHex: '#ffffff',
      resultBlob: null,
      resultUrl: '',
      fileName: 'photo'
    };

    container.innerHTML =
      '<div class="stack">' +
        '<div class="notice-banner">' +
          '<strong>Best for photos of people:</strong> Works best on portraits, selfies and passport photos. Runs 100% on your device using MediaPipe Image Segmenter and caches the small model (~250 KB) for offline use.' +
        '</div>' +
        K.makeDropzoneHtml('bgr-drop', 'Drop a portrait photo or tap to browse', 'Supports JPG, PNG and WebP. Creates a transparent cutout or new solid background.', 'image/*', false) +
        '<div class="model-status-bar" id="bgr-status" hidden>' +
          '<span id="bgr-status-text">Ready</span>' +
          '<button type="button" class="link-btn" id="bgr-cache-btn">Save for offline</button>' +
        '</div>' +
        '<div id="bgr-controls" hidden class="stack">' +
          '<div class="card stack">' +
            '<div class="field">' +
              '<span class="field-label">New background</span>' +
              '<div class="swatch-row" id="bgr-swatches">' +
                '<button type="button" class="swatch-btn is-transparent is-active" data-bgr-bg="transparent" title="Transparent PNG" aria-label="Transparent background"></button>' +
                '<button type="button" class="swatch-btn" data-bgr-bg="#ffffff" style="background:#ffffff" title="White" aria-label="White background"></button>' +
                '<button type="button" class="swatch-btn" data-bgr-bg="#cfe8ff" style="background:#cfe8ff" title="Sky Blue" aria-label="Sky blue background"></button>' +
                '<button type="button" class="swatch-btn" data-bgr-bg="#1d4ed8" style="background:#1d4ed8" title="Royal Blue" aria-label="Royal blue background"></button>' +
                '<button type="button" class="swatch-btn" data-bgr-bg="#e5e7eb" style="background:#e5e7eb" title="Light Grey" aria-label="Light grey background"></button>' +
                '<button type="button" class="swatch-btn" data-bgr-bg="#111827" style="background:#111827" title="Black" aria-label="Black background"></button>' +
                '<input type="color" id="bgr-custom-col" class="color-input" value="#ffffff" style="width:44px;height:34px;padding:2px" aria-label="Custom background colour" />' +
              '</div>' +
            '</div>' +
            '<div class="form-grid cols-2">' +
              '<div class="field">' +
                '<label class="field-label" for="bgr-thresh">Edge cutoff <span id="bgr-thresh-val" class="field-hint">50%</span></label>' +
                '<input type="range" id="bgr-thresh" class="range-input" min="15" max="85" value="50" />' +
              '</div>' +
              '<div class="field">' +
                '<label class="field-label" for="bgr-soft">Edge softness <span id="bgr-soft-val" class="field-hint">18%</span></label>' +
                '<input type="range" id="bgr-soft" class="range-input" min="4" max="40" value="18" />' +
              '</div>' +
            '</div>' +
            '<div class="btn-row">' +
              '<button type="button" class="btn btn-primary" id="bgr-dl-png" disabled>Download PNG</button>' +
              '<button type="button" class="btn btn-secondary" id="bgr-dl-jpg" disabled>Download JPG</button>' +
              '<button type="button" class="btn btn-secondary btn-sm" id="bgr-rerun-btn">Re-process</button>' +
            '</div>' +
          '</div>' +
          '<div id="bgr-compare"></div>' +
          '<div id="bgr-handoff" hidden></div>' +
        '</div>' +
      '</div>';

    var statusBar = container.querySelector('#bgr-status');
    var statusText = container.querySelector('#bgr-status-text');
    var cacheBtn = container.querySelector('#bgr-cache-btn');
    var controls = container.querySelector('#bgr-controls');
    var compareEl = container.querySelector('#bgr-compare');
    var handoffEl = container.querySelector('#bgr-handoff');
    var customCol = container.querySelector('#bgr-custom-col');
    var threshEl = container.querySelector('#bgr-thresh');
    var threshVal = container.querySelector('#bgr-thresh-val');
    var softEl = container.querySelector('#bgr-soft');
    var softVal = container.querySelector('#bgr-soft-val');
    var dlPng = container.querySelector('#bgr-dl-png');
    var dlJpg = container.querySelector('#bgr-dl-jpg');
    var rerunBtn = container.querySelector('#bgr-rerun-btn');

    function cleanupUrls() {
      if (state.imgObj && state.imgObj.url) URL.revokeObjectURL(state.imgObj.url);
      if (state.resultUrl) URL.revokeObjectURL(state.resultUrl);
      state.imgObj = null;
      state.resultUrl = '';
    }

    function renderCutout() {
      if (!state.imgObj || !state.maskFloat) return;
      var srcW = state.imgObj.width;
      var srcH = state.imgObj.height;
      var maxSide = 1600;
      var sc = Math.min(1, maxSide / Math.max(srcW, srcH));
      var outW = Math.max(1, Math.round(srcW * sc));
      var outH = Math.max(1, Math.round(srcH * sc));

      var work = document.createElement('canvas');
      work.width = outW;
      work.height = outH;
      var wctx = work.getContext('2d');
      wctx.drawImage(state.imgObj.img, 0, 0, outW, outH);
      var imgData = wctx.getImageData(0, 0, outW, outH);
      var px = imgData.data;

      // Build alpha mask at output resolution via bilinear sampling of confidence mask
      var mw = state.maskW;
      var mh = state.maskH;
      var mf = state.maskFloat;
      var cutoff = Number(threshEl.value) / 100;
      var halfBand = Math.max(0.02, Number(softEl.value) / 200);
      var lo = cutoff - halfBand;
      var hi = cutoff + halfBand;
      var invBand = 1 / Math.max(0.01, hi - lo);
      var invert = state.maskIsBg;

      for (var y = 0; y < outH; y++) {
        var my = (y / outH) * (mh - 1);
        var y0 = Math.floor(my);
        var y1 = Math.min(mh - 1, y0 + 1);
        var fy = my - y0;
        var row0 = y0 * mw;
        var row1 = y1 * mw;
        for (var x = 0; x < outW; x++) {
          var mx = (x / outW) * (mw - 1);
          var x0 = Math.floor(mx);
          var x1 = Math.min(mw - 1, x0 + 1);
          var fx = mx - x0;
          var v00 = mf[row0 + x0];
          var v10 = mf[row0 + x1];
          var v01 = mf[row1 + x0];
          var v11 = mf[row1 + x1];
          var v = (v00 * (1 - fx) + v10 * fx) * (1 - fy) + (v01 * (1 - fx) + v11 * fx) * fy;
          if (invert) v = 1 - v;
          var a = (v - lo) * invBand;
          if (a < 0) a = 0;
          else if (a > 1) a = 1;
          px[(y * outW + x) * 4 + 3] = Math.round(a * 255);
        }
      }
      wctx.putImageData(imgData, 0, 0);

      var finalC = document.createElement('canvas');
      finalC.width = outW;
      finalC.height = outH;
      var fctx = finalC.getContext('2d');
      if (state.bgMode === 'color') {
        fctx.fillStyle = state.bgHex;
        fctx.fillRect(0, 0, outW, outH);
      }
      fctx.drawImage(work, 0, 0);

      K.canvasToBlob(finalC, 'image/png', 1).then(function (blob) {
        if (state.resultUrl) URL.revokeObjectURL(state.resultUrl);
        state.resultBlob = blob;
        state.resultUrl = URL.createObjectURL(blob);
        dlPng.disabled = false;
        dlJpg.disabled = false;
        K.renderCompareSlider(compareEl, state.imgObj.url, state.resultUrl, 'Original', state.bgMode === 'transparent' ? 'Cutout' : 'New BG');
        var getFile = function () {
          return state.resultBlob ? { blob: state.resultBlob, name: state.fileName + '-no-bg.png', title: 'Background removed photo' } : null;
        };
        K.renderContinueWith(handoffEl, [
          { toolId: 'photo-name-date', label: 'Name & Date', getFile: getFile },
          { toolId: 'exam-photo-resizer', label: 'Exam Photo', getFile: getFile },
          { toolId: 'passport-sheet', label: 'Passport Sheet', getFile: getFile },
          { toolId: 'image-compressor', label: 'Compress', getFile: getFile }
        ], { getFile: getFile });
      });
    }

    function runSegmentation() {
      if (!state.imgObj) return;
      K.showAlert('');
      statusBar.hidden = false;
      statusText.textContent = 'Preparing on-device portrait model...';
      dlPng.disabled = true;
      dlJpg.disabled = true;

      loadBgSegmenter(function (msg) {
        statusText.textContent = msg;
      }).then(function (segmenter) {
        statusText.textContent = 'Removing background on your device...';
        return new Promise(function (resolve, reject) {
          setTimeout(function () {
            enterTfliteInfoFilter();
            try {
              var res = segmenter.segment(state.imgObj.img);
              resolve(res);
            } catch (err) {
              reject(err);
            } finally {
              exitTfliteInfoFilter();
            }
          }, 20);
        });
      }).then(function (res) {
        if (!res || !res.confidenceMasks || !res.confidenceMasks.length) {
          throw new Error('Could not generate a subject mask for this image.');
        }
        var mask = res.confidenceMasks[0];
        var arr = new Float32Array(mask.getAsFloat32Array());
        var mw = mask.width;
        var mh = mask.height;
        // Detect whether mask channel represents background (high on corners) vs person (low on corners)
        var borderSum = 0;
        var borderCount = 0;
        for (var x = 0; x < mw; x += Math.max(1, Math.floor(mw / 16))) {
          borderSum += arr[x] + arr[(mh - 1) * mw + x];
          borderCount += 2;
        }
        var borderAvg = borderCount ? borderSum / borderCount : 0;
        state.maskFloat = arr;
        state.maskW = mw;
        state.maskH = mh;
        state.maskIsBg = borderAvg > 0.5;
        if (res.close) res.close();
        statusText.textContent = 'Done on your device — model cached for offline use.';
        controls.hidden = false;
        renderCutout();
        K.scrollToSection(compareEl);
      }).catch(function (err) {
        statusText.textContent = 'Could not load the on-device model.';
        K.showAlert('Could not run background removal right now. If this is your first time using it, check your internet connection so the small model can download and be saved for offline use. (' + (err && err.message ? err.message : 'Error') + ')', 'error');
      });
    }

    K.wireDropzone(container.querySelector('#bgr-drop-zone'), container.querySelector('#bgr-drop-input'), function (files) {
      var file = files[0];
      if (!file) return;
      controls.hidden = false;
      statusText.textContent = 'Reading photo on your device...';
      K.scrollToSection(controls, { always: true });
      K.loadImageFromFile(file).then(function (imgObj) {
        cleanupUrls();
        state.file = file;
        state.fileName = baseFileName(file.name);
        state.imgObj = imgObj;
        state.maskFloat = null;
        controls.hidden = false;
        runSegmentation();
      }).catch(function (err) {
        K.showAlert(err.message, 'error');
      });
    });

    cacheBtn.addEventListener('click', function () {
      requestCacheBgModel();
      K.showToast('Saving portrait model for offline use...');
    });

    container.querySelector('#bgr-swatches').addEventListener('click', function (e) {
      var btn = e.target.closest('[data-bgr-bg]');
      if (!btn) return;
      var val = btn.getAttribute('data-bgr-bg');
      container.querySelectorAll('[data-bgr-bg]').forEach(function (b) { b.classList.toggle('is-active', b === btn); });
      if (val === 'transparent') {
        state.bgMode = 'transparent';
      } else {
        state.bgMode = 'color';
        state.bgHex = val;
        customCol.value = val;
      }
      renderCutout();
    });
    customCol.addEventListener('input', function () {
      state.bgMode = 'color';
      state.bgHex = customCol.value;
      container.querySelectorAll('[data-bgr-bg]').forEach(function (b) { b.classList.remove('is-active'); });
      renderCutout();
    });
    threshEl.addEventListener('input', function () { threshVal.textContent = threshEl.value + '%'; renderCutout(); });
    softEl.addEventListener('input', function () { softVal.textContent = softEl.value + '%'; renderCutout(); });
    rerunBtn.addEventListener('click', runSegmentation);

    dlPng.addEventListener('click', function () {
      if (!state.resultBlob) return;
      K.downloadBlob(state.resultBlob, state.fileName + '-no-bg.png');
      K.showToast('Downloaded PNG');
    });
    dlJpg.addEventListener('click', function () {
      if (!state.imgObj || !state.resultUrl) return;
      var img = new Image();
      img.onload = function () {
        var c = document.createElement('canvas');
        c.width = img.naturalWidth;
        c.height = img.naturalHeight;
        var ctx = c.getContext('2d');
        ctx.fillStyle = state.bgMode === 'color' ? state.bgHex : '#ffffff';
        ctx.fillRect(0, 0, c.width, c.height);
        ctx.drawImage(img, 0, 0);
        K.canvasToBlob(c, 'image/jpeg', 0.94).then(function (blob) {
          K.downloadBlob(blob, state.fileName + '-new-bg.jpg');
          K.showToast('Downloaded JPG');
        });
      };
      img.src = state.resultUrl;
    });

    K.setCleanup(cleanupUrls);
  };

  // =========================================================================
  // 35. Document Scanner (4-corner warp, enhance, multi-page PDF export)
  // =========================================================================
  R['doc-scanner'] = function (container) {
    var pages = []; // { id, name, imgObj, corners:[{x,y}x4 normalized 0..1], mode, brightness, rotation, thumbUrl, outCanvas }
    var activeIdx = -1;
    var nextId = 1;
    var lastPdfBlob = null;

    container.innerHTML =
      '<div class="stack">' +
        K.makeDropzoneHtml('ds-drop', 'Scan or upload document pages', 'Capture with your camera or drop multiple photos. Drag the four corners to straighten each page.', 'image/*', true) +
        '<div id="ds-work" hidden class="stack">' +
          '<div class="scanner-pages-row" id="ds-pages-row"></div>' +
          '<div class="btn-row">' +
            '<button type="button" class="btn btn-secondary btn-sm" id="ds-add-btn">+ Add page</button>' +
            '<button type="button" class="btn btn-secondary btn-sm" id="ds-auto-btn">Auto detect</button>' +
            '<button type="button" class="btn btn-secondary btn-sm" id="ds-reset-c-btn">Reset corners</button>' +
            '<button type="button" class="btn btn-secondary btn-sm" id="ds-rot-btn">Rotate 90°</button>' +
            '<button type="button" class="btn btn-secondary btn-sm" id="ds-mv-left">&larr;</button>' +
            '<button type="button" class="btn btn-secondary btn-sm" id="ds-mv-right">&rarr;</button>' +
            '<button type="button" class="btn btn-danger btn-sm" id="ds-del-btn">Remove</button>' +
          '</div>' +
          '<div class="split-layout">' +
            '<div class="scanner-stage-wrap">' +
              '<span class="field-hint">Drag the 4 blue corner dots onto the page edges</span>' +
              '<div class="scanner-stage" id="ds-stage">' +
                '<canvas id="ds-src-canvas"></canvas>' +
                '<svg class="scanner-svg" id="ds-svg" aria-hidden="true">' +
                  '<polygon id="ds-poly" fill="rgba(37,99,235,0.12)" stroke="#2563EB" stroke-width="2" />' +
                '</svg>' +
                '<button type="button" class="scanner-handle" data-ci="0" aria-label="Top left corner"></button>' +
                '<button type="button" class="scanner-handle" data-ci="1" aria-label="Top right corner"></button>' +
                '<button type="button" class="scanner-handle" data-ci="2" aria-label="Bottom right corner"></button>' +
                '<button type="button" class="scanner-handle" data-ci="3" aria-label="Bottom left corner"></button>' +
              '</div>' +
            '</div>' +
            '<div class="stack">' +
              '<div class="card stack">' +
                '<div class="field">' +
                  '<span class="field-label">Enhance mode</span>' +
                  '<div class="seg-tabs" id="ds-modes">' +
                    '<button type="button" class="seg-btn is-active" data-m="magic">Magic Color</button>' +
                    '<button type="button" class="seg-btn" data-m="bw">Crisp B&amp;W</button>' +
                    '<button type="button" class="seg-btn" data-m="gray">Grayscale</button>' +
                    '<button type="button" class="seg-btn" data-m="orig">Original</button>' +
                  '</div>' +
                '</div>' +
                '<div class="form-grid cols-2">' +
                  '<div class="field">' +
                    '<label class="field-label" for="ds-bright">Brightness / Threshold <span id="ds-bright-val" class="field-hint">0</span></label>' +
                    '<input type="range" id="ds-bright" class="range-input" min="-40" max="40" value="0" />' +
                  '</div>' +
                  '<div class="field">' +
                    '<label class="field-label" for="ds-psize">PDF Page Size</label>' +
                    '<select id="ds-psize" class="select">' +
                      '<option value="a4" selected>A4 (standard)</option>' +
                      '<option value="fit">Fit to scanned page</option>' +
                    '</select>' +
                  '</div>' +
                '</div>' +
                '<div class="btn-row">' +
                  '<button type="button" class="btn btn-primary" id="ds-pdf-btn">Save All as PDF</button>' +
                  '<button type="button" class="btn btn-secondary" id="ds-share-btn">Share PDF</button>' +
                '</div>' +
              '</div>' +
              '<div class="preview-box">' +
                '<canvas id="ds-out-canvas" aria-label="Straightened and enhanced page preview"></canvas>' +
                '<span class="preview-caption" id="ds-out-cap">Enhanced preview</span>' +
              '</div>' +
              '<div id="ds-handoff" hidden></div>' +
            '</div>' +
          '</div>' +
        '</div>' +
      '</div>';

    var workEl = container.querySelector('#ds-work');
    var pagesRow = container.querySelector('#ds-pages-row');
    var stage = container.querySelector('#ds-stage');
    var srcCanvas = container.querySelector('#ds-src-canvas');
    var svgEl = container.querySelector('#ds-svg');
    var polyEl = container.querySelector('#ds-poly');
    var handles = Array.prototype.slice.call(container.querySelectorAll('.scanner-handle'));
    var outCanvas = container.querySelector('#ds-out-canvas');
    var outCap = container.querySelector('#ds-out-cap');
    var brightEl = container.querySelector('#ds-bright');
    var brightVal = container.querySelector('#ds-bright-val');
    var psizeEl = container.querySelector('#ds-psize');
    var handoffEl = container.querySelector('#ds-handoff');
    var dropInput = container.querySelector('#ds-drop-input');

    function defaultCorners() {
      return [
        { x: 0.08, y: 0.08 },
        { x: 0.92, y: 0.08 },
        { x: 0.92, y: 0.92 },
        { x: 0.08, y: 0.92 }
      ];
    }

    function buildRotatedSource(page, maxDim) {
      var img = page.imgObj.img;
      var rw = page.rotation % 180 === 0 ? page.imgObj.width : page.imgObj.height;
      var rh = page.rotation % 180 === 0 ? page.imgObj.height : page.imgObj.width;
      var sc = maxDim ? Math.min(1, maxDim / Math.max(rw, rh)) : 1;
      var c = document.createElement('canvas');
      c.width = Math.max(1, Math.round(rw * sc));
      c.height = Math.max(1, Math.round(rh * sc));
      var ctx = c.getContext('2d');
      ctx.translate(c.width / 2, c.height / 2);
      ctx.rotate((page.rotation * Math.PI) / 180);
      var dw = page.imgObj.width * sc;
      var dh = page.imgObj.height * sc;
      ctx.drawImage(img, -dw / 2, -dh / 2, dw, dh);
      return c;
    }

    // Simple contrast-based document quad suggestion (safe fallback to full bounds)
    function autoDetectCorners(page) {
      var probe = buildRotatedSource(page, 240);
      var pw = probe.width;
      var ph = probe.height;
      var data = probe.getContext('2d').getImageData(0, 0, pw, ph).data;
      var minX = pw, maxX = 0, minY = ph, maxY = 0, found = 0;
      var lums = new Uint8Array(pw * ph);
      var sum = 0;
      for (var i = 0; i < pw * ph; i++) {
        var l = Math.round(data[i * 4] * 0.299 + data[i * 4 + 1] * 0.587 + data[i * 4 + 2] * 0.114);
        lums[i] = l;
        sum += l;
      }
      var avg = sum / (pw * ph);
      var thresh = Math.max(95, Math.min(205, avg * 1.06));
      for (var y = 2; y < ph - 2; y++) {
        for (var x = 2; x < pw - 2; x++) {
          if (lums[y * pw + x] >= thresh) {
            found++;
            if (x < minX) minX = x;
            if (x > maxX) maxX = x;
            if (y < minY) minY = y;
            if (y > maxY) maxY = y;
          }
        }
      }
      if (found < pw * ph * 0.12 || maxX - minX < pw * 0.25 || maxY - minY < ph * 0.25) {
        return defaultCorners();
      }
      var pad = 0.015;
      var x0 = Math.max(0.02, minX / pw - pad);
      var x1 = Math.min(0.98, maxX / pw + pad);
      var y0 = Math.max(0.02, minY / ph - pad);
      var y1 = Math.min(0.98, maxY / ph + pad);
      return [{ x: x0, y: y0 }, { x: x1, y: y0 }, { x: x1, y: y1 }, { x: x0, y: y1 }];
    }

    function warpAndEnhance(page, maxOutSide) {
      var src = buildRotatedSource(page, maxOutSide || 1200);
      var sw = src.width;
      var sh = src.height;
      var sPts = page.corners.map(function (c) { return { x: c.x * sw, y: c.y * sh }; });
      var dist = function (a, b) { return Math.hypot(b.x - a.x, b.y - a.y); };
      var estW = Math.max(dist(sPts[0], sPts[1]), dist(sPts[3], sPts[2]));
      var estH = Math.max(dist(sPts[0], sPts[3]), dist(sPts[1], sPts[2]));
      var cap = maxOutSide || 1200;
      var oScale = Math.min(1, cap / Math.max(1, estW, estH));
      var ow = Math.max(64, Math.round(estW * oScale));
      var oh = Math.max(64, Math.round(estH * oScale));

      var dstQuad = [{ x: 0, y: 0 }, { x: ow - 1, y: 0 }, { x: ow - 1, y: oh - 1 }, { x: 0, y: oh - 1 }];
      var H = C.computeHomography(dstQuad, sPts);
      var out = document.createElement('canvas');
      out.width = ow;
      out.height = oh;
      var octx = out.getContext('2d');
      var srcImg = src.getContext('2d').getImageData(0, 0, sw, sh);
      var sd = srcImg.data;
      var outImg = octx.createImageData(ow, oh);
      var od = outImg.data;

      if (!H) {
        octx.drawImage(src, 0, 0, ow, oh);
        return out;
      }

      var h0 = H[0], h1 = H[1], h2 = H[2], h3 = H[3], h4 = H[4], h5 = H[5], h6 = H[6], h7 = H[7];
      for (var y = 0; y < oh; y++) {
        for (var x = 0; x < ow; x++) {
          var denom = h6 * x + h7 * y + 1;
          var sx = (h0 * x + h1 * y + h2) / denom;
          var sy = (h3 * x + h4 * y + h5) / denom;
          var x0 = Math.floor(sx), y0 = Math.floor(sy);
          var oi = (y * ow + x) * 4;
          if (x0 >= 0 && x0 < sw - 1 && y0 >= 0 && y0 < sh - 1) {
            var fx = sx - x0, fy = sy - y0;
            var i00 = (y0 * sw + x0) * 4;
            var i10 = i00 + 4;
            var i01 = i00 + sw * 4;
            var i11 = i01 + 4;
            for (var ch = 0; ch < 3; ch++) {
              var top = sd[i00 + ch] * (1 - fx) + sd[i10 + ch] * fx;
              var bot = sd[i01 + ch] * (1 - fx) + sd[i11 + ch] * fx;
              od[oi + ch] = top * (1 - fy) + bot * fy;
            }
            od[oi + 3] = 255;
          } else {
            od[oi] = 255; od[oi + 1] = 255; od[oi + 2] = 255; od[oi + 3] = 255;
          }
        }
      }

      // Apply enhancement mode
      var bright = Number(page.brightness) || 0;
      var mode = page.mode || 'magic';
      var total = ow * oh;
      if (mode === 'orig' && bright === 0) {
        octx.putImageData(outImg, 0, 0);
        return out;
      }

      if (mode === 'gray' || mode === 'orig') {
        for (var k = 0; k < total; k++) {
          var p = k * 4;
          if (mode === 'gray') {
            var g = Math.max(0, Math.min(255, od[p] * 0.299 + od[p + 1] * 0.587 + od[p + 2] * 0.114 + bright * 1.5));
            od[p] = g; od[p + 1] = g; od[p + 2] = g;
          } else {
            od[p] = Math.max(0, Math.min(255, od[p] + bright * 1.5));
            od[p + 1] = Math.max(0, Math.min(255, od[p + 1] + bright * 1.5));
            od[p + 2] = Math.max(0, Math.min(255, od[p + 2] + bright * 1.5));
          }
        }
      } else if (mode === 'magic') {
        // Compute 5th / 95th percentile luminance to stretch paper white cleanly
        var hist = new Uint32Array(256);
        for (var m = 0; m < total; m++) {
          var idx = m * 4;
          var lum = Math.min(255, Math.max(0, Math.round(od[idx] * 0.299 + od[idx + 1] * 0.587 + od[idx + 2] * 0.114)));
          hist[lum]++;
        }
        var loC = 0, hiC = 255, acc = 0;
        for (var b = 0; b < 256; b++) { acc += hist[b]; if (acc >= total * 0.04) { loC = b; break; } }
        acc = 0;
        for (var w = 255; w >= 0; w--) { acc += hist[w]; if (acc >= total * 0.08) { hiC = w; break; } }
        var span = Math.max(40, hiC - loC);
        var boost = bright * 1.5;
        for (var q = 0; q < total; q++) {
          var qi = q * 4;
          for (var c = 0; c < 3; c++) {
            var v = ((od[qi + c] - loC) * 255) / span + boost;
            od[qi + c] = Math.max(0, Math.min(255, v));
          }
        }
      } else if (mode === 'bw') {
        // Crisp B&W adaptive-ish threshold using global mean + local brightness slider
        var lsum = 0;
        var gray = new Uint8Array(total);
        for (var t = 0; t < total; t++) {
          var ti = t * 4;
          var lv = Math.round(od[ti] * 0.299 + od[ti + 1] * 0.587 + od[ti + 2] * 0.114);
          gray[t] = lv;
          lsum += lv;
        }
        var mean = lsum / total;
        var cut = Math.max(60, Math.min(220, mean * 0.86 - bright * 1.4));
        for (var r = 0; r < total; r++) {
          var ri = r * 4;
          var val = gray[r] >= cut ? 255 : 16;
          od[ri] = val; od[ri + 1] = val; od[ri + 2] = val;
        }
      }

      octx.putImageData(outImg, 0, 0);
      return out;
    }

    function updateOverlay() {
      var page = pages[activeIdx];
      if (!page) return;
      var w = srcCanvas.clientWidth || srcCanvas.width;
      var h = srcCanvas.clientHeight || srcCanvas.height;
      svgEl.setAttribute('viewBox', '0 0 ' + w + ' ' + h);
      var pts = page.corners.map(function (c) {
        return (c.x * w).toFixed(1) + ',' + (c.y * h).toFixed(1);
      }).join(' ');
      polyEl.setAttribute('points', pts);
      handles.forEach(function (btn, i) {
        btn.style.left = (page.corners[i].x * 100).toFixed(2) + '%';
        btn.style.top = (page.corners[i].y * 100).toFixed(2) + '%';
      });
    }

    function renderActivePreview() {
      var page = pages[activeIdx];
      if (!page) return;
      var resC = warpAndEnhance(page, 900);
      outCanvas.width = resC.width;
      outCanvas.height = resC.height;
      outCanvas.getContext('2d').drawImage(resC, 0, 0);
      outCap.textContent = 'Page ' + (activeIdx + 1) + ' of ' + pages.length + ' · ' + resC.width + '×' + resC.height + ' px';
    }

    function renderThumbStrip() {
      pagesRow.innerHTML = pages.map(function (pg, i) {
        return (
          '<button type="button" class="scanner-page-thumb' + (i === activeIdx ? ' is-active' : '') + '" data-pidx="' + i + '">' +
            '<img src="' + pg.imgObj.url + '" alt="Page ' + (i + 1) + '" />' +
            '<span class="scanner-page-num">Page ' + (i + 1) + '</span>' +
          '</button>'
        );
      }).join('');
    }

    function showActivePage() {
      var page = pages[activeIdx];
      if (!page) { workEl.hidden = true; return; }
      workEl.hidden = false;
      var src = buildRotatedSource(page, 720);
      srcCanvas.width = src.width;
      srcCanvas.height = src.height;
      srcCanvas.getContext('2d').drawImage(src, 0, 0);
      container.querySelectorAll('#ds-modes .seg-btn').forEach(function (b) {
        b.classList.toggle('is-active', b.getAttribute('data-m') === page.mode);
      });
      brightEl.value = String(page.brightness || 0);
      brightVal.textContent = String(page.brightness || 0);
      renderThumbStrip();
      requestAnimationFrame(function () {
        updateOverlay();
        renderActivePreview();
      });
    }

    function addFiles(files) {
      var imgFiles = files.filter(function (f) { return f && /^image\//.test(f.type); });
      if (!imgFiles.length) {
        K.showAlert('Please select one or more image files.', 'error');
        return;
      }
      K.showAlert('');
      K.scrollToSection(container.querySelector('#sc-stage-wrap'), { always: true });
      Promise.all(imgFiles.map(function (f) { return K.loadImageFromFile(f).then(function (obj) { return { f: f, obj: obj }; }); })).then(function (loaded) {
        loaded.forEach(function (it) {
          var pg = { id: nextId++, name: it.f.name || 'page.jpg', imgObj: it.obj, corners: defaultCorners(), mode: 'magic', brightness: 0, rotation: 0 };
          pages.push(pg);
        });
        activeIdx = pages.length - 1;
        showActivePage();
        K.showToast('Added ' + loaded.length + ' page' + (loaded.length === 1 ? '' : 's'));
        K.scrollToSection(container.querySelector('#sc-stage-wrap'));
      }).catch(function (err) {
        K.showAlert(err.message || 'Could not load image.', 'error');
      });
    }

    K.wireDropzone(container.querySelector('#ds-drop-zone'), dropInput, addFiles);

    // Drag corners with pointer events (works on phone touch and mouse)
    var draggingIdx = -1;
    handles.forEach(function (btn) {
      btn.addEventListener('pointerdown', function (e) {
        e.preventDefault();
        draggingIdx = Number(btn.getAttribute('data-ci'));
        btn.setPointerCapture && btn.setPointerCapture(e.pointerId);
      });
    });
    stage.addEventListener('pointermove', function (e) {
      if (draggingIdx < 0 || !pages[activeIdx]) return;
      var rect = srcCanvas.getBoundingClientRect();
      var x = Math.max(0.01, Math.min(0.99, (e.clientX - rect.left) / Math.max(1, rect.width)));
      var y = Math.max(0.01, Math.min(0.99, (e.clientY - rect.top) / Math.max(1, rect.height)));
      pages[activeIdx].corners[draggingIdx] = { x: x, y: y };
      updateOverlay();
    });
    function endDrag() {
      if (draggingIdx >= 0) {
        draggingIdx = -1;
        renderActivePreview();
      }
    }
    stage.addEventListener('pointerup', endDrag);
    stage.addEventListener('pointercancel', endDrag);

    pagesRow.addEventListener('click', function (e) {
      var b = e.target.closest('[data-pidx]');
      if (!b) return;
      activeIdx = Number(b.getAttribute('data-pidx'));
      showActivePage();
    });
    container.querySelector('#ds-add-btn').addEventListener('click', function () { dropInput.click(); });
    container.querySelector('#ds-auto-btn').addEventListener('click', function () {
      if (!pages[activeIdx]) return;
      pages[activeIdx].corners = autoDetectCorners(pages[activeIdx]);
      updateOverlay();
      renderActivePreview();
      K.showToast('Corners updated');
    });
    container.querySelector('#ds-reset-c-btn').addEventListener('click', function () {
      if (!pages[activeIdx]) return;
      pages[activeIdx].corners = defaultCorners();
      updateOverlay();
      renderActivePreview();
    });
    container.querySelector('#ds-rot-btn').addEventListener('click', function () {
      if (!pages[activeIdx]) return;
      pages[activeIdx].rotation = (pages[activeIdx].rotation + 90) % 360;
      showActivePage();
    });
    container.querySelector('#ds-mv-left').addEventListener('click', function () {
      if (activeIdx <= 0) return;
      var tmp = pages[activeIdx - 1]; pages[activeIdx - 1] = pages[activeIdx]; pages[activeIdx] = tmp;
      activeIdx -= 1; showActivePage();
    });
    container.querySelector('#ds-mv-right').addEventListener('click', function () {
      if (activeIdx < 0 || activeIdx >= pages.length - 1) return;
      var tmp = pages[activeIdx + 1]; pages[activeIdx + 1] = pages[activeIdx]; pages[activeIdx] = tmp;
      activeIdx += 1; showActivePage();
    });
    container.querySelector('#ds-del-btn').addEventListener('click', function () {
      if (activeIdx < 0) return;
      var rem = pages.splice(activeIdx, 1)[0];
      if (rem && rem.imgObj && rem.imgObj.url) URL.revokeObjectURL(rem.imgObj.url);
      activeIdx = Math.min(activeIdx, pages.length - 1);
      showActivePage();
    });
    container.querySelector('#ds-modes').addEventListener('click', function (e) {
      var b = e.target.closest('.seg-btn');
      if (!b || !pages[activeIdx]) return;
      pages[activeIdx].mode = b.getAttribute('data-m');
      container.querySelectorAll('#ds-modes .seg-btn').forEach(function (x) { x.classList.toggle('is-active', x === b); });
      renderActivePreview();
    });
    brightEl.addEventListener('input', function () {
      brightVal.textContent = brightEl.value;
      if (pages[activeIdx]) {
        pages[activeIdx].brightness = Number(brightEl.value);
        renderActivePreview();
      }
    });

    function buildPdfBlob() {
      var jsPDF = K.ensureLib('jspdf', 'PDF generator');
      if (!jsPDF || !pages.length) return null;
      var fitMode = psizeEl.value === 'fit';
      var doc = null;
      for (var i = 0; i < pages.length; i++) {
        var c = warpAndEnhance(pages[i], 1600);
        var url = c.toDataURL('image/jpeg', 0.9);
        var orient = c.width >= c.height ? 'landscape' : 'portrait';
        if (fitMode) {
          var mmW = Math.max(80, Math.round(c.width * 0.264583));
          var mmH = Math.max(80, Math.round(c.height * 0.264583));
          if (i === 0) doc = new jsPDF({ orientation: orient, unit: 'mm', format: [mmW, mmH] });
          else doc.addPage([mmW, mmH], orient);
          doc.addImage(url, 'JPEG', 0, 0, mmW, mmH);
        } else {
          if (i === 0) doc = new jsPDF({ orientation: orient, unit: 'mm', format: 'a4' });
          else doc.addPage('a4', orient);
          var pw = doc.internal.pageSize.getWidth();
          var ph = doc.internal.pageSize.getHeight();
          var pad = 8;
          var sc = Math.min((pw - pad * 2) / c.width, (ph - pad * 2) / c.height);
          var dw = c.width * sc;
          var dh = c.height * sc;
          doc.addImage(url, 'JPEG', (pw - dw) / 2, (ph - dh) / 2, dw, dh);
        }
      }
      lastPdfBlob = doc.output('blob');
      var getScanPdf = function () { return lastPdfBlob ? { blob: lastPdfBlob, name: 'scanned-document.pdf', title: 'Scanned PDF' } : null; };
      K.renderContinueWith(handoffEl, [
        { toolId: 'pdf-compressor', label: 'Compress PDF', getFile: getScanPdf },
        { toolId: 'merge-pdf', label: 'Merge PDFs', getFile: getScanPdf },
        { toolId: 'watermark-tool', label: 'Watermark PDF', getFile: getScanPdf }
      ], { getFile: getScanPdf });
      return lastPdfBlob;
    }

    container.querySelector('#ds-pdf-btn').addEventListener('click', function () {
      var blob = buildPdfBlob();
      if (!blob) return;
      K.downloadBlob(blob, 'scanned-document.pdf');
      K.showToast('Scanned PDF saved (' + pages.length + ' page' + (pages.length === 1 ? '' : 's') + ')');
    });
    container.querySelector('#ds-share-btn').addEventListener('click', function () {
      var blob = buildPdfBlob();
      if (!blob) return;
      K.shareFile(blob, 'scanned-document.pdf', 'Scanned Document');
    });

    K.setCleanup(function () {
      pages.forEach(function (pg) { if (pg.imgObj && pg.imgObj.url) URL.revokeObjectURL(pg.imgObj.url); });
      pages = [];
    });
  };

  // =========================================================================
  // 36. Exam Form Kit (4-step wizard: Photo, Signature, Name & Date, PDF)
  // =========================================================================
  R['exam-form-kit'] = function (container) {
    var today = new Date();
    var pad2 = function (n) { return (n < 10 ? '0' : '') + n; };
    var isoToday = today.getFullYear() + '-' + pad2(today.getMonth() + 1) + '-' + pad2(today.getDate());
    var dmyToday = pad2(today.getDate()) + '-' + pad2(today.getMonth() + 1) + '-' + today.getFullYear();

    var state = {
      step: 1,
      photoObj: null,
      photoW: 200,
      photoH: 230,
      photoMaxKb: 50,
      photoFit: 'cover',
      photoBlob: null,
      photoUrl: '',
      sigSource: 'upload',
      sigObj: null,
      sigDrawnUrl: '',
      sigW: 140,
      sigH: 60,
      sigMaxKb: 20,
      sigBlob: null,
      sigUrl: '',
      name: '',
      dateText: dmyToday,
      dateIso: isoToday,
      datePrefix: 'DOP: ',
      upper: true,
      stampedBlob: null,
      stampedUrl: '',
      pdfFile: null,
      pdfBuf: null,
      pdfTargetKb: 200,
      pdfBlob: null
    };

    container.innerHTML =
      '<div class="stack">' +
        '<div class="wizard-steps" id="kit-steps">' +
          '<button type="button" class="wizard-step-btn is-active" data-step="1"><span class="wizard-step-num">1</span><span>Photo</span></button>' +
          '<button type="button" class="wizard-step-btn" data-step="2"><span class="wizard-step-num">2</span><span>Signature</span></button>' +
          '<button type="button" class="wizard-step-btn" data-step="3"><span class="wizard-step-num">3</span><span>Name &amp; Date</span></button>' +
          '<button type="button" class="wizard-step-btn" data-step="4"><span class="wizard-step-num">4</span><span>PDF &amp; Finish</span></button>' +
        '</div>' +

        '<!-- Step 1: Photo -->' +
        '<div class="card stack" id="kit-s1">' +
          '<div class="preset-row" id="kit-photo-presets">' +
            '<button type="button" class="preset-btn is-active" data-w="200" data-h="230" data-kb="50">SSC (200×230, 50 KB)</button>' +
            '<button type="button" class="preset-btn" data-w="350" data-h="350" data-kb="100">UPSC (350×350, 100 KB)</button>' +
            '<button type="button" class="preset-btn" data-w="320" data-h="240" data-kb="50">RRB (320×240, 50 KB)</button>' +
            '<button type="button" class="preset-btn" data-w="413" data-h="531" data-kb="100">Passport (413×531, 100 KB)</button>' +
          '</div>' +
          K.makeDropzoneHtml('kit-photo', 'Upload or capture your exam photo', 'JPG, PNG or WebP. Automatically resized under your KB limit.', 'image/*', false) +
          '<div class="form-grid cols-4">' +
            '<div class="field"><label class="field-label" for="kit-pw">Width (px)</label><input type="number" id="kit-pw" class="input input-mono" value="200" min="50" max="3000" /></div>' +
            '<div class="field"><label class="field-label" for="kit-ph">Height (px)</label><input type="number" id="kit-ph" class="input input-mono" value="230" min="50" max="3000" /></div>' +
            '<div class="field"><label class="field-label" for="kit-pkb">Max KB</label><input type="number" id="kit-pkb" class="input input-mono" value="50" min="5" max="2000" /></div>' +
            '<div class="field"><label class="field-label" for="kit-pfit">Fit</label><select id="kit-pfit" class="select"><option value="cover">Fill frame</option><option value="contain">Fit whole</option></select></div>' +
          '</div>' +
          '<div id="kit-p-prev" class="preview-box" hidden><img id="kit-p-img" alt="Exam photo preview" /><span class="preview-caption" id="kit-p-cap"></span></div>' +
          '<div class="btn-row" style="justify-content:flex-end">' +
            '<button type="button" class="btn btn-primary" data-kit-goto="2">Next: Signature &rarr;</button>' +
          '</div>' +
        '</div>' +

        '<!-- Step 2: Signature -->' +
        '<div class="card stack" id="kit-s2" hidden>' +
          '<div class="seg-tabs" id="kit-sig-src">' +
            '<button type="button" class="seg-btn is-active" data-ss="upload">Upload photo</button>' +
            '<button type="button" class="seg-btn" data-ss="draw">Draw signature</button>' +
          '</div>' +
          '<div class="preset-row" id="kit-sig-presets">' +
            '<button type="button" class="preset-btn is-active" data-w="140" data-h="60" data-kb="20">SSC / IBPS (140×60, 20 KB)</button>' +
            '<button type="button" class="preset-btn" data-w="240" data-h="80" data-kb="30">Exam Wide (240×80, 30 KB)</button>' +
            '<button type="button" class="preset-btn" data-w="300" data-h="100" data-kb="50">Large (300×100, 50 KB)</button>' +
          '</div>' +
          '<div id="kit-sig-up-wrap">' +
            K.makeDropzoneHtml('kit-sig', 'Upload or capture your signature', 'Sign on white paper with black or blue ink for best clarity.', 'image/*', false) +
          '</div>' +
          '<div id="kit-sig-draw-wrap" hidden class="stack">' +
            '<canvas id="kit-sig-pad" class="kit-sig-canvas" width="460" height="150"></canvas>' +
            '<div class="btn-row"><button type="button" class="btn btn-secondary btn-sm" id="kit-sig-clear">Clear pad</button></div>' +
          '</div>' +
          '<div class="form-grid cols-3">' +
            '<div class="field"><label class="field-label" for="kit-sw">Width (px)</label><input type="number" id="kit-sw" class="input input-mono" value="140" min="40" max="2000" /></div>' +
            '<div class="field"><label class="field-label" for="kit-sh">Height (px)</label><input type="number" id="kit-sh" class="input input-mono" value="60" min="20" max="1000" /></div>' +
            '<div class="field"><label class="field-label" for="kit-skb">Max KB</label><input type="number" id="kit-skb" class="input input-mono" value="20" min="5" max="1000" /></div>' +
          '</div>' +
          '<div id="kit-s-prev" class="preview-box" hidden><img id="kit-s-img" alt="Exam signature preview" /><span class="preview-caption" id="kit-s-cap"></span></div>' +
          '<div class="btn-row" style="justify-content:space-between">' +
            '<button type="button" class="btn btn-secondary" data-kit-goto="1">&larr; Back</button>' +
            '<button type="button" class="btn btn-primary" data-kit-goto="3">Next: Name &amp; Date &rarr;</button>' +
          '</div>' +
        '</div>' +

        '<!-- Step 3: Name & Date Strip -->' +
        '<div class="card stack" id="kit-s3" hidden>' +
          '<p class="muted-note">Optional: add a white strip with your name and date below your Step 1 photo. Leave both blank to keep the photo plain.</p>' +
          '<div class="form-grid cols-2">' +
            '<div class="field"><label class="field-label" for="kit-name">Full name</label><input type="text" id="kit-name" class="input" placeholder="e.g. Aarav Sharma" /></div>' +
            '<div class="field"><label class="field-label" for="kit-date-pick">Pick date</label><input type="date" id="kit-date-pick" class="input" value="' + isoToday + '" /></div>' +
            '<div class="field"><label class="field-label" for="kit-date-txt">Date text</label><input type="text" id="kit-date-txt" class="input" value="' + dmyToday + '" /></div>' +
            '<div class="field"><label class="field-label" for="kit-prefix">Prefix</label><select id="kit-prefix" class="select"><option value="DOP: " selected>DOP:</option><option value="Date: ">Date:</option><option value="">None</option></select></div>' +
          '</div>' +
          '<label class="checkbox-row"><input type="checkbox" id="kit-upper" checked /> Uppercase name</label>' +
          '<div id="kit-nd-prev" class="preview-box" hidden><img id="kit-nd-img" alt="Stamped photo preview" /><span class="preview-caption" id="kit-nd-cap"></span></div>' +
          '<div class="btn-row" style="justify-content:space-between">' +
            '<button type="button" class="btn btn-secondary" data-kit-goto="2">&larr; Back</button>' +
            '<button type="button" class="btn btn-primary" data-kit-goto="4">Next: PDF &amp; Finish &rarr;</button>' +
          '</div>' +
        '</div>' +

        '<!-- Step 4: PDF & Summary -->' +
        '<div class="card stack" id="kit-s4" hidden>' +
          '<div class="notice-banner">Optional: compress a supporting document PDF (certificate or ID) below. Smaller targets may turn PDF pages into images.</div>' +
          K.makeDropzoneHtml('kit-pdf', 'Upload supporting PDF (optional)', 'Compress to match the portal upload size limit.', 'application/pdf,.pdf', false) +
          '<div class="form-grid cols-2">' +
            '<div class="field"><label class="field-label" for="kit-pdf-kb">Target PDF size (KB)</label><input type="number" id="kit-pdf-kb" class="input input-mono" value="200" min="10" max="10000" /></div>' +
            '<div class="field" style="justify-content:flex-end"><button type="button" class="btn btn-secondary" id="kit-pdf-run" disabled>Compress PDF</button></div>' +
          '</div>' +
          '<p class="muted-note" id="kit-pdf-status"></p>' +
          '<div class="divider"></div>' +
          '<h3 class="card-title" style="margin:0;font-size:16px">Your exam kit</h3>' +
          '<div class="kit-summary-grid" id="kit-summary"></div>' +
          '<div class="btn-row" style="justify-content:space-between">' +
            '<button type="button" class="btn btn-secondary" data-kit-goto="3">&larr; Back</button>' +
            '<button type="button" class="btn btn-primary" id="kit-dl-all">Download ready files</button>' +
          '</div>' +
        '</div>' +
      '</div>';

    var stepBtns = Array.prototype.slice.call(container.querySelectorAll('#kit-steps .wizard-step-btn'));
    var stepEls = [1, 2, 3, 4].map(function (n) { return container.querySelector('#kit-s' + n); });

    function goStep(n) {
      state.step = n;
      stepEls.forEach(function (el, i) { el.hidden = (i + 1) !== n; });
      stepBtns.forEach(function (b) {
        var s = Number(b.getAttribute('data-step'));
        b.classList.toggle('is-active', s === n);
        var done = (s === 1 && state.photoBlob) || (s === 2 && state.sigBlob) || (s === 3 && state.stampedBlob) || (s === 4 && state.pdfBlob);
        b.classList.toggle('is-done', Boolean(done) && s !== n);
      });
      if (n === 3) buildStampedPhoto();
      if (n === 4) renderSummary();
    }

    function drawResized(img, w, h, fit, nameLine, dateLine) {
      var c = document.createElement('canvas');
      c.width = w; c.height = h;
      var ctx = c.getContext('2d');
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(0, 0, w, h);
      var hasStrip = Boolean(nameLine || dateLine);
      var stripH = hasStrip ? Math.max(24, Math.round(h * (nameLine && dateLine ? 0.22 : 0.14))) : 0;
      var drawH = h - stripH;
      var iw = img.naturalWidth || img.width;
      var ih = img.naturalHeight || img.height;
      if (fit === 'cover') {
        var sc = Math.max(w / iw, drawH / ih);
        ctx.drawImage(img, (w - iw * sc) / 2, (drawH - ih * sc) / 2, iw * sc, ih * sc);
      } else {
        var scC = Math.min(w / iw, drawH / ih);
        ctx.drawImage(img, (w - iw * scC) / 2, (drawH - ih * scC) / 2, iw * scC, ih * scC);
      }
      if (hasStrip) {
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(0, drawH, w, stripH);
        ctx.strokeStyle = '#cbd5e1';
        ctx.lineWidth = 1;
        ctx.beginPath(); ctx.moveTo(0, drawH); ctx.lineTo(w, drawH); ctx.stroke();
        ctx.fillStyle = '#0f172a';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        var fs = Math.max(9, Math.min(18, Math.round(stripH * (nameLine && dateLine ? 0.34 : 0.48))));
        ctx.font = '700 ' + fs + 'px Arial, sans-serif';
        if (nameLine && dateLine) {
          ctx.fillText(nameLine, w / 2, drawH + stripH * 0.33, w - 8);
          ctx.font = '600 ' + Math.max(8, Math.round(fs * 0.88)) + 'px Arial, sans-serif';
          ctx.fillText(dateLine, w / 2, drawH + stripH * 0.72, w - 8);
        } else {
          ctx.fillText(nameLine || dateLine, w / 2, drawH + stripH / 2, w - 8);
        }
      }
      return c;
    }

    function buildPhoto() {
      if (!state.photoObj) return;
      state.photoW = Math.max(50, Math.round(Number(container.querySelector('#kit-pw').value) || 200));
      state.photoH = Math.max(50, Math.round(Number(container.querySelector('#kit-ph').value) || 230));
      state.photoMaxKb = Math.max(5, Number(container.querySelector('#kit-pkb').value) || 50);
      state.photoFit = container.querySelector('#kit-pfit').value;
      var c = drawResized(state.photoObj.img, state.photoW, state.photoH, state.photoFit, '', '');
      K.compressCanvasToTarget(c, 'image/jpeg', state.photoMaxKb * 1024, 0.94).then(function (res) {
        if (state.photoUrl) URL.revokeObjectURL(state.photoUrl);
        state.photoBlob = res.blob;
        state.photoUrl = URL.createObjectURL(res.blob);
        container.querySelector('#kit-p-img').src = state.photoUrl;
        container.querySelector('#kit-p-cap').textContent = res.width + '×' + res.height + ' px · ' + K.formatBytes(res.blob.size) + (res.blob.size <= state.photoMaxKb * 1024 ? ' (OK)' : ' (over limit)');
        container.querySelector('#kit-p-prev').hidden = false;
        K.scrollToSection(container.querySelector('#kit-p-prev'));
        buildStampedPhoto();
      });
    }

    function buildSignatureFromImg(imgEl) {
      state.sigW = Math.max(40, Math.round(Number(container.querySelector('#kit-sw').value) || 140));
      state.sigH = Math.max(20, Math.round(Number(container.querySelector('#kit-sh').value) || 60));
      state.sigMaxKb = Math.max(5, Number(container.querySelector('#kit-skb').value) || 20);
      var c = drawResized(imgEl, state.sigW, state.sigH, 'contain', '', '');
      K.compressCanvasToTarget(c, 'image/jpeg', state.sigMaxKb * 1024, 0.94).then(function (res) {
        if (state.sigUrl) URL.revokeObjectURL(state.sigUrl);
        state.sigBlob = res.blob;
        state.sigUrl = URL.createObjectURL(res.blob);
        container.querySelector('#kit-s-img').src = state.sigUrl;
        container.querySelector('#kit-s-cap').textContent = res.width + '×' + res.height + ' px · ' + K.formatBytes(res.blob.size) + (res.blob.size <= state.sigMaxKb * 1024 ? ' (OK)' : ' (over limit)');
        container.querySelector('#kit-s-prev').hidden = false;
        K.scrollToSection(container.querySelector('#kit-s-prev'));
      });
    }

    function buildStampedPhoto() {
      if (!state.photoObj) {
        container.querySelector('#kit-nd-prev').hidden = true;
        return;
      }
      var rawN = container.querySelector('#kit-name').value.trim();
      var nameLine = container.querySelector('#kit-upper').checked ? rawN.toUpperCase() : rawN;
      var rawD = container.querySelector('#kit-date-txt').value.trim();
      var dateLine = rawD ? (container.querySelector('#kit-prefix').value + rawD) : '';
      var c = drawResized(state.photoObj.img, state.photoW, state.photoH, state.photoFit, nameLine, dateLine);
      K.compressCanvasToTarget(c, 'image/jpeg', state.photoMaxKb * 1024, 0.94).then(function (res) {
        if (state.stampedUrl) URL.revokeObjectURL(state.stampedUrl);
        state.stampedBlob = res.blob;
        state.stampedUrl = URL.createObjectURL(res.blob);
        container.querySelector('#kit-nd-img').src = state.stampedUrl;
        container.querySelector('#kit-nd-cap').textContent = res.width + '×' + res.height + ' px · ' + K.formatBytes(res.blob.size) + (res.blob.size <= state.photoMaxKb * 1024 ? ' (under ' + state.photoMaxKb + ' KB)' : ' (over ' + state.photoMaxKb + ' KB)');
        container.querySelector('#kit-nd-prev').hidden = false;
      });
    }

    function renderSummary() {
      var sumEl = container.querySelector('#kit-summary');
      var finalPhotoBlob = state.stampedBlob || state.photoBlob;
      var finalPhotoUrl = state.stampedUrl || state.photoUrl;
      var cards = [
        {
          title: 'Exam Photo',
          ready: Boolean(finalPhotoBlob),
          url: finalPhotoUrl,
          meta: finalPhotoBlob ? (state.photoW + '×' + state.photoH + ' px · ' + K.formatBytes(finalPhotoBlob.size)) : 'Not added yet (Step 1)',
          blob: finalPhotoBlob,
          name: 'exam-photo.jpg'
        },
        {
          title: 'Signature',
          ready: Boolean(state.sigBlob),
          url: state.sigUrl,
          meta: state.sigBlob ? (state.sigW + '×' + state.sigH + ' px · ' + K.formatBytes(state.sigBlob.size)) : 'Not added yet (Step 2)',
          blob: state.sigBlob,
          name: 'exam-signature.jpg'
        },
        {
          title: 'Document PDF',
          ready: Boolean(state.pdfBlob),
          url: '',
          meta: state.pdfBlob ? ('Compressed · ' + K.formatBytes(state.pdfBlob.size)) : 'Optional — upload above',
          blob: state.pdfBlob,
          name: 'exam-document.pdf'
        }
      ];
      sumEl.innerHTML = cards.map(function (c, i) {
        return (
          '<div class="kit-summary-card">' +
            '<strong>' + c.title + '</strong>' +
            (c.ready && c.url ? '<img class="kit-summary-thumb" src="' + c.url + '" alt="' + c.title + '" />' : '') +
            '<span class="field-hint">' + c.meta + '</span>' +
            '<div class="btn-row">' +
              '<button type="button" class="btn btn-primary btn-sm" data-kit-dl="' + i + '"' + (c.ready ? '' : ' disabled') + '>Download</button>' +
              '<button type="button" class="btn btn-secondary btn-sm" data-kit-sh="' + i + '"' + (c.ready ? '' : ' disabled') + '>Share</button>' +
            '</div>' +
          '</div>'
        );
      }).join('');
      sumEl.querySelectorAll('[data-kit-dl]').forEach(function (b) {
        b.addEventListener('click', function () {
          var c = cards[Number(b.getAttribute('data-kit-dl'))];
          if (c && c.blob) K.downloadBlob(c.blob, c.name);
        });
      });
      sumEl.querySelectorAll('[data-kit-sh]').forEach(function (b) {
        b.addEventListener('click', function () {
          var c = cards[Number(b.getAttribute('data-kit-sh'))];
          if (c && c.blob) K.shareFile(c.blob, c.name, c.title);
        });
      });
    }

    // Wire stepper & goto buttons
    stepBtns.forEach(function (b) { b.addEventListener('click', function () { goStep(Number(b.getAttribute('data-step'))); }); });
    container.querySelectorAll('[data-kit-goto]').forEach(function (b) { b.addEventListener('click', function () { goStep(Number(b.getAttribute('data-kit-goto'))); }); });

    // Step 1 wiring
    container.querySelector('#kit-photo-presets').addEventListener('click', function (e) {
      var b = e.target.closest('.preset-btn');
      if (!b) return;
      container.querySelectorAll('#kit-photo-presets .preset-btn').forEach(function (x) { x.classList.toggle('is-active', x === b); });
      container.querySelector('#kit-pw').value = b.getAttribute('data-w');
      container.querySelector('#kit-ph').value = b.getAttribute('data-h');
      container.querySelector('#kit-pkb').value = b.getAttribute('data-kb');
      buildPhoto();
    });
    ['kit-pw', 'kit-ph', 'kit-pkb', 'kit-pfit'].forEach(function (id) {
      container.querySelector('#' + id).addEventListener('change', buildPhoto);
    });
    K.wireDropzone(container.querySelector('#kit-photo-zone'), container.querySelector('#kit-photo-input'), function (files) {
      K.loadImageFromFile(files[0]).then(function (imgObj) {
        if (state.photoObj && state.photoObj.url) URL.revokeObjectURL(state.photoObj.url);
        state.photoObj = imgObj;
        buildPhoto();
      }).catch(function (err) { K.showAlert(err.message, 'error'); });
    });

    // Step 2 wiring (upload + mini signature pad)
    container.querySelector('#kit-sig-src').addEventListener('click', function (e) {
      var b = e.target.closest('.seg-btn');
      if (!b) return;
      state.sigSource = b.getAttribute('data-ss');
      container.querySelectorAll('#kit-sig-src .seg-btn').forEach(function (x) { x.classList.toggle('is-active', x === b); });
      container.querySelector('#kit-sig-up-wrap').hidden = state.sigSource !== 'upload';
      container.querySelector('#kit-sig-draw-wrap').hidden = state.sigSource !== 'draw';
    });
    container.querySelector('#kit-sig-presets').addEventListener('click', function (e) {
      var b = e.target.closest('.preset-btn');
      if (!b) return;
      container.querySelectorAll('#kit-sig-presets .preset-btn').forEach(function (x) { x.classList.toggle('is-active', x === b); });
      container.querySelector('#kit-sw').value = b.getAttribute('data-w');
      container.querySelector('#kit-sh').value = b.getAttribute('data-h');
      container.querySelector('#kit-skb').value = b.getAttribute('data-kb');
      if (state.sigSource === 'upload' && state.sigObj) buildSignatureFromImg(state.sigObj.img);
      else if (state.sigSource === 'draw') buildSignatureFromImg(sigPad);
    });
    ['kit-sw', 'kit-sh', 'kit-skb'].forEach(function (id) {
      container.querySelector('#' + id).addEventListener('change', function () {
        if (state.sigSource === 'upload' && state.sigObj) buildSignatureFromImg(state.sigObj.img);
        else if (state.sigSource === 'draw') buildSignatureFromImg(sigPad);
      });
    });
    K.wireDropzone(container.querySelector('#kit-sig-zone'), container.querySelector('#kit-sig-input'), function (files) {
      K.loadImageFromFile(files[0]).then(function (imgObj) {
        if (state.sigObj && state.sigObj.url) URL.revokeObjectURL(state.sigObj.url);
        state.sigObj = imgObj;
        buildSignatureFromImg(imgObj.img);
      }).catch(function (err) { K.showAlert(err.message, 'error'); });
    }, { paste: false });

    var sigPad = container.querySelector('#kit-sig-pad');
    var sctx = sigPad.getContext('2d');
    sctx.fillStyle = '#ffffff';
    sctx.fillRect(0, 0, sigPad.width, sigPad.height);
    sctx.strokeStyle = '#0f172a';
    sctx.lineWidth = 3;
    sctx.lineCap = 'round';
    sctx.lineJoin = 'round';
    var drawing = false;
    function padPt(e) {
      var r = sigPad.getBoundingClientRect();
      return { x: ((e.clientX - r.left) / r.width) * sigPad.width, y: ((e.clientY - r.top) / r.height) * sigPad.height };
    }
    sigPad.addEventListener('pointerdown', function (e) {
      e.preventDefault();
      drawing = true;
      var p = padPt(e);
      sctx.beginPath();
      sctx.moveTo(p.x, p.y);
      sigPad.setPointerCapture && sigPad.setPointerCapture(e.pointerId);
    });
    sigPad.addEventListener('pointermove', function (e) {
      if (!drawing) return;
      var p = padPt(e);
      sctx.lineTo(p.x, p.y);
      sctx.stroke();
    });
    function endPad() {
      if (!drawing) return;
      drawing = false;
      buildSignatureFromImg(sigPad);
    }
    sigPad.addEventListener('pointerup', endPad);
    sigPad.addEventListener('pointercancel', endPad);
    container.querySelector('#kit-sig-clear').addEventListener('click', function () {
      sctx.fillStyle = '#ffffff';
      sctx.fillRect(0, 0, sigPad.width, sigPad.height);
      state.sigBlob = null;
      container.querySelector('#kit-s-prev').hidden = true;
    });

    // Step 3 wiring
    container.querySelector('#kit-date-pick').addEventListener('change', function (e) {
      var p = (e.target.value || '').split('-');
      if (p.length === 3) container.querySelector('#kit-date-txt').value = p[2] + '-' + p[1] + '-' + p[0];
      buildStampedPhoto();
    });
    ['kit-name', 'kit-date-txt', 'kit-prefix', 'kit-upper'].forEach(function (id) {
      var el = container.querySelector('#' + id);
      el.addEventListener('input', buildStampedPhoto);
      el.addEventListener('change', buildStampedPhoto);
    });

    // Step 4 wiring (optional PDF compression)
    var pdfRunBtn = container.querySelector('#kit-pdf-run');
    var pdfStatus = container.querySelector('#kit-pdf-status');
    K.wireDropzone(container.querySelector('#kit-pdf-zone'), container.querySelector('#kit-pdf-input'), function (files) {
      var f = files[0];
      if (!f || (!/\.pdf$/i.test(f.name) && f.type !== 'application/pdf')) {
        K.showAlert('Please select a PDF file.', 'error');
        return;
      }
      pdfStatus.textContent = 'Reading ' + f.name + '...';
      K.scrollToSection(pdfStatus, { always: true });
      f.arrayBuffer().then(function (buf) {
        state.pdfFile = f;
        state.pdfBuf = buf;
        pdfStatus.textContent = 'Loaded ' + f.name + ' (' + K.formatBytes(f.size) + ').';
        pdfRunBtn.disabled = false;
        K.scrollToSection(pdfStatus);
      });
    }, { paste: false });

    pdfRunBtn.addEventListener('click', function () {
      if (!state.pdfBuf) return;
      var targetKB = Math.max(10, Number(container.querySelector('#kit-pdf-kb').value) || 200);
      var targetBytes = targetKB * 1024;
      var jsPDF = K.ensureLib('jspdf', 'PDF generator');
      var pdfjsLib = K.ensureLib('pdfjsLib', 'PDF reader');
      if (!jsPDF || !pdfjsLib) return;
      pdfRunBtn.disabled = true;
      pdfStatus.textContent = 'Compressing PDF...';
      pdfjsLib.GlobalWorkerOptions.workerSrc = PDF_WORKER_URL;
      pdfjsLib.getDocument({ data: state.pdfBuf.slice(0) }).promise.then(function (pdfDoc) {
        var scales = [1.4, 1.0, 0.72, 0.5];
        var best = null;
        var si = 0;
        function nextScale() {
          if (si >= scales.length) {
            pdfDoc.destroy();
            state.pdfBlob = best;
            pdfRunBtn.disabled = false;
            pdfStatus.textContent = best
              ? ('Compressed to ' + K.formatBytes(best.size) + (best.size <= targetBytes ? ' (within target).' : ' (smallest possible).'))
              : 'Could not compress PDF.';
            renderSummary();
            return;
          }
          var sc = scales[si++];
          var chain = Promise.resolve([]);
          for (var p = 1; p <= pdfDoc.numPages; p++) {
            (function (pn) {
              chain = chain.then(function (arr) {
                return pdfDoc.getPage(pn).then(function (pg) {
                  var vp = pg.getViewport({ scale: sc });
                  var c = document.createElement('canvas');
                  c.width = Math.max(1, Math.round(vp.width));
                  c.height = Math.max(1, Math.round(vp.height));
                  var ctx = c.getContext('2d');
                  ctx.fillStyle = '#ffffff'; ctx.fillRect(0, 0, c.width, c.height);
                  return pg.render({ canvasContext: ctx, viewport: vp }).promise.then(function () {
                    var origVp = pg.getViewport({ scale: 1 });
                    arr.push({ canvas: c, wPt: origVp.width, hPt: origVp.height });
                    return arr;
                  });
                });
              });
            })(p);
          }
          chain.then(function (items) {
            var qList = [0.75, 0.5, 0.3];
            for (var qi = 0; qi < qList.length; qi++) {
              var doc = null;
              for (var j = 0; j < items.length; j++) {
                var it = items[j];
                var ori = it.wPt >= it.hPt ? 'landscape' : 'portrait';
                if (j === 0) doc = new jsPDF({ orientation: ori, unit: 'pt', format: [it.wPt, it.hPt] });
                else doc.addPage([it.wPt, it.hPt], ori);
                doc.addImage(it.canvas.toDataURL('image/jpeg', qList[qi]), 'JPEG', 0, 0, it.wPt, it.hPt);
              }
              var bl = doc.output('blob');
              if (!best || bl.size < best.size) best = bl;
              if (bl.size <= targetBytes) { si = scales.length; break; }
            }
            items.forEach(function (it) { it.canvas.width = 0; it.canvas.height = 0; });
            nextScale();
          }).catch(function () { nextScale(); });
        }
        nextScale();
      }).catch(function () {
        pdfRunBtn.disabled = false;
        pdfStatus.textContent = 'Could not read PDF.';
      });
    });

    container.querySelector('#kit-dl-all').addEventListener('click', function () {
      var list = [];
      if (state.stampedBlob || state.photoBlob) list.push({ b: state.stampedBlob || state.photoBlob, n: 'exam-photo.jpg' });
      if (state.sigBlob) list.push({ b: state.sigBlob, n: 'exam-signature.jpg' });
      if (state.pdfBlob) list.push({ b: state.pdfBlob, n: 'exam-document.pdf' });
      if (!list.length) { K.showAlert('Add at least one item first.', 'warning'); return; }
      list.forEach(function (it, idx) { setTimeout(function () { K.downloadBlob(it.b, it.n); }, idx * 240); });
      K.showToast('Downloading ' + list.length + ' file' + (list.length === 1 ? '' : 's'));
    });

    K.setCleanup(function () {
      if (state.photoObj && state.photoObj.url) URL.revokeObjectURL(state.photoObj.url);
      if (state.sigObj && state.sigObj.url) URL.revokeObjectURL(state.sigObj.url);
      if (state.photoUrl) URL.revokeObjectURL(state.photoUrl);
      if (state.sigUrl) URL.revokeObjectURL(state.sigUrl);
      if (state.stampedUrl) URL.revokeObjectURL(state.stampedUrl);
    });
  };

  // =========================================================================
  // 37. Photo Collage Maker (layouts, spacing, padding, high-res export)
  // =========================================================================
  R['photo-collage'] = function (container) {
    var items = []; // { imgObj, name }
    var LAYOUTS = [
      { id: '2-side', label: '2 Side by Side' },
      { id: '2-stack', label: '2 Stacked' },
      { id: '3-cols', label: '3 Columns' },
      { id: '3-hero-left', label: '1 Big + 2 Side' },
      { id: '3-hero-top', label: '1 Top + 2 Bottom' },
      { id: '4-grid', label: '2×2 Grid' },
      { id: '4-hero-left', label: '1 Big + 3 Side' },
      { id: '4-strip', label: '4 Strip' },
      { id: '6-3x2', label: '3×2 Grid' },
      { id: '6-2x3', label: '2×3 Grid' },
      { id: '9-grid', label: '3×3 Grid' }
    ];
    var layoutId = '4-grid';
    var lastBlob = null;

    container.innerHTML =
      '<div class="stack">' +
        K.makeDropzoneHtml('col-drop', 'Add 2 to 9 photos for your collage', 'JPG, PNG or WebP. Drag to upload multiple photos at once.', 'image/*', true) +
        '<div id="col-work" hidden class="stack">' +
          '<div class="file-list" id="col-list"></div>' +
          '<div class="card stack">' +
            '<div class="field">' +
              '<span class="field-label">Layout</span>' +
              '<div class="collage-layout-row" id="col-layouts">' +
                LAYOUTS.map(function (l) {
                  return '<button type="button" class="collage-layout-btn' + (l.id === layoutId ? ' is-active' : '') + '" data-lid="' + l.id + '">' + l.label + '</button>';
                }).join('') +
              '</div>' +
            '</div>' +
            '<div class="form-grid cols-4">' +
              '<div class="field"><label class="field-label" for="col-ratio">Aspect ratio</label><select id="col-ratio" class="select"><option value="1:1" selected>1:1 Square</option><option value="4:5">4:5 Portrait</option><option value="3:4">3:4 Portrait</option><option value="16:9">16:9 Landscape</option><option value="a4">A4 Print</option></select></div>' +
              '<div class="field"><label class="field-label" for="col-fit">Photo fit</label><select id="col-fit" class="select"><option value="cover" selected>Fill cell</option><option value="contain">Fit whole</option></select></div>' +
              '<div class="field"><label class="field-label" for="col-res">Export size</label><select id="col-res" class="select"><option value="1200">Standard (1200 px)</option><option value="2000" selected>High (2000 px)</option><option value="3000">Ultra (3000 px)</option></select></div>' +
              '<div class="field"><label class="field-label" for="col-bg">Background</label><input type="color" id="col-bg" class="color-input" value="#ffffff" /></div>' +
            '</div>' +
            '<div class="form-grid cols-3">' +
              '<div class="field"><label class="field-label" for="col-gap">Spacing <span id="col-gap-val" class="field-hint">16 px</span></label><input type="range" id="col-gap" class="range-input" min="0" max="60" value="16" /></div>' +
              '<div class="field"><label class="field-label" for="col-pad">Outer border <span id="col-pad-val" class="field-hint">20 px</span></label><input type="range" id="col-pad" class="range-input" min="0" max="80" value="20" /></div>' +
              '<div class="field"><label class="field-label" for="col-rad">Corner roundness <span id="col-rad-val" class="field-hint">8 px</span></label><input type="range" id="col-rad" class="range-input" min="0" max="60" value="8" /></div>' +
            '</div>' +
            '<div class="btn-row">' +
              '<button type="button" class="btn btn-primary" id="col-dl-png">Download PNG</button>' +
              '<button type="button" class="btn btn-secondary" id="col-dl-jpg">Download JPG</button>' +
              '<button type="button" class="btn btn-secondary btn-sm" id="col-add-btn">+ Add photos</button>' +
            '</div>' +
          '</div>' +
          '<div class="collage-preview-wrap">' +
            '<canvas id="col-canvas" class="collage-preview-canvas" aria-label="Photo collage preview"></canvas>' +
            '<span class="preview-caption" id="col-cap"></span>' +
          '</div>' +
          '<div id="col-handoff" hidden></div>' +
        '</div>' +
      '</div>';

    var workEl = container.querySelector('#col-work');
    var listEl = container.querySelector('#col-list');
    var canvas = container.querySelector('#col-canvas');
    var capEl = container.querySelector('#col-cap');
    var handoffEl = container.querySelector('#col-handoff');
    var dropInput = container.querySelector('#col-drop-input');

    function getDims(maxSide) {
      var r = container.querySelector('#col-ratio').value;
      if (r === '4:5') return { w: Math.round(maxSide * 0.8), h: maxSide };
      if (r === '3:4') return { w: Math.round(maxSide * 0.75), h: maxSide };
      if (r === '16:9') return { w: maxSide, h: Math.round(maxSide * 9 / 16) };
      if (r === 'a4') return { w: Math.round(maxSide * 210 / 297), h: maxSide };
      return { w: maxSide, h: maxSide };
    }

    function drawRoundRectPath(ctx, x, y, w, h, rad) {
      var r = Math.min(rad, w / 2, h / 2);
      ctx.beginPath();
      ctx.moveTo(x + r, y);
      ctx.arcTo(x + w, y, x + w, y + h, r);
      ctx.arcTo(x + w, y + h, x, y + h, r);
      ctx.arcTo(x, y + h, x, y, r);
      ctx.arcTo(x, y, x + w, y, r);
      ctx.closePath();
    }

    function renderToCanvas(targetC, maxSide) {
      var dims = getDims(maxSide);
      targetC.width = dims.w;
      targetC.height = dims.h;
      var ctx = targetC.getContext('2d');
      var bg = container.querySelector('#col-bg').value || '#ffffff';
      var scaleFactor = maxSide / 1000;
      var gap = Math.round((Number(container.querySelector('#col-gap').value) || 0) * scaleFactor);
      var pad = Math.round((Number(container.querySelector('#col-pad').value) || 0) * scaleFactor);
      var rad = Math.round((Number(container.querySelector('#col-rad').value) || 0) * scaleFactor);
      var fit = container.querySelector('#col-fit').value;

      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, dims.w, dims.h);

      var cells = C.calcCollageCells(layoutId, dims.w, dims.h, pad, gap);
      cells.forEach(function (cell, i) {
        var it = items[i];
        ctx.save();
        drawRoundRectPath(ctx, cell.x, cell.y, cell.w, cell.h, rad);
        ctx.clip();
        if (it && it.imgObj) {
          var iw = it.imgObj.width;
          var ih = it.imgObj.height;
          if (fit === 'cover') {
            var sc = Math.max(cell.w / iw, cell.h / ih);
            var dw = iw * sc, dh = ih * sc;
            ctx.drawImage(it.imgObj.img, cell.x + (cell.w - dw) / 2, cell.y + (cell.h - dh) / 2, dw, dh);
          } else {
            ctx.fillStyle = '#f3f4f6';
            ctx.fillRect(cell.x, cell.y, cell.w, cell.h);
            var scC = Math.min(cell.w / iw, cell.h / ih);
            var cw = iw * scC, ch = ih * scC;
            ctx.drawImage(it.imgObj.img, cell.x + (cell.w - cw) / 2, cell.y + (cell.h - ch) / 2, cw, ch);
          }
        } else {
          ctx.fillStyle = '#e5e7eb';
          ctx.fillRect(cell.x, cell.y, cell.w, cell.h);
        }
        ctx.restore();
      });
    }

    function refresh() {
      if (!items.length) { workEl.hidden = true; return; }
      workEl.hidden = false;
      listEl.innerHTML = items.map(function (it, i) {
        return (
          '<div class="file-item">' +
            '<img class="file-thumb" src="' + it.imgObj.url + '" alt="" />' +
            '<div class="file-info"><div class="file-name">' + (i + 1) + '. ' + K.escapeHtml(it.name) + '</div><div class="file-meta">' + it.imgObj.width + '×' + it.imgObj.height + ' px</div></div>' +
            '<div class="file-actions">' +
              '<button type="button" class="mini-btn" data-up="' + i + '"' + (i === 0 ? ' disabled' : '') + '>&uarr;</button>' +
              '<button type="button" class="mini-btn" data-dn="' + i + '"' + (i === items.length - 1 ? ' disabled' : '') + '>&darr;</button>' +
              '<button type="button" class="mini-btn is-danger" data-rm="' + i + '">&times;</button>' +
            '</div>' +
          '</div>'
        );
      }).join('');
      renderToCanvas(canvas, 960);
      var outRes = Number(container.querySelector('#col-res').value) || 2000;
      var dims = getDims(outRes);
      capEl.textContent = items.length + ' photo' + (items.length === 1 ? '' : 's') + ' · Export size: ' + dims.w + ' × ' + dims.h + ' px';

      var getCollageFile = function () {
        var expC = document.createElement('canvas');
        renderToCanvas(expC, outRes);
        return K.canvasToBlob(expC, 'image/png', 1).then(function (b) {
          lastBlob = b;
          return { blob: b, name: 'kgt-collage.png', title: 'Photo Collage' };
        });
      };
      K.renderContinueWith(handoffEl, [
        { toolId: 'image-compressor', label: 'Compress', getFile: getCollageFile },
        { toolId: 'images-to-pdf', label: 'Images to PDF', getFile: getCollageFile },
        { toolId: 'watermark-tool', label: 'Watermark', getFile: getCollageFile }
      ], { getFile: getCollageFile });
    }

    function addPhotos(files) {
      var imgs = files.filter(function (f) { return f && /^image\//.test(f.type); }).slice(0, Math.max(0, 9 - items.length));
      if (!imgs.length) return;
      K.scrollToSection(listEl, { always: true });
      Promise.all(imgs.map(function (f) { return K.loadImageFromFile(f).then(function (o) { return { name: f.name || 'photo.jpg', imgObj: o }; }); })).then(function (loaded) {
        items = items.concat(loaded);
        if (loaded.length >= 2 && items.length === loaded.length) {
          if (items.length === 2) layoutId = '2-side';
          else if (items.length === 3) layoutId = '3-hero-left';
          else if (items.length <= 4) layoutId = '4-grid';
          else if (items.length <= 6) layoutId = '6-3x2';
          else layoutId = '9-grid';
          container.querySelectorAll('#col-layouts .collage-layout-btn').forEach(function (b) {
            b.classList.toggle('is-active', b.getAttribute('data-lid') === layoutId);
          });
        }
        refresh();
        K.scrollToSection(container.querySelector('#col-canvas'));
      }).catch(function (err) { K.showAlert(err.message, 'error'); });
    }

    K.wireDropzone(container.querySelector('#col-drop-zone'), dropInput, addPhotos);
    container.querySelector('#col-add-btn').addEventListener('click', function () { dropInput.click(); });

    listEl.addEventListener('click', function (e) {
      var up = e.target.closest('[data-up]');
      var dn = e.target.closest('[data-dn]');
      var rm = e.target.closest('[data-rm]');
      if (up) {
        var i = Number(up.getAttribute('data-up'));
        var t = items[i - 1]; items[i - 1] = items[i]; items[i] = t; refresh();
      } else if (dn) {
        var j = Number(dn.getAttribute('data-dn'));
        var t2 = items[j + 1]; items[j + 1] = items[j]; items[j] = t2; refresh();
      } else if (rm) {
        var k = Number(rm.getAttribute('data-rm'));
        var old = items.splice(k, 1)[0];
        if (old && old.imgObj && old.imgObj.url) URL.revokeObjectURL(old.imgObj.url);
        refresh();
      }
    });

    container.querySelector('#col-layouts').addEventListener('click', function (e) {
      var b = e.target.closest('[data-lid]');
      if (!b) return;
      layoutId = b.getAttribute('data-lid');
      container.querySelectorAll('#col-layouts .collage-layout-btn').forEach(function (x) { x.classList.toggle('is-active', x === b); });
      refresh();
    });
    ['col-ratio', 'col-fit', 'col-res', 'col-bg'].forEach(function (id) {
      container.querySelector('#' + id).addEventListener('input', refresh);
      container.querySelector('#' + id).addEventListener('change', refresh);
    });
    ['gap', 'pad', 'rad'].forEach(function (k) {
      var el = container.querySelector('#col-' + k);
      var lbl = container.querySelector('#col-' + k + '-val');
      el.addEventListener('input', function () { lbl.textContent = el.value + ' px'; refresh(); });
    });

    function exportCollage(mime, ext) {
      if (!items.length) return;
      var outRes = Number(container.querySelector('#col-res').value) || 2000;
      var expC = document.createElement('canvas');
      renderToCanvas(expC, outRes);
      K.canvasToBlob(expC, mime, mime === 'image/jpeg' ? 0.94 : 1).then(function (blob) {
        lastBlob = blob;
        K.downloadBlob(blob, 'kgt-collage.' + ext);
        K.showToast('Downloaded ' + ext.toUpperCase() + ' (' + K.formatBytes(blob.size) + ')');
      });
    }
    container.querySelector('#col-dl-png').addEventListener('click', function () { exportCollage('image/png', 'png'); });
    container.querySelector('#col-dl-jpg').addEventListener('click', function () { exportCollage('image/jpeg', 'jpg'); });

    K.setCleanup(function () {
      items.forEach(function (it) { if (it.imgObj && it.imgObj.url) URL.revokeObjectURL(it.imgObj.url); });
      items = [];
    });
  };

  /* -----------------------------------------------------------------------
   * AI Label & Metadata Remover (100% on-device metadata scan + canvas strip)
   * ----------------------------------------------------------------------- */
  R['ai-metadata-remover'] = function (container) {
    var state = {
      file: null,
      imgObj: null,
      origUrl: null,
      cleanUrl: null,
      cleanBlob: null,
      cleanName: '',
      detected: [],
      aiHints: [],
      rawBytesScanned: 0,
      format: 'image/png',
      quality: 0.94,
      verifiedClean: false
    };

    var AI_MARKERS = [
      { key: 'trainedalgorithmicmedia', label: 'AI-Generated (IPTC Digital Source Type)' },
      { key: 'compositewithtrainedalgorithmicmedia', label: 'AI-Edited (IPTC Digital Source Type)' },
      { key: 'digitalsourcetype', label: 'Digital Source Type' },
      { key: 'c2pa', label: 'C2PA Content Credentials' },
      { key: 'contentcredentials', label: 'Content Credentials' },
      { key: 'jumb', label: 'JUMBF / C2PA Manifest' },
      { key: 'midjourney', label: 'Midjourney' },
      { key: 'dall-e', label: 'DALL-E' },
      { key: 'dalle', label: 'DALL-E' },
      { key: 'firefly', label: 'Adobe Firefly' },
      { key: 'stable diffusion', label: 'Stable Diffusion' },
      { key: 'stablediffusion', label: 'Stable Diffusion' },
      { key: 'comfyui', label: 'ComfyUI' },
      { key: 'automatic1111', label: 'Automatic1111' },
      { key: 'ideogram', label: 'Ideogram' },
      { key: 'leonardo.ai', label: 'Leonardo AI' },
      { key: 'imagen', label: 'Imagen' },
      { key: 'generative fill', label: 'Generative Fill' },
      { key: 'generative expand', label: 'Generative Expand' },
      { key: 'openai', label: 'OpenAI' },
      { key: 'chatgpt', label: 'ChatGPT' },
      { key: 'adobe', label: 'Adobe Software Tag' },
      { key: 'photoshop', label: 'Photoshop Tag' },
      { key: 'lightroom', label: 'Lightroom Tag' },
      { key: 'ai generated', label: 'AI-Generated Label' },
      { key: 'ai-generated', label: 'AI-Generated Label' }
    ];

    function decodeAscii(bytes, start, end) {
      var s = '';
      var stop = Math.min(bytes.length, end);
      for (var i = Math.max(0, start); i < stop; i++) {
        var b = bytes[i];
        s += (b >= 32 && b <= 126) ? String.fromCharCode(b) : ' ';
      }
      return s;
    }

    function addUnique(list, val) {
      if (val && list.indexOf(val) === -1) list.push(val);
    }

    function checkTextForAiHints(text, aiHints) {
      if (!text) return;
      var lower = text.toLowerCase();
      for (var i = 0; i < AI_MARKERS.length; i++) {
        if (lower.indexOf(AI_MARKERS[i].key) !== -1) {
          addUnique(aiHints, AI_MARKERS[i].label);
        }
      }
    }

    function scanImageMetadata(arrayBuf) {
      var bytes = new Uint8Array(arrayBuf || new ArrayBuffer(0));
      var view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
      var detected = [];
      var aiHints = [];

      // JPEG
      if (bytes.length >= 4 && bytes[0] === 0xFF && bytes[1] === 0xD8) {
        var pos = 2;
        while (pos + 4 <= bytes.length) {
          if (bytes[pos] !== 0xFF) { pos++; continue; }
          while (pos < bytes.length && bytes[pos] === 0xFF) pos++;
          if (pos >= bytes.length) break;
          var marker = bytes[pos++];
          if (marker === 0xDA || marker === 0xD9) break;
          if (marker === 0x01 || (marker >= 0xD0 && marker <= 0xD7)) continue;
          if (pos + 2 > bytes.length) break;
          var segLen = view.getUint16(pos, false);
          if (segLen < 2) break;
          var dataStart = pos + 2;
          var dataEnd = Math.min(bytes.length, pos + segLen);
          var head = decodeAscii(bytes, dataStart, Math.min(dataEnd, dataStart + 40));

          if (marker === 0xE1) {
            if (head.indexOf('Exif') === 0) addUnique(detected, 'EXIF');
            else if (head.indexOf('http://ns.adobe.com/xap') === 0 || head.indexOf('xmp') >= 0) addUnique(detected, 'XMP');
            else addUnique(detected, 'APP1 Metadata');
            checkTextForAiHints(decodeAscii(bytes, dataStart, Math.min(dataEnd, dataStart + 65536)), aiHints);
          } else if (marker === 0xED) {
            if (head.indexOf('Photoshop') === 0) addUnique(detected, 'IPTC / Photoshop');
            else addUnique(detected, 'APP13 Metadata');
            checkTextForAiHints(decodeAscii(bytes, dataStart, Math.min(dataEnd, dataStart + 65536)), aiHints);
          } else if (marker === 0xEB) {
            var segText = decodeAscii(bytes, dataStart, Math.min(dataEnd, dataStart + 65536));
            if (/jumb|c2pa/i.test(segText)) addUnique(detected, 'C2PA / Content Credentials');
            else addUnique(detected, 'APP11 Metadata');
            checkTextForAiHints(segText, aiHints);
          } else if (marker === 0xE2) {
            if (head.indexOf('ICC_PROFILE') === 0) addUnique(detected, 'ICC Color Profile');
            else addUnique(detected, 'APP2 Metadata');
          } else if (marker === 0xFE) {
            addUnique(detected, 'Comment Metadata');
            checkTextForAiHints(decodeAscii(bytes, dataStart, Math.min(dataEnd, dataStart + 16384)), aiHints);
          } else if (marker >= 0xE3 && marker <= 0xEF && marker !== 0xEE) {
            var otherText = decodeAscii(bytes, dataStart, Math.min(dataEnd, dataStart + 16384));
            if (/c2pa|jumb|xmp|exif|iptc/i.test(otherText)) addUnique(detected, 'Embedded APP Metadata');
            checkTextForAiHints(otherText, aiHints);
          }
          pos += segLen;
        }
      } else if (
        bytes.length >= 16 &&
        bytes[0] === 0x89 && bytes[1] === 0x50 && bytes[2] === 0x4E && bytes[3] === 0x47
      ) {
        // PNG
        var p = 8;
        while (p + 8 <= bytes.length) {
          var chunkLen = view.getUint32(p, false);
          var type = decodeAscii(bytes, p + 4, p + 8);
          var cStart = p + 8;
          var cEnd = Math.min(bytes.length, cStart + chunkLen);
          if (type === 'eXIf') {
            addUnique(detected, 'EXIF');
            checkTextForAiHints(decodeAscii(bytes, cStart, Math.min(cEnd, cStart + 32768)), aiHints);
          } else if (type === 'tEXt' || type === 'iTXt' || type === 'zTXt') {
            var txt = decodeAscii(bytes, cStart, Math.min(cEnd, cStart + 65536));
            if (/xml:com\.adobe\.xmp|xmpmeta/i.test(txt)) addUnique(detected, 'XMP');
            else if (/^(parameters|prompt|workflow|dream|negative prompt)\b/i.test(txt.trim())) addUnique(detected, 'AI Generation Info');
            else if (/^software\b/i.test(txt.trim())) addUnique(detected, 'Software Tag');
            else addUnique(detected, 'PNG Text (' + type + ')');
            checkTextForAiHints(txt, aiHints);
          } else if (type === 'caBX' || type === 'jUMD' || type === 'jumb') {
            addUnique(detected, 'C2PA / Content Credentials');
            checkTextForAiHints(decodeAscii(bytes, cStart, Math.min(cEnd, cStart + 65536)), aiHints);
          } else if (type === 'iCCP') {
            addUnique(detected, 'ICC Color Profile');
          } else if (type === 'tIME') {
            addUnique(detected, 'Timestamp');
          } else if (type === 'IEND') {
            break;
          }
          p = cEnd + 4;
        }
      } else if (
        bytes.length >= 16 &&
        decodeAscii(bytes, 0, 4) === 'RIFF' &&
        decodeAscii(bytes, 8, 12) === 'WEBP'
      ) {
        // WebP
        var wp = 12;
        while (wp + 8 <= bytes.length) {
          var fourCC = decodeAscii(bytes, wp, wp + 4);
          var wSize = view.getUint32(wp + 4, true);
          var wStart = wp + 8;
          var wEnd = Math.min(bytes.length, wStart + wSize);
          if (fourCC === 'EXIF') {
            addUnique(detected, 'EXIF');
            checkTextForAiHints(decodeAscii(bytes, wStart, Math.min(wEnd, wStart + 32768)), aiHints);
          } else if (fourCC === 'XMP ') {
            addUnique(detected, 'XMP');
            checkTextForAiHints(decodeAscii(bytes, wStart, Math.min(wEnd, wStart + 65536)), aiHints);
          } else if (fourCC === 'ICCP') {
            addUnique(detected, 'ICC Color Profile');
          } else if (fourCC === 'C2PA' || fourCC === 'JUMB') {
            addUnique(detected, 'C2PA / Content Credentials');
            checkTextForAiHints(decodeAscii(bytes, wStart, Math.min(wEnd, wStart + 65536)), aiHints);
          }
          wp = wStart + wSize + (wSize % 2);
        }
      } else {
        // Fallback header scan for AVIF / HEIC / GIF / other formats
        var sample = decodeAscii(bytes, 0, Math.min(bytes.length, 131072));
        if (sample.indexOf('Exif') !== -1) addUnique(detected, 'EXIF');
        if (sample.indexOf('http://ns.adobe.com/xap') !== -1 || sample.indexOf('xmpmeta') !== -1) addUnique(detected, 'XMP');
        if (/c2pa|jumb/i.test(sample)) addUnique(detected, 'C2PA / Content Credentials');
        checkTextForAiHints(sample, aiHints);
      }

      if (aiHints.length > 0 && detected.indexOf('AI / Software Info') === -1) {
        detected.push('AI / Software Info');
      }

      return { detected: detected, aiHints: aiHints, bytesScanned: bytes.length };
    }

    function extFromMime(mime) {
      if (mime === 'image/jpeg') return 'jpg';
      if (mime === 'image/webp') return 'webp';
      return 'png';
    }

    function buildCleanFilename(origName, mime) {
      var base = String(origName || 'photo').replace(/\.[^.]+$/, '').replace(/[^a-zA-Z0-9_-]+/g, '-').replace(/^-+|-+$/g, '');
      if (!base) base = 'photo';
      return base + '-clean.' + extFromMime(mime);
    }

    container.innerHTML =
      '<div class="stack">' +
        '<div class="notice-banner" role="note">' +
          '<strong>Heads up:</strong> This removes hidden AI labels and metadata (EXIF/XMP/C2PA) that apps like Instagram read. Visible watermarks painted on the image pixels are not altered.' +
        '</div>' +
        K.makeDropzoneHtml(
          'aim-drop',
          'Drop a photo to strip hidden metadata',
          'Supports JPG, PNG, WebP, HEIC/AVIF (re-encoded locally on your device)',
          'image/*',
          false
        ) +
        '<div id="aim-controls" class="panel-card stack" hidden>' +
          '<div class="form-grid cols-2">' +
            '<div class="field">' +
              '<label class="field-label" for="aim-format">Output Format</label>' +
              '<select id="aim-format" class="select">' +
                '<option value="image/jpeg">JPG (smaller size, great for social media)</option>' +
                '<option value="image/png">PNG (lossless, keeps transparency)</option>' +
                '<option value="image/webp">WebP (modern &amp; compact)</option>' +
              '</select>' +
            '</div>' +
            '<div class="field" id="aim-quality-field">' +
              '<label class="field-label" for="aim-quality">Quality <span id="aim-quality-val" class="field-hint">94%</span></label>' +
              '<input type="range" id="aim-quality" class="range" min="50" max="100" value="94" />' +
            '</div>' +
          '</div>' +
          '<div class="btn-row">' +
            '<button type="button" class="btn btn-primary" id="aim-rebuild-btn">Re-clean Image</button>' +
            '<button type="button" class="btn btn-secondary" id="aim-reset-local-btn">Choose Another Photo</button>' +
          '</div>' +
        '</div>' +
        '<div id="aim-result" class="stack" hidden>' +
          '<div class="stats-grid cols-3" id="aim-stats"></div>' +
          '<div class="panel-card stack aim-summary-card">' +
            '<div class="aim-summary-head">' +
              '<div>' +
                '<h3 class="aim-summary-title" id="aim-file-title">Clean image ready</h3>' +
                '<p class="aim-summary-sub" id="aim-meta-notice"></p>' +
              '</div>' +
            '</div>' +
            '<div class="aim-tag-list" id="aim-tag-list"></div>' +
            '<div id="aim-ai-hints-wrap" hidden>' +
              '<p class="aim-hints-label">Detected AI / software markers stripped:</p>' +
              '<div class="aim-tag-list" id="aim-ai-hints"></div>' +
            '</div>' +
          '</div>' +
          '<div class="preview-box">' +
            '<img id="aim-preview" alt="Clean re-encoded image preview" />' +
            '<span class="preview-caption" id="aim-caption"></span>' +
          '</div>' +
          '<div class="btn-row">' +
            '<button type="button" class="btn btn-primary" id="aim-dl-btn">Download Clean Image</button>' +
            '<button type="button" class="btn btn-secondary" id="aim-share-btn">' + K.svgIcon('share', 16) + '<span>Share</span></button>' +
          '</div>' +
          '<div id="aim-handoff" hidden></div>' +
        '</div>' +
      '</div>';

    var controlsEl = container.querySelector('#aim-controls');
    var formatEl = container.querySelector('#aim-format');
    var qualityField = container.querySelector('#aim-quality-field');
    var qualityEl = container.querySelector('#aim-quality');
    var qualityValEl = container.querySelector('#aim-quality-val');
    var rebuildBtn = container.querySelector('#aim-rebuild-btn');
    var resetLocalBtn = container.querySelector('#aim-reset-local-btn');
    var resultEl = container.querySelector('#aim-result');
    var statsEl = container.querySelector('#aim-stats');
    var fileTitleEl = container.querySelector('#aim-file-title');
    var metaNoticeEl = container.querySelector('#aim-meta-notice');
    var tagListEl = container.querySelector('#aim-tag-list');
    var aiHintsWrap = container.querySelector('#aim-ai-hints-wrap');
    var aiHintsEl = container.querySelector('#aim-ai-hints');
    var previewEl = container.querySelector('#aim-preview');
    var captionEl = container.querySelector('#aim-caption');
    var dlBtn = container.querySelector('#aim-dl-btn');
    var shareBtn = container.querySelector('#aim-share-btn');
    var handoffEl = container.querySelector('#aim-handoff');

    function syncQualityVisibility() {
      qualityField.hidden = formatEl.value === 'image/png';
      qualityValEl.textContent = qualityEl.value + '%';
    }

    function revokeUrls() {
      if (state.cleanUrl) { URL.revokeObjectURL(state.cleanUrl); state.cleanUrl = null; }
    }

    function renderResult() {
      var origSize = state.file ? state.file.size : 0;
      var newSize = state.cleanBlob ? state.cleanBlob.size : 0;
      var diff = origSize - newSize;
      var diffText = diff > 0
        ? K.formatBytes(diff) + ' smaller'
        : (diff < 0 ? K.formatBytes(Math.abs(diff)) + ' larger' : 'Same size');

      var tagCount = state.detected.length + state.aiHints.length;
      var statusVal = state.detected.length > 0
        ? state.detected.length + ' stripped'
        : 'Cleaned';
      var statusSub = state.verifiedClean
        ? 'Verified clean output'
        : 'Fresh canvas export';

      statsEl.innerHTML =
        '<div class="stat-box"><div class="stat-label">Original size</div><div class="stat-value">' + K.formatBytes(origSize) + '</div><div class="stat-sub">' + state.imgObj.width + ' × ' + state.imgObj.height + ' px</div></div>' +
        '<div class="stat-box is-highlight"><div class="stat-label">New clean size</div><div class="stat-value">' + K.formatBytes(newSize) + '</div><div class="stat-sub">' + K.escapeHtml(diffText) + '</div></div>' +
        '<div class="stat-box"><div class="stat-label">Hidden metadata</div><div class="stat-value">' + K.escapeHtml(statusVal) + '</div><div class="stat-sub">' + K.escapeHtml(statusSub) + '</div></div>';

      fileTitleEl.textContent = state.file ? state.file.name : 'Clean image ready';
      if (tagCount > 0) {
        metaNoticeEl.textContent = 'Found and removed hidden metadata by re-encoding your image freshly on a canvas.';
        tagListEl.innerHTML = state.detected.map(function (t) {
          return '<span class="aim-tag aim-tag-removed">Removed: ' + K.escapeHtml(t) + '</span>';
        }).join('');
      } else {
        metaNoticeEl.textContent = 'No standard EXIF, XMP, IPTC, or C2PA tags were detected, and the image was still freshly re-encoded to guarantee clean output.';
        tagListEl.innerHTML = '<span class="aim-tag aim-tag-clean">Clean canvas export — 0 embedded tags</span>';
      }

      if (state.aiHints.length > 0) {
        aiHintsWrap.hidden = false;
        aiHintsEl.innerHTML = state.aiHints.map(function (h) {
          return '<span class="aim-tag aim-tag-warn">' + K.escapeHtml(h) + '</span>';
        }).join('');
      } else {
        aiHintsWrap.hidden = true;
        aiHintsEl.innerHTML = '';
      }

      previewEl.src = state.cleanUrl;
      captionEl.textContent = state.cleanName + ' · ' + state.imgObj.width + ' × ' + state.imgObj.height + ' px · ' + K.formatBytes(newSize);
      controlsEl.hidden = false;
      resultEl.hidden = false;

      K.renderContinueWith(handoffEl, [
        { toolId: 'image-compressor', label: 'Compress', getFile: function () { return state.cleanBlob ? { blob: state.cleanBlob, name: state.cleanName } : null; } },
        { toolId: 'bg-remover', label: 'Remove BG', getFile: function () { return state.cleanBlob ? { blob: state.cleanBlob, name: state.cleanName } : null; } },
        { toolId: 'photo-name-date', label: 'Name & Date', getFile: function () { return state.cleanBlob ? { blob: state.cleanBlob, name: state.cleanName } : null; } },
        { toolId: 'watermark-tool', label: 'Watermark', getFile: function () { return state.cleanBlob ? { blob: state.cleanBlob, name: state.cleanName } : null; } }
      ]);

      K.scrollToSection(resultEl);
    }

    function encodeClean(shouldScroll) {
      if (!state.imgObj) return;
      var mime = formatEl.value;
      var q = Number(qualityEl.value) / 100;
      var canvas = document.createElement('canvas');
      canvas.width = state.imgObj.width;
      canvas.height = state.imgObj.height;
      var ctx = canvas.getContext('2d');
      if (mime === 'image/jpeg') {
        ctx.fillStyle = '#FFFFFF';
        ctx.fillRect(0, 0, canvas.width, canvas.height);
      }
      ctx.drawImage(state.imgObj.img, 0, 0);

      K.canvasToBlob(canvas, mime, mime === 'image/png' ? undefined : q).then(function (blob) {
        if (!blob) {
          K.showAlert('Could not create the clean image. Please try another format.', 'error');
          return;
        }
        return blob.arrayBuffer().then(function (outBuf) {
          var check = scanImageMetadata(outBuf);
          revokeUrls();
          state.cleanBlob = blob;
          state.cleanUrl = URL.createObjectURL(blob);
          state.cleanName = buildCleanFilename(state.file ? state.file.name : 'photo', mime);
          state.verifiedClean = check.detected.length === 0 && check.aiHints.length === 0;
          renderResult();
          if (shouldScroll) {
            K.scrollToSection(resultEl, { always: true });
          }
        });
      }).catch(function () {
        K.showAlert('Something went wrong while cleaning this image.', 'error');
      });
    }

    function handleFiles(files) {
      var file = files && files[0];
      if (!file) return;
      K.showAlert('', '');

      var origMime = (file.type || '').toLowerCase();
      if (origMime === 'image/jpeg' || origMime === 'image/jpg') formatEl.value = 'image/jpeg';
      else if (origMime === 'image/webp') formatEl.value = 'image/webp';
      else formatEl.value = 'image/png';
      syncQualityVisibility();

      controlsEl.hidden = false;
      K.scrollToSection(controlsEl, { always: true });

      Promise.all([
        file.arrayBuffer(),
        K.loadImageFromFile(file)
      ]).then(function (res) {
        var scan = scanImageMetadata(res[0]);
        if (state.imgObj && state.imgObj.url) URL.revokeObjectURL(state.imgObj.url);
        state.file = file;
        state.imgObj = res[1];
        state.detected = scan.detected;
        state.aiHints = scan.aiHints;
        state.rawBytesScanned = scan.bytesScanned;
        encodeClean(true);
        K.showToast(scan.detected.length ? 'Hidden metadata detected and removed' : 'Image freshly re-encoded');
      }).catch(function (err) {
        K.showAlert((err && err.message) || 'Could not load that image file. Try a JPG, PNG, or WebP photo.', 'error');
      });
    }

    formatEl.addEventListener('change', function () {
      syncQualityVisibility();
      if (state.imgObj) encodeClean(false);
    });
    qualityEl.addEventListener('input', function () {
      qualityValEl.textContent = qualityEl.value + '%';
    });
    qualityEl.addEventListener('change', function () {
      if (state.imgObj && formatEl.value !== 'image/png') encodeClean(false);
    });
    rebuildBtn.addEventListener('click', function () {
      if (state.imgObj) encodeClean(true);
    });
    resetLocalBtn.addEventListener('click', function () {
      var inp = container.querySelector('#aim-drop-input');
      if (inp) inp.click();
    });
    dlBtn.addEventListener('click', function () {
      if (!state.cleanBlob) return;
      K.downloadBlob(state.cleanBlob, state.cleanName);
      K.showToast('Downloaded ' + state.cleanName);
    });
    shareBtn.addEventListener('click', function () {
      if (!state.cleanBlob) return;
      K.shareFile(state.cleanBlob, state.cleanName, 'Clean image — KGT Studio Tools');
    });

    K.wireDropzone(container.querySelector('#aim-drop-zone'), container.querySelector('#aim-drop-input'), handleFiles);
    syncQualityVisibility();

    K.setCleanup(function () {
      revokeUrls();
      if (state.imgObj && state.imgObj.url) { URL.revokeObjectURL(state.imgObj.url); state.imgObj = null; }
    });
  };
})(typeof window !== 'undefined' ? window : globalThis);

/* =========================================================================
 * 8. APP CONTROLLER: HOME, ROUTING, SEARCH, THEME, FAVS, RECENT, PWA
 * ========================================================================= */
(function (global) {
  'use strict';
  if (typeof document === 'undefined' || !global.__KGT_INTERNAL) return;
  var K = global.__KGT_INTERNAL;

  var activeCategory = 'all';
  var searchQuery = '';
  var routeMode = 'home';
  var favs = K.readStore(K.STORAGE_KEYS.favs, []);
  var recents = K.readStore(K.STORAGE_KEYS.recent, []);
  var deferredInstallPrompt = null;

  var homeView = document.getElementById('home-view');
  var toolView = document.getElementById('tool-view');
  var toolsDirectory = document.getElementById('tools-directory');
  var dirHead = document.getElementById('dir-head');
  var dirHeading = document.getElementById('directory-heading');
  var dirCount = document.getElementById('directory-count');
  var toolsGrid = document.getElementById('tools-grid');
  var favsSection = document.getElementById('favourites-section');
  var favsGrid = document.getElementById('favourites-grid');
  var favsCount = document.getElementById('favourites-count');
  var favsEmpty = document.getElementById('favourites-empty');
  var recentSection = document.getElementById('recent-section');
  var recentGrid = document.getElementById('recent-grid');
  var relatedSection = document.getElementById('related-section');
  var relatedGrid = document.getElementById('related-grid');
  var searchEmpty = document.getElementById('search-empty');
  var searchWrap = document.getElementById('search-wrap');
  var searchInput = document.getElementById('tool-search');
  var searchClear = document.getElementById('search-clear-btn');

  var CONTACT_EMAIL = 'onlinenoob100@gmail.com';
  var CATEGORY_ORDER = ['image', 'pdf', 'business', 'study', 'utilities'];
  var SHORT_NAMES = {
    'image-compressor': 'Compress',
    'image-resizer': 'Resize',
    'image-converter': 'Convert',
    'exam-photo-resizer': 'Exam Photo',
    'passport-sheet': 'Passport',
    'watermark-tool': 'Watermark',
    'signature-maker': 'Signature',
    'bg-changer': 'BG Color',
    'images-to-pdf': 'Img to PDF',
    'merge-pdf': 'Merge PDF',
    'split-pdf': 'Split PDF',
    'pdf-to-images': 'PDF to Img',
    'invoice-maker': 'Invoice',
    'gst-calculator': 'GST',
    'emi-calculator': 'EMI',
    'sip-calculator': 'SIP',
    'percentage-calculator': 'Discount',
    'resume-maker': 'Resume',
    'age-calculator': 'Age / Date',
    'word-counter': 'Words',
    'notes-todo': 'Notes',
    'pomodoro-timer': 'Timer',
    'image-ocr': 'OCR Text',
    'cgpa-calculator': 'CGPA',
    'typing-test': 'Typing',
    'qr-generator': 'QR Maker',
    'qr-scanner': 'QR Scan',
    'password-generator': 'Password',
    'unit-converter': 'Units',
    'pdf-compressor': 'Compress PDF',
    'photo-name-date': 'Name & Date',
    'credit-ledger': 'Ledger',
    'id-card-print': 'ID Card Print',
    'bg-remover': 'Remove BG',
    'doc-scanner': 'Scan PDF',
    'exam-form-kit': 'Exam Kit',
    'photo-collage': 'Collage',
    'ai-metadata-remover': 'Clean Meta'
  };
  var POPULAR_ORDER = ['ai-metadata-remover', 'bg-remover', 'image-compressor', 'images-to-pdf', 'exam-form-kit'];
  var POPULAR_SUBS = {
    'ai-metadata-remover': 'Remove AI tags & EXIF metadata from photos',
    'bg-remover': 'Erase BG to PNG',
    'image-compressor': 'Shrink to target KB',
    'images-to-pdf': 'Combine to one PDF',
    'exam-form-kit': 'Guided exam prep'
  };
  var popularSection = document.getElementById('popular-section');
  var popularGrid = document.getElementById('popular-grid');

  function getShortName(tool) {
    return SHORT_NAMES[tool.id] || tool.name;
  }

  function updateToolCounts() {
    var total = K.TOOLS.length;
    document.querySelectorAll('.js-tool-count').forEach(function (el) {
      el.textContent = String(total);
    });
    if (searchInput) {
      searchInput.setAttribute('placeholder', 'Search ' + total + ' tools...');
    }
    var counts = { all: total };
    K.TOOLS.forEach(function (t) {
      counts[t.cat] = (counts[t.cat] || 0) + 1;
    });
    document.querySelectorAll('#category-bar .cat-btn').forEach(function (btn) {
      var cat = btn.getAttribute('data-category');
      var n = counts[cat] || 0;
      var badge = btn.querySelector('.cat-count');
      if (!badge) {
        badge = document.createElement('span');
        badge.className = 'cat-count';
        btn.appendChild(badge);
      }
      badge.textContent = String(n);
    });
  }

  function isFav(id) { return favs.indexOf(id) >= 0; }

  function toggleFav(id) {
    var idx = favs.indexOf(id);
    if (idx >= 0) {
      favs.splice(idx, 1);
      K.showToast('Removed from favourites');
    } else {
      favs.unshift(id);
      K.showToast('Added to favourites');
    }
    K.writeStore(K.STORAGE_KEYS.favs, favs);
    renderHomeGrids();
    syncToolFavButton();
  }

  function addRecent(id) {
    recents = recents.filter(function (x) { return x !== id; });
    recents.unshift(id);
    if (recents.length > 6) recents = recents.slice(0, 6);
    K.writeStore(K.STORAGE_KEYS.recent, recents);
  }

  function renderToolCard(tool) {
    var shortName = getShortName(tool);
    return (
      '<article class="tool-card">' +
        '<a class="tool-card-link" href="#' + tool.id + '">' +
          '<div class="tool-icon" data-cat="' + tool.cat + '">' + K.svgIcon(tool.icon, 20) + '</div>' +
          '<h3 class="tool-card-title">' +
            '<span class="tool-card-title-short">' + K.escapeHtml(shortName) + '</span>' +
            '<span class="tool-card-title-full">' + K.escapeHtml(tool.name) + '</span>' +
          '</h3>' +
          '<p class="tool-card-desc">' + K.escapeHtml(tool.desc) + '</p>' +
        '</a>' +
      '</article>'
    );
  }

  function renderRecentChip(tool) {
    return (
      '<a class="recent-chip" href="#' + tool.id + '">' +
        '<span class="recent-chip-icon" data-cat="' + tool.cat + '" aria-hidden="true">' + K.svgIcon(tool.icon, 16) + '</span>' +
        '<span>' + K.escapeHtml(getShortName(tool)) + '</span>' +
      '</a>'
    );
  }

  function renderPopularTile(tool) {
    return (
      '<article class="popular-tile">' +
        '<a class="popular-tile-link" href="#' + tool.id + '">' +
          '<div class="popular-tile-icon" data-cat="' + tool.cat + '">' + K.svgIcon(tool.icon, 24) + '</div>' +
          '<div>' +
            '<h3 class="popular-tile-title">' + K.escapeHtml(tool.name) + '</h3>' +
            '<p class="popular-tile-sub">' + K.escapeHtml(POPULAR_SUBS[tool.id] || tool.desc) + '</p>' +
          '</div>' +
        '</a>' +
      '</article>'
    );
  }

  function renderHomeGrids() {
    var q = searchQuery.trim().toLowerCase();
    var isFiltering = Boolean(q) || activeCategory !== 'all';
    var isFavsView = routeMode === 'favourites' && !isFiltering;

    var favTools = favs.map(function (id) { return K.TOOL_MAP[id]; }).filter(Boolean);
    var recentTools = recents.map(function (id) { return K.TOOL_MAP[id]; }).filter(Boolean);

    // Popular section at top of clean Home view (2x2 on phones, 4 across on desktop)
    var showPopular = !isFiltering && !isFavsView;
    if (popularSection && popularGrid) {
      popularSection.hidden = !showPopular;
      if (showPopular) {
        var popTools = POPULAR_ORDER.map(function (id) { return K.TOOL_MAP[id]; }).filter(Boolean);
        popularGrid.innerHTML = popTools.map(renderPopularTile).join('');
      }
    }

    // Recently Used sideways row (only on clean All home view)
    var showRecent = !isFiltering && !isFavsView && recentTools.length > 0;
    recentSection.hidden = !showRecent;
    if (showRecent) {
      recentGrid.innerHTML = recentTools.map(renderRecentChip).join('');
    }

    // Favourites section (dedicated #favourites view, or above directory when saved)
    var showFavs = isFavsView || (!isFiltering && favTools.length > 0);
    favsSection.hidden = !showFavs;
    if (showFavs) {
      favsCount.textContent = favTools.length + ' saved';
      favsGrid.innerHTML = favTools.map(renderToolCard).join('');
      if (favsEmpty) favsEmpty.hidden = favTools.length > 0;
      favsGrid.hidden = favTools.length === 0;
    }

    // Dedicated Favourites tab hides the full directory below
    if (toolsDirectory) {
      toolsDirectory.hidden = isFavsView;
    }
    if (isFavsView) {
      searchEmpty.hidden = true;
      return;
    }

    // Clean All view: group all tools by category
    if (!isFiltering) {
      if (dirHead) dirHead.hidden = true;
      searchEmpty.hidden = true;
      var groupsHtml = CATEGORY_ORDER.map(function (cat) {
        var list = K.TOOLS.filter(function (t) { return t.cat === cat; });
        if (!list.length) return '';
        var label = K.CATEGORY_LABELS[cat] || cat;
        return (
          '<section class="cat-group" aria-labelledby="cat-head-' + cat + '">' +
            '<div class="cat-group-head">' +
              '<h2 class="cat-group-title" id="cat-head-' + cat + '">' + K.escapeHtml(label) + '</h2>' +
              '<span class="section-meta">' + list.length + ' tool' + (list.length === 1 ? '' : 's') + '</span>' +
            '</div>' +
            '<div class="tools-grid">' + list.map(renderToolCard).join('') + '</div>' +
          '</section>'
        );
      }).join('');
      toolsGrid.innerHTML = '<div class="cat-groups">' + groupsHtml + '</div>';
      return;
    }

    // Filtered / Search view: flat responsive grid
    var filtered = K.TOOLS.filter(function (t) {
      var catOk = activeCategory === 'all' || t.cat === activeCategory;
      if (!catOk) return false;
      if (!q) return true;
      var hay = (t.name + ' ' + getShortName(t) + ' ' + t.desc + ' ' + t.keywords + ' ' + K.CATEGORY_LABELS[t.cat]).toLowerCase();
      return hay.indexOf(q) >= 0;
    });

    if (dirHead) dirHead.hidden = false;
    dirHeading.textContent = q ? 'Search results' : K.CATEGORY_LABELS[activeCategory];
    dirCount.textContent = filtered.length + ' tool' + (filtered.length === 1 ? '' : 's');
    toolsGrid.innerHTML = filtered.length > 0
      ? '<div class="tools-grid">' + filtered.map(renderToolCard).join('') + '</div>'
      : '';
    searchEmpty.hidden = filtered.length > 0;
  }

  function renderRelatedTools(currentId) {
    if (!relatedSection || !relatedGrid) return;
    var tool = K.TOOL_MAP[currentId];
    if (!tool) { relatedSection.hidden = true; return; }
    var sameCat = K.TOOLS.filter(function (t) { return t.id !== currentId && t.cat === tool.cat; });
    var others = K.TOOLS.filter(function (t) { return t.id !== currentId && t.cat !== tool.cat; });
    var list = sameCat.concat(others).slice(0, 4);
    relatedSection.hidden = list.length === 0;
    if (!relatedSection.hidden) {
      relatedGrid.innerHTML = list.map(renderToolCard).join('');
    }
  }

  function syncToolFavButton() {
    var btn = document.getElementById('tool-fav-btn');
    var lbl = document.getElementById('tool-fav-label');
    var id = K.getCurrentToolId();
    if (!btn || !id) return;
    var f = isFav(id);
    btn.classList.toggle('is-fav', f);
    btn.setAttribute('aria-pressed', String(f));
    if (lbl) lbl.textContent = f ? 'Saved' : 'Favourite';
  }

  function openTool(id) {
    var tool = K.TOOL_MAP[id];
    var renderer = K.RENDERERS[id];
    if (!tool || !renderer) {
      showHome();
      return;
    }
    var prevClean = K.getCleanup();
    if (prevClean) { try { prevClean(); } catch (e) {} K.setCleanup(null); }

    K.setCurrentToolId(id);
    K.registerPasteHandler(null);
    addRecent(id);
    homeView.hidden = true;
    toolView.hidden = false;
    toolView.classList.toggle('is-wide', id === 'resume-maker');
    K.showAlert('');
    K.showToast('');

    var iconWrap = document.getElementById('tool-header-icon');
    iconWrap.setAttribute('data-cat', tool.cat);
    iconWrap.className = 'tool-header-icon tool-icon';
    iconWrap.innerHTML = K.svgIcon(tool.icon, 22);
    var catLbl = document.getElementById('tool-category-label');
    catLbl.textContent = K.CATEGORY_LABELS[tool.cat];
    catLbl.setAttribute('data-cat', tool.cat);
    document.getElementById('tool-title').textContent = tool.name;
    document.getElementById('tool-instructions').textContent = tool.instructions;
    document.title = tool.name + ' – KGT Studio Tools';
    syncToolFavButton();

    var workspace = document.getElementById('tool-workspace');
    workspace.innerHTML = '';
    renderer(workspace);
    renderRelatedTools(id);
    window.scrollTo(0, 0);
  }

  function showHome(scrollTargetId) {
    var prevClean = K.getCleanup();
    if (prevClean) { try { prevClean(); } catch (e) {} K.setCleanup(null); }
    K.setCurrentToolId(null);
    K.registerPasteHandler(null);
    toolView.hidden = true;
    toolView.classList.remove('is-wide');
    homeView.hidden = false;
    K.showToast('');
    document.title = 'KGT Studio Tools — Free Online Tools Hub by KGT Universal';
    renderHomeGrids();
    if (scrollTargetId) {
      var target = document.getElementById(scrollTargetId);
      if (target) setTimeout(function () { target.scrollIntoView({ behavior: 'smooth' }); }, 30);
    } else {
      window.scrollTo(0, 0);
    }
  }

  var mobileSearchBtn = document.getElementById('mobile-search-nav');
  function setActiveNavKey(key) {
    document.querySelectorAll('[data-nav]').forEach(function (a) {
      a.classList.toggle('is-active', a.getAttribute('data-nav') === key);
    });
    document.querySelectorAll('[data-mnav]').forEach(function (a) {
      a.classList.toggle('is-active', a.getAttribute('data-mnav') === key);
    });
    if (mobileSearchBtn) {
      mobileSearchBtn.classList.toggle('is-active', key === 'search');
    }
  }

  function syncActiveNavOnScroll() {
    if (K.getCurrentToolId()) {
      setActiveNavKey('home');
      return;
    }
    if (routeMode === 'favourites') {
      setActiveNavKey('favourites');
      return;
    }
    if (searchQuery.trim() || document.activeElement === searchInput) {
      setActiveNavKey('search');
      return;
    }
    var contactEl = document.getElementById('contact');
    var vh = window.innerHeight || 800;
    var atBottom = (window.scrollY + vh) >= (document.documentElement.scrollHeight - 80);
    if (contactEl && (atBottom || contactEl.getBoundingClientRect().top <= vh * 0.55)) {
      setActiveNavKey('contact');
      return;
    }
    var faqEl = document.getElementById('faq');
    if (faqEl && faqEl.getBoundingClientRect().top <= 200) {
      setActiveNavKey('faq');
      return;
    }
    var aboutEl = document.getElementById('about');
    if (aboutEl && aboutEl.getBoundingClientRect().top <= 200) {
      setActiveNavKey('about');
      return;
    }
    var privEl = document.getElementById('privacy');
    if (privEl && privEl.getBoundingClientRect().top <= 200) {
      setActiveNavKey('privacy');
      return;
    }
    setActiveNavKey('home');
  }
  window.addEventListener('scroll', syncActiveNavOnScroll, { passive: true });
  if (searchInput) {
    searchInput.addEventListener('focus', function () { setActiveNavKey('search'); });
    searchInput.addEventListener('blur', function () { setTimeout(syncActiveNavOnScroll, 60); });
  }

  function handleRoute() {
    var raw = (window.location.hash || '').replace(/^#/, '').trim();
    if (K.TOOL_MAP[raw]) {
      routeMode = 'tool';
      openTool(raw);
    } else if (raw === 'favourites') {
      routeMode = 'favourites';
      activeCategory = 'all';
      document.querySelectorAll('.cat-btn').forEach(function (x) {
        var isAll = x.getAttribute('data-category') === 'all';
        x.classList.toggle('is-active', isAll);
        x.setAttribute('aria-selected', String(isAll));
      });
      showHome('favourites-section');
    } else if (raw === 'about' || raw === 'privacy' || raw === 'faq' || raw === 'contact') {
      routeMode = 'home';
      showHome(raw);
    } else {
      routeMode = 'home';
      showHome();
    }
    if (K.TOOL_MAP[raw]) setActiveNavKey('home');
    else setActiveNavKey(raw || 'home');
  }

  // Category buttons
  document.getElementById('category-bar').addEventListener('click', function (e) {
    var b = e.target.closest('.cat-btn');
    if (!b) return;
    document.querySelectorAll('.cat-btn').forEach(function (x) {
      x.classList.remove('is-active');
      x.setAttribute('aria-selected', 'false');
    });
    b.classList.add('is-active');
    b.setAttribute('aria-selected', 'true');
    activeCategory = b.getAttribute('data-category');
    if (routeMode === 'favourites') {
      routeMode = 'home';
    }
    renderHomeGrids();
  });

  // Search bar
  function syncSearchHasValue() {
    if (searchWrap) searchWrap.classList.toggle('has-value', Boolean(searchQuery));
  }
  searchInput.addEventListener('input', function () {
    searchQuery = searchInput.value;
    searchClear.hidden = !searchQuery;
    syncSearchHasValue();
    if (routeMode === 'favourites' && searchQuery.trim()) {
      routeMode = 'home';
    }
    renderHomeGrids();
  });
  searchClear.addEventListener('click', function () {
    searchQuery = '';
    searchInput.value = '';
    searchClear.hidden = true;
    syncSearchHasValue();
    renderHomeGrids();
    searchInput.focus();
  });
  document.getElementById('reset-filter-btn').addEventListener('click', function () {
    searchQuery = '';
    searchInput.value = '';
    searchClear.hidden = true;
    syncSearchHasValue();
    activeCategory = 'all';
    routeMode = 'home';
    document.querySelectorAll('.cat-btn').forEach(function (x) {
      var isAll = x.getAttribute('data-category') === 'all';
      x.classList.toggle('is-active', isAll);
      x.setAttribute('aria-selected', String(isAll));
    });
    renderHomeGrids();
  });

  // Ctrl+K / Cmd+K quick search shortcut on desktop
  document.addEventListener('keydown', function (e) {
    if ((e.ctrlKey || e.metaKey) && e.key && e.key.toLowerCase() === 'k') {
      e.preventDefault();
      if (K.getCurrentToolId()) window.location.hash = '#home';
      setTimeout(function () {
        searchInput.scrollIntoView({ behavior: 'smooth', block: 'center' });
        searchInput.focus();
        searchInput.select();
      }, 40);
    }
  });

  document.getElementById('clear-recent-btn').addEventListener('click', function () {
    recents = [];
    K.writeStore(K.STORAGE_KEYS.recent, recents);
    renderHomeGrids();
    K.showToast('Recent history cleared');
  });

  // Tool topbar controls
  document.getElementById('tool-back-btn').addEventListener('click', function () {
    window.location.hash = '#home';
  });
  document.getElementById('tool-fav-btn').addEventListener('click', function () {
    var id = K.getCurrentToolId();
    if (id) toggleFav(id);
  });
  document.getElementById('tool-share-btn').addEventListener('click', function () {
    var id = K.getCurrentToolId();
    var tool = id ? K.TOOL_MAP[id] : null;
    if (tool) {
      K.shareLink(tool.name + ' – KGT Studio Tools', tool.desc, window.location.href);
    }
  });
  document.getElementById('tool-reset-btn').addEventListener('click', function () {
    var id = K.getCurrentToolId();
    if (id) {
      openTool(id);
      K.showToast('Tool reset');
    }
  });

  // Header share button
  var shareSiteBtn = document.getElementById('share-site-btn');
  if (shareSiteBtn) {
    shareSiteBtn.addEventListener('click', function () {
      K.shareLink('KGT Studio Tools', 'Everyday tools, one place — free, private and offline-ready.', window.location.href.split('#')[0]);
    });
  }

  // Contact email copy button
  var copyEmailBtn = document.getElementById('contact-copy-email-btn');
  if (copyEmailBtn) {
    copyEmailBtn.addEventListener('click', function () {
      K.copyText(CONTACT_EMAIL, 'Email copied: ' + CONTACT_EMAIL);
    });
  }

  // Smart email links: mailto on phones, Gmail compose in a new tab on desktop
  function syncEmailLinks() {
    var ua = navigator.userAgent || '';
    var isMobileDevice = window.innerWidth < 768 || /android|iphone|ipad|ipod|mobile/i.test(ua);
    function applyLink(el, subject) {
      if (isMobileDevice) {
        el.setAttribute('href', 'mailto:' + CONTACT_EMAIL + '?subject=' + encodeURIComponent(subject));
        el.removeAttribute('target');
        el.removeAttribute('rel');
      } else {
        el.setAttribute('href', 'https://mail.google.com/mail/?view=cm&fs=1&to=' + encodeURIComponent(CONTACT_EMAIL) + '&su=' + encodeURIComponent(subject));
        el.setAttribute('target', '_blank');
        el.setAttribute('rel', 'noopener noreferrer');
      }
    }
    document.querySelectorAll('.js-email-link').forEach(function (el) {
      applyLink(el, 'KGT Studio Tools Feedback');
    });
  }
  syncEmailLinks();
  window.addEventListener('resize', syncEmailLinks);

  // Mobile search button
  document.getElementById('mobile-search-nav').addEventListener('click', function () {
    window.location.hash = '#home';
    setTimeout(function () {
      searchInput.scrollIntoView({ behavior: 'smooth', block: 'center' });
      searchInput.focus();
    }, 60);
  });

  // Theme handling (follows device theme by default, saved on manual toggle)
  function applyTheme(theme) {
    document.documentElement.setAttribute('data-theme', theme);
    var meta = document.querySelector('meta[name="theme-color"]');
    if (meta) meta.setAttribute('content', theme === 'dark' ? '#101114' : '#2563EB');
  }
  document.getElementById('theme-toggle-btn').addEventListener('click', function () {
    var cur = document.documentElement.getAttribute('data-theme') === 'dark' ? 'dark' : 'light';
    var next = cur === 'dark' ? 'light' : 'dark';
    applyTheme(next);
    try { localStorage.setItem(K.STORAGE_KEYS.theme, next); } catch (e) {}
  });
  if (window.matchMedia) {
    var themeMq = window.matchMedia('(prefers-color-scheme: dark)');
    var onSystemTheme = function (e) {
      var saved = null;
      try { saved = localStorage.getItem(K.STORAGE_KEYS.theme); } catch (err) {}
      if (saved !== 'dark' && saved !== 'light') {
        applyTheme(e.matches ? 'dark' : 'light');
      }
    };
    if (themeMq.addEventListener) themeMq.addEventListener('change', onSystemTheme);
    else if (themeMq.addListener) themeMq.addListener(onSystemTheme);
  }

  // PWA Install Prompt
  var installBtn = document.getElementById('install-btn');
  var iosDialog = document.getElementById('ios-install-dialog');
  var isStandalone = (window.matchMedia && window.matchMedia('(display-mode: standalone)').matches) || window.navigator.standalone === true;
  var isIOS = /iphone|ipad|ipod/i.test(navigator.userAgent || '');
  if (!isStandalone && isIOS) {
    installBtn.hidden = false;
  }
  window.addEventListener('beforeinstallprompt', function (e) {
    e.preventDefault();
    deferredInstallPrompt = e;
    if (!isStandalone) installBtn.hidden = false;
  });
  installBtn.addEventListener('click', function () {
    if (deferredInstallPrompt) {
      deferredInstallPrompt.prompt();
      deferredInstallPrompt.userChoice.then(function () {
        deferredInstallPrompt = null;
        installBtn.hidden = true;
      });
    } else if (isIOS && iosDialog && iosDialog.showModal) {
      iosDialog.showModal();
    }
  });
  document.getElementById('ios-dialog-close').addEventListener('click', function () {
    if (iosDialog && iosDialog.close) iosDialog.close();
  });
  window.addEventListener('appinstalled', function () {
    installBtn.hidden = true;
    K.showToast('KGT Studio Tools installed');
  });

  // Offline status indicator
  var offlineBanner = document.getElementById('offline-banner');
  function syncOnline() { offlineBanner.hidden = navigator.onLine !== false; }
  window.addEventListener('online', syncOnline);
  window.addEventListener('offline', syncOnline);
  syncOnline();

  // Register Service Worker (relative path for GitHub Pages subfolder support)
  if ('serviceWorker' in navigator && (location.protocol === 'https:' || location.hostname === 'localhost' || location.hostname === '127.0.0.1')) {
    window.addEventListener('load', function () {
      navigator.serviceWorker.register('./sw.js', { scope: './' }).catch(function () {});
    });
    navigator.serviceWorker.addEventListener('message', function (event) {
      if (!event.data) return;
      if (event.data.type === 'OCR_LANGS_CACHED') {
        K.showToast('Offline OCR packs ready (' + (event.data.count || 0) + ' saved)');
      } else if (event.data.type === 'EXTRA_ASSETS_CACHED') {
        K.showToast('Background model saved for offline use');
      }
    });
  }

  window.addEventListener('hashchange', handleRoute);
  updateToolCounts();
  handleRoute();
})(typeof window !== 'undefined' ? window : globalThis);
