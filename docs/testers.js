// The testers' form. Without this script the browser sends the form itself and comes back to #thanks.
(function () {
  var form = document.querySelector('.t-form'), say = form && form.querySelector('.t-say'), go = form && form.querySelector('.btn');
  if (!form || !window.fetch || !window.URLSearchParams) return;
  form.addEventListener('submit', function (e) {
    e.preventDefault();
    if (!form.querySelector('[name=device]:checked')) { say.textContent = 'Choose at least one device.'; return; }
    say.textContent = ''; go.disabled = true;
    fetch(form.action, { method: 'POST', headers: { accept: 'application/json' }, body: new URLSearchParams(new FormData(form)) })
      .then(function (r) { return r.json(); })
      .then(function (a) {
        go.disabled = false;
        if (!a.ok) { say.textContent = a.error; return; }
        var done = document.getElementById('thanks');
        done.classList.add('on'); done.focus();
      })
      .catch(function () { go.disabled = false; say.textContent = 'That didn’t go through. Check your connection and try again.'; });
  });
})();
