import { useRef, useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { useToast } from '@/components/feedback/Toast';
import { Button, IconButton } from '@/components/ui/Button';
import { Icon } from '@/components/ui/Icon';
import { Input, TextArea, type InputRef } from '@/components/ui/Input';
import { Checkbox, Radio, Switch } from '@/components/ui/Selection';
import { Avatar, Badge, Card, Chip, Divider, ListItem, SectionHeader } from '@/components/ui/Surface';
import { colors, spacing } from '@/theme/tokens';

export function ControlShowcase() {
  const showToast = useToast();
  const searchRef = useRef<InputRef>(null);
  const [loading, setLoading] = useState(false);
  const [query, setQuery] = useState('');
  const [showError, setShowError] = useState(false);
  const [visible, setVisible] = useState(false);
  const [checked, setChecked] = useState(false);
  const [choice, setChoice] = useState<'A' | 'B'>('A');
  const [category, setCategory] = useState('개념');

  return (
    <>
      <SectionHeader title="버튼" />
      <View style={styles.row}>
        <Button label="기본" icon="check" loading={loading} onPress={() => showToast('기본 버튼을 눌렀어요.', 'success')} />
        <Button label="보조" variant="secondary" onPress={() => showToast('보조 버튼을 눌렀어요.', 'info')} />
        <Button label="외곽" variant="outline" onPress={() => searchRef.current?.focus()} />
        <Button label="고스트" variant="ghost" onPress={() => setLoading(false)} />
        <Button label="위험" variant="danger" onPress={() => showToast('위험 스타일 예시입니다.', 'warning')} />
        <Button label="비활성" disabled />
        <IconButton label="입력으로 이동" icon="search" onPress={() => searchRef.current?.focus()} />
      </View>
      <Switch label="버튼 로딩" value={loading} onValueChange={setLoading} />
      <Divider />
      <SectionHeader title="입력" />
      <Input ref={searchRef} label="검색어 예시" placeholder="명령어를 입력하세요" value={query} onChangeText={setQuery}
        autoCapitalize="none" autoCorrect={false} returnKeyType="search" onSubmitEditing={() => setShowError(true)}
        leading={<Icon name="search" color={colors.textMuted} />}
        trailing={query ? <IconButton icon="close" label="검색어 지우기" onPress={() => setQuery('')} /> : undefined}
        error={showError && !query.trim() ? '검색어를 입력해 주세요.' : undefined}
        helperText="왼쪽 아이콘과 지우기 동작이 있는 필드" />
      <Switch label="입력 오류 보기" value={showError} onValueChange={setShowError} />
      <Input label="보안 입력 예시" placeholder="테스트 문자열" autoCapitalize="none" secureTextEntry={!visible}
        trailing={<IconButton icon={visible ? 'hide' : 'show'} label={visible ? '입력 숨기기' : '입력 보기'}
          onPress={() => setVisible(value => !value)} />} />
      <TextArea label="여러 줄 입력" placeholder="긴 한국어 문장을 입력해 보세요." />
      <Input label="읽기 전용 예시" value="편집할 수 없는 값" disabled />
      <Divider />
      <SectionHeader title="선택과 목록" />
      <Card>
        <Checkbox label="이용 안내 확인" checked={checked} onChange={setChecked} />
        <Radio label="선택 A" checked={choice === 'A'} onSelect={() => setChoice('A')} />
        <Radio label="선택 B" checked={choice === 'B'} onSelect={() => setChoice('B')} />
      </Card>
      <View style={styles.row}>
        {['개념', '명령어', '파일'].map(item => <Chip key={item} label={item} selected={category === item} onPress={() => setCategory(item)} />)}
      </View>
      <View style={styles.row}>
        <Badge label="인증 완료" tone="success" /><Badge label="검토 중" tone="warning" />
        <Badge label="반려" tone="danger" /><Badge label="개념" tone="secondary" />
        <Badge label="명령어" tone="primary" /><Badge label="파일" tone="warning" />
      </View>
      <Divider />
      <ListItem label="프로필 행 예시" description="프로필 이미지 초기값과 보조 문구"
        trailing={<Avatar label="리눅스 사용자" />} onPress={() => showToast('목록 행을 눌렀어요.', 'info')} />
    </>
  );
}

const styles = StyleSheet.create({ row: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.md } });
