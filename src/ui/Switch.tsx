import React from 'react';
import { Platform, Switch as RNSwitch } from 'react-native';

/**
 * A switch that keeps the same colours in a browser.
 *
 * React Native takes one thumb colour and a `{ false, true }` track pair. The
 * web implementation reads a *second* pair — `activeThumbColor` and
 * `activeTrackColor` — and falls back to its own blue-green when those are
 * missing, which is why a bone-and-vermilion switch turned teal on the web
 * build. Deriving the active colours from the same props keeps one source of
 * truth for both platforms.
 */
export function Switch(props: React.ComponentProps<typeof RNSwitch>) {
  if (Platform.OS !== 'web') return <RNSwitch {...props} />;

  const track = props.trackColor;
  const activeTrackColor = typeof track === 'object' && track ? track.true : undefined;

  return (
    <RNSwitch
      {...props}
      {...({
        activeTrackColor,
        activeThumbColor: props.thumbColor,
      } as Record<string, unknown>)}
    />
  );
}
