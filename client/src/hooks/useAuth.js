import { useEffect } from 'react';
import { useDispatch, useSelector } from 'react-redux';

import { loadUser } from '../store/authSlice';

export default function useAuth() {
  const dispatch = useDispatch();
  const { token, user, loading } = useSelector((s) => s.auth);

  useEffect(() => {
    // Temporarily disabled to prevent infinite loop during development
    // TODO: Re-enable once CORS issues are resolved
    // if (token && !user && !loading) {
    //   dispatch(loadUser());
    // }
  }, [dispatch, token, user, loading]);

  return { token, user, loading };
}
