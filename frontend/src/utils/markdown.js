export function simpleMarkdown(text) {
  let result = '';
  const parts = text.split(/(```[\s\S]*?```)/g);
  parts.forEach(part => {
    if (part.startsWith('```')) {
      const lines = part.slice(3).split('\n');
      const lang = lines[0].trim();
      const code = lines.slice(1).join('\n').replace(/```$/, '').trimEnd();
      const escaped = code.replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;');
      result += `<pre style="background:rgba(0,0,0,0.35);border:1px solid rgba(255,255,255,0.07);border-radius:6px;padding:.7rem;margin:.5rem 0;overflow-x:auto;font-size:.82rem;font-family:'JetBrains Mono',monospace"><code>${escaped}</code></pre>`;
    } else {
      let p = part
        .replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;')
        .replace(/`([^`\n]+)`/g,'<code style="font-family:JetBrains Mono,monospace;font-size:.85em;background:rgba(0,0,0,0.3);padding:.1rem .3rem;border-radius:3px">$1</code>')
        .replace(/\*\*\*(.+?)\*\*\*/g,'<strong><em>$1</em></strong>')
        .replace(/\*\*(.+?)\*\*/g,'<strong>$1</strong>')
        .replace(/\*(.+?)\*/g,'<em>$1</em>')
        .replace(/^### (.+)$/gm,'<h4 style="color:var(--amber);margin:.6rem 0 .3rem;font-size:.9rem;font-family:Syne,sans-serif">$1</h4>')
        .replace(/^## (.+)$/gm,'<h3 style="color:var(--white);margin:.7rem 0 .35rem;font-size:.95rem;font-family:Syne,sans-serif">$1</h3>')
        .replace(/^# (.+)$/gm,'<h2 style="color:var(--white);margin:.8rem 0 .4rem;font-family:Syne,sans-serif">$1</h2>')
        .replace(/^[\-\*] (.+)$/gm,'<li>$1</li>')
        .replace(/^\d+\. (.+)$/gm,'<li>$1</li>')
        .replace(/(<li>[\s\S]+?<\/li>)(\s*(?!<li>))/g,'<ul style="padding-left:1.2rem;margin:.4rem 0">$1</ul>$2')
        .split(/\n\n+/).map(block => block.trim()
          ? (block.startsWith('<h')||block.startsWith('<ul')||block.startsWith('<pre')
            ? block
            : `<p style="margin-bottom:.5rem">${block.replace(/\n/g,'<br>')}</p>`)
          : '').join('');
      result += p;
    }
  });
  return result;
}
