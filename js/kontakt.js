// Smith Visuals: Kontaktformular in 3 Schritten
// 1) Thema antippen  2) Eckdaten (freiwillig)  3) Kontaktweg + Name/E-Mail/Telefon
// Versand über Web3Forms (https://web3forms.com): Die Anfrage geht per fetch()
// an deren API und landet als E-Mail in info@smithvisuals.de. Der Zugangsschlüssel
// steht im Attribut data-access-key am <form>. Ohne Schlüssel oder wenn der
// Versand scheitert, gibt es einen Rückfall per E-Mail-Programm oder WhatsApp.
// Ohne JavaScript sind alle Schritte untereinander sichtbar und funktionieren normal.

(function () {
  var forms = document.querySelectorAll('[data-form="kontakt"]');
  if (!forms.length) return;

  var CONTACT_EMAIL = 'info@smithvisuals.de';
  var ENDPOINT = 'https://api.web3forms.com/submit';
  var reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  function q(root, sel) { return root.querySelector(sel); }
  function checked(form, name) {
    var el = form.querySelector('input[name="' + name + '"]:checked');
    return el ? el.value : '';
  }
  function topicTitle(form) {
    var el = form.querySelector('input[name="inquiry"]:checked');
    if (!el) return '';
    var t = el.closest('.kf-topic').querySelector('.kf-topic__title');
    return t ? t.textContent.trim() : el.value;
  }
  function esc(s) { return String(s).replace(/[&<>"]/g, function (c) { return ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]; }); }

  forms.forEach(function (form) {
    var steps = Array.prototype.slice.call(form.querySelectorAll('.kf-step'));
    var stepped = steps.length > 1;
    var current = 1;
    var feedback = q(form, '.kontakt__feedback');
    var submitBtn = q(form, '.kontakt__submit');
    var submitLabelEl = submitBtn && q(submitBtn, '.kontakt__submit-label');
    var submitLabel = submitLabelEl ? submitLabelEl.textContent : '';
    var success = form.parentElement.querySelector('.kontakt__success');
    var sending = false;

    // ---------- Schritte ----------
    function go(n, opts) {
      opts = opts || {};
      if (!stepped) return;
      n = Math.max(1, Math.min(steps.length, n));
      var back = n < current;
      current = n;
      steps.forEach(function (s) {
        var on = Number(s.getAttribute('data-step')) === n;
        s.classList.toggle('is-active', on);
        s.classList.toggle('is-back', on && back);
      });
      var bar = q(form, '.kf-progress__bar i');
      if (bar) bar.style.width = (n / steps.length * 100) + '%';
      var lbl = q(form, '[data-kf-step]');
      if (lbl) lbl.textContent = n;
      if (n === 3) updateSummary();
      hideFeedback();
      var r = form.getBoundingClientRect();
      if (!opts.noScroll && (r.top < 0 || r.top > window.innerHeight * 0.6)) {
        form.scrollIntoView({ behavior: reduce ? 'auto' : 'smooth', block: 'start' });
      }
      if (opts.focus !== false) {
        var target = steps[n - 1].querySelector('legend');
        var first = steps[n - 1].querySelector(n === 3 ? '#kontakt-name' : 'input:checked, input, textarea');
        if (first && n === 3) setTimeout(function () { first.focus({ preventScroll: true }); }, 350);
        else if (target) { target.setAttribute('tabindex', '-1'); target.focus({ preventScroll: true }); }
      }
    }

    function updateSummary() {
      var el = q(form, '[data-kf-summary]');
      if (!el) return;
      var parts = [topicTitle(form) || 'Allgemeine Anfrage'];
      var b = checked(form, 'budget');
      if (b && b !== 'Noch offen') parts.push(b);
      el.innerHTML = 'Ihre Anfrage: <b>' + parts.map(esc).join(' · ') + '</b><button type="button" data-kf-edit>ändern</button>';
    }

    if (stepped) {
      form.classList.add('is-stepped');
      form.querySelectorAll('input[name="inquiry"]').forEach(function (r) {
        r.addEventListener('change', function () {
          setTimeout(function () { go(2); }, reduce ? 0 : 260);
        });
        // Erneutes Antippen der schon gewählten Kachel führt auch weiter
        r.closest('.kf-topic').addEventListener('click', function () {
          if (r.checked && current === 1) setTimeout(function () { if (current === 1) go(2); }, reduce ? 0 : 260);
        });
      });
      form.addEventListener('click', function (e) {
        if (e.target.closest('[data-kf-next]')) { e.preventDefault(); go(current + 1); }
        else if (e.target.closest('[data-kf-back]')) { e.preventDefault(); go(current - 1); }
        else if (e.target.closest('[data-kf-edit]')) { e.preventDefault(); go(1); }
      });
    }

    // ---------- Kontaktweg: Pflichtfelder passend umschalten ----------
    var emailIn = q(form, '#kontakt-email');
    var phoneIn = q(form, '#kontakt-phone');
    function applyChannel() {
      var pref = checked(form, 'contact_pref') || 'E-Mail';
      var needPhone = pref === 'Anruf' || pref === 'WhatsApp';
      if (emailIn) emailIn.required = !needPhone;
      if (phoneIn) phoneIn.required = needPhone;
      var re = q(form, '[data-kf-req="email"]'), rp = q(form, '[data-kf-req="phone"]');
      if (re) re.textContent = needPhone ? ' (optional)' : '*';
      if (rp) rp.textContent = needPhone ? '*' : ' (optional)';
      var fe = q(form, '[data-kf-email]'), fp = q(form, '[data-kf-phone]');
      // Gewählter Kanal zuerst
      if (fe && fp && fe.parentNode === fp.parentNode) {
        if (needPhone && fe.compareDocumentPosition(fp) & Node.DOCUMENT_POSITION_FOLLOWING) fe.parentNode.insertBefore(fp, fe);
        if (!needPhone && fp.compareDocumentPosition(fe) & Node.DOCUMENT_POSITION_FOLLOWING) fp.parentNode.insertBefore(fe, fp);
      }
      if (phoneIn) phoneIn.placeholder = pref === 'WhatsApp' ? 'Ihre WhatsApp-Nummer' : (pref === 'Anruf' ? 'Unter welcher Nummer erreiche ich Sie?' : '+49 176 ...');
    }
    form.querySelectorAll('input[name="contact_pref"]').forEach(function (r) { r.addEventListener('change', applyChannel); });
    applyChannel();

    // ---------- Vorauswahl ----------
    function preselect(value, paketLabel, jump) {
      var r = value && form.querySelector('input[name="inquiry"][value="' + String(value).replace(/"/g, '') + '"]');
      if (!r) return;
      r.checked = true;
      var msg = q(form, '#kontakt-message');
      if (msg && paketLabel && !msg.value.trim()) msg.value = 'Ich interessiere mich für das Paket „' + paketLabel + '“.';
      if (jump) go(2, { noScroll: true, focus: false });
    }
    var params = new URLSearchParams(window.location.search);
    if (params.get('anfrage')) preselect(params.get('anfrage'), null, true);
    else if (/\/events\//.test(window.location.pathname)) preselect('Event', null, false);

    document.addEventListener('click', function (e) {
      var trigger = e.target.closest('[data-select-inquiry]');
      if (!trigger) return;
      preselect(trigger.getAttribute('data-select-inquiry'), trigger.getAttribute('data-paket-label'), true);
    });

    // ---------- Versand ----------
    function showFeedback(state, html) {
      if (!feedback) return;
      feedback.innerHTML = html;
      feedback.dataset.state = state;
      feedback.hidden = false;
    }
    function hideFeedback() { if (feedback) feedback.hidden = true; }

    function setLoading(on) {
      sending = on;
      if (!submitBtn) return;
      submitBtn.disabled = on;
      submitBtn.classList.toggle('is-loading', on);
      if (submitLabelEl) submitLabelEl.textContent = on ? 'Wird gesendet…' : submitLabel;
    }

    function collect() {
      return {
        name: (q(form, '#kontakt-name') || {}).value ? q(form, '#kontakt-name').value.trim() : '',
        email: emailIn ? emailIn.value.trim() : '',
        phone: phoneIn ? phoneIn.value.trim() : '',
        inquiry: topicTitle(form) || 'Allgemeine Anfrage',
        budget: checked(form, 'budget') || 'Noch offen',
        source: checked(form, 'source'),
        pref: checked(form, 'contact_pref') || 'E-Mail',
        message: (q(form, '#kontakt-message') || {}).value ? q(form, '#kontakt-message').value.trim() : ''
      };
    }

    function mailtoUrl(d) {
      var body =
        'Name: ' + d.name + '\n' +
        (d.email ? 'E-Mail: ' + d.email + '\n' : '') +
        (d.phone ? 'Telefon: ' + d.phone + '\n' : '') +
        'Bevorzugter Kontakt: ' + d.pref + '\n' +
        'Art der Anfrage: ' + d.inquiry + '\n' +
        'Budgetrahmen: ' + d.budget + '\n' +
        (d.source ? 'Aufmerksam geworden über: ' + d.source + '\n' : '') +
        (d.message ? '\nNachricht:\n' + d.message + '\n' : '');
      return 'mailto:' + CONTACT_EMAIL +
        '?subject=' + encodeURIComponent('Anfrage über die Website: ' + d.inquiry + ' (' + d.name + ')') +
        '&body=' + encodeURIComponent(body);
    }

    function showSuccess(d) {
      var nameEl = success && q(success, '[data-success-name]');
      if (nameEl) nameEl.textContent = d.name ? d.name.split(' ')[0] + ', Ihre Anfrage' : 'Ihre Anfrage';
      var txt = success && q(success, '[data-success-text]');
      if (txt) {
        txt.textContent = d.pref === 'Anruf'
          ? 'Ich rufe Sie innerhalb von 24 Stunden persönlich an, mit ersten Ideen zu Ihrem Vorhaben.'
          : d.pref === 'WhatsApp'
            ? 'Ich schreibe Ihnen innerhalb von 24 Stunden auf WhatsApp, mit ersten Ideen zu Ihrem Vorhaben.'
            : 'Ich melde mich innerhalb von 24 Stunden persönlich per E-Mail, mit ersten Ideen zu Ihrem Vorhaben.';
      }
      form.hidden = true;
      if (success) {
        success.hidden = false;
        success.classList.remove('is-in');
        void success.offsetWidth;
        success.classList.add('is-in');
        success.focus({ preventScroll: true });
        var r = success.getBoundingClientRect();
        if (r.top < 80 || r.bottom > window.innerHeight) success.scrollIntoView({ behavior: reduce ? 'auto' : 'smooth', block: 'center' });
      }
      form.reset();
      applyChannel();
      go(1, { noScroll: true, focus: false });
    }

    if (success) {
      var again = q(success, '.kontakt__success-again');
      if (again) again.addEventListener('click', function () {
        success.hidden = true;
        form.hidden = false;
        hideFeedback();
        go(1, { noScroll: true });
      });
    }

    form.addEventListener('submit', function (event) {
      event.preventDefault();
      if (sending) return;

      if (stepped && !checked(form, 'inquiry')) {
        go(1);
        showFeedback('error', 'Bitte wählen Sie zuerst aus, worum es geht.');
        return;
      }
      if (stepped && current !== 3) { go(3); return; }
      if (!form.checkValidity()) {
        form.classList.add('was-validated');
        form.reportValidity();
        var d0 = collect();
        var missing = !d0.name ? 'Ihren Namen' : (phoneIn && phoneIn.required && !d0.phone) ? 'Ihre Telefonnummer'
          : (emailIn && emailIn.required && !emailIn.validity.valid) ? 'eine gültige E-Mail-Adresse' : null;
        showFeedback('error', missing ? 'Bitte ergänzen Sie noch ' + missing + '.' : 'Bitte bestätigen Sie noch die Datenschutzerklärung.');
        return;
      }
      hideFeedback();

      var d = collect();
      var key = form.getAttribute('data-access-key');

      if (!key) {
        window.location.href = mailtoUrl(d);
        showFeedback('success', 'Ihr Mailprogramm öffnet sich gleich mit allen Angaben. Einfach abschicken.');
        return;
      }

      var bot = form.querySelector('input[name="botcheck"]');
      var payload = {
        access_key: key,
        subject: 'Neue Anfrage: ' + d.inquiry + ' von ' + d.name + ' (bitte per ' + d.pref + ')',
        from_name: 'Website Smith Visuals',
        Name: d.name,
        'Bevorzugter Kontakt': d.pref,
        'E-Mail': d.email || '–',
        Telefon: d.phone || '–',
        'Art der Anfrage': d.inquiry,
        Budgetrahmen: d.budget,
        'Aufmerksam geworden über': d.source || '–',
        Nachricht: d.message || '–',
        botcheck: bot && bot.checked ? true : ''
      };
      if (d.email) payload.replyto = d.email;

      setLoading(true);
      var ctrl = 'AbortController' in window ? new AbortController() : null;
      var timer = setTimeout(function () { if (ctrl) ctrl.abort(); }, 15000);

      fetch(ENDPOINT, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
        body: JSON.stringify(payload),
        signal: ctrl ? ctrl.signal : undefined
      })
        .then(function (res) { return res.json().then(function (j) { return { ok: res.ok, j: j }; }); })
        .then(function (r) {
          if (r.ok && r.j && r.j.success) showSuccess(d);
          else throw new Error((r.j && r.j.message) || 'Versand fehlgeschlagen');
        })
        .catch(function () {
          showFeedback('error',
            'Das hat gerade gehakt. Schreiben Sie mir direkt: ' +
            '<a href="' + mailtoUrl(d).replace(/"/g, '&quot;') + '">Anfrage per E-Mail senden</a> ' +
            'oder per WhatsApp an <a href="https://wa.me/4917670067578">0176 70067578</a>.');
        })
        .then(function () {
          clearTimeout(timer);
          setLoading(false);
        });
    });
  });
})();
