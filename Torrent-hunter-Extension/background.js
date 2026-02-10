// ============================================
// TORRENT HUNTER - COOKIE FINDER (WORKING)
// ============================================

console.log('🍪 Torrent Hunter - Cookie Finder carregado');

const cookieData = {
  magnets: new Set(),
  logs: []
};

// ============================================
// FUNÇÃO PRINCIPAL: BUSCAR COOKIES COM "MAGNET"
// ============================================

async function findMagnetsInCookies() {
  console.log('🔍 Buscando cookies com "magnet"...');
  
  try {
    // Primeiro: pega a aba ativa
    const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
    
    if (!tab?.url) {
      return { success: false, error: 'Nenhuma aba ativa encontrada' };
    }
    
    const url = new URL(tab.url);
    const domain = url.hostname;
    
    console.log(`🌐 Domínio atual: ${domain}`);
    
    // Opção 1: Busca cookies do domínio atual
    const domainCookies = await chrome.cookies.getAll({ domain: domain });
    console.log(`🍪 Cookies do domínio ${domain}: ${domainCookies.length}`);
    
    // Opção 2: Busca TODOS os cookies
    const allCookies = await chrome.cookies.getAll({});
    console.log(`🍪 Todos os cookies do navegador: ${allCookies.length}`);
    
    // Combina ambos os conjuntos
    const allCookiesToCheck = [...domainCookies, ...allCookies];
    
    // Remove duplicados pelo nome
    const uniqueCookies = [];
    const seenNames = new Set();
    
    for (const cookie of allCookiesToCheck) {
      if (!seenNames.has(cookie.name)) {
        seenNames.add(cookie.name);
        uniqueCookies.push(cookie);
      }
    }
    
    console.log(`🍪 Cookies únicos para verificar: ${uniqueCookies.length}`);
    
    const foundMagnets = [];
    
    // Verifica cada cookie
    for (const cookie of uniqueCookies) {
      const cookieString = `${cookie.name}=${cookie.value}`.toLowerCase();
      
      // Procura por "magnet" ou "btih" no nome OU valor
      if (cookie.name.toLowerCase().includes('magnet') || 
          cookie.value.toLowerCase().includes('magnet') ||
          cookie.value.toLowerCase().includes('btih')) {
        
        console.log(`🎯 Cookie encontrado: ${cookie.name}`, {
          domain: cookie.domain,
          valuePreview: cookie.value.substring(0, 100)
        });
        
        // Tenta extrair magnet
        const magnet = extractMagnetFromText(cookie.value);
        
        if (magnet) {
          console.log(`✅ Magnet extraído: ${magnet.substring(0, 80)}...`);
          
          if (!cookieData.magnets.has(magnet)) {
            cookieData.magnets.add(magnet);
            foundMagnets.push({
              magnet: magnet,
              cookieName: cookie.name,
              domain: cookie.domain,
              valuePreview: cookie.value.substring(0, 100)
            });
          }
        } else {
          // Se não encontrou magnet mas tem a palavra, mostra o valor
          console.log('⚠️ Tem "magnet" mas não conseguiu extrair:', cookie.value.substring(0, 100));
        }
      }
    }
    
    // Log
    cookieData.logs.push({
      timestamp: new Date().toLocaleTimeString(),
      domain: domain,
      cookiesChecked: uniqueCookies.length,
      found: foundMagnets.length,
      magnets: foundMagnets.map(m => m.magnet.substring(0, 50))
    });
    
    // Salva
    await saveCookieData();
    
    return {
      success: true,
      domain: domain,
      cookiesChecked: uniqueCookies.length,
      foundMagnets: foundMagnets.length,
      magnets: foundMagnets.map(m => m.magnet),
      allCookies: uniqueCookies.map(c => ({
        name: c.name,
        domain: c.domain,
        hasMagnet: c.value.toLowerCase().includes('magnet'),
        valueStart: c.value.substring(0, 30)
      }))
    };
    
  } catch (error) {
    console.error('❌ Erro:', error);
    return { success: false, error: error.message };
  }
}

// ============================================
// FUNÇÃO MELHORADA PARA EXTRAIR MAGNET
// ============================================

function extractMagnetFromText(text) {
  if (!text || typeof text !== 'string') return null;
  
  // Decodifica URL encoded se necessário
  let decodedText = text;
  try {
    decodedText = decodeURIComponent(text);
  } catch (e) {
    // Mantém o original se não conseguir decodificar
  }
  
  // 1. Procura magnet link completo (case insensitive)
  const magnetRegex = /magnet:\?[^;"'\s<>]+/gi;
  const magnetMatch = decodedText.match(magnetRegex);
  
  if (magnetMatch && magnetMatch[0]) {
    return magnetMatch[0];
  }
  
  // 2. Procura apenas o hash e monta magnet
  // Hash hex (40 chars)
  const hashHexMatch = decodedText.match(/[^a-fA-F0-9]([a-fA-F0-9]{40})[^a-fA-F0-9]/);
  if (hashHexMatch && hashHexMatch[1]) {
    return `magnet:?xt=urn:btih:${hashHexMatch[1].toLowerCase()}`;
  }
  
  // Hash base32 (32 chars)
  const hashBase32Match = decodedText.match(/[^a-zA-Z2-7]([a-zA-Z2-7]{32})[^a-zA-Z2-7]/);
  if (hashBase32Match && hashBase32Match[1]) {
    return `magnet:?xt=urn:btih:${hashBase32Match[1]}`;
  }
  
  // 3. Procura padrões codificados
  // magnet%3A%3F (URL encoded)
  const encodedMagnet = text.match(/magnet%3A%3F[^;"'\s]+/i);
  if (encodedMagnet) {
    try {
      return decodeURIComponent(encodedMagnet[0]);
    } catch (e) {
      return encodedMagnet[0].replace(/%3A/g, ':').replace(/%3F/g, '?');
    }
  }
  
  // btih%3A (URL encoded)
  const encodedBtih = text.match(/btih%3A([a-zA-Z0-9]{32,40})/i);
  if (encodedBtih && encodedBtih[1]) {
    return `magnet:?xt=urn:btih:${encodedBtih[1]}`;
  }
  
  return null;
}

// ============================================
// FUNÇÃO ALTERNATIVA: VER COOKIES DA PÁGINA ATUAL
// ============================================

async function checkCurrentPageCookies() {
  try {
    const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
    
    if (!tab?.id) return { success: false, error: 'No tab' };
    
    // Injeta script para ver document.cookie
    const result = await chrome.scripting.executeScript({
      target: { tabId: tab.id },
      func: () => {
        return {
          documentCookie: document.cookie,
          cookies: document.cookie.split(';').map(c => c.trim()),
          url: window.location.href
        };
      }
    });
    
    const pageCookies = result[0]?.result;
    
    if (!pageCookies) {
      return { success: false, error: 'Failed to get page cookies' };
    }
    
    console.log('📄 Cookies da página via document.cookie:', pageCookies.cookies);
    
    const found = [];
    
    // Verifica cada cookie da página
    for (const cookie of pageCookies.cookies) {
      if (cookie.toLowerCase().includes('magnet') || 
          cookie.toLowerCase().includes('btih')) {
        
        console.log('🎯 Cookie da página com magnet:', cookie);
        
        const magnet = extractMagnetFromText(cookie);
        if (magnet) {
          found.push(magnet);
        }
      }
    }
    
    return {
      success: true,
      source: 'document.cookie',
      cookies: pageCookies.cookies,
      foundMagnets: found
    };
    
  } catch (error) {
    console.error('Erro ao ver cookies da página:', error);
    return { success: false, error: error.message };
  }
}

// ============================================
// FUNÇÕES AUXILIARES
// ============================================

async function saveCookieData() {
  await chrome.storage.local.set({
    cookieMagnets: Array.from(cookieData.magnets),
    cookieLogs: cookieData.logs.slice(-20)
  });
}

async function loadCookieData() {
  const data = await chrome.storage.local.get(['cookieMagnets', 'cookieLogs']);
  
  if (data.cookieMagnets) {
    cookieData.magnets = new Set(data.cookieMagnets);
    console.log(`📂 Magnets carregados: ${cookieData.magnets.size}`);
  }
  
  if (data.cookieLogs) {
    cookieData.logs = data.cookieLogs;
  }
}

// ============================================
// MENSAGENS DO POPUP
// ============================================

chrome.runtime.onMessage.addListener((request, sender, sendResponse) => {
  console.log('📩 Mensagem:', request.action);
  
  if (request.action === "findCookieMagnets") {
    findMagnetsInCookies().then(result => {
      sendResponse(result);
    });
    return true;
  }
  
  else if (request.action === "checkPageCookies") {
    checkCurrentPageCookies().then(result => {
      sendResponse(result);
    });
    return true;
  }
  
  else if (request.action === "getCookieMagnets") {
    sendResponse({
      success: true,
      magnets: Array.from(cookieData.magnets),
      count: cookieData.magnets.size,
      logs: cookieData.logs.slice(-5)
    });
  }
  
  else if (request.action === "clearCookieMagnets") {
    cookieData.magnets.clear();
    cookieData.logs = [];
    chrome.storage.local.remove(['cookieMagnets', 'cookieLogs']);
    sendResponse({ success: true });
  }
  
  else if (request.action === "debugCookies") {
    // Função de debug para ver TODOS os cookies
    chrome.cookies.getAll({}, function(cookies) {
      const debugInfo = cookies.map(c => ({
        name: c.name,
        domain: c.domain,
        valueLength: c.value.length,
        hasMagnet: c.name.toLowerCase().includes('magnet') || c.value.toLowerCase().includes('magnet'),
        valueStart: c.value.substring(0, 30)
      })).filter(c => c.hasMagnet);
      
      sendResponse({
        success: true,
        totalCookies: cookies.length,
        magnetCookies: debugInfo,
        debug: debugInfo
      });
    });
    return true;
  }
});

// ============================================
// INICIALIZAÇÃO
// ============================================

loadCookieData().then(() => {
  console.log('✅ Cookie Finder pronto');
});