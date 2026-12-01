import { useState } from 'react'
import './App.css'

function App() {
  const [isLoading, setIsLoading] = useState(false)

  const startLoading = () => {
    setIsLoading(true)
  }

  return (
    <section className="center">
      <form>
        <label className="controls">
          <input
              type="number"
              className="itemId"
              placeholder="123456789"
              disabled={isLoading}
          />
          <button
              type='submit'
              className="idSubmitBtn"
              onClick={startLoading}
              disabled={isLoading}
          >
            {isLoading ? 'Обработка…' : 'Обработать'}
          </button>
        </label>
      </form>
    </section>
  )
}

export default App
