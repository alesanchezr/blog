import { render } from 'preact'
import './index.css'
import { App } from './app.tsx'

const stored = localStorage.getItem('theme')
const theme = stored === 'light' || stored === 'dark' ? stored : 'dark'
document.documentElement.dataset.theme = theme

const root = document.getElementById('app')!
// Prerender injects SEO HTML into #app; Preact render does not clear siblings.
root.replaceChildren()
render(<App />, root)
