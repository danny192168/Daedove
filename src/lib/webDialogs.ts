import { Alert, Platform } from 'react-native';

/**
 * Makes `Alert.alert` work in a browser.
 *
 * react-native-web ships an Alert whose `alert()` method is an empty function
 * — not a stub that warns, an empty body. On the web build that silently turned
 * every confirmation into nothing at all: "Sign out?" never appeared, so the
 * button did nothing, and a failed upload reported no error. Rather than
 * rewriting fifteen call sites, the platform is taught the same contract the
 * native Alert has: a title, a message, and buttons where `cancel` is the way
 * out and the remaining one is the action.
 *
 * The dialog itself is the browser's own, which is the one piece of chrome every
 * desktop user already knows how to dismiss.
 */
type WebButton = {
  text?: string;
  onPress?: () => void;
  style?: 'default' | 'cancel' | 'destructive';
};

function webAlert(title?: string, message?: string, buttons?: WebButton[]) {
  const body = [title, message].filter((part) => !!part).join('\n\n');

  // No buttons: it is a notice, not a question.
  if (!buttons || buttons.length === 0) {
    window.alert(body);
    return;
  }

  const cancel = buttons.find((b) => b.style === 'cancel');
  const action = [...buttons].reverse().find((b) => b.style !== 'cancel');
  const accepted = window.confirm(body || action?.text || '');

  // Deferred so callers behave exactly as they do on a phone: the handler runs
  // after the alert is gone, never inside it.
  window.setTimeout(() => {
    if (accepted) action?.onPress?.();
    else cancel?.onPress?.();
  }, 0);
}

if (Platform.OS === 'web') {
  (Alert as unknown as { alert: typeof webAlert }).alert = webAlert;
}
