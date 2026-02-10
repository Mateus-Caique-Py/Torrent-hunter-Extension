# 🔍 Torrent Hunter Chrome Extension

Uma extensão para Google Chrome que encontra links magnet e hashes torrent em páginas web e cookies.

## ✨ Funcionalidades

### 🔎 **STEP 1: Buscar no HTML**
- Escaneia o HTML da página atual
- Encontra links magnet completos
- Detecta hashes SHA-1 (40 caracteres hex)
- Detecta hashes Base32 (32 caracteres)
- Encontra links diretos para arquivos `.torrent`

### 🍪 **STEP 2: Buscar em Cookies**
- Procura em **todos os cookies do navegador**
- Encontra cookies com "magnet" no nome ou valor
- Extrai links magnet mesmo codificados
- Suporta múltiplos domínios

## 🚀 Instalação

1. **Clone ou baixe este repositório**
2. **Abra o Chrome** e vá para: `chrome://extensions/`
3. **Ative o "Modo do desenvolvedor"** (canto superior direito)
4. **Clique em "Carregar sem compactação"**
5. **Selecione a pasta** do projeto
6. **Pronto!** A extensão estará instalada 🎉

## 📁 Estrutura do Projeto

torrent-hunter/

- ├── manifest.json # Configuração da extensão

- ├── background.js # Service worker (cookies)

- ├── content.js # Script de conteúdo (HTML)

- ├── popup.html # Interface da extensão

- ├── popup.js # Lógica da interface

- ├── icons/ # Ícones da extensão

- │ ├── icon16.png

- │ ├── icon48.png

- │ └── icon128.png

- └── README.md


## 🛠️ Como Usar

### Passo 1: Buscar no HTML
1. Navegue até uma página com links de torrent
2. Clique no ícone da extensão
3. Clique em **"🔍 Buscar links no HTML"**
4. Os links encontrados aparecerão na seção STEP 1

### Passo 2: Buscar em Cookies (aba Network)
1. Abra a página que o link do site te redireciona
2. Espere toda a pagina carregar
3. Clique no ícone da extensão
4. Clique em **"🍪 Buscar 'magnet' em Cookies"**
5. Os links extraídos aparecerão na seção STEP 2

## 📋 Recursos
- **Copiar links** individualmente ou todos juntos
- **Limpar dados** com um clique
- **Notificações** em tempo real
- **Modo debug** para troubleshooting

## ⚙️ Permissões
| Permissão | Finalidade |
|-----------|------------|
| `activeTab` | Acessar a aba atual |
| `cookies` | Ler cookies do navegador |
| `storage` | Salvar links encontrados |
| `<all_urls>` | Funcionar em todos os sites |

## ⚠️ Aviso Legal
Esta extensão é fornecida apenas para fins educacionais e de uso pessoal. O usuário é responsável por verificar a legalidade do download de torrents em sua região.

## 👨‍💻 Autor
**Mateus-Caique-Py**
- GitHub: [@Mateus-Caique-Py](https://github.com/Mateus-Caique-Py)

---

<div align="center">
  <sub>Use com responsabilidade 🧐</sub>
</div>

