// The static archive is always available, including when browser RSS access fails.
async function checkRedCircle() {
  const feed = document.querySelector('link[type="application/rss+xml"]').href
  const response = await fetch(feed, {credentials:'omit', signal:AbortSignal.timeout(10000)})
  if (!response.ok) return
  const xml = new DOMParser().parseFromString(await response.text(), 'application/xml')
  if (xml.querySelector('parsererror')) return
  const additions = []
  const known = new Set(archive.map(e => e.guid))
  const keys = new Set(archive.map(e => e.n))
  for (const item of xml.querySelectorAll('channel > item')) {
    const audio = item.querySelector('enclosure')?.getAttribute('url')
    if (!audio || archive.some(e => e.audio===audio)) continue
    const url = new URL(audio)
    if (url.protocol!=='https:' || !url.hostname.endsWith('.redcircle.com')) continue
    const field = name => Array.from(item.children).find(child=>child.nodeName===name)?.textContent
    const bytes = new TextEncoder().encode(field('guid') || audio)
    const hash = new Uint8Array(await crypto.subtle.digest('SHA-256', bytes))
    const guid = Array.from(hash,b=>b.toString(16).padStart(2,'0')).join('')
    if (known.has(guid)) continue
    const stamp = Date.parse(field('pubDate'))
    let title = field('title')?.trim()
    if (!title || !Number.isFinite(stamp)) continue
    const match = title.match(/^(Inferno|Purgatorio|Paradiso)\s*:\s*Canto\s+(\d+)\s*[-–—:]\s*(.+)$/i)
    let n = 'episode-'+guid.slice(0,16), label = 'Special episode'
    if (match) {
      const book = match[1].toLowerCase(), number = Number(match[2])
      const key = book==='inferno' ? number : book+'-'+number
      if (!keys.has(key)) n=key
      label=book[0].toUpperCase()+book.slice(1)+' · Canto '+number
      title=match[3]
    }
    known.add(guid)
    keys.add(n)
    additions.push({n,label,title,audio,guid,date:new Date(stamp).toISOString(),url:archive[0].url})
  }
  if (!additions.length) return
  const previousLatest=archive.at(-1)
  archive.push(...additions)
  archive.sort((a,b)=>Date.parse(a.date)-Date.parse(b.date))
  const latest=archive.at(-1)
  document.querySelector('#latest').href='#'+latest.n
  document.querySelector('#count').textContent=archive.length+' recordings'
  render()
  prev.disabled=current===archive[0]
  next.disabled=current===latest
  if (additions.some(e=>'#'+e.n===location.hash)) route()
  else if (!modal.open && current===previousLatest && sound.paused && sound.readyState===0 && !sound.error) choose(latest)
}
checkRedCircle().catch(()=>console.info('Using the published podcast archive.'))
