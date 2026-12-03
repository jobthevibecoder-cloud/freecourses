import { AuthView } from '@neondatabase/auth-ui';
import { useParams } from 'react-router';

export default function Auth() {
  const { pathname } = useParams();
  return (
    <div className="flex justify-center py-10">
      <AuthView pathname={pathname} />
    </div>
  );
}