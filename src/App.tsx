import evaluacion from './assets/evaluacion.png';
import './App.css';

import { ClientForm } from './components/ClientForm';
import UserComponent from './components/UserComponent';
import { UserProvider } from './store/userStore';

function App() {
  return (
    <>
      <div>
        <img src={evaluacion} className="logo" />
      </div>
      <h1>Componente client</h1>
      <div style={{ padding: '2rem' }}>
        <ClientForm />
      </div>

      <UserProvider>
        <UserComponent />
      </UserProvider>
    </>
  );
}

export default App;
