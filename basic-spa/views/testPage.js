import { loadHTML, prox } from '../utils.js'

export default async function() {
  const page = await loadHTML('./views/test.html');
  const pageVars = page.match(/\{\{.*?\}\}/g);
  const message = 'test'
  const newPage = page.replace(/\{\{ message \}\}/g, message)
  const msgInput = document.getElementById('test')

  if (msgInput) {
    msgInput.addEventListener('input', (newVal) => {
      message = newVal;
    });
  } else {
    console.log('not found')
  }


  console.log('pageVars', pageVars)
  console.log('page', page)
  console.log('newPage', newPage)

  return newPage
}