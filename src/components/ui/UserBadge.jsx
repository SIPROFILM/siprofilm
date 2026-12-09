import { Link, useNavigate } from 'react-router-dom'
import { useAuth } from '../../context/AuthContext'

/* En la esquina: quién está viendo la página, y la salida. */
export default function UserBadge() {
  const { user, signOut } = useAuth()
  const navigate = useNavigate()
  if (!user) return null
  async function salir() {
    await signOut()
    navigate('/login')
  }
  return (
    <div className="cr-who">
      <span title={user.email}>{user.email}</span>
      <Link to="/cuenta">Clave</Link>
      <button type="button" onClick={salir}>Salir</button>
    </div>
  )
}
