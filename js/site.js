(function () {
  'use strict';

  // Where booking and contact-form notifications are emailed.
  // After FormSubmit is activated you can swap the address for the random
  // alias it gives you, so the address is not readable in this file.
  var NOTIFY_ENDPOINT = 'https://formsubmit.co/ajax/shams.ahmed@gmail.com';

  function notify(fields) {
    return fetch(NOTIFY_ENDPOINT, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
      body: JSON.stringify(fields)
    }).then(function (res) {
      if (!res.ok) throw new Error('Notification failed: ' + res.status);
      return res.json();
    });
  }

  // Drawings sketch themselves in when they scroll into view.
  var motionOk = !window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (motionOk && 'IntersectionObserver' in window) {
    var drawings = document.querySelectorAll('.draw');
    drawings.forEach(function (svg) {
      svg.querySelectorAll('.sk-shape > *').forEach(function (el, i) {
        el.setAttribute('pathLength', '1');
        el.style.transitionDelay = Math.min(i * 70, 900) + 'ms';
      });
    });
    document.documentElement.classList.add('anim');
    var seen = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (entry.isIntersecting) { entry.target.classList.add('in'); seen.unobserve(entry.target); }
      });
    }, { threshold: 0.25 });
    drawings.forEach(function (svg) { seen.observe(svg); });
  }

  // Mobile menu
  var toggle = document.querySelector('.nav-toggle');
  var nav = document.getElementById('nav');
  if (toggle && nav) {
    toggle.addEventListener('click', function () {
      var open = nav.classList.toggle('open');
      toggle.setAttribute('aria-expanded', String(open));
    });
  }

  var year = document.getElementById('year');
  if (year) year.textContent = new Date().getFullYear();

  // Calendly posts a message to the page when a visitor finishes booking.
  // Calendly only shares links to the event and the invitee, not their name.
  var bookingSent = false;
  window.addEventListener('message', function (e) {
    if (e.origin !== 'https://calendly.com') return;
    if (!e.data || e.data.event !== 'calendly.event_scheduled' || bookingSent) return;
    bookingSent = true;
    var payload = e.data.payload || {};
    notify({
      _subject: 'New consultation booked on flekstek.com',
      _template: 'table',
      What: 'A visitor booked a consultation through the calendar on flekstek.com.',
      Booked_at: new Date().toString(),
      Event: (payload.event && payload.event.uri) || 'not provided',
      Invitee: (payload.invitee && payload.invitee.uri) || 'not provided',
      Details: 'Open Calendly to see who booked and when: https://calendly.com/app/scheduled_events/user/me'
    }).catch(function () { bookingSent = false; });
    var done = document.getElementById('booking-done');
    if (done) done.hidden = false;
  });

  // Contact form
  var form = document.getElementById('contact-form');
  if (form) {
    var status = document.getElementById('form-status');
    var button = form.querySelector('button[type="submit"]');
    form.addEventListener('submit', function (e) {
      e.preventDefault();
      if (form.elements._honey.value) return;
      button.disabled = true;
      button.textContent = 'Sending…';
      status.hidden = true;
      notify({
        _subject: 'New message from flekstek.com',
        _template: 'table',
        _replyto: form.elements.email.value,
        Name: form.elements.name.value,
        Email: form.elements.email.value,
        Company: form.elements.company.value || 'not given',
        Message: form.elements.message.value
      }).then(function () {
        form.reset();
        status.className = 'notice';
        status.textContent = 'Message sent. We will reply by email.';
      }).catch(function () {
        status.className = 'notice error';
        status.textContent = 'The message could not be sent. Email contact.flekstek@gmail.com instead.';
      }).then(function () {
        status.hidden = false;
        button.disabled = false;
        button.textContent = 'Send message';
      });
    });
  }
})();
