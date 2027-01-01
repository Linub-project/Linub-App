import { useState, type ComponentProps } from 'react';

import { IconButton } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';

type Props = Omit<ComponentProps<typeof Input>, 'trailing' | 'secureTextEntry'> & {
  newPassword?: boolean;
};

export function PasswordInput({ newPassword, label, ...props }: Props) {
  const [visible, setVisible] = useState(false);
  return (
    <Input {...props} label={label} secureTextEntry={!visible} autoCapitalize="none" autoCorrect={false}
      autoComplete={newPassword ? 'new-password' : 'current-password'}
      trailing={<IconButton label={label + (visible ? ' 숨기기' : ' 표시')} icon={visible ? 'hide' : 'show'}
        accessibilityState={{ selected: visible }} disabled={props.disabled} onPress={() => setVisible(value => !value)} />} />
  );
}
