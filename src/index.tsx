import React from 'react'
import ReactDOM from 'react-dom'
import './index.css'
import App from './App'
import reportWebVitals from './reportWebVitals'
import { plausible } from './lib/analytics'

const root = document.getElementById('root')
if (
  process.env.NODE_ENV === 'development' &&
  new URLSearchParams(window.location.search).get('preview') === 'novosti'
) {
  import('./components/guide/NewsPreview').then(({ NewsPreview }) =>
    ReactDOM.render(<NewsPreview />, root)
  )
} else {
  // Start the visit before a mounted guide or popup reports its first event.
  try {
    plausible.enableAutoPageviews()
  } catch {
    // A blocked tracker should never prevent the game from mounting.
  }
  ReactDOM.render(
    <React.StrictMode>
      <App />
    </React.StrictMode>,
    root
  )
  reportWebVitals()
}
