// ============================================
// TORRENT HUNTER - POPUP COM DEBUG
// ============================================

document.addEventListener('DOMContentLoaded', function() {
  // Elementos
  const scanHtmlBtn = document.getElementById('scanHtml');
  const scanCookiesBtn = document.getElementById('scanCookies');
  const debugBtn = document.getElementById('debugBtn');
  const copyAllBtn = document.getElementById('copyAll');
  const clearAllBtn = document.getElementById('clearAll');
  
  const htmlResults = document.getElementById('htmlResults');
  const cookieResults = document.getElementById('cookieResults');
  const allResults = document.getElementById('allResults');
  
  const htmlCount = document.getElementById('htmlCount');
  const cookieCount = document.getElementById('cookieCount');
  
  // Estado
  const state = {
    htmlLinks: [],
    cookieLinks: [],
    allLinks: new Set()
  };
  
  // ============================================
  // STEP 1: HTML (MANTIDO)
  // ============================================
  
  scanHtmlBtn.addEventListener('click', function() {
    scanHtmlBtn.disabled = true;
    scanHtmlBtn.textContent = '🔍 Escaneando...';
    
    chrome.tabs.query({active: true, currentWindow: true}, function(tabs) {
      chrome.tabs.sendMessage(tabs[0].id, {action: "scanHtml"}, function(response) {
        if (response && response.success) {
          state.htmlLinks = response.links || [];
          updateHtmlResults();
          addToAllLinks(state.htmlLinks);
          showNotification(`✅ ${state.htmlLinks.length} links no HTML`);
        } else {
          showError('Falha no scan do HTML');
        }
        
        scanHtmlBtn.disabled = false;
        scanHtmlBtn.textContent = '🔍 Buscar no HTML';
      });
    });
  });
  
  // ============================================
  // STEP 2: COOKIES (REVISADO)
  // ============================================
  
  scanCookiesBtn.addEventListener('click', function() {
    scanCookiesBtn.disabled = true;
    scanCookiesBtn.textContent = '🍪 Buscando...';
    
    chrome.runtime.sendMessage({action: "findCookieMagnets"}, function(response) {
      console.log('Resposta do cookie scan:', response);
      
      if (response && response.success) {
        // Adiciona novos magnets
        response.magnets?.forEach(magnet => {
          if (!state.cookieLinks.includes(magnet)) {
            state.cookieLinks.push(magnet);
          }
        });
        
        updateCookieResults();
        addToAllLinks(state.cookieLinks);
        
        // Mostra informações detalhadas
        let message = `🍪 Verificados ${response.cookiesChecked} cookies`;
        if (response.foundMagnets > 0) {
          message += ` - ${response.foundMagnets} magnets encontrados`;
        }
        showNotification(message);
        
        // Se não encontrou nada, mostra debug
        if (response.foundMagnets === 0) {
          htmlResults.innerHTML += `<br><small style="color: #666;">
            🔍 Domínio: ${response.domain}<br>
            📊 Cookies verificados: ${response.cookiesChecked}<br>
            ❌ Nenhum cookie com "magnet" encontrado
          </small>`;
        }
        
      } else {
        showError('Falha: ' + (response?.error || 'Erro desconhecido'));
      }
      
      scanCookiesBtn.disabled = false;
      scanCookiesBtn.textContent = '🍪 Buscar em Cookies';
    });
  });
  
  // Botão de Debug
  debugBtn.addEventListener('click', function() {
    debugBtn.disabled = true;
    debugBtn.textContent = '🔧 Debugando...';
    
    chrome.runtime.sendMessage({action: "debugCookies"}, function(response) {
      console.log('Debug response:', response);
      
      if (response && response.success) {
        const debugDiv = document.createElement('div');
        debugDiv.style.cssText = `
          margin-top: 10px;
          padding: 10px;
          background: #f0f0f0;
          border-radius: 5px;
          font-size: 11px;
        `;
        
        debugDiv.innerHTML = `
          <strong>🔧 DEBUG INFO:</strong><br>
          Total de cookies no navegador: ${response.totalCookies}<br>
          Cookies com "magnet": ${response.magnetCookies?.length || 0}<br>
          <br>
          ${response.magnetCookies?.length > 0 ? 
            '<strong>Cookies encontrados:</strong><br>' + 
            response.magnetCookies.map((c, i) => 
              `${i+1}. ${c.name} (${c.domain})<br>` +
              `&nbsp;&nbsp;Valor: ${c.valueStart}...<br>`
            ).join('') : 
            '❌ Nenhum cookie com "magnet" encontrado'
          }
        `;
        
        cookieResults.appendChild(debugDiv);
        
        showNotification(`🔧 ${response.totalCookies} cookies totais`);
      }
      
      debugBtn.disabled = false;
      debugBtn.textContent = '🔧 Debug';
    });
  });
  
  // Carrega dados salvos
  loadSavedData();
  
  function loadSavedData() {
    chrome.runtime.sendMessage({action: "getCookieMagnets"}, function(response) {
      if (response && response.success) {
        state.cookieLinks = response.magnets || [];
        updateCookieResults();
        addToAllLinks(state.cookieLinks);
        
        // Mostra logs se existirem
        if (response.logs && response.logs.length > 0) {
          console.log('Logs anteriores:', response.logs);
        }
      }
    });
  }
  
  // ============================================
  // FUNÇÕES DE ATUALIZAÇÃO DE UI
  // ============================================
  
  function updateHtmlResults() {
    htmlCount.textContent = state.htmlLinks.length;
    
    if (state.htmlLinks.length === 0) {
      htmlResults.innerHTML = '<div class="empty">Nenhum link no HTML</div>';
      return;
    }
    
    let html = `<div class="section-title">${state.htmlLinks.length} links:</div>`;
    
    state.htmlLinks.forEach((link, index) => {
      const display = link.length > 60 ? link.substring(0, 60) + '...' : link;
      html += `
        <div class="link-item">
          <span class="link-number">${index + 1}</span>
          <span class="link-text">${display}</span>
          <button class="copy-btn" data-link="${link.replace(/"/g, '&quot;')}">📋</button>
        </div>
      `;
    });
    
    htmlResults.innerHTML = html;
    addCopyListeners();
  }
  
  function updateCookieResults() {
    cookieCount.textContent = state.cookieLinks.length;
    
    if (state.cookieLinks.length === 0) {
      cookieResults.innerHTML = '<div class="empty">Nenhum magnet em cookies<br><small>Clique em "Buscar em Cookies"</small></div>';
      return;
    }
    
    let html = `<div class="section-title">🍪 ${state.cookieLinks.length} magnets:</div>`;
    
    state.cookieLinks.forEach((link, index) => {
      const display = link.length > 60 ? link.substring(0, 60) + '...' : link;
      html += `
        <div class="link-item cookie-item">
          <span class="link-number">${index + 1}</span>
          <span class="link-text">${display}</span>
          <button class="copy-btn" data-link="${link.replace(/"/g, '&quot;')}">📋</button>
        </div>
      `;
    });
    
    cookieResults.innerHTML = html;
    addCopyListeners();
  }
  
  // ... (resto das funções mantido igual)
  
  function addToAllLinks(links) {
    links.forEach(link => state.allLinks.add(link));
    updateAllResults();
  }
  
  function updateAllResults() {
    const allLinksArray = Array.from(state.allLinks);
    
    if (allLinksArray.length === 0) {
      allResults.innerHTML = '<div class="empty">Nenhum link encontrado</div>';
      return;
    }
    
    let html = `<div class="section-title">📋 Total: ${allLinksArray.length} links</div>`;
    
    allLinksArray.forEach((link, index) => {
      html += `<div class="total-link">${index + 1}. ${link}</div>`;
    });
    
    allResults.innerHTML = html;
  }
  
  copyAllBtn.addEventListener('click', function() {
    const allLinksArray = Array.from(state.allLinks);
    if (allLinksArray.length === 0) {
      showNotification('❌ Nenhum link para copiar');
      return;
    }
    
    copyToClipboard(allLinksArray.join('\n'));
    showNotification(`✅ ${allLinksArray.length} links copiados!`);
  });
  
  clearAllBtn.addEventListener('click', function() {
    if (confirm('Limpar TODOS os links?')) {
      state.htmlLinks = [];
      state.cookieLinks = [];
      state.allLinks.clear();
      
      updateHtmlResults();
      updateCookieResults();
      updateAllResults();
      
      chrome.runtime.sendMessage({action: "clearCookieMagnets"});
      
      showNotification('🗑️ Todos os links limpos');
    }
  });
  
  function copyToClipboard(text) {
    const textarea = document.createElement('textarea');
    textarea.value = text;
    document.body.appendChild(textarea);
    textarea.select();
    document.execCommand('copy');
    document.body.removeChild(textarea);
  }
  
  function addCopyListeners() {
    document.querySelectorAll('.copy-btn').forEach(btn => {
      btn.addEventListener('click', function() {
        const link = this.getAttribute('data-link');
        copyToClipboard(link);
        this.textContent = '✅';
        setTimeout(() => this.textContent = '📋', 1000);
      });
    });
  }
  
  function showNotification(message) {
    const notification = document.createElement('div');
    notification.className = 'notification';
    notification.textContent = message;
    document.body.appendChild(notification);
    
    setTimeout(() => {
      if (notification.parentNode) {
        document.body.removeChild(notification);
      }
    }, 3000);
  }
  
  function showError(message) {
    showNotification('❌ ' + message);
  }
});