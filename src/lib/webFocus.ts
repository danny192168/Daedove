import { Platform } from 'react-native';

/**
 * Focus styling for the browser build.
 *
 * Chrome paints its own blue ring on any focused input, which reads as a browser
 * default leaking into an otherwise finished page — especially on the composer,
 * where the ring sits on top of the pill it is drawn inside of.
 *
 * The ring is replaced rather than deleted: focus has to stay visible for people
 * navigating by keyboard. Pointer focus is silent, and keyboard focus gets a
 * ring in the app's accent. The two are told apart by watching which input
 * modality was used last, because Chrome treats text fields as
 * `:focus-visible` even when they are clicked.
 */

const STYLE_ID = 'daedove-focus-ring';

let installed = false;

export function installWebFocusRing(accent: string) {
  if (Platform.OS !== 'web' || typeof document === 'undefined' || installed) return;
  installed = true;

  const style = document.createElement('style');
  style.id = STYLE_ID;
  style.textContent = `
    html.dv-pointer input:focus,
    html.dv-pointer textarea:focus,
    html.dv-pointer select:focus {
      outline: none;
    }
    input:focus-visible,
    textarea:focus-visible,
    select:focus-visible {
      outline: 2px solid ${accent};
      outline-offset: 2px;
    }
  `;
  document.head.appendChild(style);

  const root = document.documentElement;
  const usingPointer = () => root.classList.add('dv-pointer');
  // Only Tab signals "focus is about to move because of the keyboard". Clearing
  // the flag on every key would make the ring pop in the moment someone starts
  // typing — Chrome treats a text field as `:focus-visible` no matter how it was
  // focused.
  const usingKeyboard = (event: KeyboardEvent) => {
    if (event.key === 'Tab') root.classList.remove('dv-pointer');
  };
  // Capture phase: the flag must be set before the field can receive focus.
  window.addEventListener('pointerdown', usingPointer, true);
  window.addEventListener('keydown', usingKeyboard, true);
}
