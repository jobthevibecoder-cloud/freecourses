import { AccountView } from '@neondatabase/auth-ui';
import { useParams } from 'react-router';

export default function Account() {
  const { pathname } = useParams();
  return (
    <div className="flex justify-center py-10">
      <AccountView pathname={pathname} />
    </div>
  );
}