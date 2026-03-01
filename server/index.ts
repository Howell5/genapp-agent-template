import express from 'express'
import ViteExpress from 'vite-express'
import cors from 'cors'
import { apiRouter } from './routes/index.js'

const app = express()

app.use(cors())
app.use(express.json())
app.use('/api', apiRouter)

// Inject GenApp branding watermark for free users.
// SHOW_BRANDING env var is set by the API server when creating the sandbox.
if (process.env.SHOW_BRANDING === '1') {
  const brandingHtml = `
  <!-- GenApp Branding -->
  <style>
    #genapp-branding {
      position: fixed;
      bottom: 20px;
      right: 20px;
      z-index: 9999;
      font-family: system-ui, -apple-system, sans-serif;
    }
    #genapp-branding a {
      display: flex;
      align-items: center;
      gap: 8px;
      padding: 8px 14px;
      background: #1a1a1a;
      color: #fff;
      border-radius: 20px;
      text-decoration: none;
      font-size: 12px;
      font-weight: 500;
      box-shadow: 0 2px 8px rgba(0,0,0,0.25);
      position: relative;
      overflow: hidden;
      isolation: isolate;
    }
    #genapp-branding a::before {
      content: '';
      position: absolute;
      top: 0;
      left: 0;
      width: 100%;
      height: 100%;
      background: #FF6B35;
      transform: translateX(-100%);
      transition: transform 0.4s cubic-bezier(0.4, 0, 0.2, 1);
      z-index: -1;
    }
    #genapp-branding a:hover::before {
      transform: translateX(0);
    }
    #genapp-branding a:hover {
      box-shadow: 0 4px 16px rgba(255,107,53,0.4);
    }
    #genapp-branding .icon {
      width: 14px;
      height: 14px;
      flex-shrink: 0;
      transition: transform 0.4s cubic-bezier(0.4, 0, 0.2, 1);
    }
    #genapp-branding a:hover .icon {
      transform: translateX(6px);
    }
    #genapp-branding .text {
      white-space: nowrap;
      position: relative;
      z-index: 1;
    }
    #genapp-branding .dot {
      width: 6px;
      height: 6px;
      background: #FF6B35;
      border-radius: 50%;
      flex-shrink: 0;
      transition: all 0.3s cubic-bezier(0.4, 0, 0.2, 1);
    }
    #genapp-branding a:hover .dot {
      background: #fff;
      transform: scale(1.3);
    }
  </style>
  <div id="genapp-branding">
    <a href="https://genapp.now?utm_source=watermark&utm_medium=referral" target="_blank" rel="noopener">
      <svg class="icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round">
        <line x1="5" y1="12" x2="19" y2="12"></line>
        <polyline points="12 5 19 12 12 19"></polyline>
      </svg>
      <span class="text">built with GenApp.Now</span>
      <span class="dot"></span>
    </a>
  </div>`

  ViteExpress.config({
    transformer: (html) => {
      if (html.includes('genapp-branding')) return html
      return html.replace('</body>', `${brandingHtml}\n</body>`)
    },
  })
}

const PORT = 5173

ViteExpress.listen(app, PORT, () =>
  console.log(`Server running on http://localhost:${PORT}`)
)
