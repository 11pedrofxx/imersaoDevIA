import { BrowserRouter as Router, Routes, Route } from 'react-router-dom'

function App() {
  return (
    <Router>
      <Routes>
        <Route path="/" element={<div>Bem-vindo à Academia Training App</div>} />
        <Route path="*" element={<div>Página não encontrada</div>} />
      </Routes>
    </Router>
  )
}

export default App
