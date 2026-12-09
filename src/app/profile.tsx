import React from 'react';
import { ProfileEditor } from '@/features/profile/ProfileEditor';

/**
 * "Edit profile", pushed over the tab navigator.
 *
 * Living beside `(app)` in the root stack means opening and closing it never
 * swaps navigators — the tabs stay mounted underneath, so there is no blank
 * frame between the two screens.
 */
export default function ProfileScreen() {
  return <ProfileEditor variant="settings" />;
}
