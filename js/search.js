export function setupSearch(entries) {
  const input = document.getElementById("q");
  const results = document.getElementById("results");
  input.oninput = () => {
    const query = input.value.trim().toLowerCase();
    results.replaceChildren();
    if (!query) return;

    const matches = entries.filter(([name]) =>
      name.toLowerCase().includes(query),
    );
    for (const [name, focus] of matches.slice(0, 20)) {
      const button = document.createElement("button");
      button.textContent = name;
      button.onclick = focus;
      results.append(button);
    }
  };
}
