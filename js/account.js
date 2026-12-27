// Registration and login for the prototype. Any details work, and nothing leaves this browser.
import { esc } from './markdown.js';
import { me, users, register, login, enter, nextStep, brandOf, dashOf } from './store.js';

const main = document.querySelector('#main');
const go = (u) => { location.href = nextStep(u) ? 'journey.html' : dashOf(u); };
const field = (id, label, extra = '') => `<label>${label}<input id="${id}" name="${id}" ${extra}></label>`;

function draw() {
  const isLogin = location.hash === '#login', list = users();
  document.title = `${isLogin ? 'Log in' : 'Create an account'} | Ecomtech`;
  main.innerHTML = `<div class="tabs" role="group" aria-label="Account"><a href="#register"${isLogin ? '' : ' aria-current="true"'}>Create an account</a><a href="#login"${isLogin ? ' aria-current="true"' : ''}>Log in</a></div>
    <h1>${isLogin ? 'Welcome back' : 'Create your account'}</h1>
    <p class="lead">This is a demo. Any details work and stay in this browser. Don’t use a real password.</p>
    <form id="form" novalidate>${isLogin ? '' : field('name', 'Your name', 'autocomplete="name" maxlength="80"')}${field('email', 'Email', 'type="email" autocomplete="email" maxlength="120"')}${isLogin ? '' : field('phone', 'Phone number (optional)', 'type="tel" autocomplete="tel" maxlength="20"')}${field('password', 'Password', 'type="password" autocomplete="off" maxlength="80"')}
      <p class="bad" role="alert" hidden></p>
      <div class="go"><button class="btn">${isLogin ? 'Log in' : 'Create account'}</button>${isLogin ? '' : '<button type="button" class="btn alt" id="fill">Fill with sample data</button>'}</div></form>
    ${list.length ? `<section class="known"><h2>Accounts in this browser</h2><ul>${list.map((u) => `<li><button data-enter="${esc(u.id)}"><b>${esc(u.name)}</b><span>${esc(u.type ? brandOf(u) : u.email)}${u.id === me()?.id ? ', signed in' : ''}</span></button></li>`).join('')}</ul></section>` : ''}`;
  const form = main.querySelector('form'), bad = form.querySelector('.bad');
  form.onsubmit = (e) => {
    e.preventDefault();
    const v = (k) => form.elements[k]?.value.trim() || '', miss = !isLogin && !v('name') ? 'name' : !v('email') ? 'email' : '';
    bad.hidden = !miss;
    if (miss) { bad.textContent = miss === 'name' ? 'Enter your name. Any name works.' : 'Enter an email. Any email works.'; return form.elements[miss].focus(); }
    go(isLogin ? login(v('email')) : register({ name: v('name'), email: v('email'), phone: v('phone') }));
  };
  form.oninput = () => { bad.hidden = true; };
  const fill = main.querySelector('#fill');
  if (fill) fill.onclick = () => { bad.hidden = true; Object.entries({ name: 'Aditi Verma', email: 'aditi@example.com', phone: '98765 43210', password: 'demo1234' }).forEach(([k, x]) => { form.elements[k].value = x; }); };
  main.querySelectorAll('[data-enter]').forEach((b) => { b.onclick = () => { enter(b.dataset.enter); go(me()); }; });
}
addEventListener('hashchange', draw);
draw();
