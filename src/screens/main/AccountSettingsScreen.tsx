import { useEffect, useState } from 'react';
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { MaterialIcons } from '@expo/vector-icons';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { useNavigation } from '@react-navigation/native';
import AppTextField from '../../components/AppTextField';
import GlassCard from '../../components/GlassCard';
import GradientButton from '../../components/GradientButton';
import Screen from '../../components/Screen';
import {
  clearAuthError,
  fetchProfile,
  saveProfile,
  submitChangePassword,
} from '../../features/auth/authSlice';
import {
  selectAuthSettingsError,
  selectAuthSettingsMessage,
  selectChangePasswordStatus,
  selectCurrentUser,
  selectUpdateProfileStatus,
} from '../../features/auth/authSelector';
import type { MainStackParamList } from '../../navigation/MainNavigator';
import { useAppDispatch, useAppSelector } from '../../state/hooks';
import { colors, fontSizes, fontWeights, radius, spacing } from '../../theme';

type AccountSettingsNavigationProp = NativeStackNavigationProp<MainStackParamList, 'AccountSettings'>;

export default function AccountSettingsScreen() {
  const navigation = useNavigation<AccountSettingsNavigationProp>();
  const dispatch = useAppDispatch();
  const user = useAppSelector(selectCurrentUser);
  const updateStatus = useAppSelector(selectUpdateProfileStatus);
  const passwordStatus = useAppSelector(selectChangePasswordStatus);
  const settingsError = useAppSelector(selectAuthSettingsError);
  const settingsMessage = useAppSelector(selectAuthSettingsMessage);

  const [fullName, setFullName] = useState(user?.fullName ?? user?.name ?? '');
  const [timezone, setTimezone] = useState(user?.timezone ?? user?.timeZone ?? 'Asia/Ho_Chi_Minh');
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');

  useEffect(() => {
    if (user) {
      setFullName(user.fullName ?? user.name ?? '');
      setTimezone(user.timezone ?? user.timeZone ?? 'Asia/Ho_Chi_Minh');
    }
  }, [user]);

  const handleSaveProfile = async () => {
    dispatch(clearAuthError());
    const result = await dispatch(saveProfile({
      fullName: fullName.trim(),
      timezone: timezone.trim(),
    }));

    if (saveProfile.fulfilled.match(result)) {
      dispatch(fetchProfile());
    }
  };

  const handleChangePassword = async () => {
    dispatch(clearAuthError());
    const result = await dispatch(submitChangePassword({
      currentPassword,
      newPassword,
    }));

    if (submitChangePassword.fulfilled.match(result)) {
      setCurrentPassword('');
      setNewPassword('');
    }
  };

  const profileLoading = updateStatus === 'loading';
  const passwordLoading = passwordStatus === 'loading';

  return (
    <Screen>
      <View style={styles.topBar}>
        <TouchableOpacity activeOpacity={0.75} style={styles.iconButton} onPress={() => navigation.navigate('Profile')}>
          <MaterialIcons name="arrow-back" size={21} color={colors.primary} />
        </TouchableOpacity>
        <Text style={styles.brand}>Account</Text>
        <TouchableOpacity activeOpacity={0.75} style={styles.iconButton} onPress={() => dispatch(fetchProfile())}>
          <MaterialIcons name="refresh" size={21} color={colors.primary} />
        </TouchableOpacity>
      </View>

      <GlassCard style={styles.heroCard}>
        <MaterialIcons name="manage-accounts" size={30} color={colors.primary} />
        <View style={styles.heroCopy}>
          <Text style={styles.title}>Account Settings</Text>
          <Text selectable style={styles.subtitle}>{user?.email ?? 'Signed in user'}</Text>
        </View>
      </GlassCard>

      {settingsError ? (
        <GlassCard style={styles.errorCard}>
          <MaterialIcons name="error-outline" size={24} color={colors.error} />
          <Text selectable style={styles.errorText}>{settingsError}</Text>
        </GlassCard>
      ) : null}

      {settingsMessage ? (
        <GlassCard style={styles.successCard}>
          <MaterialIcons name="task-alt" size={24} color={colors.tertiary} />
          <Text style={styles.successText}>{settingsMessage}</Text>
        </GlassCard>
      ) : null}

      <GlassCard style={styles.formCard}>
        <Text style={styles.sectionLabel}>Profile</Text>
        <AppTextField
          icon="person"
          label="Full Name"
          value={fullName}
          onChangeText={setFullName}
          autoCapitalize="words"
        />
        <AppTextField
          icon="public"
          label="Timezone"
          value={timezone}
          onChangeText={setTimezone}
          autoCapitalize="none"
          autoCorrect={false}
        />
        <GradientButton
          title="Save Profile"
          icon="save"
          loading={profileLoading}
          disabled={profileLoading || !fullName.trim() || !timezone.trim()}
          onPress={handleSaveProfile}
        />
      </GlassCard>

      <GlassCard style={styles.formCard}>
        <Text style={styles.sectionLabel}>Password</Text>
        <AppTextField
          icon="lock"
          label="Current Password"
          value={currentPassword}
          onChangeText={setCurrentPassword}
          secureTextEntry
        />
        <AppTextField
          icon="vpn-key"
          label="New Password"
          value={newPassword}
          onChangeText={setNewPassword}
          secureTextEntry
        />
        <GradientButton
          title="Change Password"
          icon="lock-reset"
          loading={passwordLoading}
          disabled={passwordLoading || !currentPassword || newPassword.length < 8}
          onPress={handleChangePassword}
        />
      </GlassCard>
    </Screen>
  );
}

const styles = StyleSheet.create({
  topBar: {
    height: 52,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: spacing.xl,
  },
  iconButton: {
    width: 34,
    height: 34,
    borderRadius: 17,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.surfaceContainerHigh,
  },
  brand: {
    color: colors.primary,
    fontSize: fontSizes.title,
    fontWeight: fontWeights.extrabold,
  },
  heroCard: {
    minHeight: 96,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.lg,
    marginBottom: spacing.section,
  },
  heroCopy: {
    flex: 1,
    gap: spacing.xs,
  },
  title: {
    color: colors.onSurface,
    fontSize: fontSizes.title,
    fontWeight: fontWeights.bold,
  },
  subtitle: {
    color: colors.onSurfaceVariant,
    fontSize: fontSizes.label,
    fontWeight: fontWeights.semibold,
  },
  errorCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    marginBottom: spacing.section,
    borderColor: 'rgba(255,180,171,0.28)',
  },
  errorText: {
    flex: 1,
    color: colors.error,
    fontSize: fontSizes.label,
    fontWeight: fontWeights.semibold,
    lineHeight: 19,
  },
  successCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    marginBottom: spacing.section,
    borderColor: 'rgba(78,222,163,0.3)',
  },
  successText: {
    color: colors.tertiary,
    fontSize: fontSizes.label,
    fontWeight: fontWeights.bold,
  },
  formCard: {
    gap: spacing.lg,
    marginBottom: spacing.section,
  },
  sectionLabel: {
    color: colors.onSurfaceVariant,
    fontSize: fontSizes.label,
    fontWeight: fontWeights.bold,
    letterSpacing: 1,
    textTransform: 'uppercase',
  },
});
