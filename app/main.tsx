import { createRoot, hydrateRoot } from 'react-dom/client'
import App from '../src/App'
import '../src/style.css'
import '../src/sections.css'
import '../src/lab/lab.css'
import '../src/illustrations.css'
import '../src/reader.css'
import '../src/geometry.css'
import '../src/sky.css'
const root = document.querySelector('#root')!
if (root.hasChildNodes()) hydrateRoot(root, <App />)
else createRoot(root).render(<App />)
