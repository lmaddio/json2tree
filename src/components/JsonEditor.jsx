import { useState, useEffect, useRef } from 'react'
import './JsonEditor.css'

function JsonEditor({ initialValue, onChange, error }) {
  const [text, setText] = useState(JSON.stringify(initialValue, null, 2))
  const textareaRef = useRef(null)
  const formatTimeoutRef = useRef(null)

  useEffect(() => {
    // Clear any pending format timeout when text changes
    if (formatTimeoutRef.current) {
      clearTimeout(formatTimeoutRef.current)
    }

    // Try to parse and validate JSON
    try {
      const parsed = JSON.parse(text)
      onChange(parsed, null)

      // Auto-format after a short delay when JSON is valid
      formatTimeoutRef.current = setTimeout(() => {
        const formatted = JSON.stringify(parsed, null, 2)
        if (formatted !== text) {
          const cursorPosition = textareaRef.current?.selectionStart
          setText(formatted)
          // Restore cursor position approximately
          setTimeout(() => {
            if (textareaRef.current) {
              const newPosition = Math.min(cursorPosition, formatted.length)
              textareaRef.current.setSelectionRange(newPosition, newPosition)
            }
          }, 0)
        }
      }, 800)
    } catch (err) {
      onChange(null, err.message)
    }

    return () => {
      if (formatTimeoutRef.current) {
        clearTimeout(formatTimeoutRef.current)
      }
    }
  }, [text, onChange])

  const handleChange = (e) => {
    setText(e.target.value)
  }

  const handleKeyDown = (e) => {
    // Handle Tab key for indentation
    if (e.key === 'Tab') {
      e.preventDefault()
      const start = e.target.selectionStart
      const end = e.target.selectionEnd
      const newText = text.substring(0, start) + '  ' + text.substring(end)
      setText(newText)
      setTimeout(() => {
        e.target.selectionStart = e.target.selectionEnd = start + 2
      }, 0)
    }
  }

  const handleFormat = () => {
    try {
      const parsed = JSON.parse(text)
      setText(JSON.stringify(parsed, null, 2))
    } catch (err) {
      // Can't format invalid JSON
    }
  }

  const handleMinify = () => {
    try {
      const parsed = JSON.parse(text)
      setText(JSON.stringify(parsed))
    } catch (err) {
      // Can't minify invalid JSON
    }
  }

  const handleClear = () => {
    setText('{}')
  }

  return (
    <div className="json-editor">
      <div className="editor-toolbar">
        <button onClick={handleFormat} className="toolbar-btn" title="Format JSON">
          ✨ Format
        </button>
        <button onClick={handleMinify} className="toolbar-btn" title="Minify JSON">
          📦 Minify
        </button>
        <button onClick={handleClear} className="toolbar-btn" title="Clear">
          🗑️ Clear
        </button>
      </div>
      <div className="editor-wrapper">
        <textarea
          ref={textareaRef}
          className={`editor-textarea ${error ? 'has-error' : ''}`}
          value={text}
          onChange={handleChange}
          onKeyDown={handleKeyDown}
          spellCheck={false}
          placeholder="Enter your JSON here..."
        />
        {error && (
          <div className="error-message">
            <span className="error-icon">⚠️</span>
            {error}
          </div>
        )}
      </div>
    </div>
  )
}

export default JsonEditor
