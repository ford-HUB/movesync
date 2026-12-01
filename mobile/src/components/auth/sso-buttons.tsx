import { router } from 'expo-router';
import { UsersIcon } from 'lucide-react-native';
import { useState } from 'react';
import { View } from 'react-native';

import { ConfirmDialog } from '@/components/shared/confirm-dialog';
import { Button } from '@/components/ui/button';
import { Icon } from '@/components/ui/icon';
import { Text } from '@/components/ui/text';
import { routeTo } from '@/constants/routes';
import { useSsoSignIn } from '@/hooks/use-sso-sign-in';
import type { SsoStrategy } from '@/types/user';

type SsoMethod = 'google' | 'facebook';

type Provider = { strategy: SsoStrategy; method: SsoMethod; mark: string; name: string };

const PROVIDERS: Provider[] = [
  { strategy: 'oauth_google', method: 'google', mark: 'G', name: 'Google' },
  { strategy: 'oauth_facebook', method: 'facebook', mark: 'f', name: 'Facebook' },
];

type SsoButtonsProps = {
  onSignedIn: (result: { userId: string; method: SsoMethod }) => void;
};

export function SsoButtons({ onSignedIn }: SsoButtonsProps) {
  const sso = useSsoSignIn();
  const [pending, setPending] = useState<Provider | null>(null);

  const start = ({ strategy, method }: Provider) =>
    sso.mutate(strategy, {
      onSuccess: (outcome) => {
        if (outcome.kind === 'signed-in') onSignedIn({ userId: outcome.userId, method });
        if (outcome.kind === 'needs-profile') router.push(routeTo.commuterSsoProfile(method));
      },
    });

  const confirm = () => {
    if (!pending) return;
    setPending(null);
    start(pending);
  };

  return (
    <View className="gap-3">
      {PROVIDERS.map((provider) => (
        <Button
          key={provider.strategy}
          variant="outline"
          disabled={sso.isPending}
          onPress={() => setPending(provider)}>
          <Text className="font-bold text-info">{provider.mark}</Text>
          <Text>
            {sso.isPending && sso.variables === provider.strategy ? 'Connecting…' : `Continue with ${provider.name}`}
          </Text>
        </Button>
      ))}
      {!!sso.error && <Text className="text-xs text-destructive-strong">{sso.error.message}</Text>}

      <ConfirmDialog
        open={!!pending}
        onCancel={() => setPending(null)}
        onConfirm={confirm}
        icon={
          <View className="size-16 items-center justify-center rounded-full bg-accent">
            <Icon as={UsersIcon} size={30} className="text-primary-strong" />
          </View>
        }
        title="For Commuters Only"
        message={`${pending?.name ?? 'Social'} sign-in is for commuter accounts. If you're new, we'll create a commuter account for you. Drivers, please sign in with your email and password.`}
        confirmLabel="Continue"
      />
    </View>
  );
}
