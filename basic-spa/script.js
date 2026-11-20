import './router.js'

const links = document.querySelectorAll('a');

for (const link of links) {
  link.addEventListener('click', (e) => {
    e.preventDefault();
    const href = e.target.getAttribute('href');
    window.location.hash = href;

    links.forEach(l => l.classList.remove('active'));

    e.target.classList.toggle('active');
  });
}