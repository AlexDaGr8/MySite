import homePage from './views/homePage.js'
import testPage from './views/testPage.js';
import whatPage from './views/whatPage.js';

const routes = {
  '#/': homePage,
  '#/test': testPage,
  '#/what': whatPage
}


async function handleRoute(route) {
  console.log('route', window.location.hash ?? '#/')

  const hash = window.location.hash ? window.location.hash : '#/';
  const content = routes[hash] ? await routes[hash]() : '<h2>Oops, not found</h2>'

  container.innerHTML = content;
}

window.addEventListener('hashchange', handleRoute)
window.addEventListener('load', handleRoute)
