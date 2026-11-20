export async function loadHTML(page) {
  return fetch(page)
    .then(response => {
      console.log('response', response)

      // Check if the request succeeded (status 200-299)  
      if (!response.ok) {
        throw new Error(`HTTP error! Status: ${response.status}`);
      }
      
      return response.text();
    })
    .catch(error => {
      // Handle errors (e.g., file not found, network issues)  
      return `<p>Error loading content: ${error.message}</p>`;
    });
}

export function prox(val) {
  return new Proxy(
    { value: val },
    {
      get(target, prop, receiver) {
        return target.value;
      },
      set(obj, prop, value) {
        // The default behavior to store the value
        obj[prop] = value;

        dispatchEvent('rerender');

        // Indicate success
        return true;
      },
    }
  );
}
