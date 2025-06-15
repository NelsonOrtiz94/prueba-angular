import evaluacion from './assets/evaluacion.png'
import './App.css'

import { ClientForm } from './components/ClientForm';

function App() {
  return (
    <>
      <div>
        <img src={evaluacion} className="logo"/>
      </div>
      <h1>Componente client</h1>
      <div style={{ padding: '2rem' }}>
        <ClientForm/>
      </div>
    </>
  )
}

export default App
