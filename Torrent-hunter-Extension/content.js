// ============================================
// TORRENT HUNTER - STEP 1: HTML SCANNER ONLY
// ============================================

console.log('🔍 Torrent Hunter - Content Script (HTML Scanner) carregado');

// Função SIMPLES para scanear HTML
function scanHtmlForLinks() {
  const html = document.body.innerHTML;
  const foundLinks = [];
  
  // 1. Magnet links completos
  const magnetRegex = /magnet:\?[^"'<>\s]+/gi;
  const magnets = html.match(magnetRegex) || [];
  magnets.forEach(m => {
    if (!foundLinks.includes(m)) foundLinks.push(m);
  });
  
  // 2. Hashes SHA-1 (40 chars hex)
  const hashRegex = /\b[a-fA-F0-9]{40}\b/g;
  const hashes = html.match(hashRegex) || [];
  hashes.forEach(h => {
    const magnet = 'magnet:?xt=urn:btih:' + h.toLowerCase();
    if (!foundLinks.includes(magnet)) foundLinks.push(magnet);
  });
  
  // 3. Hashes Base32 (32 chars)
  const base32Regex = /\b[a-zA-Z2-7]{32}\b/g;
  const base32s = html.match(base32Regex) || [];
  base32s.forEach(b => {
    const magnet = 'magnet:?xt=urn:btih:' + b;
    if (!foundLinks.includes(magnet)) foundLinks.push(magnet);
  });
  
  // 4. Links .torrent
  const torrentRegex = /https?:\/\/[^"'<>\s]*\.torrent[^"'<>\s]*/gi;
  const torrents = html.match(torrentRegex) || [];
  torrents.forEach(t => {
    if (!foundLinks.includes(t)) foundLinks.push(t);
  });
  
  return foundLinks;
}

// ============================================
// COMUNICAÇÃO COM POPUP - APENAS STEP 1
// ============================================

chrome.runtime.onMessage.addListener((request, sender, sendResponse) => {
  console.log('📩 Mensagem recebida:', request.action);
  
  // STEP 1: Apenas responde ao scan de HTML
  if (request.action === "scanHtml") {
    try {
      const links = scanHtmlForLinks();
      sendResponse({ 
        success: true, 
        links: links,
        count: links.length,
        type: 'HTML'
      });
    } catch (error) {
      sendResponse({ 
        success: false, 
        error: error.message,
        type: 'HTML'
      });
    }
  }
  
  // IMPORTANTE: Mantenha isso para respostas assíncronas
  return true;
});

console.log('✅ Torrent Hunter - Content Script pronto para STEP 1');