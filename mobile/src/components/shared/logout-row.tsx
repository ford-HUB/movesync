import { useClerk } from '@clerk/expo';
import { router } from 'expo-router';
import { LogOutIcon } from 'lucide-react-native';
import { useState } from 'react';

import { BrandLogo } from '@/components/shared/brand-logo';
import { ConfirmDialog } from '@/components/shared/confirm-dialog';
import { ListRow } from '@/components/shared/list-row';
import { ROUTES } from '@/constants/routes';
import { useAuthStore } from '@/store/auth-store';

type LogoutRowProps = {
  variant?: 'card' | 'plain';
  className?: string;
};

export function LogoutRow({ variant, className }: LogoutRowProps) {
  const [open, setOpen] = useState(false);
  const clerk = useClerk();

  const logOut = () => {
    setOpen(false);
    router.dismissAll();
    router.replace(ROUTES.entry);
    useAuthStore.getState().signOut();
    void clerk.signOut();
  };

  return (
    <>
      <ListRow variant={variant} className={className} icon={LogOutIcon} title="Log Out" destructive onPress={() => setOpen(true)} />
      <ConfirmDialog
        open={open}
        onCancel={() => setOpen(false)}
        onConfirm={logOut}
        icon={<BrandLogo size={64} />}
        title="Log Out"
        message="Are you sure you want to log out of your account?"
        confirmLabel="Log Out"
      />
    </>
  );
}
