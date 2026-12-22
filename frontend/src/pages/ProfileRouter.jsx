import { useAuth } from '../hooks/useAuth';
import ProfilePage from './ProfilePage';
import PersonalProfilePage from './PersonalProfilePage';

/** /perfil serve aos dois papéis: cada um vê o seu perfil. */
export default function ProfileRouter() {
  const { getUserType } = useAuth();
  return getUserType() === 'personal' ? <PersonalProfilePage /> : <ProfilePage />;
}
