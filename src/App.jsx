import { useState, useCallback } from 'react'
import JsonEditor from './components/JsonEditor'
import TreeCanvas from './components/TreeCanvas'
import './App.css'

const defaultJson = {
  "name": "John Doe",
  "age": 30,
  "address": {
    "street": "123 Main St",
    "city": "New York",
    "country": "USA"
  },
  "hobbies": ["reading", "gaming", "coding"],
  "isActive": true
}

function App() {
  const [jsonData, setJsonData] = useState(defaultJson)
  const [error, setError] = useState(null)

  const handleJsonChange = useCallback((newJson, parseError) => {
    if (parseError) {
      setError(parseError)
    } else {
      setError(null)
      setJsonData(newJson)
    }
  }, [])

  return (
    <div className="app">
      <header className="header">
        <h1>🌳 JSON to Tree Visualizer</h1>
        <p>Enter JSON on the left, see it as a tree on the right</p>
      </header>
      <main className="main-content">
        <div className="panel left-panel">
          <div className="panel-header">
            <h2>📝 JSON Editor</h2>
            {error && <span className="error-badge">Invalid JSON</span>}
          </div>
          <JsonEditor
            initialValue={defaultJson}
            onChange={handleJsonChange}
            error={error}
          />
        </div>
        <div className="panel right-panel">
          <div className="panel-header">
            <h2>🎨 Tree Visualization</h2>
          </div>
          <TreeCanvas jsonData={jsonData} />
        </div>
      </main>
    </div>
  )
}

export default App
